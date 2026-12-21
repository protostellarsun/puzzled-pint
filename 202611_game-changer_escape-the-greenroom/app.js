(function initEscapeTheGreenroom() {
  'use strict';

  var GRID_SIZE = 15;
  var TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
  var TOTAL_REQUIRED_WALLS = 117;
  var THEME_STORAGE_KEY = 'puzzled-pint-theme';
  var STATE_STORAGE_KEY = 'pp-escape-the-greenroom-state-v1';
  var MAX_HISTORY = 120;

  var CELL_EMPTY = 0;
  var CELL_SHADED = 1;
  var CELL_OPEN = 2;

  var VALID_TOOLS = { shade: true, open: true, route: true, pin: true, pan: true };
  var ZOOM_STORAGE_KEY = 'pp-greenroom-zoom';
  var LANDSCAPE_TIP_KEY = 'pp-greenroom-landscape-tip-dismissed';

  // Official PDF clues extracted from GameChanger_MainSet4.pdf.
  var ROW_CLUES = [
    [4, 4, 1],
    [1, 1, 1, 1],
    [4, 1, 2, 1, 2],
    [1, 1, 1, 1],
    [1, 2, 2, 1, 1, 1],
    [1, 9, 1, 1],
    [1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 1],
    [1, 5, 1, 3],
    [1, 1, 1, 1, 2],
    [2, 1, 6, 1],
    [2, 1, 2, 3],
    [6, 2, 1, 1, 1],
    [1, 1, 1],
    [3, 8],
  ];

  var COL_CLUES = [
    [14],
    [1, 3, 1],
    [1, 1, 5, 1, 1],
    [1, 1, 2, 5],
    [1, 1, 2, 2],
    [4, 1, 1, 1, 1],
    [1, 2, 1, 1],
    [3, 2, 3, 1],
    [1, 1, 2, 6, 1],
    [1, 1, 1, 1],
    [1, 5, 3, 3],
    [1, 1],
    [6, 5, 1],
    [1, 1, 1, 1],
    [1, 4, 2],
  ];

  // Exact 15x15 printed grid letters from the PDF ('.' denotes a blank square).
  var LETTER_ROWS = [
    'I.S.T.T.A.R.NHT',
    'W.D.F.SIW..FT.S',
    '...HETR..IH..E.',
    'FTT....TV..G..E',
    '.MI.IN..ROSY.HT',
    'S..Q..U....SAT.',
    '.SR.F.RF.L.L..E',
    'T..SHT.LEE.A.H.',
    '..N...T...A.K.N',
    'EAU..PD.EA.R.VP',
    '...EE.R..Y...M.',
    'T.E.Y.A.H..N.I.',
    '.R.D.S.Q.EUNAAR',
    'ELE.GW.D..O.DM.',
    'O.DFP.L.UC.K..S',
  ];

  // Verified answer and intermediate stage fills — only applied after explicit modal confirmation.
  var VERIFIED_REVEAL = {
    answer: 'TWO STAR MEAL',
    wallRows: [
      '..####.####...#',
      '#....#.#....#..',
      '####.#.##.#.##.',
      '#....#....#.#..',
      '#.##...##.#.#.#',
      '#.#########.#.#',
      '#.#.......#.#.#',
      '#.#.#.#.#.....#',
      '#.#####.#.###..',
      '#..#....#.#.##.',
      '##.#.######.#..',
      '##.#...##...###',
      '######.##.#.#.#',
      '#...#.....#....',
      '###...########.',
    ],
    route: [
      [0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [4, 5], [4, 6],
      [3, 6], [3, 7], [3, 8], [3, 9], [2, 9], [1, 9], [1, 10], [1, 11], [2, 11], [3, 11], [4, 11],
      [5, 11], [6, 11], [7, 11], [7, 10], [7, 9], [6, 9], [6, 8], [6, 7], [7, 7], [8, 7], [9, 7],
      [9, 6], [9, 5], [9, 4], [10, 4], [11, 4], [11, 5], [11, 6], [12, 6], [13, 6], [13, 7], [13, 8],
      [13, 9], [12, 9], [11, 9], [11, 10], [11, 11], [12, 11], [13, 11], [13, 12], [13, 13], [13, 14], [14, 14],
    ],
    deadEndPins: [6, 23, 69, 108, 110, 144, 146, 163, 167, 193, 196],
    steps: [
      'Solve the 15×15 nonogram (117 shaded walls, 108 open corridors). Reading the 55 letters in the shaded squares row-major spells: START WITH THE FIRST SQUARE THEN TAKE EVERY THIRD SQUARE GOOD LUCK.',
      'Trace the unique shortest escape route from entry R1C1 "I" to exit R15C15 "S" (55 squares, 54 steps). Taking every third square starting with the first (route squares 1, 4, 7, …, 55) spells: IDENTIFY ALL DEAD ENDS.',
      'List the 11 dead-end corridor cells (degree 1, excluding entry R1C1 and exit R15C15; R = row 1–15, C = col 1–15) in reading order — R1C7 (T), R2C9 (W), R5C10 (O), R8C4 (S), R8C6 (T), R10C10 (A), R10C12 (R), R11C14 (M), R12C3 (E), R13C14 (A), R14C2 (L) — to spell: TWO STAR MEAL.',
    ],
  };

  var REVEAL_STAGES = [
    { key: 'all', label: 'All Stages' },
    { key: 'grid', label: '1. Grid & Dark Clue' },
    { key: 'route', label: '2. Shortest Route' },
    { key: 'deadends', label: '3. Dead Ends' },
  ];

  function cellIndex(row, col) {
    return row * GRID_SIZE + col;
  }

  function letterAt(row, col) {
    var character = LETTER_ROWS[row].charAt(col);
    return character === '.' ? '' : character;
  }

  function createEmptyCells() {
    var list = new Array(TOTAL_CELLS);
    for (var idx = 0; idx < TOTAL_CELLS; idx += 1) {
      list[idx] = CELL_EMPTY;
    }
    return list;
  }

  function createDefaultState() {
    return {
      cells: createEmptyCells(),
      route: [],
      pins: [],
      rowRulers: [],
      colRulers: [],
      wallStyle: 'shade',
      showStepNumbers: false,
      lookInDark: false,
      activeTool: 'shade',
      scratchpad: '',
    };
  }

  function cloneSnapshot(source) {
    return {
      cells: source.cells.slice(),
      route: source.route.map(function copyCoord(pair) {
        return [pair[0], pair[1]];
      }),
      pins: source.pins.slice(),
      rowRulers: source.rowRulers.slice(),
      colRulers: source.colRulers.slice(),
    };
  }

  function snapshotsEqual(first, second) {
    if (first.cells.length !== second.cells.length) return false;
    for (var idx = 0; idx < first.cells.length; idx += 1) {
      if (first.cells[idx] !== second.cells[idx]) return false;
    }
    if (first.route.length !== second.route.length) return false;
    for (var stepIdx = 0; stepIdx < first.route.length; stepIdx += 1) {
      if (
        first.route[stepIdx][0] !== second.route[stepIdx][0] ||
        first.route[stepIdx][1] !== second.route[stepIdx][1]
      ) {
        return false;
      }
    }
    if (first.pins.length !== second.pins.length) return false;
    for (var pinIdx = 0; pinIdx < first.pins.length; pinIdx += 1) {
      if (first.pins[pinIdx] !== second.pins[pinIdx]) return false;
    }
    if (first.rowRulers.length !== second.rowRulers.length) return false;
    for (var rowIdx = 0; rowIdx < first.rowRulers.length; rowIdx += 1) {
      if (first.rowRulers[rowIdx] !== second.rowRulers[rowIdx]) return false;
    }
    if (first.colRulers.length !== second.colRulers.length) return false;
    for (var colIdx = 0; colIdx < first.colRulers.length; colIdx += 1) {
      if (first.colRulers[colIdx] !== second.colRulers[colIdx]) return false;
    }
    return true;
  }

  function normalizeNumberList(rawList, maxExclusive) {
    if (!Array.isArray(rawList)) return [];
    var seen = {};
    var result = [];
    for (var idx = 0; idx < rawList.length; idx += 1) {
      var val = rawList[idx];
      if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < maxExclusive && !seen[val]) {
        seen[val] = true;
        result.push(val);
      }
    }
    result.sort(function ascending(leftVal, rightVal) {
      return leftVal - rightVal;
    });
    return result;
  }

  function loadPersistedState() {
    var base = createDefaultState();
    try {
      var raw = window.localStorage.getItem(STATE_STORAGE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;

      if (typeof parsed.cells === 'string' && parsed.cells.length === TOTAL_CELLS) {
        var restoredCells = createEmptyCells();
        var validCells = true;
        for (var idx = 0; idx < TOTAL_CELLS; idx += 1) {
          var code = parsed.cells.charAt(idx);
          if (code === '0') restoredCells[idx] = CELL_EMPTY;
          else if (code === '1') restoredCells[idx] = CELL_SHADED;
          else if (code === '2') restoredCells[idx] = CELL_OPEN;
          else {
            validCells = false;
            break;
          }
        }
        if (validCells) {
          base.cells = restoredCells;
        }
      } else if (Array.isArray(parsed.cells) && parsed.cells.length === TOTAL_CELLS) {
        var arrayCells = createEmptyCells();
        var arrayOk = true;
        for (var arrIdx = 0; arrIdx < TOTAL_CELLS; arrIdx += 1) {
          var entry = parsed.cells[arrIdx];
          if (entry === CELL_EMPTY || entry === CELL_SHADED || entry === CELL_OPEN) {
            arrayCells[arrIdx] = entry;
          } else {
            arrayOk = false;
            break;
          }
        }
        if (arrayOk) {
          base.cells = arrayCells;
        }
      }

      if (Array.isArray(parsed.route)) {
        var cleanedRoute = [];
        for (var routeIdx = 0; routeIdx < parsed.route.length; routeIdx += 1) {
          var pair = parsed.route[routeIdx];
          if (
            Array.isArray(pair) &&
            pair.length === 2 &&
            Number.isInteger(pair[0]) &&
            Number.isInteger(pair[1]) &&
            pair[0] >= 0 &&
            pair[0] < GRID_SIZE &&
            pair[1] >= 0 &&
            pair[1] < GRID_SIZE
          ) {
            cleanedRoute.push([pair[0], pair[1]]);
          }
        }
        base.route = cleanedRoute;
      }

      base.pins = normalizeNumberList(parsed.pins, TOTAL_CELLS);
      base.rowRulers = normalizeNumberList(parsed.rowRulers, GRID_SIZE);
      base.colRulers = normalizeNumberList(parsed.colRulers, GRID_SIZE);

      if (parsed.wallStyle === 'shade' || parsed.wallStyle === 'circle') {
        base.wallStyle = parsed.wallStyle;
      }
      if (typeof parsed.showStepNumbers === 'boolean') {
        base.showStepNumbers = parsed.showStepNumbers;
      }
      if (typeof parsed.lookInDark === 'boolean') {
        base.lookInDark = parsed.lookInDark;
      }
      if (typeof parsed.activeTool === 'string' && VALID_TOOLS[parsed.activeTool]) {
        base.activeTool = parsed.activeTool;
      }
      if (typeof parsed.scratchpad === 'string') {
        base.scratchpad = parsed.scratchpad;
      }
    } catch (parseError) {
      return createDefaultState();
    }
    return base;
  }

  function saveState() {
    try {
      var payload = {
        cells: state.cells.join(''),
        route: state.route,
        pins: state.pins,
        rowRulers: state.rowRulers,
        colRulers: state.colRulers,
        wallStyle: state.wallStyle,
        showStepNumbers: state.showStepNumbers,
        lookInDark: state.lookInDark,
        activeTool: state.activeTool,
        scratchpad: state.scratchpad,
      };
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch (storageError) {
      // Ignore quota or restricted storage errors.
    }
  }

  // Exact nonogram line solver DP: returns true if EMPTY cells can be filled to match clue.
  function canLineMatchClue(lineStates, clue) {
    var length = lineStates.length;
    var clueCount = clue.length;
    var memo = {};

    function solve(pos, runIdx) {
      if (runIdx === clueCount) {
        for (var rem = pos; rem < length; rem += 1) {
          if (lineStates[rem] === CELL_SHADED) return false;
        }
        return true;
      }
      if (pos >= length) return false;

      var key = pos * (clueCount + 1) + runIdx;
      if (memo[key] !== undefined) return memo[key];

      var runLen = clue[runIdx];
      var canMatch = false;

      // Option 1: place an open cell at pos (allowed unless pos is shaded).
      if (lineStates[pos] !== CELL_SHADED) {
        if (solve(pos + 1, runIdx)) {
          canMatch = true;
        }
      }

      // Option 2: start clue[runIdx] at pos if it fits and has no open cells inside.
      if (!canMatch && pos + runLen <= length) {
        var blockOk = true;
        for (var offset = 0; offset < runLen; offset += 1) {
          if (lineStates[pos + offset] === CELL_OPEN) {
            blockOk = false;
            break;
          }
        }
        if (blockOk) {
          var afterPos = pos + runLen;
          if (afterPos === length) {
            canMatch = runIdx + 1 === clueCount;
          } else if (lineStates[afterPos] !== CELL_SHADED) {
            canMatch = solve(afterPos + 1, runIdx + 1);
          }
        }
      }

      memo[key] = canMatch;
      return canMatch;
    }

    return solve(0, 0);
  }

  function extractShadedRuns(lineStates) {
    var runs = [];
    var currentLen = 0;
    for (var idx = 0; idx < lineStates.length; idx += 1) {
      if (lineStates[idx] === CELL_SHADED) {
        currentLen += 1;
      } else if (currentLen > 0) {
        runs.push(currentLen);
        currentLen = 0;
      }
    }
    if (currentLen > 0) {
      runs.push(currentLen);
    }
    return runs;
  }

  function runsEqual(actualRuns, targetClue) {
    if (actualRuns.length !== targetClue.length) return false;
    for (var idx = 0; idx < actualRuns.length; idx += 1) {
      if (actualRuns[idx] !== targetClue[idx]) return false;
    }
    return true;
  }

  function evaluateLine(lineStates, clue) {
    var actualRuns = extractShadedRuns(lineStates);
    if (runsEqual(actualRuns, clue)) {
      return 'satisfied';
    }
    if (!canLineMatchClue(lineStates, clue)) {
      return 'error';
    }
    return 'pending';
  }

  // DOM references
  var themeToggleBtn = document.getElementById('theme-toggle-btn');
  var puzzleFrame = document.getElementById('puzzle-frame');
  var gridShell = document.getElementById('grid-shell');
  var routeSvg = document.getElementById('route-svg');
  var undoBtn = document.getElementById('undo-btn');
  var redoBtn = document.getElementById('redo-btn');
  var resetBtn = document.getElementById('reset-btn');
  var showAnswerBtn = document.getElementById('show-answer-btn');
  var lookDarkToggle = document.getElementById('look-dark-toggle');
  var circleStyleToggle = document.getElementById('circle-style-toggle');
  var stepNumbersToggle = document.getElementById('step-numbers-toggle');
  var shadedChip = document.getElementById('shaded-chip');
  var linesChip = document.getElementById('lines-chip');
  var errorChip = document.getElementById('error-chip');
  var statusBanner = document.getElementById('status-banner');
  var darkStripPanel = document.getElementById('dark-strip-panel');
  var darkStripCount = document.getElementById('dark-strip-count');
  var darkStripText = document.getElementById('dark-strip-text');
  var routeStripPanel = document.getElementById('route-strip-panel');
  var routeStripCount = document.getElementById('route-strip-count');
  var routeWarningChip = document.getElementById('route-warning-chip');
  var routeStripText = document.getElementById('route-strip-text');
  var routeUndoBtn = document.getElementById('route-undo-btn');
  var routeClearBtn = document.getElementById('route-clear-btn');
  var pinStripPanel = document.getElementById('pin-strip-panel');
  var pinStripCount = document.getElementById('pin-strip-count');
  var pinStripText = document.getElementById('pin-strip-text');
  var pinClearBtn = document.getElementById('pin-clear-btn');
  var scratchpadTextarea = document.getElementById('scratchpad-textarea');
  var revealedSection = document.getElementById('revealed-answer-section');
  var answerModal = document.getElementById('answer-modal');
  var answerCancelBtn = document.getElementById('answer-cancel-btn');
  var answerConfirmBtn = document.getElementById('answer-confirm-btn');
  var toolButtons = Array.prototype.slice.call(document.querySelectorAll('.tool-btn'));
  var zoomButtons = Array.prototype.slice.call(document.querySelectorAll('.zoom-btn'));
  var landscapeTip = document.getElementById('landscape-tip');
  var landscapeTipDismiss = document.getElementById('landscape-tip-dismiss');

  // Runtime state
  var state = loadPersistedState();
  var undoStack = [];
  var redoStack = [];
  var cellElements = new Array(TOTAL_CELLS);
  var rowClueElements = new Array(GRID_SIZE);
  var colClueElements = new Array(GRID_SIZE);
  var focusedCell = { row: 0, col: 0 };
  var hoveredCell = null;
  var answerRevealed = false;
  var preRevealSnapshot = null;
  var revealedBoardUntouched = false;
  var activeRevealStage = 'all';
  var lastModalOpener = null;

  // Pointer drag session state
  var dragSession = null;

  // Theme management (shared key across all Puzzled Pint apps)
  function readPreferredTheme() {
    try {
      var savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        return savedTheme;
      }
    } catch (storageError) {
      // Ignore storage restrictions.
    }
    var prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function applyTheme(theme, persistChoice) {
    document.documentElement.dataset.theme = theme;
    if (persistChoice) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch (storageError) {
        // Ignore storage restrictions.
      }
    }
    if (themeToggleBtn) {
      var isDark = theme === 'dark';
      themeToggleBtn.classList.toggle('is-dark', isDark);
      themeToggleBtn.setAttribute('aria-checked', isDark ? 'true' : 'false');
      themeToggleBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    }
  }

  function syncThemeFromStorage() {
    applyTheme(readPreferredTheme(), false);
  }

  syncThemeFromStorage();

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function handleThemeClick() {
      var currentTheme =
        document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
    });
  }

  window.addEventListener('pageshow', syncThemeFromStorage);
  window.addEventListener('storage', function handleStorageSync(event) {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      syncThemeFromStorage();
    }
  });

  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function handleSystemTheme(event) {
      var savedTheme = null;
      try {
        savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      } catch (storageError) {
        savedTheme = null;
      }
      if (savedTheme !== 'dark' && savedTheme !== 'light') {
        applyTheme(event.matches ? 'dark' : 'light', false);
      }
    });
  }

  // History helpers
  function cloneFullRevealSnapshot(source) {
    var snap = cloneSnapshot(source);
    snap.lookInDark = source.lookInDark;
    snap.showStepNumbers = source.showStepNumbers;
    snap.activeTool = source.activeTool;
    return snap;
  }

  function hasViewOptions(snapshot) {
    return (
      typeof snapshot.lookInDark === 'boolean' ||
      typeof snapshot.showStepNumbers === 'boolean' ||
      typeof snapshot.activeTool === 'string'
    );
  }

  function copyViewOptions(targetSnapshot, sourceState) {
    targetSnapshot.lookInDark = sourceState.lookInDark;
    targetSnapshot.showStepNumbers = sourceState.showStepNumbers;
    targetSnapshot.activeTool = sourceState.activeTool;
  }

  function viewOptionsEqual(first, second) {
    return (
      first.lookInDark === second.lookInDark &&
      first.showStepNumbers === second.showStepNumbers &&
      first.activeTool === second.activeTool
    );
  }

  function pushUndoSnapshot(beforeSnapshot) {
    var currentSnapshot = cloneSnapshot(state);
    if (snapshotsEqual(beforeSnapshot, currentSnapshot)) {
      return;
    }
    revealedBoardUntouched = false;
    undoStack.push(beforeSnapshot);
    if (undoStack.length > MAX_HISTORY) {
      undoStack.shift();
    }
    redoStack = [];
    updateHistoryButtons();
  }

  function applySnapshot(snapshot) {
    state.cells = snapshot.cells.slice();
    state.route = snapshot.route.map(function copyCoord(pair) {
      return [pair[0], pair[1]];
    });
    state.pins = snapshot.pins.slice();
    state.rowRulers = snapshot.rowRulers.slice();
    state.colRulers = snapshot.colRulers.slice();
    if (typeof snapshot.scratchpad === 'string') {
      state.scratchpad = snapshot.scratchpad;
      scratchpadTextarea.value = snapshot.scratchpad;
    }
    if (typeof snapshot.lookInDark === 'boolean') {
      state.lookInDark = snapshot.lookInDark;
    }
    if (typeof snapshot.showStepNumbers === 'boolean') {
      state.showStepNumbers = snapshot.showStepNumbers;
    }
    if (typeof snapshot.activeTool === 'string' && VALID_TOOLS[snapshot.activeTool]) {
      state.activeTool = snapshot.activeTool;
    }
    saveState();
    renderAll();
  }

  function executeUndo() {
    if (undoStack.length === 0) return;
    revealedBoardUntouched = false;
    var previous = undoStack.pop();
    var redoSnap = cloneSnapshot(state);
    if (typeof previous.scratchpad === 'string') {
      redoSnap.scratchpad = state.scratchpad;
    }
    if (hasViewOptions(previous)) {
      copyViewOptions(redoSnap, state);
    }
    redoStack.push(redoSnap);
    applySnapshot(previous);
    showStatus('Undid last action.');
  }

  function executeRedo() {
    if (redoStack.length === 0) return;
    revealedBoardUntouched = false;
    var next = redoStack.pop();
    var undoSnap = cloneSnapshot(state);
    if (typeof next.scratchpad === 'string') {
      undoSnap.scratchpad = state.scratchpad;
    }
    if (hasViewOptions(next)) {
      copyViewOptions(undoSnap, state);
    }
    undoStack.push(undoSnap);
    applySnapshot(next);
    showStatus('Redid action.');
  }

  function updateHistoryButtons() {
    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
  }

  var statusTimer = null;
  function showStatus(message) {
    if (!message) {
      statusBanner.hidden = true;
      statusBanner.textContent = '';
      return;
    }
    statusBanner.textContent = message;
    statusBanner.hidden = false;
    if (statusTimer) {
      window.clearTimeout(statusTimer);
    }
    statusTimer = window.setTimeout(function hideBanner() {
      statusBanner.hidden = true;
    }, 3600);
  }

  // Build static 16x16 grid DOM once
  function buildGridDOM() {
    gridShell.innerHTML = '';

    var corner = document.createElement('div');
    corner.className = 'corner-spacer';
    gridShell.appendChild(corner);

    for (var colIdx = 0; colIdx < GRID_SIZE; colIdx += 1) {
      var colBtn = document.createElement('button');
      colBtn.type = 'button';
      colBtn.className = 'clue-btn col-clue-btn';
      colBtn.style.gridColumn = String(colIdx + 2);
      colBtn.style.gridRow = '1';
      colBtn.dataset.col = String(colIdx);
      colBtn.setAttribute('aria-pressed', 'false');
      colBtn.setAttribute('aria-label', 'Column ' + (colIdx + 1) + ' clues: ' + COL_CLUES[colIdx].join(' ') + '. Click to pin guide.');
      for (var cluePos = 0; cluePos < COL_CLUES[colIdx].length; cluePos += 1) {
        var numSpan = document.createElement('span');
        numSpan.className = 'clue-num';
        numSpan.textContent = String(COL_CLUES[colIdx][cluePos]);
        colBtn.appendChild(numSpan);
      }
      var colCheck = document.createElement('span');
      colCheck.className = 'clue-check';
      colCheck.setAttribute('aria-hidden', 'true');
      colCheck.hidden = true;
      colCheck.textContent = '✓';
      colBtn.appendChild(colCheck);

      colBtn.addEventListener('click', createColClueClickHandler(colIdx));
      colClueElements[colIdx] = colBtn;
      gridShell.appendChild(colBtn);
    }

    for (var rowIdx = 0; rowIdx < GRID_SIZE; rowIdx += 1) {
      var rowBtn = document.createElement('button');
      rowBtn.type = 'button';
      rowBtn.className = 'clue-btn row-clue-btn';
      rowBtn.style.gridColumn = '1';
      rowBtn.style.gridRow = String(rowIdx + 2);
      rowBtn.dataset.row = String(rowIdx);
      rowBtn.setAttribute('aria-pressed', 'false');
      rowBtn.setAttribute('aria-label', 'Row ' + (rowIdx + 1) + ' clues: ' + ROW_CLUES[rowIdx].join(' ') + '. Click to pin guide.');

      var rowCheck = document.createElement('span');
      rowCheck.className = 'clue-check';
      rowCheck.setAttribute('aria-hidden', 'true');
      rowCheck.hidden = true;
      rowCheck.textContent = '✓';
      rowBtn.appendChild(rowCheck);

      for (var rowCluePos = 0; rowCluePos < ROW_CLUES[rowIdx].length; rowCluePos += 1) {
        var rowNumSpan = document.createElement('span');
        rowNumSpan.className = 'clue-num';
        rowNumSpan.textContent = String(ROW_CLUES[rowIdx][rowCluePos]);
        rowBtn.appendChild(rowNumSpan);
      }

      rowBtn.addEventListener('click', createRowClueClickHandler(rowIdx));
      rowClueElements[rowIdx] = rowBtn;
      gridShell.appendChild(rowBtn);

      for (var gridCol = 0; gridCol < GRID_SIZE; gridCol += 1) {
        var cellBtn = document.createElement('button');
        cellBtn.type = 'button';
        cellBtn.className = 'grid-cell';
        cellBtn.setAttribute('role', 'gridcell');
        cellBtn.dataset.row = String(rowIdx);
        cellBtn.dataset.col = String(gridCol);
        cellBtn.style.gridColumn = String(gridCol + 2);
        cellBtn.style.gridRow = String(rowIdx + 2);

        if (rowIdx === 0) cellBtn.classList.add('edge-top');
        if (gridCol === 0) cellBtn.classList.add('edge-left');
        if ((gridCol + 1) % 5 === 0) cellBtn.classList.add('major-right');
        if ((rowIdx + 1) % 5 === 0) cellBtn.classList.add('major-bottom');
        if ((rowIdx === 0 && gridCol === 0) || (rowIdx === GRID_SIZE - 1 && gridCol === GRID_SIZE - 1)) {
          cellBtn.classList.add('is-entry-exit');
        }

        var letter = letterAt(rowIdx, gridCol);
        if (letter) {
          cellBtn.classList.add('has-letter');
          var letterEl = document.createElement('span');
          letterEl.className = 'cell-letter';
          letterEl.textContent = letter;
          cellBtn.appendChild(letterEl);
        }

        var dotEl = document.createElement('span');
        dotEl.className = 'open-dot-mark';
        dotEl.setAttribute('aria-hidden', 'true');
        cellBtn.appendChild(dotEl);

        var pinCorner = document.createElement('span');
        pinCorner.className = 'pin-corner';
        pinCorner.setAttribute('aria-hidden', 'true');
        pinCorner.hidden = true;
        cellBtn.appendChild(pinCorner);

        var badgeEl = document.createElement('span');
        badgeEl.className = 'route-step-badge';
        badgeEl.setAttribute('aria-hidden', 'true');
        badgeEl.hidden = true;
        cellBtn.appendChild(badgeEl);

        cellBtn.tabIndex = rowIdx === 0 && gridCol === 0 ? 0 : -1;
        attachCellListeners(cellBtn, rowIdx, gridCol);
        cellElements[cellIndex(rowIdx, gridCol)] = cellBtn;
        gridShell.appendChild(cellBtn);
      }
    }
  }

  function createRowClueClickHandler(row) {
    return function handleRowClueClick() {
      var before = cloneSnapshot(state);
      var pos = state.rowRulers.indexOf(row);
      if (pos >= 0) state.rowRulers.splice(pos, 1);
      else {
        state.rowRulers.push(row);
        state.rowRulers.sort(function ascending(leftVal, rightVal) {
          return leftVal - rightVal;
        });
      }
      pushUndoSnapshot(before);
      saveState();
      renderAll();
    };
  }

  function createColClueClickHandler(col) {
    return function handleColClueClick() {
      var before = cloneSnapshot(state);
      var pos = state.colRulers.indexOf(col);
      if (pos >= 0) state.colRulers.splice(pos, 1);
      else {
        state.colRulers.push(col);
        state.colRulers.sort(function ascending(leftVal, rightVal) {
          return leftVal - rightVal;
        });
      }
      pushUndoSnapshot(before);
      saveState();
      renderAll();
    };
  }

  function findRouteIndex(row, col) {
    for (var stepIdx = 0; stepIdx < state.route.length; stepIdx += 1) {
      if (state.route[stepIdx][0] === row && state.route[stepIdx][1] === col) {
        return stepIdx;
      }
    }
    return -1;
  }

  function applyRouteStep(row, col, isDragMove) {
    var length = state.route.length;
    if (length > 0) {
      var last = state.route[length - 1];
      if (last[0] === row && last[1] === col) {
        if (!isDragMove) {
          state.route.pop();
          return true;
        }
        return false;
      }
      if (length >= 2) {
        var prev = state.route[length - 2];
        if (prev[0] === row && prev[1] === col) {
          state.route.pop();
          return true;
        }
      }
    }

    var existingIdx = findRouteIndex(row, col);
    if (existingIdx >= 0) {
      if (!isDragMove) {
        state.route = state.route.slice(0, existingIdx + 1);
        return true;
      }
      return false;
    }

    state.route.push([row, col]);
    return true;
  }

  function setActiveFocus(row, col, moveDomFocus) {
    var prevIdx = cellIndex(focusedCell.row, focusedCell.col);
    if (cellElements[prevIdx]) {
      cellElements[prevIdx].tabIndex = -1;
      cellElements[prevIdx].classList.remove('is-active-focus');
    }
    focusedCell = { row: row, col: col };
    var nextEl = cellElements[cellIndex(row, col)];
    if (nextEl) {
      nextEl.tabIndex = 0;
      nextEl.classList.add('is-active-focus');
      if (moveDomFocus) {
        nextEl.focus({ preventScroll: false });
      }
    }
    updateCrosshairHighlights();
  }

  function finishDragSession() {
    if (!dragSession) return;
    var snapshot = dragSession.before;
    dragSession = null;
    pushUndoSnapshot(snapshot);
    saveState();
    renderAll();
  }

  function attachCellListeners(cellEl, row, col) {
    cellEl.addEventListener('contextmenu', function suppressContextMenu(event) {
      event.preventDefault();
    });

    cellEl.addEventListener('pointerenter', function handlePointerEnter() {
      hoveredCell = { row: row, col: col };
      updateCrosshairHighlights();
      if (!dragSession) return;
      handleDragCell(row, col);
    });

    cellEl.addEventListener('pointerdown', function handlePointerDown(event) {
      if (event.button === 1) return;
      var isRightClick = event.button === 2;
      var isMacCtrlClick = event.button === 0 && event.ctrlKey && !event.metaKey;
      if (state.activeTool === 'pan' && !isRightClick && !isMacCtrlClick) {
        return;
      }
      event.preventDefault();
      setActiveFocus(row, col, true);

      var mode = isRightClick || isMacCtrlClick ? 'open' : state.activeTool;

      var before = cloneSnapshot(state);
      var idx = cellIndex(row, col);
      var targetValue = null;

      if (mode === 'shade') {
        targetValue = state.cells[idx] === CELL_SHADED ? CELL_EMPTY : CELL_SHADED;
        state.cells[idx] = targetValue;
      } else if (mode === 'open') {
        targetValue = state.cells[idx] === CELL_OPEN ? CELL_EMPTY : CELL_OPEN;
        state.cells[idx] = targetValue;
      } else if (mode === 'pin') {
        var pinPos = state.pins.indexOf(idx);
        targetValue = pinPos >= 0 ? 'unpin' : 'pin';
        if (targetValue === 'pin') {
          state.pins.push(idx);
          state.pins.sort(function ascending(leftVal, rightVal) {
            return leftVal - rightVal;
          });
        } else {
          state.pins.splice(pinPos, 1);
        }
      } else if (mode === 'route') {
        targetValue = 'route';
        applyRouteStep(row, col, false);
      }

      dragSession = {
        mode: mode,
        targetValue: targetValue,
        before: before,
        lastKey: idx,
      };
      renderAll();
    });

    cellEl.addEventListener('focus', function handleCellFocus() {
      setActiveFocus(row, col, false);
    });

    cellEl.addEventListener('keydown', function handleCellKeyDown(event) {
      var key = event.key;
      if (key === 'ArrowUp') {
        event.preventDefault();
        setActiveFocus(Math.max(0, row - 1), col, true);
        return;
      }
      if (key === 'ArrowDown') {
        event.preventDefault();
        setActiveFocus(Math.min(GRID_SIZE - 1, row + 1), col, true);
        return;
      }
      if (key === 'ArrowLeft') {
        event.preventDefault();
        setActiveFocus(row, Math.max(0, col - 1), true);
        return;
      }
      if (key === 'ArrowRight') {
        event.preventDefault();
        setActiveFocus(row, Math.min(GRID_SIZE - 1, col + 1), true);
        return;
      }
      if (key === 'Home') {
        event.preventDefault();
        setActiveFocus(row, 0, true);
        return;
      }
      if (key === 'End') {
        event.preventDefault();
        setActiveFocus(row, GRID_SIZE - 1, true);
        return;
      }
      if (key === ' ' || key === 'Enter') {
        event.preventDefault();
        toggleCellWithActiveTool(row, col);
        return;
      }
      if (key === 'x' || key === 'X' || key === '.') {
        event.preventDefault();
        toggleCellOpen(row, col);
        return;
      }
      if (key === 'Backspace' || key === 'Delete') {
        event.preventDefault();
        clearFocusedCell(row, col);
      }
    });
  }

  function handleDragCell(row, col) {
    if (!dragSession) return;
    var idx = cellIndex(row, col);
    if (dragSession.lastKey === idx) return;
    dragSession.lastKey = idx;

    var changed = false;
    if (dragSession.mode === 'shade' || dragSession.mode === 'open') {
      if (state.cells[idx] !== dragSession.targetValue) {
        state.cells[idx] = dragSession.targetValue;
        changed = true;
      }
    } else if (dragSession.mode === 'pin') {
      var pos = state.pins.indexOf(idx);
      if (dragSession.targetValue === 'pin' && pos < 0) {
        state.pins.push(idx);
        state.pins.sort(function ascending(leftVal, rightVal) {
          return leftVal - rightVal;
        });
        changed = true;
      } else if (dragSession.targetValue === 'unpin' && pos >= 0) {
        state.pins.splice(pos, 1);
        changed = true;
      }
    } else if (dragSession.mode === 'route') {
      changed = applyRouteStep(row, col, true);
    }

    if (changed) {
      renderAll();
    }
  }

  // Handle touch/drag across cells smoothly when pointer leaves original element
  gridShell.addEventListener('pointermove', function handleGridPointerMove(event) {
    if (!dragSession) return;
    var target = document.elementFromPoint(event.clientX, event.clientY);
    if (!target) return;
    var cellEl = target.closest ? target.closest('.grid-cell') : null;
    if (!cellEl) return;
    var row = Number(cellEl.dataset.row);
    var col = Number(cellEl.dataset.col);
    if (Number.isInteger(row) && Number.isInteger(col)) {
      hoveredCell = { row: row, col: col };
      updateCrosshairHighlights();
      handleDragCell(row, col);
    }
  });

  gridShell.addEventListener('pointerleave', function handleGridPointerLeave() {
    hoveredCell = null;
    updateCrosshairHighlights();
  });

  gridShell.addEventListener('focusout', function handleGridFocusOut(event) {
    if (!event.relatedTarget || !gridShell.contains(event.relatedTarget)) {
      var activeIdx = cellIndex(focusedCell.row, focusedCell.col);
      if (cellElements[activeIdx]) {
        cellElements[activeIdx].classList.remove('is-active-focus');
      }
      updateCrosshairHighlights();
    }
  });

  window.addEventListener('pointerup', finishDragSession);
  window.addEventListener('pointercancel', finishDragSession);

  function toggleCellWithActiveTool(row, col) {
    var before = cloneSnapshot(state);
    var idx = cellIndex(row, col);

    if (state.activeTool === 'shade') {
      state.cells[idx] = state.cells[idx] === CELL_SHADED ? CELL_EMPTY : CELL_SHADED;
    } else if (state.activeTool === 'open') {
      state.cells[idx] = state.cells[idx] === CELL_OPEN ? CELL_EMPTY : CELL_OPEN;
    } else if (state.activeTool === 'pin') {
      var pinPos = state.pins.indexOf(idx);
      if (pinPos >= 0) state.pins.splice(pinPos, 1);
      else {
        state.pins.push(idx);
        state.pins.sort(function ascending(leftVal, rightVal) {
          return leftVal - rightVal;
        });
      }
    } else if (state.activeTool === 'route') {
      applyRouteStep(row, col, false);
    }

    pushUndoSnapshot(before);
    saveState();
    renderAll();
  }

  function toggleCellOpen(row, col) {
    var before = cloneSnapshot(state);
    var idx = cellIndex(row, col);
    state.cells[idx] = state.cells[idx] === CELL_OPEN ? CELL_EMPTY : CELL_OPEN;
    pushUndoSnapshot(before);
    saveState();
    renderAll();
  }

  function clearFocusedCell(row, col) {
    var before = cloneSnapshot(state);
    var idx = cellIndex(row, col);

    if (state.activeTool === 'route') {
      var routePos = findRouteIndex(row, col);
      if (routePos >= 0) {
        state.route = state.route.slice(0, routePos);
      } else {
        state.cells[idx] = CELL_EMPTY;
      }
    } else if (state.activeTool === 'pin') {
      var pinPos = state.pins.indexOf(idx);
      if (pinPos >= 0) {
        state.pins.splice(pinPos, 1);
      } else {
        state.cells[idx] = CELL_EMPTY;
      }
    } else {
      state.cells[idx] = CELL_EMPTY;
    }

    pushUndoSnapshot(before);
    saveState();
    renderAll();
  }

  function updateCrosshairHighlights() {
    var activeRow = hoveredCell ? hoveredCell.row : focusedCell.row;
    var activeCol = hoveredCell ? hoveredCell.col : focusedCell.col;
    var hasFocusInsideGrid = gridShell.contains(document.activeElement);
    var showCrosshair = Boolean(hoveredCell || hasFocusInsideGrid);

    for (var rowIdx = 0; rowIdx < GRID_SIZE; rowIdx += 1) {
      rowClueElements[rowIdx].classList.toggle('is-crosshair', showCrosshair && rowIdx === activeRow);
    }
    for (var colIdx = 0; colIdx < GRID_SIZE; colIdx += 1) {
      colClueElements[colIdx].classList.toggle('is-crosshair', showCrosshair && colIdx === activeCol);
    }
    for (var idx = 0; idx < TOTAL_CELLS; idx += 1) {
      var cellRow = Math.floor(idx / GRID_SIZE);
      var cellCol = idx % GRID_SIZE;
      cellElements[idx].classList.toggle(
        'is-crosshair',
        showCrosshair && (cellRow === activeRow || cellCol === activeCol)
      );
    }
  }

  function renderRouteOverlay() {
    var frameRect = puzzleFrame.getBoundingClientRect();
    var width = Math.max(1, Math.round(frameRect.width));
    var height = Math.max(1, Math.round(frameRect.height));
    routeSvg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    routeSvg.innerHTML = '';

    if (state.route.length === 0) return;

    var points = [];
    for (var stepIdx = 0; stepIdx < state.route.length; stepIdx += 1) {
      var row = state.route[stepIdx][0];
      var col = state.route[stepIdx][1];
      var cellRect = cellElements[cellIndex(row, col)].getBoundingClientRect();
      var centerX = cellRect.left - frameRect.left + cellRect.width / 2;
      var centerY = cellRect.top - frameRect.top + cellRect.height / 2;
      points.push({ x: centerX, y: centerY });
    }

    var strokeColor = getComputedStyle(document.documentElement)
      .getPropertyValue('--route-stroke')
      .trim() || '#0284c7';

    for (var segIdx = 1; segIdx < points.length; segIdx += 1) {
      var prevCoord = state.route[segIdx - 1];
      var currCoord = state.route[segIdx];
      var manhattan = Math.abs(currCoord[0] - prevCoord[0]) + Math.abs(currCoord[1] - prevCoord[1]);
      var line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', points[segIdx - 1].x.toFixed(1));
      line.setAttribute('y1', points[segIdx - 1].y.toFixed(1));
      line.setAttribute('x2', points[segIdx].x.toFixed(1));
      line.setAttribute('y2', points[segIdx].y.toFixed(1));
      line.setAttribute('stroke', strokeColor);
      line.setAttribute('stroke-width', '3.2');
      line.setAttribute('stroke-linecap', 'round');
      line.setAttribute('stroke-opacity', '0.42');
      if (manhattan !== 1) {
        line.setAttribute('stroke-dasharray', '5 5');
      }
      routeSvg.appendChild(line);
    }

    // Subtle open rings around start/end cells so printed letters stay completely unobstructed
    var firstCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    firstCircle.setAttribute('cx', points[0].x.toFixed(1));
    firstCircle.setAttribute('cy', points[0].y.toFixed(1));
    firstCircle.setAttribute('r', '12');
    firstCircle.setAttribute('fill', 'none');
    firstCircle.setAttribute('stroke', strokeColor);
    firstCircle.setAttribute('stroke-width', '1.8');
    firstCircle.setAttribute('stroke-opacity', '0.68');
    routeSvg.appendChild(firstCircle);

    if (points.length > 1) {
      var lastPt = points[points.length - 1];
      var endCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      endCircle.setAttribute('cx', lastPt.x.toFixed(1));
      endCircle.setAttribute('cy', lastPt.y.toFixed(1));
      endCircle.setAttribute('r', '12.5');
      endCircle.setAttribute('fill', 'none');
      endCircle.setAttribute('stroke', strokeColor);
      endCircle.setAttribute('stroke-width', '1.8');
      endCircle.setAttribute('stroke-dasharray', '3 2');
      endCircle.setAttribute('stroke-opacity', '0.75');
      routeSvg.appendChild(endCircle);
    }
  }

  function renderAll() {
    puzzleFrame.classList.toggle('style-circle', state.wallStyle === 'circle');
    puzzleFrame.classList.toggle('look-in-dark', state.lookInDark);
    puzzleFrame.classList.toggle('show-route-numbers', state.showStepNumbers);
    gridShell.classList.toggle('is-pan-mode', state.activeTool === 'pan');

    lookDarkToggle.checked = state.lookInDark;
    circleStyleToggle.checked = state.wallStyle === 'circle';
    stepNumbersToggle.checked = state.showStepNumbers;

    for (var btnIdx = 0; btnIdx < toolButtons.length; btnIdx += 1) {
      var btn = toolButtons[btnIdx];
      var isSelected = btn.dataset.tool === state.activeTool;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    }

    var pinLookup = {};
    for (var pinIdx = 0; pinIdx < state.pins.length; pinIdx += 1) {
      pinLookup[state.pins[pinIdx]] = true;
    }

    var routeStepLookup = {};
    for (var routeIdx = 0; routeIdx < state.route.length; routeIdx += 1) {
      var rKey = cellIndex(state.route[routeIdx][0], state.route[routeIdx][1]);
      if (routeStepLookup[rKey] === undefined) {
        routeStepLookup[rKey] = routeIdx + 1;
      }
    }

    var rowRulerLookup = {};
    for (var rr = 0; rr < state.rowRulers.length; rr += 1) {
      rowRulerLookup[state.rowRulers[rr]] = true;
    }
    var colRulerLookup = {};
    for (var cr = 0; cr < state.colRulers.length; cr += 1) {
      colRulerLookup[state.colRulers[cr]] = true;
    }

    var shadedCount = 0;
    var shadedLetters = '';
    for (var idx = 0; idx < TOTAL_CELLS; idx += 1) {
      var cellRow = Math.floor(idx / GRID_SIZE);
      var cellCol = idx % GRID_SIZE;
      var cellEl = cellElements[idx];
      var cellVal = state.cells[idx];
      var isShaded = cellVal === CELL_SHADED;
      var isOpen = cellVal === CELL_OPEN;
      var isPinned = Boolean(pinLookup[idx]);
      var routeStep = routeStepLookup[idx];
      var onRoute = routeStep !== undefined;

      if (isShaded) {
        shadedCount += 1;
        var letter = letterAt(cellRow, cellCol);
        if (letter) shadedLetters += letter;
      }

      cellEl.classList.toggle('is-shaded', isShaded);
      cellEl.classList.toggle('is-open', isOpen);
      cellEl.classList.toggle('is-pinned', isPinned);
      cellEl.classList.toggle('on-route', onRoute);
      cellEl.classList.toggle('is-ruler', Boolean(rowRulerLookup[cellRow] || colRulerLookup[cellCol]));

      var cornerEl = cellEl.querySelector('.pin-corner');
      if (cornerEl) cornerEl.hidden = !isPinned;

      var badgeEl = cellEl.querySelector('.route-step-badge');
      if (badgeEl) {
        if (onRoute && state.showStepNumbers) {
          badgeEl.textContent = String(routeStep);
          badgeEl.hidden = false;
        } else {
          badgeEl.hidden = true;
        }
      }

      var statusText = isShaded ? 'shaded' : isOpen ? 'open dot' : 'blank';
      var letterText = letterAt(cellRow, cellCol) || 'empty';
      var extras = [];
      if (onRoute) extras.push('route square ' + routeStep);
      if (isPinned) extras.push('pinned');
      var extraLabel = extras.length > 0 ? ', ' + extras.join(', ') : '';
      cellEl.setAttribute(
        'aria-label',
        'Row ' + (cellRow + 1) + ' Column ' + (cellCol + 1) + ', ' + letterText + ', ' + statusText + extraLabel
      );
    }

    // Evaluate rows & columns for exact clue satisfaction and violations
    var satisfiedLines = 0;
    var errorLines = 0;
    for (var evalRow = 0; evalRow < GRID_SIZE; evalRow += 1) {
      var rowStates = state.cells.slice(evalRow * GRID_SIZE, (evalRow + 1) * GRID_SIZE);
      var rowStatus = evaluateLine(rowStates, ROW_CLUES[evalRow]);
      if (rowStatus === 'satisfied') satisfiedLines += 1;
      if (rowStatus === 'error') errorLines += 1;

      var rowEl = rowClueElements[evalRow];
      var isRowRuler = Boolean(rowRulerLookup[evalRow]);
      rowEl.classList.toggle('is-satisfied', rowStatus === 'satisfied');
      rowEl.classList.toggle('is-error', rowStatus === 'error');
      rowEl.classList.toggle('is-ruler', isRowRuler);
      rowEl.setAttribute('aria-pressed', isRowRuler ? 'true' : 'false');
      rowEl.title =
        rowStatus === 'error'
          ? 'Clue mismatch — check shaded runs or open dots in row ' + (evalRow + 1)
          : rowStatus === 'satisfied'
            ? 'Row ' + (evalRow + 1) + ' clue satisfied'
            : 'Click to toggle ruler guide for row ' + (evalRow + 1);
      var rCheck = rowEl.querySelector('.clue-check');
      if (rCheck) rCheck.hidden = rowStatus !== 'satisfied';
    }

    for (var evalCol = 0; evalCol < GRID_SIZE; evalCol += 1) {
      var colStates = new Array(GRID_SIZE);
      for (var walkRow = 0; walkRow < GRID_SIZE; walkRow += 1) {
        colStates[walkRow] = state.cells[cellIndex(walkRow, evalCol)];
      }
      var colStatus = evaluateLine(colStates, COL_CLUES[evalCol]);
      if (colStatus === 'satisfied') satisfiedLines += 1;
      if (colStatus === 'error') errorLines += 1;

      var colEl = colClueElements[evalCol];
      var isColRuler = Boolean(colRulerLookup[evalCol]);
      colEl.classList.toggle('is-satisfied', colStatus === 'satisfied');
      colEl.classList.toggle('is-error', colStatus === 'error');
      colEl.classList.toggle('is-ruler', isColRuler);
      colEl.setAttribute('aria-pressed', isColRuler ? 'true' : 'false');
      colEl.title =
        colStatus === 'error'
          ? 'Clue mismatch — check shaded runs or open dots in column ' + (evalCol + 1)
          : colStatus === 'satisfied'
            ? 'Column ' + (evalCol + 1) + ' clue satisfied'
            : 'Click to toggle ruler guide for column ' + (evalCol + 1);
      var cCheck = colEl.querySelector('.clue-check');
      if (cCheck) cCheck.hidden = colStatus !== 'satisfied';
    }

    shadedChip.textContent = shadedCount + ' / ' + TOTAL_REQUIRED_WALLS + ' walls';
    linesChip.textContent = satisfiedLines + ' / 30 clues';
    if (errorLines > 0) {
      errorChip.textContent = errorLines + (errorLines === 1 ? ' clue error' : ' clue errors');
      errorChip.hidden = false;
    } else {
      errorChip.hidden = true;
    }

    // Look in the Dark strip (spoiler-free reading order of shaded letters)
    darkStripPanel.hidden = !state.lookInDark;
    if (state.lookInDark) {
      darkStripCount.textContent = shadedLetters.length + (shadedLetters.length === 1 ? ' letter' : ' letters');
      if (shadedLetters.length > 0) {
        darkStripText.textContent = shadedLetters;
        darkStripText.classList.remove('is-empty');
      } else {
        darkStripText.textContent = 'Shade squares on the grid to inspect their letters here.';
        darkStripText.classList.add('is-empty');
      }
    }

    // Route strip
    var showRouteStrip = state.activeTool === 'route' || state.route.length > 0;
    routeStripPanel.hidden = !showRouteStrip;
    if (showRouteStrip) {
      var squareCount = state.route.length;
      var stepCount = Math.max(0, squareCount - 1);
      routeStripCount.textContent =
        squareCount + (squareCount === 1 ? ' square' : ' squares') + ' · ' +
        stepCount + (stepCount === 1 ? ' step' : ' steps');

      var routeLetters = '';
      var wallCrossings = 0;
      var nonAdjacentJumps = 0;
      for (var stepIdx = 0; stepIdx < state.route.length; stepIdx += 1) {
        var rCoord = state.route[stepIdx];
        var ch = letterAt(rCoord[0], rCoord[1]);
        if (ch) routeLetters += ch;
        if (state.cells[cellIndex(rCoord[0], rCoord[1])] === CELL_SHADED) {
          wallCrossings += 1;
        }
        if (stepIdx > 0) {
          var prevCoord = state.route[stepIdx - 1];
          var dist = Math.abs(rCoord[0] - prevCoord[0]) + Math.abs(rCoord[1] - prevCoord[1]);
          if (dist !== 1) nonAdjacentJumps += 1;
        }
      }

      if (wallCrossings > 0) {
        routeWarningChip.textContent = 'Crosses ' + wallCrossings + ' shaded ' + (wallCrossings === 1 ? 'wall' : 'walls');
        routeWarningChip.hidden = false;
      } else if (nonAdjacentJumps > 0) {
        routeWarningChip.textContent = nonAdjacentJumps + (nonAdjacentJumps === 1 ? ' jump' : ' jumps');
        routeWarningChip.hidden = false;
      } else {
        routeWarningChip.hidden = true;
      }

      routeUndoBtn.disabled = squareCount === 0;
      routeClearBtn.disabled = squareCount === 0;

      if (routeLetters.length > 0) {
        routeStripText.textContent = routeLetters;
        routeStripText.classList.remove('is-empty');
      } else if (squareCount > 0) {
        routeStripText.textContent = 'No printed letters on the traced squares yet.';
        routeStripText.classList.add('is-empty');
      } else {
        routeStripText.textContent = 'Click or drag cells with Trace Route to map a path.';
        routeStripText.classList.add('is-empty');
      }
    }

    // Pin strip (reading order row-major)
    var showPinStrip = state.activeTool === 'pin' || state.pins.length > 0;
    pinStripPanel.hidden = !showPinStrip;
    if (showPinStrip) {
      var sortedPins = state.pins.slice().sort(function ascending(leftVal, rightVal) {
        return leftVal - rightVal;
      });
      var pinnedLetters = '';
      for (var pIdx = 0; pIdx < sortedPins.length; pIdx += 1) {
        var pRow = Math.floor(sortedPins[pIdx] / GRID_SIZE);
        var pCol = sortedPins[pIdx] % GRID_SIZE;
        var pLetter = letterAt(pRow, pCol);
        if (pLetter) pinnedLetters += pLetter;
      }
      pinStripCount.textContent = sortedPins.length + ' pinned';
      pinClearBtn.disabled = sortedPins.length === 0;
      if (pinnedLetters.length > 0) {
        pinStripText.textContent = pinnedLetters;
        pinStripText.classList.remove('is-empty');
      } else if (sortedPins.length > 0) {
        pinStripText.textContent = 'No printed letters on the pinned squares yet.';
        pinStripText.classList.add('is-empty');
      } else {
        pinStripText.textContent = 'Use Pin Square to highlight notable squares and read them in order.';
        pinStripText.classList.add('is-empty');
      }
    }

    updateHistoryButtons();
    updateCrosshairHighlights();
    renderRouteOverlay();
  }

  // Answer modal (strict confirmation before inserting any solution DOM)
  function openAnswerModal() {
    lastModalOpener = document.activeElement;
    answerModal.hidden = false;
    answerCancelBtn.focus();
  }

  function closeAnswerModal() {
    answerModal.hidden = true;
    if (lastModalOpener && typeof lastModalOpener.focus === 'function') {
      lastModalOpener.focus();
    }
    lastModalOpener = null;
  }

  function buildSolvedCells() {
    var solvedCells = createEmptyCells();
    for (var rowIdx = 0; rowIdx < GRID_SIZE; rowIdx += 1) {
      var wallRow = VERIFIED_REVEAL.wallRows[rowIdx];
      for (var colIdx = 0; colIdx < GRID_SIZE; colIdx += 1) {
        if (wallRow.charAt(colIdx) === '#') {
          solvedCells[cellIndex(rowIdx, colIdx)] = CELL_SHADED;
        }
      }
    }
    return solvedCells;
  }

  function cloneVerifiedRoute() {
    return VERIFIED_REVEAL.route.map(function copyPair(pair) {
      return [pair[0], pair[1]];
    });
  }

  function syncRevealStageButtons() {
    var buttons = revealedSection.querySelectorAll('.stage-btn');
    for (var btnIdx = 0; btnIdx < buttons.length; btnIdx += 1) {
      var button = buttons[btnIdx];
      var isActive = button.dataset.stage === activeRevealStage;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }
  }

  function applyRevealStage(stageKey) {
    activeRevealStage = stageKey;
    state.cells = buildSolvedCells();
    state.rowRulers = [];
    state.colRulers = [];

    if (stageKey === 'grid') {
      state.lookInDark = true;
      state.route = [];
      state.showStepNumbers = false;
      state.pins = [];
    } else if (stageKey === 'route') {
      state.lookInDark = false;
      state.route = cloneVerifiedRoute();
      state.showStepNumbers = true;
      state.pins = [];
    } else if (stageKey === 'deadends') {
      state.lookInDark = false;
      state.route = [];
      state.showStepNumbers = false;
      state.pins = VERIFIED_REVEAL.deadEndPins.slice();
    } else {
      activeRevealStage = 'all';
      state.lookInDark = true;
      state.route = cloneVerifiedRoute();
      state.showStepNumbers = false;
      state.pins = VERIFIED_REVEAL.deadEndPins.slice();
    }

    syncRevealStageButtons();
    saveState();
    renderAll();
  }

  function renderRevealedAnswer(initialStage) {
    answerRevealed = true;
    activeRevealStage = initialStage || 'all';
    revealedSection.innerHTML = '';

    var header = document.createElement('div');
    header.className = 'revealed-header';

    var heading = document.createElement('h2');
    heading.id = 'revealed-heading';
    heading.className = 'section-title';
    heading.textContent = 'Verified Answer & Walkthrough';

    var hideBtn = document.createElement('button');
    hideBtn.id = 'hide-answer-btn';
    hideBtn.type = 'button';
    hideBtn.className = 'btn btn-secondary btn-compact';
    hideBtn.textContent = 'Hide Answer';
    hideBtn.addEventListener('click', hideRevealedAnswer);

    header.appendChild(heading);
    header.appendChild(hideBtn);

    var banner = document.createElement('div');
    banner.className = 'revealed-answer-banner';
    banner.textContent = VERIFIED_REVEAL.answer;

    var stageBar = document.createElement('div');
    stageBar.className = 'revealed-stage-bar';
    stageBar.setAttribute('role', 'group');
    stageBar.setAttribute('aria-label', 'Show solution stage on board');

    var stageLabel = document.createElement('span');
    stageLabel.className = 'revealed-stage-label';
    stageLabel.textContent = 'Board view:';
    stageBar.appendChild(stageLabel);

    for (var stageIdx = 0; stageIdx < REVEAL_STAGES.length; stageIdx += 1) {
      var stageInfo = REVEAL_STAGES[stageIdx];
      var stageBtn = document.createElement('button');
      stageBtn.type = 'button';
      stageBtn.className = 'stage-btn';
      stageBtn.dataset.stage = stageInfo.key;
      stageBtn.textContent = stageInfo.label;
      stageBtn.addEventListener('click', function handleStageClick(event) {
        applyRevealStage(event.currentTarget.dataset.stage);
      });
      stageBar.appendChild(stageBtn);
    }

    var list = document.createElement('ol');
    list.className = 'revealed-steps';
    for (var stepIdx = 0; stepIdx < VERIFIED_REVEAL.steps.length; stepIdx += 1) {
      var item = document.createElement('li');
      item.textContent = VERIFIED_REVEAL.steps[stepIdx];
      list.appendChild(item);
    }

    var restoreNote = document.createElement('p');
    restoreNote.className = 'revealed-note';
    restoreNote.textContent =
      'Intermediate stages are filled in on the grid and strips above. Click Hide Answer or Undo to restore your previous board.';

    revealedSection.appendChild(header);
    revealedSection.appendChild(banner);
    revealedSection.appendChild(stageBar);
    revealedSection.appendChild(list);
    revealedSection.appendChild(restoreNote);
    syncRevealStageButtons();
    revealedSection.hidden = false;
    revealedSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideRevealedAnswer() {
    answerRevealed = false;
    revealedSection.hidden = true;
    revealedSection.innerHTML = '';
    showAnswerBtn.textContent = 'Show Answer';
    if (preRevealSnapshot && revealedBoardUntouched) {
      var restoreSnap = preRevealSnapshot;
      preRevealSnapshot = null;
      revealedBoardUntouched = false;
      if (
        undoStack.length > 0 &&
        snapshotsEqual(undoStack[undoStack.length - 1], restoreSnap) &&
        hasViewOptions(undoStack[undoStack.length - 1])
      ) {
        undoStack.pop();
        updateHistoryButtons();
      }
      applySnapshot(restoreSnap);
      showStatus('Answer hidden — restored your previous board.');
      return;
    }
    preRevealSnapshot = null;
    revealedBoardUntouched = false;
  }

  // Control event wiring
  for (var idx = 0; idx < toolButtons.length; idx += 1) {
    toolButtons[idx].addEventListener('click', function handleToolSelect(event) {
      var nextTool = event.currentTarget.dataset.tool;
      if (VALID_TOOLS[nextTool]) {
        state.activeTool = nextTool;
        saveState();
        renderAll();
      }
    });
  }

  undoBtn.addEventListener('click', executeUndo);
  redoBtn.addEventListener('click', executeRedo);

  resetBtn.addEventListener('click', function handleReset() {
    var before = cloneSnapshot(state);
    before.scratchpad = state.scratchpad;
    var hadNotes = state.scratchpad.length > 0;
    var hadChanges =
      hadNotes ||
      !snapshotsEqual(before, cloneSnapshot(createDefaultState()));
    revealedBoardUntouched = false;
    state.cells = createEmptyCells();
    state.route = [];
    state.pins = [];
    state.rowRulers = [];
    state.colRulers = [];
    state.scratchpad = '';
    scratchpadTextarea.value = '';
    if (hadChanges) {
      undoStack.push(before);
      if (undoStack.length > MAX_HISTORY) {
        undoStack.shift();
      }
      redoStack = [];
    }
    saveState();
    renderAll();
    showStatus(
      hadNotes
        ? 'Board and scratchpad reset. Use Undo to restore.'
        : 'Board reset. Use Undo to restore your previous work.'
    );
  });

  lookDarkToggle.addEventListener('change', function handleLookDarkChange() {
    state.lookInDark = lookDarkToggle.checked;
    saveState();
    renderAll();
  });

  circleStyleToggle.addEventListener('change', function handleStyleChange() {
    state.wallStyle = circleStyleToggle.checked ? 'circle' : 'shade';
    saveState();
    renderAll();
  });

  stepNumbersToggle.addEventListener('change', function handleStepNumbersChange() {
    state.showStepNumbers = stepNumbersToggle.checked;
    saveState();
    renderAll();
  });

  routeUndoBtn.addEventListener('click', function handleRoutePop() {
    if (state.route.length === 0) return;
    var before = cloneSnapshot(state);
    state.route.pop();
    pushUndoSnapshot(before);
    saveState();
    renderAll();
  });

  routeClearBtn.addEventListener('click', function handleRouteClear() {
    if (state.route.length === 0) return;
    var before = cloneSnapshot(state);
    state.route = [];
    pushUndoSnapshot(before);
    saveState();
    renderAll();
  });

  pinClearBtn.addEventListener('click', function handlePinClear() {
    if (state.pins.length === 0) return;
    var before = cloneSnapshot(state);
    state.pins = [];
    pushUndoSnapshot(before);
    saveState();
    renderAll();
  });

  scratchpadTextarea.value = state.scratchpad;
  scratchpadTextarea.addEventListener('input', function handleScratchpadInput() {
    state.scratchpad = scratchpadTextarea.value;
    saveState();
  });
  scratchpadTextarea.addEventListener('focus', function handleScratchpadFocus() {
    if (window.matchMedia && window.matchMedia('(max-width: 720px)').matches) {
      window.setTimeout(function scrollScratchpad() {
        scratchpadTextarea.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 220);
    }
  });

  function applyZoomLevel(level, persist) {
    var safeLevel = level === '1.5' || level === '2' ? level : '1';
    puzzleFrame.dataset.zoom = safeLevel;
    for (var zoomIdx = 0; zoomIdx < zoomButtons.length; zoomIdx += 1) {
      var zBtn = zoomButtons[zoomIdx];
      var isActive = zBtn.dataset.zoom === safeLevel;
      zBtn.classList.toggle('is-active', isActive);
      zBtn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }
    if (persist) {
      try {
        window.sessionStorage.setItem(ZOOM_STORAGE_KEY, safeLevel);
      } catch (storageErr) {
        // Ignore session storage errors.
      }
    }
    window.requestAnimationFrame(renderRouteOverlay);
  }

  for (var zIdx = 0; zIdx < zoomButtons.length; zIdx += 1) {
    zoomButtons[zIdx].addEventListener('click', function handleZoomClick(event) {
      applyZoomLevel(event.currentTarget.dataset.zoom, true);
    });
  }

  try {
    var savedZoom = window.sessionStorage.getItem(ZOOM_STORAGE_KEY);
    if (savedZoom === '1.5' || savedZoom === '2') {
      applyZoomLevel(savedZoom, false);
    }
  } catch (zoomErr) {
    // Ignore session storage errors.
  }

  if (landscapeTip && landscapeTipDismiss) {
    try {
      if (window.sessionStorage.getItem(LANDSCAPE_TIP_KEY) === '1') {
        landscapeTip.hidden = true;
      }
    } catch (tipErr) {
      // Ignore session storage errors.
    }
    landscapeTipDismiss.addEventListener('click', function handleDismissLandscapeTip() {
      landscapeTip.hidden = true;
      try {
        window.sessionStorage.setItem(LANDSCAPE_TIP_KEY, '1');
      } catch (tipSaveErr) {
        // Ignore session storage errors.
      }
    });
  }

  showAnswerBtn.addEventListener('click', function handleShowAnswerClick() {
    if (answerRevealed) {
      hideRevealedAnswer();
      return;
    }
    openAnswerModal();
  });

  answerCancelBtn.addEventListener('click', closeAnswerModal);
  answerConfirmBtn.addEventListener('click', function handleConfirmReveal() {
    closeAnswerModal();
    var beforeReveal = cloneFullRevealSnapshot(state);
    preRevealSnapshot = cloneFullRevealSnapshot(state);
    applyRevealStage('all');
    var afterReveal = cloneFullRevealSnapshot(state);
    if (!snapshotsEqual(beforeReveal, afterReveal) || !viewOptionsEqual(beforeReveal, afterReveal)) {
      undoStack.push(beforeReveal);
      if (undoStack.length > MAX_HISTORY) {
        undoStack.shift();
      }
      redoStack = [];
      updateHistoryButtons();
    }
    revealedBoardUntouched = true;
    renderRevealedAnswer('all');
    showAnswerBtn.textContent = 'Hide Answer';
    showStatus('Filled solved grid and intermediate stages on the board. Click Hide Answer or Undo to restore your work.');
  });

  answerModal.addEventListener('click', function handleBackdropClick(event) {
    if (event.target === answerModal) {
      closeAnswerModal();
    }
  });

  // Global keyboard shortcuts
  window.addEventListener('keydown', function handleGlobalKeyDown(event) {
    if (!answerModal.hidden && event.key === 'Tab') {
      if (event.shiftKey) {
        if (document.activeElement === answerCancelBtn || !answerModal.contains(document.activeElement)) {
          event.preventDefault();
          answerConfirmBtn.focus();
        }
      } else if (document.activeElement === answerConfirmBtn || !answerModal.contains(document.activeElement)) {
        event.preventDefault();
        answerCancelBtn.focus();
      }
      return;
    }

    if (event.key === 'Escape') {
      if (!answerModal.hidden) {
        event.preventDefault();
        closeAnswerModal();
        return;
      }
      if (dragSession) {
        finishDragSession();
        return;
      }
      if (state.activeTool !== 'shade') {
        state.activeTool = 'shade';
        saveState();
        renderAll();
        showStatus('Switched back to Shade / Wall tool.');
      }
      return;
    }

    // Keep native text undo/redo inside textarea
    var activeTag = document.activeElement ? document.activeElement.tagName : '';
    if (activeTag === 'TEXTAREA' || activeTag === 'INPUT') {
      return;
    }

    var isMod = event.metaKey || event.ctrlKey;
    if (isMod && !event.altKey) {
      var lower = event.key.toLowerCase();
      if (lower === 'z' && !event.shiftKey) {
        event.preventDefault();
        executeUndo();
      } else if ((lower === 'z' && event.shiftKey) || lower === 'y') {
        event.preventDefault();
        executeRedo();
      }
    }
  });

  // Keep SVG route lines aligned on resize
  window.addEventListener('resize', function handleResize() {
    renderRouteOverlay();
  });

  buildGridDOM();
  renderAll();
})();
