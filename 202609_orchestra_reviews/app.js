(function initReviewsApp() {
  'use strict';

  var THEME_STORAGE_KEY = 'puzzled-pint-theme';
  var STATE_STORAGE_KEY = 'puzzled-pint-202609-orchestra-reviews-state';
  var MAX_HISTORY = 200;
  var GRID_SIZE = 16;

  // Exact 16×16 grid verified against Orchestra_Bonus.pdf page 1.
  var GRID_ROWS = [
    'MHTDBAEGSVAETHVE',
    'YSSEMOGNILLIRHTA',
    'JERISWKAEKUBHAGC',
    'EJFLRMINROFILTNE',
    'SGBALACIGAMRNDIO',
    'TCKMDHBCOVDRDGTL',
    'IANGELICIFKEIPNH',
    'CDCYSGTBDCITBJAT',
    'WUTBDISOECITARRE',
    'QDNAFHDBMAUFGMCB',
    'RUABISHDODCSAFNN',
    'AHNDGWTRCSBCWSEA',
    'CNOVABGETQEGFRWD',
    'AFSQGEXAGNIZUMAB',
    'STEGLNARLWEGLZEA',
    'EERLUFTYGILEDFNW',
  ];

  // Public prompt metadata for the 8 review pairs (no answers or coordinates here).
  var REVIEW_PAIRS = [
    { id: 1, column: 'left', givenSide: 'positive', givenWord: 'RESONANT', missingLength: 7 },
    { id: 2, column: 'left', givenSide: 'negative', givenWord: 'AWFUL', missingLength: 7 },
    { id: 3, column: 'left', givenSide: 'positive', givenWord: 'MAGICAL', missingLength: 8 },
    { id: 4, column: 'left', givenSide: 'negative', givenWord: 'ERRATIC', missingLength: 10 },
    { id: 5, column: 'right', givenSide: 'positive', givenWord: 'THRILLING', missingLength: 8 },
    { id: 6, column: 'right', givenSide: 'negative', givenWord: 'MESSY', missingLength: 8 },
    { id: 7, column: 'right', givenSide: 'positive', givenWord: 'ANGELIC', missingLength: 7 },
    { id: 8, column: 'right', givenSide: 'negative', givenWord: 'DREARY', missingLength: 10 },
  ];

  // Verified solution payload used exclusively for answer checking and confirmed Reveal Answer.
  var VERIFIED_SOLUTION = {
    finalAnswer: 'BACHLASH',
    explanation:
      "A Bach-themed pun on 'backlash' (angry responses), formed by reading each pair's drowned-out letter in order 1–8.",
    pairs: [
      {
        id: 1,
        posStart: [15, 2],
        posEnd: [8, 2],
        negStart: [10, 0],
        negEnd: [10, 6],
        givenWord: 'RESONANT',
        missingWord: 'RUBBISH',
        collisionCell: [10, 2],
        printedLetter: 'A',
        drownedOutLetter: 'B',
      },
      {
        id: 2,
        posStart: [13, 14],
        posEnd: [13, 8],
        negStart: [10, 12],
        negEnd: [14, 12],
        givenWord: 'AWFUL',
        missingWord: 'AMAZING',
        collisionCell: [13, 12],
        printedLetter: 'U',
        drownedOutLetter: 'A',
      },
      {
        id: 3,
        posStart: [4, 10],
        posEnd: [4, 4],
        negStart: [9, 8],
        negEnd: [2, 8],
        givenWord: 'MAGICAL',
        missingWord: 'MEDIOCRE',
        collisionCell: [4, 8],
        printedLetter: 'G',
        drownedOutLetter: 'C',
      },
      {
        id: 4,
        posStart: [11, 14],
        posEnd: [2, 14],
        negStart: [8, 15],
        negEnd: [8, 9],
        givenWord: 'ERRATIC',
        missingWord: 'ENCHANTING',
        collisionCell: [8, 14],
        printedLetter: 'R',
        drownedOutLetter: 'H',
      },
      {
        id: 5,
        posStart: [1, 14],
        posEnd: [1, 6],
        negStart: [7, 11],
        negEnd: [0, 11],
        givenWord: 'THRILLING',
        missingWord: 'TERRIBLE',
        collisionCell: [1, 11],
        printedLetter: 'I',
        drownedOutLetter: 'L',
      },
      {
        id: 6,
        posStart: [0, 0],
        posEnd: [7, 0],
        negStart: [1, 4],
        negEnd: [1, 0],
        givenWord: 'MESSY',
        missingWord: 'MAJESTIC',
        collisionCell: [1, 0],
        printedLetter: 'Y',
        drownedOutLetter: 'A',
      },
      {
        id: 7,
        posStart: [6, 1],
        posEnd: [6, 7],
        negStart: [9, 3],
        negEnd: [3, 3],
        givenWord: 'ANGELIC',
        missingWord: 'ABYSMAL',
        collisionCell: [6, 3],
        printedLetter: 'G',
        drownedOutLetter: 'S',
      },
      {
        id: 8,
        posStart: [15, 12],
        posEnd: [15, 3],
        negStart: [10, 7],
        negEnd: [15, 7],
        givenWord: 'DREARY',
        missingWord: 'DELIGHTFUL',
        collisionCell: [15, 7],
        printedLetter: 'Y',
        drownedOutLetter: 'H',
      },
    ],
  };

  var PAIR_MAP = {};
  REVIEW_PAIRS.forEach(function registerPair(pair) {
    PAIR_MAP[pair.id] = pair;
  });

  // DOM references
  var themeToggleBtn = document.getElementById('theme-toggle-btn');
  var toolButtons = Array.prototype.slice.call(document.querySelectorAll('.tool-btn'));
  var zoomButtons = Array.prototype.slice.call(document.querySelectorAll('.zoom-btn'));
  var landscapeTip = document.getElementById('landscape-tip');
  var landscapeTipDismiss = document.getElementById('landscape-tip-dismiss');
  var ZOOM_STORAGE_KEY = 'pp-reviews-zoom';
  var LANDSCAPE_TIP_KEY = 'pp-reviews-landscape-tip-dismissed';
  var undoBtn = document.getElementById('undo-btn');
  var redoBtn = document.getElementById('redo-btn');
  var resetBtn = document.getElementById('reset-btn');
  var revealAnswerBtn = document.getElementById('reveal-answer-btn');
  var showCoordsToggle = document.getElementById('show-coords-toggle');
  var highlightsChip = document.getElementById('highlights-chip');
  var crossingsChip = document.getElementById('crossings-chip');
  var notesChip = document.getElementById('notes-chip');
  var gridStage = document.getElementById('grid-stage');
  var colHeadersEl = document.getElementById('col-headers');
  var rowHeadersEl = document.getElementById('row-headers');
  var gridCanvas = document.getElementById('grid-canvas');
  var highlightSvg = document.getElementById('highlight-svg');
  var wordGridEl = document.getElementById('word-grid');
  var statusBanner = document.getElementById('status-banner');
  var noteEditorBar = document.getElementById('note-editor-bar');
  var noteEditorLabel = document.getElementById('note-editor-label');
  var noteEditorInput = document.getElementById('note-editor-input');
  var noteEditorClearBtn = document.getElementById('note-editor-clear-btn');
  var noteEditorCloseBtn = document.getElementById('note-editor-close-btn');
  var clearHighlightsBtn = document.getElementById('clear-highlights-btn');
  var highlightsListEl = document.getElementById('highlights-list');
  var pairsColLeft = document.getElementById('pairs-col-left');
  var pairsColRight = document.getElementById('pairs-col-right');
  var pairsProgressChip = document.getElementById('pairs-progress-chip');
  var finalAnswerSlotsEl = document.getElementById('final-answer-slots');
  var checkAnswerBtn = document.getElementById('check-answer-btn');
  var clearAnswerBtn = document.getElementById('clear-answer-btn');
  var answerFeedbackEl = document.getElementById('answer-feedback');
  var revealedSectionEl = document.getElementById('revealed-answer-section');
  var scratchpadDetails = document.getElementById('scratchpad-details');
  var scratchpadTextarea = document.getElementById('scratchpad-textarea');
  var answerModal = document.getElementById('answer-modal');
  var answerCancelBtn = document.getElementById('answer-cancel-btn');
  var answerConfirmBtn = document.getElementById('answer-confirm-btn');

  // Cached element lookups
  var cellButtons = [];
  var pairLetterInputs = {};
  var pairDrownedInputs = {};
  var finalSlotInputs = [];

  // Core persisted state
  var state = createEmptyState();
  var undoStack = [];
  var redoStack = [];
  var preRevealSnapshot = null;

  // Ephemeral UI state (never persisted as history mutations)
  var activeTool = 'positive';
  var focusedCell = { row: 0, col: 0 };
  var anchorCell = null;
  var previewEndCell = null;
  var isPointerDragging = false;
  var pointerDownCell = null;
  var pointerMovedBeyondStart = false;
  var suppressNextClick = false;
  var editingNoteCell = null;
  var focusedHighlightId = null;
  var lastModalTrigger = null;

  function createEmptyPairInputs() {
    var empty = {};
    REVIEW_PAIRS.forEach(function buildEmptyPair(pair) {
      var chars = [];
      for (var idx = 0; idx < pair.missingLength; idx += 1) {
        chars.push('');
      }
      empty[pair.id] = chars;
    });
    return empty;
  }

  function createEmptyDrownedLetters() {
    var letters = [];
    for (var idx = 0; idx < REVIEW_PAIRS.length; idx += 1) {
      letters.push('');
    }
    return letters;
  }

  function createEmptyState() {
    return {
      version: 1,
      highlights: [],
      collisionNotes: {},
      pairInputs: createEmptyPairInputs(),
      drownedLetters: createEmptyDrownedLetters(),
      scratchpad: '',
      showCoords: false,
      revealed: false,
      nextHighlightId: 1,
    };
  }

  function cloneState(sourceState) {
    var clonedHighlights = sourceState.highlights.map(function copyHighlight(item) {
      return {
        id: item.id,
        category: item.category,
        start: [item.start[0], item.start[1]],
        end: [item.end[0], item.end[1]],
      };
    });
    var clonedNotes = {};
    Object.keys(sourceState.collisionNotes).forEach(function copyNote(key) {
      clonedNotes[key] = sourceState.collisionNotes[key];
    });
    var clonedPairs = {};
    REVIEW_PAIRS.forEach(function copyPair(pair) {
      clonedPairs[pair.id] = sourceState.pairInputs[pair.id].slice();
    });
    return {
      version: 1,
      highlights: clonedHighlights,
      collisionNotes: clonedNotes,
      pairInputs: clonedPairs,
      drownedLetters: sourceState.drownedLetters.slice(),
      scratchpad: sourceState.scratchpad,
      showCoords: Boolean(sourceState.showCoords),
      revealed: Boolean(sourceState.revealed),
      nextHighlightId: sourceState.nextHighlightId,
    };
  }

  function cellKey(row, col) {
    return row + ',' + col;
  }

  function parseCellKey(key) {
    var parts = key.split(',');
    if (parts.length !== 2) {
      return null;
    }
    var row = Number.parseInt(parts[0], 10);
    var col = Number.parseInt(parts[1], 10);
    if (!isInBounds(row, col)) {
      return null;
    }
    return { row: row, col: col };
  }

  function isInBounds(row, col) {
    return (
      Number.isInteger(row) &&
      Number.isInteger(col) &&
      row >= 0 &&
      row < GRID_SIZE &&
      col >= 0 &&
      col < GRID_SIZE
    );
  }

  function sanitizeLetter(raw) {
    if (typeof raw !== 'string') {
      return '';
    }
    var match = raw.toUpperCase().match(/[A-Z]/);
    return match ? match[0] : '';
  }

  // Straight-line helpers for the 8 orthogonal and 45-degree diagonal directions.
  function isCollinear8Dir(start, end) {
    var deltaRow = end.row - start.row;
    var deltaCol = end.col - start.col;
    if (deltaRow === 0 && deltaCol === 0) {
      return true;
    }
    return deltaRow === 0 || deltaCol === 0 || Math.abs(deltaRow) === Math.abs(deltaCol);
  }

  function snapToNearestRay(start, target) {
    var deltaRow = target.row - start.row;
    var deltaCol = target.col - start.col;
    if (deltaRow === 0 && deltaCol === 0) {
      return { row: start.row, col: start.col };
    }
    var angle = Math.atan2(deltaRow, deltaCol);
    var octant = Math.round(angle / (Math.PI / 4));
    var stepRow = 0;
    var stepCol = 0;
    var normOctant = ((octant % 8) + 8) % 8;
    if (normOctant === 0) {
      stepRow = 0;
      stepCol = 1;
    } else if (normOctant === 1) {
      stepRow = 1;
      stepCol = 1;
    } else if (normOctant === 2) {
      stepRow = 1;
      stepCol = 0;
    } else if (normOctant === 3) {
      stepRow = 1;
      stepCol = -1;
    } else if (normOctant === 4) {
      stepRow = 0;
      stepCol = -1;
    } else if (normOctant === 5) {
      stepRow = -1;
      stepCol = -1;
    } else if (normOctant === 6) {
      stepRow = -1;
      stepCol = 0;
    } else {
      stepRow = -1;
      stepCol = 1;
    }
    var distance = Math.max(Math.abs(deltaRow), Math.abs(deltaCol));
    var clampedRow = start.row + stepRow * distance;
    var clampedCol = start.col + stepCol * distance;
    while (!isInBounds(clampedRow, clampedCol) && distance > 0) {
      distance -= 1;
      clampedRow = start.row + stepRow * distance;
      clampedCol = start.col + stepCol * distance;
    }
    return { row: clampedRow, col: clampedCol };
  }

  function getLineCells(start, end) {
    var deltaRow = end.row - start.row;
    var deltaCol = end.col - start.col;
    var steps = Math.max(Math.abs(deltaRow), Math.abs(deltaCol));
    var stepRow = deltaRow === 0 ? 0 : deltaRow > 0 ? 1 : -1;
    var stepCol = deltaCol === 0 ? 0 : deltaCol > 0 ? 1 : -1;
    var cells = [];
    for (var stepIdx = 0; stepIdx <= steps; stepIdx += 1) {
      cells.push({
        row: start.row + stepRow * stepIdx,
        col: start.col + stepCol * stepIdx,
      });
    }
    return cells;
  }

  function readLineText(start, end) {
    return getLineCells(start, end)
      .map(function readLetter(pos) {
        return GRID_ROWS[pos.row].charAt(pos.col);
      })
      .join('');
  }

  function highlightMatches(first, second) {
    var sameForward =
      first.start[0] === second.start[0] &&
      first.start[1] === second.start[1] &&
      first.end[0] === second.end[0] &&
      first.end[1] === second.end[1];
    var sameReverse =
      first.start[0] === second.end[0] &&
      first.start[1] === second.end[1] &&
      first.end[0] === second.start[0] &&
      first.end[1] === second.start[1];
    return sameForward || sameReverse;
  }

  // Theme management (shared key across all Puzzled Pint apps)
  function readPreferredTheme() {
    try {
      var savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        return savedTheme;
      }
    } catch (storageError) {
      // Ignore storage access errors.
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
        // Ignore storage quota or private-browsing errors.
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

  // Resilient localStorage persistence
  function sanitizeLoadedState(parsed, allowSnapshot) {
    var clean = createEmptyState();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return allowSnapshot ? { state: clean, preRevealSnapshot: null } : clean;
    }

    var maxId = 0;
    if (Array.isArray(parsed.highlights)) {
      parsed.highlights.forEach(function validateHighlight(item) {
        if (!item || typeof item !== 'object') {
          return;
        }
        var category = item.category === 'negative' ? 'negative' : 'positive';
        if (
          !Array.isArray(item.start) ||
          !Array.isArray(item.end) ||
          item.start.length !== 2 ||
          item.end.length !== 2
        ) {
          return;
        }
        var startRow = Number.parseInt(item.start[0], 10);
        var startCol = Number.parseInt(item.start[1], 10);
        var endRow = Number.parseInt(item.end[0], 10);
        var endCol = Number.parseInt(item.end[1], 10);
        if (!isInBounds(startRow, startCol) || !isInBounds(endRow, endCol)) {
          return;
        }
        if (startRow === endRow && startCol === endCol) {
          return;
        }
        if (!isCollinear8Dir({ row: startRow, col: startCol }, { row: endRow, col: endCol })) {
          return;
        }
        var id = Number.parseInt(item.id, 10);
        if (!Number.isFinite(id) || id <= 0) {
          id = maxId + 1;
        }
        if (id > maxId) {
          maxId = id;
        }
        clean.highlights.push({
          id: id,
          category: category,
          start: [startRow, startCol],
          end: [endRow, endCol],
        });
      });
    }

    if (
      parsed.collisionNotes &&
      typeof parsed.collisionNotes === 'object' &&
      !Array.isArray(parsed.collisionNotes)
    ) {
      Object.keys(parsed.collisionNotes).forEach(function validateNote(key) {
        var pos = parseCellKey(key);
        var letter = sanitizeLetter(parsed.collisionNotes[key]);
        if (pos && letter) {
          clean.collisionNotes[cellKey(pos.row, pos.col)] = letter;
        }
      });
    }

    if (
      parsed.pairInputs &&
      typeof parsed.pairInputs === 'object' &&
      !Array.isArray(parsed.pairInputs)
    ) {
      REVIEW_PAIRS.forEach(function validatePair(pair) {
        var savedArr = parsed.pairInputs[pair.id];
        if (!Array.isArray(savedArr)) {
          return;
        }
        for (var idx = 0; idx < pair.missingLength; idx += 1) {
          clean.pairInputs[pair.id][idx] = sanitizeLetter(savedArr[idx]);
        }
      });
    }

    if (Array.isArray(parsed.drownedLetters)) {
      for (var slotIdx = 0; slotIdx < REVIEW_PAIRS.length; slotIdx += 1) {
        clean.drownedLetters[slotIdx] = sanitizeLetter(parsed.drownedLetters[slotIdx]);
      }
    }

    if (typeof parsed.scratchpad === 'string') {
      clean.scratchpad = parsed.scratchpad;
    }

    clean.showCoords = Boolean(parsed.showCoords);
    clean.revealed = Boolean(parsed.revealed);
    var savedNextId = Number.parseInt(parsed.nextHighlightId, 10);
    clean.nextHighlightId = Number.isFinite(savedNextId) && savedNextId > maxId ? savedNextId : maxId + 1;

    if (!allowSnapshot) {
      clean.revealed = false;
      return clean;
    }

    var sanitizedSnapshot = null;
    if (
      clean.revealed &&
      parsed.preRevealSnapshot &&
      typeof parsed.preRevealSnapshot === 'object' &&
      !Array.isArray(parsed.preRevealSnapshot)
    ) {
      sanitizedSnapshot = sanitizeLoadedState(parsed.preRevealSnapshot, false);
    }

    return { state: clean, preRevealSnapshot: sanitizedSnapshot };
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STATE_STORAGE_KEY);
      if (!raw) {
        preRevealSnapshot = null;
        return createEmptyState();
      }
      var parsed = JSON.parse(raw);
      var loaded = sanitizeLoadedState(parsed, true);
      preRevealSnapshot = loaded.preRevealSnapshot;
      return loaded.state;
    } catch (storageError) {
      preRevealSnapshot = null;
      return createEmptyState();
    }
  }

  function saveState() {
    try {
      var payload = cloneState(state);
      // Persist the pre-reveal snapshot only while the answer is revealed so Hide Answer works after reload.
      payload.preRevealSnapshot =
        state.revealed && preRevealSnapshot ? cloneState(preRevealSnapshot) : null;
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch (storageError) {
      // Ignore storage quota or private-browsing errors.
    }
  }

  function captureHistoryEntry() {
    return {
      state: cloneState(state),
      preRevealSnapshot: preRevealSnapshot ? cloneState(preRevealSnapshot) : null,
    };
  }

  function pushUndoSnapshot() {
    undoStack.push(captureHistoryEntry());
    if (undoStack.length > MAX_HISTORY) {
      undoStack.shift();
    }
    redoStack = [];
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
  }

  function performUndo() {
    if (undoStack.length === 0) {
      return;
    }
    var preservedCoords = state.showCoords;
    var preservedScratchpad = state.scratchpad;
    redoStack.push(captureHistoryEntry());
    var entry = undoStack.pop();
    state = entry.state;
    preRevealSnapshot = entry.preRevealSnapshot;
    // Preserve live view/notes fields that do not push undo entries.
    state.showCoords = preservedCoords;
    state.scratchpad = preservedScratchpad;
    clearTransientHighlights();
    saveState();
    renderAll();
    showStatus('Undid last action.', 'info');
  }

  function performRedo() {
    if (redoStack.length === 0) {
      return;
    }
    var preservedCoords = state.showCoords;
    var preservedScratchpad = state.scratchpad;
    undoStack.push(captureHistoryEntry());
    var entry = redoStack.pop();
    state = entry.state;
    preRevealSnapshot = entry.preRevealSnapshot;
    // Preserve live view/notes fields that do not push undo entries.
    state.showCoords = preservedCoords;
    state.scratchpad = preservedScratchpad;
    clearTransientHighlights();
    saveState();
    renderAll();
    showStatus('Redid action.', 'info');
  }

  function showStatus(message, tone) {
    if (!message) {
      statusBanner.hidden = true;
      statusBanner.textContent = '';
      statusBanner.className = 'status-banner';
      return;
    }
    statusBanner.hidden = false;
    statusBanner.textContent = message;
    statusBanner.className =
      tone === 'error'
        ? 'status-banner is-error'
        : tone === 'success'
          ? 'status-banner is-success'
          : 'status-banner';
  }

  function clearAnswerFeedback() {
    answerFeedbackEl.hidden = true;
    answerFeedbackEl.textContent = '';
    answerFeedbackEl.className = 'answer-feedback';
  }

  function clearTransientHighlights() {
    anchorCell = null;
    previewEndCell = null;
    focusedHighlightId = null;
    closeNoteEditor(false);
    clearAnswerFeedback();
  }

  // Build static DOM structures once
  function buildCoordinateHeaders() {
    colHeadersEl.innerHTML = '';
    rowHeadersEl.innerHTML = '';
    for (var idx = 0; idx < GRID_SIZE; idx += 1) {
      var colSpan = document.createElement('span');
      colSpan.textContent = String(idx + 1);
      colHeadersEl.appendChild(colSpan);

      var rowSpan = document.createElement('span');
      rowSpan.textContent = String.fromCharCode(65 + idx);
      rowHeadersEl.appendChild(rowSpan);
    }
  }

  function buildWordGrid() {
    wordGridEl.innerHTML = '';
    cellButtons = [];
    for (var row = 0; row < GRID_SIZE; row += 1) {
      var rowButtons = [];
      for (var col = 0; col < GRID_SIZE; col += 1) {
        var letter = GRID_ROWS[row].charAt(col);
        var cellBtn = document.createElement('button');
        cellBtn.type = 'button';
        cellBtn.className = 'grid-cell';
        cellBtn.dataset.row = String(row);
        cellBtn.dataset.col = String(col);
        cellBtn.setAttribute('role', 'gridcell');
        cellBtn.setAttribute(
          'aria-label',
          'Row ' + (row + 1) + ', column ' + (col + 1) + ', letter ' + letter
        );
        cellBtn.tabIndex = row === 0 && col === 0 ? 0 : -1;

        var letterSpan = document.createElement('span');
        letterSpan.className = 'cell-letter';
        letterSpan.textContent = letter;
        cellBtn.appendChild(letterSpan);

        var badgeSpan = document.createElement('span');
        badgeSpan.className = 'drowned-badge';
        badgeSpan.hidden = true;
        badgeSpan.setAttribute('aria-hidden', 'true');
        cellBtn.appendChild(badgeSpan);

        wordGridEl.appendChild(cellBtn);
        rowButtons.push(cellBtn);
      }
      cellButtons.push(rowButtons);
    }
  }

  function buildReviewPairs() {
    pairsColLeft.innerHTML = '';
    pairsColRight.innerHTML = '';
    pairLetterInputs = {};
    pairDrownedInputs = {};

    REVIEW_PAIRS.forEach(function renderPairRow(pair) {
      var rowEl = document.createElement('div');
      rowEl.className = 'pair-row';
      rowEl.dataset.pairId = String(pair.id);

      var topRow = document.createElement('div');
      topRow.className = 'pair-row-top';

      var indexGroup = document.createElement('div');
      indexGroup.className = 'pair-index-group';

      var indexBadge = document.createElement('span');
      indexBadge.className = 'pair-index';
      indexBadge.textContent = String(pair.id);

      var roleHint = document.createElement('span');
      roleHint.className = 'pair-role-hint';
      roleHint.textContent = pair.missingLength + ' letters';

      indexGroup.appendChild(indexBadge);
      indexGroup.appendChild(roleHint);

      var drownedWrap = document.createElement('div');
      drownedWrap.className = 'pair-drowned-wrap';

      var drownedLabel = document.createElement('label');
      drownedLabel.className = 'pair-drowned-label';
      drownedLabel.setAttribute('for', 'drowned-input-' + pair.id);
      drownedLabel.textContent = 'Drowned-out:';

      var drownedInput = document.createElement('input');
      drownedInput.id = 'drowned-input-' + pair.id;
      drownedInput.type = 'text';
      drownedInput.className = 'letter-input is-drowned';
      drownedInput.maxLength = 1;
      drownedInput.autocomplete = 'off';
      drownedInput.autocapitalize = 'characters';
      drownedInput.spellcheck = false;
      drownedInput.dataset.pairId = String(pair.id);
      drownedInput.setAttribute('aria-label', 'Pair ' + pair.id + ' drowned-out letter');
      bindDrownedInputEvents(drownedInput, pair.id - 1);

      pairDrownedInputs[pair.id] = drownedInput;
      drownedWrap.appendChild(drownedLabel);
      drownedWrap.appendChild(drownedInput);

      topRow.appendChild(indexGroup);
      topRow.appendChild(drownedWrap);

      var exprRow = document.createElement('div');
      exprRow.className = 'pair-expression';

      var givenSpan = document.createElement('span');
      givenSpan.className = 'given-word is-' + pair.givenSide;
      givenSpan.textContent = pair.givenWord;

      var slashSpan = document.createElement('span');
      slashSpan.className = 'pair-slash';
      slashSpan.textContent = '/';
      slashSpan.setAttribute('aria-hidden', 'true');

      var inputsWrap = document.createElement('div');
      inputsWrap.className = 'missing-inputs-wrap';
      inputsWrap.setAttribute('role', 'group');
      inputsWrap.setAttribute('aria-label', 'Pair ' + pair.id + ' missing review word');

      var inputsList = [];
      for (var charIdx = 0; charIdx < pair.missingLength; charIdx += 1) {
        var letterInput = document.createElement('input');
        letterInput.type = 'text';
        letterInput.className = 'letter-input';
        letterInput.maxLength = 1;
        letterInput.autocomplete = 'off';
        letterInput.autocapitalize = 'characters';
        letterInput.spellcheck = false;
        letterInput.dataset.pairId = String(pair.id);
        letterInput.dataset.charIdx = String(charIdx);
        letterInput.setAttribute(
          'aria-label',
          'Pair ' + pair.id + ' letter ' + (charIdx + 1) + ' of ' + pair.missingLength
        );
        bindPairLetterInputEvents(letterInput, pair, charIdx);
        inputsWrap.appendChild(letterInput);
        inputsList.push(letterInput);
      }
      pairLetterInputs[pair.id] = inputsList;

      if (pair.givenSide === 'positive') {
        exprRow.appendChild(givenSpan);
        exprRow.appendChild(slashSpan);
        exprRow.appendChild(inputsWrap);
      } else {
        exprRow.appendChild(inputsWrap);
        exprRow.appendChild(slashSpan);
        exprRow.appendChild(givenSpan);
      }

      rowEl.appendChild(topRow);
      rowEl.appendChild(exprRow);

      if (pair.column === 'left') {
        pairsColLeft.appendChild(rowEl);
      } else {
        pairsColRight.appendChild(rowEl);
      }
    });
  }

  function buildFinalAnswerStrip() {
    finalAnswerSlotsEl.innerHTML = '';
    finalSlotInputs = [];
    for (var slotIdx = 0; slotIdx < REVIEW_PAIRS.length; slotIdx += 1) {
      var wrap = document.createElement('div');
      wrap.className = 'final-slot-wrap';

      var numLabel = document.createElement('label');
      numLabel.className = 'final-slot-num';
      numLabel.setAttribute('for', 'final-slot-' + (slotIdx + 1));
      numLabel.textContent = String(slotIdx + 1);

      var slotInput = document.createElement('input');
      slotInput.id = 'final-slot-' + (slotIdx + 1);
      slotInput.type = 'text';
      slotInput.className = 'letter-input is-final';
      slotInput.maxLength = 1;
      slotInput.autocomplete = 'off';
      slotInput.autocapitalize = 'characters';
      slotInput.spellcheck = false;
      slotInput.dataset.slotIdx = String(slotIdx);
      slotInput.setAttribute('aria-label', 'Final answer letter ' + (slotIdx + 1) + ' of 8');
      bindFinalSlotInputEvents(slotInput, slotIdx);

      wrap.appendChild(numLabel);
      wrap.appendChild(slotInput);
      finalAnswerSlotsEl.appendChild(wrap);
      finalSlotInputs.push(slotInput);
    }
  }

  // Input event bindings for review pairs & final answer
  function setPairLetter(pairId, charIdx, rawLetter) {
    var cleanLetter = sanitizeLetter(rawLetter);
    var current = state.pairInputs[pairId][charIdx];
    if (cleanLetter === current) {
      pairLetterInputs[pairId][charIdx].value = cleanLetter;
      return;
    }
    pushUndoSnapshot();
    state.pairInputs[pairId][charIdx] = cleanLetter;
    saveState();
    renderReviewPairs();
  }

  function bindPairLetterInputEvents(inputEl, pair, charIdx) {
    inputEl.addEventListener('input', function handlePairInput(event) {
      var raw = event.target.value || '';
      var clean = sanitizeLetter(raw);
      event.target.value = clean;
      if (clean !== state.pairInputs[pair.id][charIdx]) {
        pushUndoSnapshot();
        state.pairInputs[pair.id][charIdx] = clean;
        saveState();
        updatePairsProgress();
      }
      if (clean && charIdx + 1 < pair.missingLength) {
        pairLetterInputs[pair.id][charIdx + 1].focus();
      }
    });

    inputEl.addEventListener('keydown', function handlePairKeydown(event) {
      if (event.key === 'Backspace') {
        event.preventDefault();
        if (state.pairInputs[pair.id][charIdx]) {
          setPairLetter(pair.id, charIdx, '');
        } else if (charIdx > 0) {
          setPairLetter(pair.id, charIdx - 1, '');
          pairLetterInputs[pair.id][charIdx - 1].focus();
        }
        return;
      }
      if (event.key === 'Delete') {
        event.preventDefault();
        setPairLetter(pair.id, charIdx, '');
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (charIdx > 0) {
          pairLetterInputs[pair.id][charIdx - 1].focus();
        }
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (charIdx + 1 < pair.missingLength) {
          pairLetterInputs[pair.id][charIdx + 1].focus();
        }
        return;
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        var colPairs = REVIEW_PAIRS.filter(function matchCol(candidate) {
          return candidate.column === pair.column;
        });
        var posInCol = colPairs.findIndex(function findSelf(candidate) {
          return candidate.id === pair.id;
        });
        var nextPos = event.key === 'ArrowUp' ? posInCol - 1 : posInCol + 1;
        if (nextPos >= 0 && nextPos < colPairs.length) {
          var targetPair = colPairs[nextPos];
          var targetIdx = Math.min(charIdx, targetPair.missingLength - 1);
          pairLetterInputs[targetPair.id][targetIdx].focus();
        }
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        inputEl.blur();
      }
    });

    inputEl.addEventListener('paste', function handlePairPaste(event) {
      var text = event.clipboardData ? event.clipboardData.getData('text') : '';
      var letters = (text || '').toUpperCase().replace(/[^A-Z]/g, '');
      if (!letters) {
        return;
      }
      event.preventDefault();
      pushUndoSnapshot();
      var targetIdx = charIdx;
      for (var idx = 0; idx < letters.length && targetIdx < pair.missingLength; idx += 1) {
        state.pairInputs[pair.id][targetIdx] = letters.charAt(idx);
        targetIdx += 1;
      }
      saveState();
      renderReviewPairs();
      var focusIdx = Math.min(targetIdx, pair.missingLength - 1);
      pairLetterInputs[pair.id][focusIdx].focus();
    });
  }

  function setDrownedSlotLetter(slotIdx, rawLetter) {
    var cleanLetter = sanitizeLetter(rawLetter);
    if (cleanLetter === state.drownedLetters[slotIdx]) {
      renderDrownedSync();
      return;
    }
    pushUndoSnapshot();
    state.drownedLetters[slotIdx] = cleanLetter;
    clearAnswerFeedback();
    saveState();
    renderDrownedSync();
    updatePairsProgress();
  }

  function bindDrownedInputEvents(inputEl, slotIdx) {
    inputEl.addEventListener('input', function handleDrownedInput(event) {
      var clean = sanitizeLetter(event.target.value || '');
      event.target.value = clean;
      if (clean !== state.drownedLetters[slotIdx]) {
        pushUndoSnapshot();
        state.drownedLetters[slotIdx] = clean;
        clearAnswerFeedback();
        saveState();
        renderDrownedSync();
        updatePairsProgress();
      }
    });

    inputEl.addEventListener('keydown', function handleDrownedKeydown(event) {
      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        setDrownedSlotLetter(slotIdx, '');
        return;
      }
      if (event.key === 'ArrowUp' && slotIdx > 0) {
        event.preventDefault();
        pairDrownedInputs[slotIdx].focus();
        return;
      }
      if (event.key === 'ArrowDown' && slotIdx + 1 < REVIEW_PAIRS.length) {
        event.preventDefault();
        pairDrownedInputs[slotIdx + 2].focus();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        inputEl.blur();
      }
    });
  }

  function bindFinalSlotInputEvents(inputEl, slotIdx) {
    inputEl.addEventListener('input', function handleFinalInput(event) {
      var clean = sanitizeLetter(event.target.value || '');
      event.target.value = clean;
      if (clean !== state.drownedLetters[slotIdx]) {
        pushUndoSnapshot();
        state.drownedLetters[slotIdx] = clean;
        clearAnswerFeedback();
        saveState();
        renderDrownedSync();
        updatePairsProgress();
      }
      if (clean && slotIdx + 1 < finalSlotInputs.length) {
        finalSlotInputs[slotIdx + 1].focus();
      }
    });

    inputEl.addEventListener('keydown', function handleFinalKeydown(event) {
      if (event.key === 'Backspace') {
        event.preventDefault();
        if (state.drownedLetters[slotIdx]) {
          setDrownedSlotLetter(slotIdx, '');
        } else if (slotIdx > 0) {
          setDrownedSlotLetter(slotIdx - 1, '');
          finalSlotInputs[slotIdx - 1].focus();
        }
        return;
      }
      if (event.key === 'Delete') {
        event.preventDefault();
        setDrownedSlotLetter(slotIdx, '');
        return;
      }
      if (event.key === 'ArrowLeft' && slotIdx > 0) {
        event.preventDefault();
        finalSlotInputs[slotIdx - 1].focus();
        return;
      }
      if (event.key === 'ArrowRight' && slotIdx + 1 < finalSlotInputs.length) {
        event.preventDefault();
        finalSlotInputs[slotIdx + 1].focus();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        checkFinalAnswer();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        inputEl.blur();
      }
    });

    inputEl.addEventListener('paste', function handleFinalPaste(event) {
      var text = event.clipboardData ? event.clipboardData.getData('text') : '';
      var letters = (text || '').toUpperCase().replace(/[^A-Z]/g, '');
      if (!letters) {
        return;
      }
      event.preventDefault();
      pushUndoSnapshot();
      var targetIdx = slotIdx;
      for (var idx = 0; idx < letters.length && targetIdx < finalSlotInputs.length; idx += 1) {
        state.drownedLetters[targetIdx] = letters.charAt(idx);
        targetIdx += 1;
      }
      clearAnswerFeedback();
      saveState();
      renderDrownedSync();
      updatePairsProgress();
      var focusIdx = Math.min(targetIdx, finalSlotInputs.length - 1);
      finalSlotInputs[focusIdx].focus();
    });
  }

  // Highlight mutation helpers
  function addHighlight(start, end, category) {
    if (start.row === end.row && start.col === end.col) {
      return false;
    }
    if (!isCollinear8Dir(start, end)) {
      showStatus('Highlights must be horizontal, vertical, or 45° diagonal.', 'error');
      return false;
    }
    var candidate = {
      start: [start.row, start.col],
      end: [end.row, end.col],
    };
    var existingIdx = state.highlights.findIndex(function findExisting(item) {
      return highlightMatches(item, candidate);
    });
    if (existingIdx !== -1) {
      var existing = state.highlights[existingIdx];
      if (existing.category === category) {
        showStatus('That word highlight is already marked.', 'info');
        return false;
      }
      pushUndoSnapshot();
      state.highlights[existingIdx].category = category;
      saveState();
      renderGridOverlayAndChips();
      showStatus('Updated highlight color.', 'info');
      return true;
    }
    pushUndoSnapshot();
    state.highlights.push({
      id: state.nextHighlightId,
      category: category,
      start: [start.row, start.col],
      end: [end.row, end.col],
    });
    state.nextHighlightId += 1;
    saveState();
    renderGridOverlayAndChips();
    var wordText = readLineText(start, end);
    showStatus('Highlighted "' + wordText + '".', 'info');
    return true;
  }

  function removeHighlightById(id) {
    var exists = state.highlights.some(function checkMatch(item) {
      return item.id === id;
    });
    if (!exists) {
      return;
    }
    pushUndoSnapshot();
    state.highlights = state.highlights.filter(function keepOther(item) {
      return item.id !== id;
    });
    if (focusedHighlightId === id) {
      focusedHighlightId = null;
    }
    saveState();
    renderGridOverlayAndChips();
    showStatus('Removed highlight.', 'info');
  }

  function removeAtFocusedCell(row, col) {
    var key = cellKey(row, col);
    if (state.collisionNotes[key]) {
      pushUndoSnapshot();
      delete state.collisionNotes[key];
      saveState();
      renderGridState();
      showStatus('Cleared drowned-out letter note at ' + formatCellCoord(row, col) + '.', 'info');
      return;
    }
    var matching = state.highlights.filter(function passesThrough(item) {
      var cells = getLineCells(
        { row: item.start[0], col: item.start[1] },
        { row: item.end[0], col: item.end[1] }
      );
      return cells.some(function sameCell(pos) {
        return pos.row === row && pos.col === col;
      });
    });
    if (matching.length === 0) {
      return;
    }
    pushUndoSnapshot();
    var removeIds = {};
    matching.forEach(function markRemoval(item) {
      removeIds[item.id] = true;
    });
    state.highlights = state.highlights.filter(function filterOut(item) {
      return !removeIds[item.id];
    });
    if (focusedHighlightId && removeIds[focusedHighlightId]) {
      focusedHighlightId = null;
    }
    saveState();
    renderGridOverlayAndChips();
    showStatus(
      matching.length === 1
        ? 'Removed highlight at ' + formatCellCoord(row, col) + '.'
        : 'Removed ' + matching.length + ' highlights at ' + formatCellCoord(row, col) + '.',
      'info'
    );
  }

  function formatCellCoord(row, col) {
    return String.fromCharCode(65 + row) + String(col + 1);
  }

  // Collision / drowned-out letter badge editor
  function openNoteEditor(row, col) {
    editingNoteCell = { row: row, col: col };
    var key = cellKey(row, col);
    var printed = GRID_ROWS[row].charAt(col);
    noteEditorLabel.textContent =
      'Drowned-out letter at ' + formatCellCoord(row, col) + ' (printed ' + printed + '):';
    noteEditorInput.value = state.collisionNotes[key] || '';
    noteEditorBar.hidden = false;
    noteEditorInput.focus();
    noteEditorInput.select();
  }

  function closeNoteEditor(restoreGridFocus) {
    var prevCell = editingNoteCell;
    editingNoteCell = null;
    noteEditorBar.hidden = true;
    if (restoreGridFocus && prevCell) {
      focusGridCell(prevCell.row, prevCell.col);
    }
  }

  function setCollisionNote(row, col, rawLetter) {
    var key = cellKey(row, col);
    var clean = sanitizeLetter(rawLetter);
    var current = state.collisionNotes[key] || '';
    if (clean === current) {
      return;
    }
    pushUndoSnapshot();
    if (clean) {
      state.collisionNotes[key] = clean;
      showStatus(
        'Marked drowned-out letter "' + clean + '" at ' + formatCellCoord(row, col) + '.',
        'info'
      );
    } else {
      delete state.collisionNotes[key];
      showStatus('Cleared drowned-out letter note at ' + formatCellCoord(row, col) + '.', 'info');
    }
    saveState();
    renderGridState();
  }

  // Tool switching
  function setActiveTool(toolName) {
    activeTool = toolName;
    anchorCell = null;
    previewEndCell = null;
    if (toolName !== 'collision') {
      closeNoteEditor(false);
    }
    gridCanvas.classList.toggle('is-pan-mode', toolName === 'pan');
    toolButtons.forEach(function updateToolBtn(btn) {
      var isSelected = btn.dataset.tool === toolName;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    });
    renderGridOverlayAndChips();
    renderGridState();
  }

  // Grid focus helpers
  function syncFocusedCell(row, col) {
    if (!isInBounds(row, col)) {
      return;
    }
    if (focusedCell.row !== row || focusedCell.col !== col) {
      cellButtons[focusedCell.row][focusedCell.col].tabIndex = -1;
      focusedCell = { row: row, col: col };
    }
    cellButtons[row][col].tabIndex = 0;
  }

  function focusGridCell(row, col) {
    if (!isInBounds(row, col)) {
      return;
    }
    syncFocusedCell(row, col);
    cellButtons[row][col].focus();
    if (anchorCell && activeTool !== 'collision') {
      previewEndCell = snapToNearestRay(anchorCell, focusedCell);
      renderSvgHighlights();
    }
  }

  wordGridEl.addEventListener('focusin', function handleGridFocusIn(event) {
    var cell = cellFromEventTarget(event.target);
    if (!cell) {
      return;
    }
    syncFocusedCell(cell.row, cell.col);
    if (anchorCell && activeTool !== 'collision') {
      previewEndCell = snapToNearestRay(anchorCell, focusedCell);
      renderSvgHighlights();
    }
  });

  function cellFromEventTarget(target) {
    var cellEl = target && target.closest ? target.closest('.grid-cell') : null;
    if (!cellEl) {
      return null;
    }
    var row = Number.parseInt(cellEl.dataset.row, 10);
    var col = Number.parseInt(cellEl.dataset.col, 10);
    if (!isInBounds(row, col)) {
      return null;
    }
    return { row: row, col: col };
  }

  // Grid pointer interactions (drag AND click-start / click-end)
  wordGridEl.addEventListener('pointerdown', function handleGridPointerDown(event) {
    if (event.button !== 0) {
      return;
    }
    var cell = cellFromEventTarget(event.target);
    if (!cell) {
      return;
    }
    focusedHighlightId = null;
    cellButtons[focusedCell.row][focusedCell.col].tabIndex = -1;
    focusedCell = { row: cell.row, col: cell.col };
    cellButtons[cell.row][cell.col].tabIndex = 0;

    if (activeTool === 'collision' || activeTool === 'pan') {
      return;
    }

    // On touch devices, use tap-start -> tap-end in click handler so swipes pan/scroll naturally.
    if (event.pointerType === 'touch') {
      return;
    }

    isPointerDragging = true;
    pointerDownCell = cell;
    pointerMovedBeyondStart = false;
    previewEndCell = cell;
    renderSvgHighlights();
  });

  function handlePointerMove(event) {
    var elem = document.elementFromPoint(event.clientX, event.clientY);
    var hoverCell = cellFromEventTarget(elem) || cellFromEventTarget(event.target);
    if (!hoverCell) {
      return;
    }
    if (isPointerDragging && pointerDownCell) {
      if (hoverCell.row !== pointerDownCell.row || hoverCell.col !== pointerDownCell.col) {
        pointerMovedBeyondStart = true;
      }
      previewEndCell = snapToNearestRay(pointerDownCell, hoverCell);
      renderSvgHighlights();
    } else if (anchorCell && activeTool !== 'collision') {
      previewEndCell = snapToNearestRay(anchorCell, hoverCell);
      renderSvgHighlights();
    }
  }

  wordGridEl.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointermove', function handleWindowPointerMove(event) {
    if (isPointerDragging) {
      handlePointerMove(event);
    }
  });

  function finishPointerDrag() {
    if (!isPointerDragging || !pointerDownCell) {
      return;
    }
    var startCell = pointerDownCell;
    var endCell = previewEndCell || startCell;
    var didDrag =
      pointerMovedBeyondStart &&
      (endCell.row !== startCell.row || endCell.col !== startCell.col);
    isPointerDragging = false;
    pointerDownCell = null;
    pointerMovedBeyondStart = false;

    if (didDrag) {
      suppressNextClick = true;
      window.setTimeout(function clearSuppressFlag() {
        suppressNextClick = false;
      }, 0);
      anchorCell = null;
      previewEndCell = null;
      addHighlight(startCell, endCell, activeTool);
      renderGridState();
    } else {
      previewEndCell = anchorCell ? snapToNearestRay(anchorCell, startCell) : null;
      renderSvgHighlights();
    }
  }

  window.addEventListener('pointerup', finishPointerDrag);
  window.addEventListener('pointercancel', finishPointerDrag);

  wordGridEl.addEventListener('click', function handleGridClick(event) {
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }
    var cell = cellFromEventTarget(event.target);
    if (!cell) {
      return;
    }
    cellButtons[focusedCell.row][focusedCell.col].tabIndex = -1;
    focusedCell = { row: cell.row, col: cell.col };
    cellButtons[cell.row][cell.col].tabIndex = 0;

    if (activeTool === 'pan') {
      return;
    }
    if (activeTool === 'collision') {
      openNoteEditor(cell.row, cell.col);
      return;
    }

    if (!anchorCell) {
      anchorCell = cell;
      previewEndCell = cell;
      showStatus(
        'Start set at ' + formatCellCoord(cell.row, cell.col) + '. Click or drag to the end cell (Escape cancels).',
        'info'
      );
      renderGridState();
      renderSvgHighlights();
      return;
    }

    if (anchorCell.row === cell.row && anchorCell.col === cell.col) {
      anchorCell = null;
      previewEndCell = null;
      showStatus('Cancelled selection.', 'info');
      renderGridState();
      renderSvgHighlights();
      return;
    }

    if (!isCollinear8Dir(anchorCell, cell)) {
      anchorCell = cell;
      previewEndCell = cell;
      showStatus(
        'Not a straight line from previous start; moved start to ' + formatCellCoord(cell.row, cell.col) + '.',
        'info'
      );
      renderGridState();
      renderSvgHighlights();
      return;
    }

    var startCell = anchorCell;
    anchorCell = null;
    previewEndCell = null;
    addHighlight(startCell, cell, activeTool);
    renderGridState();
  });

  // Grid keyboard navigation
  wordGridEl.addEventListener('keydown', function handleGridKeydown(event) {
    var eventCell = cellFromEventTarget(event.target);
    if (eventCell) {
      syncFocusedCell(eventCell.row, eventCell.col);
    }
    var row = focusedCell.row;
    var col = focusedCell.col;

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      focusGridCell(Math.max(0, row - 1), col);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      focusGridCell(Math.min(GRID_SIZE - 1, row + 1), col);
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusGridCell(row, Math.max(0, col - 1));
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusGridCell(row, Math.min(GRID_SIZE - 1, col + 1));
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (activeTool === 'collision') {
        openNoteEditor(row, col);
        return;
      }
      if (!anchorCell) {
        anchorCell = { row: row, col: col };
        previewEndCell = { row: row, col: col };
        showStatus(
          'Start set at ' + formatCellCoord(row, col) + '. Move with arrow keys and press Enter/Space to finish.',
          'info'
        );
        renderGridState();
        renderSvgHighlights();
      } else if (anchorCell.row === row && anchorCell.col === col) {
        anchorCell = null;
        previewEndCell = null;
        showStatus('Cancelled selection.', 'info');
        renderGridState();
        renderSvgHighlights();
      } else if (isCollinear8Dir(anchorCell, focusedCell)) {
        var startPos = anchorCell;
        anchorCell = null;
        previewEndCell = null;
        addHighlight(startPos, focusedCell, activeTool);
        renderGridState();
      } else {
        showStatus('End cell must be horizontal, vertical, or diagonal from the start cell.', 'error');
      }
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      removeAtFocusedCell(row, col);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      if (anchorCell || previewEndCell || focusedHighlightId) {
        anchorCell = null;
        previewEndCell = null;
        focusedHighlightId = null;
        showStatus('', 'info');
        renderGridState();
        renderSvgHighlights();
      }
      return;
    }
    if (
      activeTool === 'collision' &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      /^[a-zA-Z]$/.test(event.key)
    ) {
      event.preventDefault();
      setCollisionNote(row, col, event.key);
    }
  });

  // Rendering functions
  function computeCellCrossings() {
    var counts = {};
    state.highlights.forEach(function tallyHighlight(item) {
      var cells = getLineCells(
        { row: item.start[0], col: item.start[1] },
        { row: item.end[0], col: item.end[1] }
      );
      cells.forEach(function tallyCell(pos) {
        var key = cellKey(pos.row, pos.col);
        counts[key] = (counts[key] || 0) + 1;
      });
    });
    return counts;
  }

  function renderSvgHighlights() {
    var measuredWidth = wordGridEl.getBoundingClientRect().width;
    var cellSize =
      measuredWidth > 0
        ? measuredWidth / GRID_SIZE
        : parseFloat(getComputedStyle(gridStage).getPropertyValue('--cell-size'));
    if (!Number.isFinite(cellSize) || cellSize <= 0) {
      cellSize = 34;
    }
    var boardPx = GRID_SIZE * cellSize;
    highlightSvg.setAttribute('viewBox', '0 0 ' + boardPx + ' ' + boardPx);
    highlightSvg.innerHTML = '';

    var ns = 'http://www.w3.org/2000/svg';
    var pillThickness = Math.max(14, cellSize * 0.78);

    function drawCapsule(start, end, category, isPreview, isFocused) {
      var x1 = (start[1] + 0.5) * cellSize;
      var y1 = (start[0] + 0.5) * cellSize;
      var x2 = (end[1] + 0.5) * cellSize;
      var y2 = (end[0] + 0.5) * cellSize;
      var cx = (x1 + x2) / 2;
      var cy = (y1 + y2) / 2;
      var distance = Math.hypot(x2 - x1, y2 - y1);
      var length = distance + pillThickness;
      var angleDeg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;

      var strokeColor =
        category === 'negative'
          ? isPreview
            ? 'var(--preview-neg-stroke)'
            : 'var(--neg-stroke)'
          : isPreview
            ? 'var(--preview-pos-stroke)'
            : 'var(--pos-stroke)';
      var fillColor = category === 'negative' ? 'var(--neg-fill)' : 'var(--pos-fill)';

      var capsule = document.createElementNS(ns, 'rect');
      capsule.setAttribute('x', String(cx - length / 2));
      capsule.setAttribute('y', String(cy - pillThickness / 2));
      capsule.setAttribute('width', String(length));
      capsule.setAttribute('height', String(pillThickness));
      capsule.setAttribute('rx', String(pillThickness / 2));
      capsule.setAttribute('ry', String(pillThickness / 2));
      capsule.setAttribute('fill', fillColor);
      capsule.setAttribute('stroke', strokeColor);
      capsule.setAttribute('stroke-width', isFocused ? '2.8' : '1.8');
      if (isPreview) {
        capsule.setAttribute('stroke-dasharray', '5 4');
        capsule.setAttribute('opacity', '0.8');
      } else {
        capsule.setAttribute('stroke-opacity', isFocused ? '1' : '0.82');
      }
      if (angleDeg !== 0) {
        capsule.setAttribute('transform', 'rotate(' + angleDeg + ' ' + cx + ' ' + cy + ')');
      }
      highlightSvg.appendChild(capsule);
    }

    state.highlights.forEach(function drawSaved(item) {
      drawCapsule(item.start, item.end, item.category, false, item.id === focusedHighlightId);
    });

    if (isPointerDragging && pointerDownCell && previewEndCell) {
      drawCapsule(
        [pointerDownCell.row, pointerDownCell.col],
        [previewEndCell.row, previewEndCell.col],
        activeTool,
        true,
        false
      );
    } else if (anchorCell && previewEndCell && activeTool !== 'collision') {
      drawCapsule(
        [anchorCell.row, anchorCell.col],
        [previewEndCell.row, previewEndCell.col],
        activeTool,
        true,
        false
      );
    }
  }

  function renderGridState() {
    var crossings = computeCellCrossings();
    var crossingCount = 0;
    var noteCount = 0;

    var chipCellSet = {};
    if (focusedHighlightId !== null) {
      var found = state.highlights.find(function findById(item) {
        return item.id === focusedHighlightId;
      });
      if (found) {
        getLineCells(
          { row: found.start[0], col: found.start[1] },
          { row: found.end[0], col: found.end[1] }
        ).forEach(function addChipCell(pos) {
          chipCellSet[cellKey(pos.row, pos.col)] = true;
        });
      }
    }

    for (var row = 0; row < GRID_SIZE; row += 1) {
      for (var col = 0; col < GRID_SIZE; col += 1) {
        var key = cellKey(row, col);
        var btn = cellButtons[row][col];
        var printed = GRID_ROWS[row].charAt(col);
        var noteLetter = state.collisionNotes[key] || '';
        var isCrossing = (crossings[key] || 0) >= 2;
        var isAnchor = Boolean(anchorCell && anchorCell.row === row && anchorCell.col === col);

        if (isCrossing) {
          crossingCount += 1;
        }
        if (noteLetter) {
          noteCount += 1;
        }

        btn.classList.toggle('is-crossing', isCrossing);
        btn.classList.toggle('is-anchor', isAnchor);
        btn.classList.toggle('has-note', Boolean(noteLetter));
        btn.classList.toggle('is-chip-focused', Boolean(chipCellSet[key]));

        var badge = btn.querySelector('.drowned-badge');
        if (badge) {
          badge.hidden = !noteLetter;
          badge.textContent = noteLetter;
        }

        var label = 'Row ' + (row + 1) + ', column ' + (col + 1) + ', letter ' + printed;
        if (isCrossing) {
          label += ', intersection';
        }
        if (noteLetter) {
          label += ', drowned-out note ' + noteLetter;
        }
        btn.setAttribute('aria-label', label);
      }
    }

    highlightsChip.textContent =
      state.highlights.length === 1 ? '1 highlight' : state.highlights.length + ' highlights';
    crossingsChip.textContent = crossingCount === 1 ? '1 crossing' : crossingCount + ' crossings';
    notesChip.textContent =
      noteCount === 1 ? '1 drowned-out note' : noteCount + ' drowned-out notes';
    clearHighlightsBtn.disabled = state.highlights.length === 0;
  }

  function renderHighlightChips() {
    highlightsListEl.innerHTML = '';
    if (state.highlights.length === 0) {
      var emptySpan = document.createElement('span');
      emptySpan.className = 'empty-hint';
      emptySpan.textContent = 'No highlights yet. Drag or click two cells to mark a word.';
      highlightsListEl.appendChild(emptySpan);
      return;
    }

    state.highlights.forEach(function renderChip(item) {
      var chip = document.createElement('span');
      chip.className = 'hl-chip is-' + item.category;

      var focusBtn = document.createElement('button');
      focusBtn.type = 'button';
      focusBtn.className = 'hl-chip-focus';
      var wordText = readLineText(
        { row: item.start[0], col: item.start[1] },
        { row: item.end[0], col: item.end[1] }
      );
      var rangeText =
        formatCellCoord(item.start[0], item.start[1]) +
        '→' +
        formatCellCoord(item.end[0], item.end[1]);
      focusBtn.textContent = wordText;
      focusBtn.title = (item.category === 'positive' ? 'Positive' : 'Negative') + ' · ' + rangeText;
      focusBtn.setAttribute(
        'aria-label',
        'Highlight ' + wordText + ' from ' + rangeText + ', click to focus on grid'
      );
      focusBtn.addEventListener('click', function handleFocusChip() {
        focusedHighlightId = focusedHighlightId === item.id ? null : item.id;
        renderGridOverlayAndChips();
      });

      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'hl-chip-remove';
      removeBtn.textContent = '×';
      removeBtn.setAttribute('aria-label', 'Remove highlight ' + wordText);
      removeBtn.addEventListener('click', function handleRemoveChip() {
        removeHighlightById(item.id);
      });

      chip.appendChild(focusBtn);
      chip.appendChild(removeBtn);
      highlightsListEl.appendChild(chip);
    });
  }

  function renderGridOverlayAndChips() {
    renderSvgHighlights();
    renderGridState();
    renderHighlightChips();
  }

  function renderReviewPairs() {
    REVIEW_PAIRS.forEach(function syncPairInputs(pair) {
      var inputs = pairLetterInputs[pair.id];
      var chars = state.pairInputs[pair.id];
      for (var idx = 0; idx < pair.missingLength; idx += 1) {
        if (inputs[idx].value !== chars[idx]) {
          inputs[idx].value = chars[idx];
        }
      }
    });
    renderDrownedSync();
    updatePairsProgress();
  }

  function renderDrownedSync() {
    REVIEW_PAIRS.forEach(function syncDrownedPair(pair) {
      var slotIdx = pair.id - 1;
      var value = state.drownedLetters[slotIdx];
      if (pairDrownedInputs[pair.id].value !== value) {
        pairDrownedInputs[pair.id].value = value;
      }
      if (finalSlotInputs[slotIdx].value !== value) {
        finalSlotInputs[slotIdx].value = value;
      }
    });
  }

  function updatePairsProgress() {
    var completeCount = 0;
    REVIEW_PAIRS.forEach(function checkComplete(pair) {
      var wordFilled = state.pairInputs[pair.id].every(function hasChar(ch) {
        return Boolean(ch);
      });
      var drownedFilled = Boolean(state.drownedLetters[pair.id - 1]);
      if (wordFilled && drownedFilled) {
        completeCount += 1;
      }
    });
    pairsProgressChip.textContent = completeCount + ' / 8 complete';
  }

  function renderRevealedSection() {
    if (!state.revealed) {
      revealedSectionEl.hidden = true;
      revealedSectionEl.innerHTML = '';
      revealAnswerBtn.textContent = 'Reveal Answer';
      return;
    }

    revealAnswerBtn.textContent = 'Hide Answer';
    revealedSectionEl.hidden = false;

    var rowsHtml = VERIFIED_SOLUTION.pairs
      .map(function buildRowHtml(pair) {
        return (
          '<tr>' +
          '<td class="mono">' +
          pair.id +
          '</td>' +
          '<td class="mono">' +
          pair.givenWord +
          '</td>' +
          '<td class="mono">' +
          pair.missingWord +
          '</td>' +
          '<td class="mono">' +
          formatCellCoord(pair.collisionCell[0], pair.collisionCell[1]) +
          '</td>' +
          '<td class="mono">' +
          pair.printedLetter +
          '</td>' +
          '<td><span class="revealed-drowned-pill">' +
          pair.drownedOutLetter +
          '</span></td>' +
          '</tr>'
        );
      })
      .join('');

    revealedSectionEl.innerHTML =
      '<div class="section-header">' +
      '<h2 id="revealed-heading" class="section-title">Solution Walkthrough</h2>' +
      '<button id="hide-revealed-btn" type="button" class="btn btn-secondary btn-compact">Hide Answer</button>' +
      '</div>' +
      '<div class="revealed-answer-banner">' +
      '<span class="revealed-answer-word">' +
      VERIFIED_SOLUTION.finalAnswer +
      '</span>' +
      '<p class="revealed-pun-note">' +
      VERIFIED_SOLUTION.explanation +
      '</p>' +
      '</div>' +
      '<div class="revealed-table-wrap">' +
      '<table class="revealed-table">' +
      '<thead><tr>' +
      '<th>#</th><th>Given Word</th><th>Hidden Opposite</th><th>Collision</th><th>Printed</th><th>Drowned Out</th>' +
      '</tr></thead>' +
      '<tbody>' +
      rowsHtml +
      '</tbody></table></div>';

    var hideBtn = document.getElementById('hide-revealed-btn');
    if (hideBtn) {
      hideBtn.addEventListener('click', hideRevealedAnswer);
    }
  }

  function renderCoordsToggle() {
    showCoordsToggle.checked = state.showCoords;
    gridStage.classList.toggle('show-coords', state.showCoords);
  }

  function renderScratchpad() {
    if (scratchpadTextarea.value !== state.scratchpad) {
      scratchpadTextarea.value = state.scratchpad;
    }
  }

  function renderAll() {
    renderCoordsToggle();
    renderGridOverlayAndChips();
    renderReviewPairs();
    renderScratchpad();
    renderRevealedSection();
    updateHistoryButtons();
  }

  // Final Answer checker (never leaks the solution)
  function checkFinalAnswer() {
    var entered = state.drownedLetters.join('').toUpperCase().trim();
    if (entered.length < REVIEW_PAIRS.length) {
      answerFeedbackEl.hidden = false;
      answerFeedbackEl.className = 'answer-feedback is-error';
      answerFeedbackEl.textContent =
        'Enter all 8 letters (' + entered.length + ' / 8 filled) before checking.';
      return;
    }
    if (entered === VERIFIED_SOLUTION.finalAnswer) {
      answerFeedbackEl.hidden = false;
      answerFeedbackEl.className = 'answer-feedback is-success';
      answerFeedbackEl.textContent = 'Correct! That matches the puzzle answer.';
    } else {
      answerFeedbackEl.hidden = false;
      answerFeedbackEl.className = 'answer-feedback is-error';
      answerFeedbackEl.textContent =
        'Not quite right yet — double-check your collided review words and drowned-out letters.';
    }
  }

  // Reveal Answer modal & confirmation flow
  function openAnswerModal() {
    lastModalTrigger = document.activeElement;
    answerModal.hidden = false;
    answerCancelBtn.focus();
  }

  function closeAnswerModal() {
    answerModal.hidden = true;
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus();
    }
    lastModalTrigger = null;
  }

  function confirmRevealAnswer() {
    // Capture the pre-reveal history entry before replacing preRevealSnapshot so Undo/Redo keep it atomic.
    pushUndoSnapshot();
    preRevealSnapshot = cloneState(state);
    clearTransientHighlights();

    var solvedHighlights = [];
    var solvedNotes = {};
    var solvedPairInputs = createEmptyPairInputs();
    var solvedDrowned = createEmptyDrownedLetters();
    var nextId = 1;

    VERIFIED_SOLUTION.pairs.forEach(function populateSolvedPair(pair) {
      solvedHighlights.push({
        id: nextId,
        category: 'positive',
        start: [pair.posStart[0], pair.posStart[1]],
        end: [pair.posEnd[0], pair.posEnd[1]],
      });
      nextId += 1;
      solvedHighlights.push({
        id: nextId,
        category: 'negative',
        start: [pair.negStart[0], pair.negStart[1]],
        end: [pair.negEnd[0], pair.negEnd[1]],
      });
      nextId += 1;

      solvedNotes[cellKey(pair.collisionCell[0], pair.collisionCell[1])] = pair.drownedOutLetter;
      for (var idx = 0; idx < pair.missingWord.length; idx += 1) {
        solvedPairInputs[pair.id][idx] = pair.missingWord.charAt(idx);
      }
      solvedDrowned[pair.id - 1] = pair.drownedOutLetter;
    });

    state.highlights = solvedHighlights;
    state.collisionNotes = solvedNotes;
    state.pairInputs = solvedPairInputs;
    state.drownedLetters = solvedDrowned;
    state.nextHighlightId = nextId;
    state.revealed = true;

    saveState();
    closeAnswerModal();
    renderAll();
    showStatus(
      'Solution revealed: all 16 review words, 8 drowned-out badges, and final answer filled in.',
      'success'
    );
  }

  function hideRevealedAnswer() {
    if (preRevealSnapshot) {
      pushUndoSnapshot();
      var preservedCoords = state.showCoords;
      var preservedScratchpad = state.scratchpad;
      state = cloneState(preRevealSnapshot);
      state.showCoords = preservedCoords;
      state.scratchpad = preservedScratchpad;
      preRevealSnapshot = null;
      clearTransientHighlights();
      saveState();
      renderAll();
      showStatus('Answer hidden. Previous work restored.', 'info');
    } else {
      pushUndoSnapshot();
      state.revealed = false;
      clearTransientHighlights();
      saveState();
      renderAll();
      showStatus(
        'Solution walkthrough hidden. No saved pre-reveal snapshot was found, so the current board entries remain — click Reset to clear.',
        'info'
      );
    }
  }

  function resetPuzzle() {
    var hasWork =
      state.highlights.length > 0 ||
      Object.keys(state.collisionNotes).length > 0 ||
      state.drownedLetters.some(Boolean) ||
      REVIEW_PAIRS.some(function hasPairData(pair) {
        return state.pairInputs[pair.id].some(Boolean);
      }) ||
      state.revealed;

    if (hasWork) {
      pushUndoSnapshot();
    }
    var preservedCoords = state.showCoords;
    var preservedScratchpad = state.scratchpad;
    state = createEmptyState();
    state.showCoords = preservedCoords;
    state.scratchpad = preservedScratchpad;
    preRevealSnapshot = null;
    clearTransientHighlights();
    saveState();
    renderAll();
    showStatus('Board and review pairs reset to blank. Click Undo to restore.', 'info');
  }

  // Event wiring
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', function handleThemeClick() {
      var currentTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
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
    window
      .matchMedia('(prefers-color-scheme: dark)')
      .addEventListener('change', function handleSystemTheme(event) {
        var saved = null;
        try {
          saved = window.localStorage.getItem(THEME_STORAGE_KEY);
        } catch (storageError) {
          saved = null;
        }
        if (saved !== 'dark' && saved !== 'light') {
          applyTheme(event.matches ? 'dark' : 'light', false);
        }
      });
  }

  toolButtons.forEach(function wireToolButton(btn) {
    btn.addEventListener('click', function handleToolClick() {
      setActiveTool(btn.dataset.tool);
    });
  });

  undoBtn.addEventListener('click', performUndo);
  redoBtn.addEventListener('click', performRedo);
  resetBtn.addEventListener('click', resetPuzzle);

  revealAnswerBtn.addEventListener('click', function handleRevealButton() {
    if (state.revealed) {
      hideRevealedAnswer();
    } else {
      openAnswerModal();
    }
  });

  answerCancelBtn.addEventListener('click', closeAnswerModal);
  answerConfirmBtn.addEventListener('click', confirmRevealAnswer);
  answerModal.addEventListener('click', function handleBackdropClick(event) {
    if (event.target === answerModal) {
      closeAnswerModal();
    }
  });

  showCoordsToggle.addEventListener('change', function handleCoordsChange() {
    state.showCoords = Boolean(showCoordsToggle.checked);
    saveState();
    renderCoordsToggle();
    renderSvgHighlights();
  });

  clearHighlightsBtn.addEventListener('click', function handleClearHighlights() {
    if (state.highlights.length === 0) {
      return;
    }
    pushUndoSnapshot();
    state.highlights = [];
    focusedHighlightId = null;
    anchorCell = null;
    previewEndCell = null;
    saveState();
    renderGridOverlayAndChips();
    showStatus('Cleared all highlights. Click Undo to restore.', 'info');
  });

  noteEditorInput.addEventListener('input', function handleNoteEditorInput(event) {
    if (!editingNoteCell) {
      return;
    }
    var clean = sanitizeLetter(event.target.value || '');
    event.target.value = clean;
    setCollisionNote(editingNoteCell.row, editingNoteCell.col, clean);
  });

  noteEditorInput.addEventListener('keydown', function handleNoteEditorKeydown(event) {
    if (!editingNoteCell) {
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      noteEditorInput.value = '';
      setCollisionNote(editingNoteCell.row, editingNoteCell.col, '');
    } else if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      closeNoteEditor(true);
    }
  });

  noteEditorClearBtn.addEventListener('click', function handleNoteClear() {
    if (!editingNoteCell) {
      return;
    }
    noteEditorInput.value = '';
    setCollisionNote(editingNoteCell.row, editingNoteCell.col, '');
    closeNoteEditor(true);
  });

  noteEditorCloseBtn.addEventListener('click', function handleNoteClose() {
    closeNoteEditor(true);
  });

  checkAnswerBtn.addEventListener('click', checkFinalAnswer);
  clearAnswerBtn.addEventListener('click', function handleClearAnswer() {
    if (!state.drownedLetters.some(Boolean)) {
      return;
    }
    pushUndoSnapshot();
    state.drownedLetters = createEmptyDrownedLetters();
    clearAnswerFeedback();
    saveState();
    renderDrownedSync();
    updatePairsProgress();
  });

  scratchpadTextarea.addEventListener('input', function handleScratchpadInput(event) {
    state.scratchpad = event.target.value;
    saveState();
  });

  document.addEventListener('focusin', function handleMobileInputFocus(event) {
    var target = event.target;
    if (!target || (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA')) {
      return;
    }
    if (window.matchMedia && window.matchMedia('(max-width: 720px)').matches) {
      window.setTimeout(function scrollFocusedInput() {
        target.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 220);
    }
  });

  function applyZoomLevel(level, persist) {
    var safeLevel = level === '1.5' || level === '2' ? level : '1';
    gridStage.dataset.zoom = safeLevel;
    zoomButtons.forEach(function updateZoomBtn(zBtn) {
      var isActive = zBtn.dataset.zoom === safeLevel;
      zBtn.classList.toggle('is-active', isActive);
      zBtn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    if (persist) {
      try {
        window.sessionStorage.setItem(ZOOM_STORAGE_KEY, safeLevel);
      } catch (storageErr) {
        // Ignore session storage errors.
      }
    }
    window.requestAnimationFrame(renderSvgHighlights);
  }

  zoomButtons.forEach(function wireZoomButton(zBtn) {
    zBtn.addEventListener('click', function handleZoomClick() {
      applyZoomLevel(zBtn.dataset.zoom, true);
    });
  });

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

  if (scratchpadDetails) {
    scratchpadDetails.addEventListener('toggle', function handleDetailsToggle() {
      // Keep layout smooth; no persistence mutation needed.
    });
  }

  // Global keyboard shortcuts (Undo/Redo + modal Escape/focus containment)
  document.addEventListener('keydown', function handleGlobalKeydown(event) {
    if (!answerModal.hidden) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeAnswerModal();
        return;
      }
      if (event.key === 'Tab') {
        var focusable = [answerCancelBtn, answerConfirmBtn];
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    var isMod = event.metaKey || event.ctrlKey;
    if (isMod && event.key.toLowerCase() === 'z') {
      var activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (activeTag === 'TEXTAREA') {
        return;
      }
      event.preventDefault();
      if (event.shiftKey) {
        performRedo();
      } else {
        performUndo();
      }
      return;
    }
    if (isMod && event.key.toLowerCase() === 'y') {
      var tag = document.activeElement ? document.activeElement.tagName : '';
      if (tag === 'TEXTAREA') {
        return;
      }
      event.preventDefault();
      performRedo();
    }
  });

  window.addEventListener('resize', function handleResize() {
    renderSvgHighlights();
  });

  // Boot
  syncThemeFromStorage();
  state = loadState();
  buildCoordinateHeaders();
  buildWordGrid();
  buildReviewPairs();
  buildFinalAnswerStrip();
  renderAll();
})();
