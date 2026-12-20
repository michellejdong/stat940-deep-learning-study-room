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
SLIDES = [
    ["lec1.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec1.pdf","Lecture 1 slides, Fall 2023"],
    ["lec2.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec2.pdf","Lecture 2 slides, Fall 2023"],
    ["lec3_from_stat940-allslidespdf_1-3.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec3_from_stat940-allslidespdf_1-3.pdf","Lecture 3 slides, Fall 2023"],
    ["lec4_from_stat940-allslidespdf_1-4.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec4_from_stat940-allslidespdf_1-4.pdf","Lecture 4 slides, Fall 2023"],
    ["lec5_from_stat940-allslidespdf_1-5.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec5_from_stat940-allslidespdf_1-5.pdf","Lecture 5 slides, Fall 2023"],
    ["lec6_from_stat940-allslidespdf_1-6.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec6_from_stat940-allslidespdf_1-6.pdf","Lecture 6 slides, Fall 2023"],
    ["lec7_from_stat940-allslidespdf_1-7.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec7_from_stat940-allslidespdf_1-7.pdf","Lecture 7 slides, Fall 2023"],
    ["lec8.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec8.pdf","Lecture 8 slides, Fall 2023"],
    ["lec9_from_stat940-allslidespdf_1-9.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec9_from_stat940-allslidespdf_1-9.pdf","Lecture 9 slides, Fall 2023"],
    ["lec10.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec10.pdf","Lecture 10 slides, Fall 2023"],
    ["lec11_from_stat940-allslidespdf_1-11.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec11_from_stat940-allslidespdf_1-11.pdf","Lecture 11 slides, Fall 2023"],
    ["lec12_from_stat940-allslidespdf_1-12.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec12_from_stat940-allslidespdf_1-12.pdf","Lecture 12 slides, Fall 2023"],
    ["lec13.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec13.pdf","Lecture 13 slides, Fall 2023"],
    ["lec14.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec14.pdf","Lecture 14 slides, Fall 2023"],
    ["lec15_from_stat940-allslidespdf_1-15.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec15_from_stat940-allslidespdf_1-15.pdf","Lecture 15 slides, Fall 2023"],
    ["lec16_from_stat940-allslidespdf_1-16.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec16_from_stat940-allslidespdf_1-16.pdf","Lecture 16 slides, Fall 2023"],
    ["lec17_from_stat940-allslidespdf_1-17.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec17_from_stat940-allslidespdf_1-17.pdf","Lecture 17 slides, Fall 2023"],
    ["lec18.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec18.pdf","Lecture 18 slides, Fall 2023"],
    ["lec19_from_stat940-allslidespdf_1-19.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec19_from_stat940-allslidespdf_1-19.pdf","Lecture 19 slides, Fall 2023"],
    ["lec20_from_stat940-allslidespdf_1-20.pdf","https://uwaterloo.ca/data-analytics/sites/default/files/uploads/documents/lec20_from_stat940-allslidespdf_1-20.pdf","Lecture 20 slides, Fall 2023"],
    ["stat940_lecture_1.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_1.pdf","Lecture 1 deck, Fall 2026"],
    ["stat940_lecture_2.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_2.pdf","Lecture 2 deck, Fall 2026"],
    ["stat940_lecture_3.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_3.pdf","Lecture 3 deck, Fall 2026"],
    ["stat940_lecture_4.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_4.pdf","Lecture 4 deck, Fall 2026"],
    ["stat940_lecture_5.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_5.pdf","Lecture 5 deck, Fall 2026"],
    ["stat940_lecture_6.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_6.pdf","Lecture 6 deck, Fall 2026"],
    ["stat940_lecture_7.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_7.pdf","Lecture 7 deck, Fall 2026"],
    ["stat940_lecture_8.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_8.pdf","Lecture 8 deck, Fall 2026"],
    ["stat940_lecture_9.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_9.pdf","Lecture 9 deck, Fall 2026"],
    ["stat940_lecture_10.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_10.pdf","Lecture 10 deck, Fall 2026"],
    ["stat940_lecture_11.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_11.pdf","Lecture 11 deck, Fall 2026"],
    ["stat940_lecture_12.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_12.pdf","Lecture 12 deck, Fall 2026"],
    ["stat940_lecture_13.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_13.pdf","Lecture 13 deck, Fall 2026"],
    ["stat940_lecture_14.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_14.pdf","Lecture 14 deck, Fall 2026"],
    ["stat940_lecture_15.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_15.pdf","Lecture 15 deck, Fall 2026"],
    ["stat940_lecture_16.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_16.pdf","Lecture 16 deck, Fall 2026"],
    ["stat940_lecture_17.pdf","https://aghodsib.github.io/assets/pdfs/stat940_lecture_17.pdf","Lecture 17 deck, Fall 2026"],
]
WIKI = ["wiki.txt","https://wiki.math.uwaterloo.ca/statwiki/index.php?title=stat940W25&action=raw","The class wiki, Winter 2025: source text of the exercises page"]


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
