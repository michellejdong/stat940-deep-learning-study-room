#!/usr/bin/env python3
"""Fetch the public course files into the materials folder, for your own study.

    python3 get-materials.py            everything listed below
    python3 get-materials.py slides     only the slide decks
    python3 get-materials.py wiki       only the text of the class wiki

What it downloads, each from the address where its author posted it:
  - the Fall 2023 lecture slides (uwaterloo.ca) and the Fall 2026 decks (aghodsib.github.io), as PDF files
  - the source text of the class wiki page that holds the exercises (wiki.math.uwaterloo.ca), as wiki.txt

It does not download the textbook. That is a book you buy: put your own PDF into this folder's materials/ as book.pdf.

The files stay on this computer. The study room reads them from the materials folder: the slides then open inside
each chapter, and the wiki's exercises become cards you can filter, draw and tick off. Files that are already there
are skipped, so it is safe to run this again. It needs Python 3.8 or newer and no extra packages.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "materials")
AGENT = "stat940-study-room/2 (a student's own study copy)"
PAUSE = 0.5  # seconds between requests, to be a polite visitor

# [file name in materials/, address, what it is]
SLIDES = __SLIDES__
WIKI = __WIKI__


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def save(name, data):
    tmp = os.path.join(OUT, name + ".part")
    with open(tmp, "wb") as f:
        f.write(data)
    os.replace(tmp, os.path.join(OUT, name))


def explain(err):
    text = str(err)
    if "CERTIFICATE_VERIFY_FAILED" in text:
        return text + "\n      Your Python has no certificate store yet. On a Mac with Python from python.org, open the Python folder in Applications and run 'Install Certificates.command', then try again."
    return text


def main():
    what = sys.argv[1] if len(sys.argv) > 1 else "all"
    if what not in ("all", "slides", "wiki"):
        sys.exit(__doc__)
    os.makedirs(OUT, exist_ok=True)
    got, kept, failed = 0, 0, []
    if what in ("all", "slides"):
        print("Slide decks: %d files" % len(SLIDES))
        for name, url, title in SLIDES:
            path = os.path.join(OUT, name)
            if os.path.isfile(path) and os.path.getsize(path) > 1000:
                kept += 1
                continue
            try:
                data = fetch(url)
                if not data.startswith(b"%PDF"):
                    raise ValueError("the address did not return a PDF file")
                save(name, data)
                got += 1
                print("  saved   %-52s %6.1f MB   %s" % (name, len(data) / 1e6, title))
            except (urllib.error.URLError, ValueError, OSError) as err:
                failed.append((title, url, explain(err)))
                print("  MISSED  %-52s %s" % (name, explain(err)))
            time.sleep(PAUSE)
    if what in ("all", "wiki"):
        name, url, title = WIKI
        path = os.path.join(OUT, name)
        if os.path.isfile(path) and os.path.getsize(path) > 100000 and what != "wiki":
            kept += 1
        else:
            try:
                data = fetch(url)
                text = data.decode("utf-8", "replace")
                if text.count("Exercise") < 50:
                    raise ValueError("the page did not look like the wiki's exercises")
                save(name, text.encode("utf-8"))
                got += 1
                print("  saved   %-52s %6.1f MB   %s" % (name, len(data) / 1e6, title))
            except (urllib.error.URLError, ValueError, OSError) as err:
                failed.append((title, url, explain(err)))
                print("  MISSED  %-52s %s" % (name, explain(err)))
    files = sorted(f for f in os.listdir(OUT) if not f.startswith(".") and f not in ("index.json", "README.txt") and not f.endswith(".part"))
    with open(os.path.join(OUT, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"files": files}, f)
    print("\nDone: %d downloaded, %d already there, %d missed. The materials folder now holds %d files." % (got, kept, len(failed), len(files)))
    if failed:
        print("Missed files can be opened in a browser and saved into materials/ by hand, under the same file name:")
        for title, url, why in failed:
            print("  %s\n      %s" % (title, url))
    print("Open the room with the launcher (or: python3 serve.py). Reload the page if it is already open.")


if __name__ == "__main__":
    main()
