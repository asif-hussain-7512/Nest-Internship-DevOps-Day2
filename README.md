# Digital Detective: Crime Case Solver

A 3-page web application for managing a criminal investigation, built with plain HTML, CSS and JavaScript. No frameworks, no build step, no server.

Each page is powered by a data structure written from scratch in `script.js`.

## Pages

| Page | File | Data structure | What it does |
|------|------|----------------|--------------|
| Case board | `index.html` | Linked list, queue | Record clues in the order they are found, then send them to the lab and process them first-in, first-out |
| Suspect network | `network.html` | Graph | Map suspects, witnesses and locations, then trace connections with BFS (nearest first) or DFS (follow one trail) |
| Investigation log | `log.html` | Stack | Keeps every action in a history; undo steps back through it, latest first |

## Features

- Add and remove clues (singly linked list)
- Lab evidence queue with a "Process next in line" button
- Interactive SVG graph with animated BFS and DFS traversal
- Undo for every change (stack of snapshots)
- Case summary with totals for clues, queue, people and links
- One-click sample case to try everything quickly
- Data saved in the browser with `localStorage`, shared across all three pages
- Responsive layout with visible keyboard focus

## Project structure

```
digital-detective-app/
├── index.html     Case board
├── network.html   Suspect network
├── log.html       Investigation log
├── style.css      Shared styles
├── script.js      Data structures and page logic
└── README.md
```

## Run locally

1. Download or clone the repository.
2. Open `index.html` in any modern browser.
3. Go to **Investigation log** and click **Load sample case** to see a demo.

```bash
git clone https://github.com/YOUR-USERNAME/digital-detective-crime-case-solver.git
cd digital-detective-crime-case-solver
```

## How it works

| Class | Used for | Key operations |
|-------|----------|----------------|
| `ClueList` | Clues in discovery order | `add`, `remove`, `toArray` |
| `Queue` | Evidence waiting for the lab | `enqueue`, `dequeue` |
| `Stack` | Action history and DFS | `push`, `pop` |
| `Graph` | Suspect and location links | `bfs`, `dfs` |

Every change goes through a single `commit()` function, which pushes the previous state onto the history stack before applying the change. Undo pops that stack and restores the snapshot.

## Deploy with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Choose the `main` branch and the `/ (root)` folder, then save.
3. The site goes live at `https://YOUR-USERNAME.github.io/digital-detective-crime-case-solver/`.

## Tech stack

- HTML5
- CSS3 (custom properties, grid, flexbox)
- JavaScript (ES6 classes, no libraries)

## Author

Asif Hussain, B.Tech Computer Science and Engineering, AJCE

## License

Made for academic purposes. Free to use and learn from.
