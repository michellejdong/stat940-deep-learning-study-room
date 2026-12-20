# STAT 940 Study Room

A private study site for STAT 940, Deep Learning (University of Waterloo, Ali Ghodsi). It is a desk by a
window: a shelf with one cup for each of the twenty chapters, a lo-fi radio, a lamp that turns day into
night, and Matcha, a cup of matcha that keeps you company. A chapter's cup fills as you learn it.

![The room at night](screenshots/room-night.png)

## Open it

| Your computer | Do this |
|---|---|
| Mac | Double-click `start.command`. The first time, macOS may ask you to confirm: right-click the file and choose Open. |
| Windows | Double-click `start.bat`. |
| Linux, or any terminal | `python3 serve.py` |

The launcher starts a small server that only your own browser can reach, opens the room at
`http://localhost:8940`, and keeps running until you close its window. It needs Python 3.8 or newer and
installs nothing.

Opening `index.html` directly by double-click also works for reading, quizzes, boards and progress. Python,
the embedded lecture videos and the materials folder need the launcher, because browsers switch those off
for pages opened straight from a file.

## Bring the course files in (once)

The site ships none of the course's own files. You bring your copies in, and from then on they open inside
each chapter.

1. **Slides and the class wiki.** Run `python3 get-materials.py`. It downloads the public lecture slides
   (Fall 2023 and Fall 2026) and the source text of the class wiki into `materials/`, each from the address
   where its author posted it. Then reload the room. The slides open inside every chapter's Watch page
   without the internet (before that, the room shows them live from the course site), and the wiki's 416
   exercises become cards with the question, the hidden solution, filters and a daily draw.
2. **The textbook.** Put your own PDF of *Elements of Deep Learning* into `materials/` as `book.pdf`, or drop
   it on the Shelf page. Each chapter then opens the book at its own sections.

You can also add any single file by hand: drop it on the Shelf page, or use the "Add" button next to it.
Files you add in the browser are kept in that browser.

## What each chapter has

Every chapter has six pages, reached from the tabs under its title.

| Page | What is there |
|---|---|
| Watch | The lecture video, the slide decks, the textbook sections, assignments that use the chapter |
| Read | Notes written for this site: sections, formula cards with a plot to move under each one, derivations to step through, key ideas |
| Play | Interactive boards with small missions (31 in all) |
| Code | Python labs and coding tasks with checks; they run in the page (32 tasks, 13 of them labs) |
| Quiz | A short round of questions with an explanation for every answer (139 questions) |
| Exercises | The class wiki's exercises for that chapter, as cards you tick off |

The left bar lists the chapters by part. Its cups show how far along each one is. `[` and `]` move to the
previous and next chapter, and `/` opens search. In a narrow window the bar folds to a rail of numbered
cups and stays in view; the menu button unfolds it.

## Plots you can move

Every one of the 60 formula cards has a plot under it. So does every glossary term that has an equation
(114 terms) and 28 of the terms that have none: 142 of the 157 terms in all. There are 98 different plots;
a term that an equation's plot already shows points to that plot, opened with its own starting values and
a line that says what to look at.

| You do | It does |
|---|---|
| Move a slider | Changes one quantity of the equation. The line under the plot says, in numbers, what happened. |
| Drag a dot | Moves a data point, a starting point, a weight vector, a bar, a distribution. Dots that can be dragged have a soft halo. |
| Drag a 3D plot | Turns it. Thirteen plots are surfaces or blocks in three dimensions (a network as a surface, the bowl of gradient descent, the saddle of the adversarial game, the grid world's values, and others). The arrow keys turn them too. |
| Tap a cell | In the grids (convolution, masks, adjacency matrix) it selects or toggles that cell. |
| Reset | Puts the plot back as it was. |

![A formula card with its plot](screenshots/plot-3d.png)

All of them are in one place under Library, Plots: one chapter at a time, or all the 3D ones together. If
you would rather read without them, Comfort has "Plots under the equations: folded until I tap". The plots
are drawn by a small renderer written for this site (`js/eqlab.js`, no library and no graphics card needed),
and every number in them is computed in the page from the equation it sits under. Where a plot uses a toy
setting (a hand-set scorer, a scalar stand-in for a Jacobian, one random network), its text says so.

## The room

| Object | What it does |
|---|---|
| Cups on the shelf | Open a chapter. The fill is how much of it you have learned. |
| String lights | One bulb for each day of this week. A bulb is lit on the days you studied. |
| Cork board | Today's three small things, and your badges |
| Lamp | Switches between the day and night themes |
| Coffee cup on the desk | A breathing break: in for four seconds, out for six |
| Radio | Four lo-fi stations made in the browser, with rain, fire, night and vinyl layers |
| Notebook | Continues where you left off |
| Matcha, the cup of matcha | Keeps you company, reminds you to take breaks, and opens your progress, to-dos and a quick review when you click it. You can rename it, pat it, pick it up, or hide it. |

Comfort (bottom of the left bar) has the text size, line spacing and column width, the daily goal, break
reminders, the weather in the window, a calm mode that hides points and levels, and a backup of your
progress. The **Aa** button in the top bar opens the reading settings from any page. Equations that are
wider than the column are broken into lines at their wide gaps, then set slightly smaller, and only
scroll sideways if neither is enough.

## Where things run

| | On your computer (this folder) | The page on claude.ai |
|---|---|---|
| Notes, boards, quizzes, drills, cards | yes | yes |
| Plots under the equations, the 3D ones too | yes | yes |
| Python with NumPy | yes, with the launcher | yes |
| Lecture video inside the page | yes, with the launcher | no: that page may not embed other sites, so it links to YouTube |
| Slides inside the page | yes: live from the course site, or from `materials/` without the internet | yes, once you add your copies on the Shelf |
| Progress | saved in the browser | saved with your Claude account, across devices |
| The tutor (ask a question about a chapter) | no | yes |

## Your progress

Progress is saved in the browser you use. Comfort has "Show a backup as text" and "Bring a backup in", which
move it between browsers, or between this folder and the page on claude.ai. Bringing a backup in merges it
with what is there, so nothing is lost.

## What is in this folder

| Path | Contents |
|---|---|
| `index.html`, `css/`, `js/`, `data/`, `vendor/` | The site |
| `py/` | Python 3.14 and NumPy for the browser (Pyodide), about 30 MB, loaded on the first Run |
| `serve.py`, `start.command`, `start.bat`, `start.sh` | The launcher |
| `get-materials.py`, `materials/` | The download script and the folder for your own files |
| `labs/starter/`, `labs/solutions/` | The thirteen labs as plain `.py` files, for your own editor |
| `notes/` | The notes of all twenty chapters as Markdown |
| `screenshots/` | Pictures of the site |
| `source/` | Everything the site is built from |

To rebuild after editing the notes or the code: `cd source && npm install && npm run build`. That needs
Node 20 or newer, and Python 3 with NumPy for checking the labs.

## Sources, and what is not included

The notes, boards, quizzes, labs and drawings were written for this site. They follow the public lectures
and slides of STAT 940 and the course textbook, and they link to both throughout.

Not included, and never copied into the site: the textbook's text or PDF, the professor's slide files, and
the students' wiki text. The site links to all of them, and shows your own copies once you add them.

The page engine (points, boards, code cells, the companion) is carried over from the Machine Learning for
Science field guide and extended; the companion is redrawn here as Matcha. Fonts: Fraunces and Atkinson Hyperlegible Next (SIL Open Font License). Math is
drawn by KaTeX, PDFs by PDF.js, and Python runs on Pyodide (all open source).

Course facts were last checked on 18 December 2026.
