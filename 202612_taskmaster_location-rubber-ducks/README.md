# Taskmaster: Rubber Ducks (Puzzled Pint)

Interactive web app for the Puzzled Pint Taskmaster location puzzle (`https://puzzledpint.org/wp-content/uploads/2025/12/Taskmaster_Location.pdf`).

## Features

- Interactive 15-bird grid with orthogonal wire links and inline rubber duck icons.
- Hover or focus any box to highlight its full connected wire component.
- Auto-sync linked boxes along lines (toggleable), plus one-click copy of pre-filled givens along wires.
- Live 15-duck hidden message strip, Taskmaster stopwatch, non-spoiler progress check, and confirmation-gated **Reset Puzzle** and **Reveal Answer** buttons.
- Automatic system dark mode with a manual Light/Dark theme toggle.

## Running Locally

Start any static HTTP server from this directory:

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Then open `http://127.0.0.1:4173` in your browser.

To run the puzzle data and wire-graph integrity verification:

```bash
node tests/verify-puzzle.mjs
```

## Attribution

Puzzle © 2026 CC BY-NC-SA Intl. 4.0 · Zoey Foley (Denver, CO, USA).
