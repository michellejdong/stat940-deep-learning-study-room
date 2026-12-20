# STAT 940 study board

A self-contained study site for STAT 940 Deep Learning (Ali Ghodsi, University of Waterloo). It follows the 20 lectures recorded in Fall 2023 and lines each one up with the Fall 2026 slides, assignments and textbook.

![Unit 3 in the whiteboard theme](screenshots/unit-light.png)

## Open it

**Quick look:** double-click `index.html`. Notes, boards, quizzes, the formula sheet, the exercise tracker and the textbook reader all work straight from the file.

**Everything, including the embedded lecture player and Python in the page:** serve the folder, because YouTube and Pyodide both refuse pages opened as files.

```
cd stat940-study-board
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

| Feature | Opened as a file | Served on localhost | Hosted page on claude.ai |
| --- | --- | --- | --- |
| Notes, derivations, formulas, quizzes | yes | yes | yes |
| 20 interactive boards | yes | yes | yes |
| Exercise tracker (416 wiki exercises) | yes, links open the wiki | yes, the wiki opens in a frame | yes, links open the wiki |
| Lecture video inside the unit | no (YouTube error 153), link instead | yes | no, link instead |
| Run the labs' Python in the page | no | yes (downloads Pyodide once, about 15 MB) | no, stored output instead |
| Textbook reader for your own PDF | yes | yes | yes |

## What is in each unit

- The lecture video (embedded or linked), its 2023 slides, the matching Fall 2026 slide decks and the textbook chapter and sections.
- A one-sentence summary and the key ideas.
- Notes with every equation typeset and every symbol explained. Derivations that the lecturer did on the board, and that the slides leave blank, are written out step by step; "Practise: hide the steps" turns one into a recall exercise.
- One or two boards: drawings you can click, drag and slide.
- Formula cards you can mark "Know it" or "Study again"; they are collected on the Formulas page, which has a recall mode.
- Four quiz questions with explanations. The Practice page deals them five at a time from the whole course.
- The coding lab for that topic and the matching exercise set from the course wiki.

## The textbook

The site contains none of the textbook's text. To read *Elements of Deep Learning* inside the site, open **Book** (or the "In the textbook" section of any unit) and choose your own PDF once. It is kept in your browser's storage on this device and is never uploaded. Each unit then opens the book at its chapter and section. When serving on localhost you can instead save the PDF beside `index.html` as `book.pdf`.

If a chapter opens a page early or late, use "Start one page earlier" / "One page later" in the reader; the correction is remembered.

## The labs

`labs/starter/` holds 13 Python files with the core left as `TODO`; `labs/solutions/` holds reference solutions. They need only NumPy.

```
python3 labs/starter/02_backprop.py      # raises NotImplementedError until you fill in the TODO
python3 labs/solutions/02_backprop.py    # prints PASS lines and ALL CHECKS PASSED
```

In the page (served on localhost) the same files run through Pyodide, and a lab is marked done when its output says `ALL CHECKS PASSED`. Edits are saved as you type.

| Lab | Units | Practises |
| --- | --- | --- |
| 01 perceptron | 2 | Assignment 1, question 1 |
| 02 backprop | 2 | Assignment 1, question 1 |
| 03 optim | 3 | Assignment 1, question 2 |
| 04 sure | 3, 4 | Assignment 1, question 3 |
| 05 dropout | 5 | Assignment 1, questions 4 and 7 |
| 06 conv | 6 | Assignment 1, question 5 |
| 07 rnn | 8 | Assignment 1, question 6 |
| 08 attention | 9, 10 | Assignment 2, questions 1 to 3 |
| 09 qlearning | 12, 13 | not covered by an assignment |
| 10 dpo | 14 | Assignment 2, question 4 |
| 11 vae | 15 | Assignment 2, questions 5 and 6 |
| 12 diffusion | 17 | Assignment 3, questions 2 and 3 |
| 13 gcn | 18, 19 | Assignment 3, questions 4 and 5 |

## Your progress

Ticks, quiz results, formula marks and lab code are stored in the browser you use (local storage), separately for the file copy, the localhost copy and the hosted page. **Resources → Back up or move your progress** shows it as text you can copy to another browser or device and load there.

## Where the content comes from, and its limits

- **Notes** were written for this site from each lecture's posted slides and the course outline, with board-only derivations rebuilt from standard treatments. They are not transcripts: the videos were not watched or transcribed. Check anything critical against the lecture itself.
- **Quizzes, labs and boards** are original to this site. STAT 940 has no exams or quizzes of its own.
- **Wiki exercises** (Winter 2025, written by students) are indexed by number, difficulty and type and linked; their text stays on the wiki.
- **Lectures, slides, assignments and the textbook** belong to their authors and are linked, not copied. All links were checked on 18 December 2026.

## Files

```
index.html            the page
css/                  styles; fonts and KaTeX styles are included, so no network is needed for them
js/                   plain scripts: core, plot (boards), demos-a..d, views, reader, py (Python runner)
data/                 course.js (links, wiki index, assignments), notes.js (rendered notes), labs.js
vendor/               pdf.js 3.11.174, for the textbook reader
labs/                 starter and solution .py files
source/               what the data files are built from: src/notes (Markdown with TeX), src/labs, src/course.mjs, tools/build.mjs
screenshots/          pictures used in this file
```

To change a note, edit `source/src/notes/NN.md` (Markdown with TeX), then rebuild with Node:

```
cd source
npm install
node tools/build.mjs
```

The rebuilt offline copy appears in `source/dist/stat940-study-board/`.

![Unit 17 in the chalkboard theme](screenshots/unit-dark.png)

![A coding lab](screenshots/lab.png)
