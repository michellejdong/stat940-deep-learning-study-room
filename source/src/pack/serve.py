#!/usr/bin/env python3
"""Start the STAT 940 study room on this computer.

Run it from a terminal:      python3 serve.py
or double-click the launcher: start.command (Mac), start.bat (Windows), start.sh (Linux).

It serves this folder to your own browser only (address 127.0.0.1, never the network), opens the room,
and keeps running until you close the window or press Ctrl+C. Nothing is installed and nothing is sent anywhere.
It needs Python 3.8 or newer and no extra packages.
"""
import functools
import http.server
import json
import os
import socketserver
import sys
import threading
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))
MATERIALS = os.path.join(ROOT, "materials")
FIRST_PORT = 8940


def materials():
    """The files you have put into the materials folder (your textbook, slide decks, the wiki text)."""
    if not os.path.isdir(MATERIALS):
        return []
    skip = ("index.json", "README.txt")
    return sorted(f for f in os.listdir(MATERIALS) if not f.startswith(".") and f not in skip and not f.endswith(".part") and os.path.isfile(os.path.join(MATERIALS, f)))


class Room(http.server.SimpleHTTPRequestHandler):
    extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map)
    extensions_map.update({".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml"})

    def do_GET(self):
        if self.path.split("?")[0] == "/materials/index.json":
            body = json.dumps({"files": materials()}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def end_headers(self):
        # Always the newest files: the room is small and local, so there is nothing to gain from caching.
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def main():
    if not os.path.isfile(os.path.join(ROOT, "index.html")):
        sys.exit("index.html is not next to serve.py. Keep serve.py inside the study room folder.")
    handler = functools.partial(Room, directory=ROOT)
    server = None
    for port in range(FIRST_PORT, FIRST_PORT + 20):
        try:
            server = Server(("127.0.0.1", port), handler)
            break
        except OSError:
            continue
    if server is None:
        sys.exit("No free port between %d and %d. Close another copy of the room and try again." % (FIRST_PORT, FIRST_PORT + 19))
    url = "http://localhost:%d/" % server.server_address[1]
    have = materials()
    print("The STAT 940 study room is open at  " + url)
    print("Files in your materials folder: %d%s" % (len(have), "" if have else "  (run get-materials.py to fetch the public slides and the wiki text)"))
    print("Keep this window open while you study. Close it, or press Ctrl+C, to stop.")
    if "--no-browser" not in sys.argv:
        threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nThe room is closed. Your progress is saved in your browser.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
