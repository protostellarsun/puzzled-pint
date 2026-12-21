(function initOnTheVergeOfSummerApp() {
  'use strict';

  var THEME_STORAGE_KEY = 'puzzled-pint-theme';
  var STATE_STORAGE_KEY = 'pp-calvin-hobbes-verge-of-summer-v1';
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var DRAG_THRESHOLD_PX = 8;
  var MAX_HISTORY_ENTRIES = 120;
  var ANSWER_WORD_LENGTHS = [6, 2];
  var TOTAL_ANSWER_LENGTH = 8;

  // Exact 3x3 dot-grid edges verified against CalvinHobbes_Location.pdf.
  // Coordinates use x = 0..2 (left to right) and y = 0..2 (top to bottom).
  var LEFT_PIECES = [
    { id: 'L1', number: 1, label: '1.', row: 0, col: 0, edges: [[[0, 0], [1, 0]], [[1, 1], [1, 2]]] },
    { id: 'L2', number: 2, label: '2.', row: 0, col: 1, edges: [[[0, 1], [0, 2]], [[0, 1], [1, 1]], [[1, 0], [2, 1]]] },
    { id: 'L3', number: 3, label: '3.', row: 1, col: 0, edges: [[[0, 0], [0, 1]], [[0, 1], [0, 2]], [[1, 1], [2, 0]]] },
    { id: 'L4', number: 4, label: '4.', row: 1, col: 1, edges: [[[0, 0], [1, 0]], [[1, 1], [1, 2]], [[1, 2], [2, 2]]] },
    { id: 'L5', number: 5, label: '5.', row: 2, col: 0, edges: [[[0, 0], [1, 1]], [[0, 1], [0, 2]], [[2, 1], [2, 2]]] },
    { id: 'L6', number: 6, label: '6.', row: 2, col: 1, edges: [[[0, 0], [0, 1]], [[0, 2], [1, 2]], [[1, 0], [2, 0]], [[1, 1], [2, 1]]] },
    { id: 'L7', number: 7, label: '7.', row: 3, col: 0, edges: [[[0, 0], [0, 1]], [[0, 2], [1, 2]], [[1, 0], [2, 1]]] },
    { id: 'L8', number: 8, label: '8.', row: 3, col: 1, edges: [[[0, 0], [0, 1]], [[0, 2], [1, 2]], [[1, 0], [2, 0]], [[2, 1], [2, 2]]] },
    { id: 'L9', number: 9, label: '9.', row: 4, col: 0, edges: [[[0, 0], [0, 1]], [[1, 1], [1, 2]], [[2, 0], [2, 1]]] },
    { id: 'L10', number: 10, label: '10.', row: 4, col: 1, edges: [[[0, 0], [1, 1]], [[1, 1], [2, 2]]] },
  ];

  // R7 includes the top-right horizontal stroke (1,0)-(2,0) rendered as a Bezier in the PDF.
  var RIGHT_PIECES = [
    { id: 'R1', index: 1, row: 0, col: 0, edges: [[[0, 2], [1, 2]], [[1, 0], [1, 1]], [[1, 0], [2, 0]]] },
    { id: 'R2', index: 2, row: 0, col: 1, edges: [[[0, 1], [1, 1]], [[1, 1], [2, 2]]] },
    { id: 'R3', index: 3, row: 1, col: 0, edges: [[[0, 0], [1, 0]], [[0, 1], [0, 2]], [[1, 2], [2, 1]]] },
    { id: 'R4', index: 4, row: 1, col: 1, edges: [[[0, 0], [1, 0]], [[0, 1], [0, 2]], [[1, 2], [2, 2]], [[2, 0], [2, 1]]] },
    { id: 'R5', index: 5, row: 2, col: 0, edges: [[[0, 1], [0, 2]], [[0, 2], [1, 2]], [[1, 2], [2, 2]], [[2, 1], [2, 2]]] },
    { id: 'R6', index: 6, row: 2, col: 1, edges: [[[0, 1], [1, 0]], [[1, 1], [2, 1]], [[2, 1], [2, 2]]] },
    { id: 'R7', index: 7, row: 3, col: 0, edges: [[[1, 0], [1, 1]], [[1, 0], [2, 0]]] },
    { id: 'R8', index: 8, row: 3, col: 1, edges: [[[0, 0], [0, 1]], [[0, 1], [0, 2]], [[2, 0], [2, 1]], [[2, 1], [2, 2]]] },
    { id: 'R9', index: 9, row: 4, col: 0, edges: [[[0, 0], [0, 1]], [[1, 1], [2, 2]], [[2, 0], [2, 1]]] },
    { id: 'R10', index: 10, row: 4, col: 1, edges: [[[0, 0], [1, 0]], [[0, 1], [0, 2]], [[1, 2], [2, 2]], [[2, 1], [2, 2]]] },
  ];

  // Verified zero-overlap bijection solution, injected into the DOM only after confirmation.
  var VERIFIED_SOLUTION = {
    pairings: {
      L1: 'R7',
      L2: 'R6',
      L3: 'R2',
      L4: 'R1',
      L5: 'R9',
      L6: 'R10',
      L7: 'R3',
      L8: 'R4',
      L9: 'R5',
      L10: 'R8',
    },
    susieLetters: ['T', 'A', 'K', 'I', 'N', 'G', 'D', 'O', 'W', 'N'],
    answerLetters: ['G', 'I', 'V', 'I', 'N', 'G', 'U', 'P'],
    finalAnswerCompact: 'GIVINGUP',
    mappingSummary: '1+R7=T, 2+R6=A, 3+R2=K, 4+R1=I, 5+R9=N, 6+R10=G, 7+R3=D, 8+R4=O, 9+R5=W, 10+R8=N',
  };

  var LEFT_BY_ID = {};
  var RIGHT_BY_ID = {};
  var VALID_LEFT_IDS = {};
  var VALID_RIGHT_IDS = {};

  LEFT_PIECES.forEach(function indexLeftPiece(piece) {
    LEFT_BY_ID[piece.id] = piece;
    VALID_LEFT_IDS[piece.id] = true;
  });

  RIGHT_PIECES.forEach(function indexRightPiece(piece) {
    RIGHT_BY_ID[piece.id] = piece;
    VALID_RIGHT_IDS[piece.id] = true;
  });

  // Normalize undirected edge endpoints so (a,b) and (b,a) compare identically.
  function normalizeEdgeKey(edge) {
    var first = edge[0];
    var second = edge[1];
    var firstKey = first[0] + ',' + first[1];
    var secondKey = second[0] + ',' + second[1];
    return firstKey <= secondKey ? firstKey + '-' + secondKey : secondKey + '-' + firstKey;
  }

  function getEdgeOverlapSet(leftPiece, rightPiece) {
    var overlapKeys = {};
    if (!leftPiece || !rightPiece) {
      return overlapKeys;
    }
    var leftEdgeKeys = {};
    leftPiece.edges.forEach(function addLeftEdge(edge) {
      leftEdgeKeys[normalizeEdgeKey(edge)] = true;
    });
    rightPiece.edges.forEach(function checkRightEdge(edge) {
      var key = normalizeEdgeKey(edge);
      if (leftEdgeKeys[key]) {
        overlapKeys[key] = true;
      }
    });
    return overlapKeys;
  }

  function countOverlapEdges(overlapKeys) {
    return Object.keys(overlapKeys).length;
  }

  function dotCoordToSvg(coord) {
    return 20 + coord * 30;
  }

  function createSvgElement(tagName, attrs) {
    var node = document.createElementNS(SVG_NS, tagName);
    if (attrs) {
      Object.keys(attrs).forEach(function applyAttr(attrName) {
        node.setAttribute(attrName, String(attrs[attrName]));
      });
    }
    return node;
  }

  function buildDotGridSvg(leftPiece, rightPiece, options) {
    var opts = options || {};
    var svg = createSvgElement('svg', {
      viewBox: '0 0 100 100',
      class: 'dot-grid-svg',
      'aria-hidden': 'true',
    });

    // Draw the 3x3 reference dots underneath strokes.
    for (var rowIdx = 0; rowIdx < 3; rowIdx += 1) {
      for (var colIdx = 0; colIdx < 3; colIdx += 1) {
        svg.appendChild(
          createSvgElement('circle', {
            cx: dotCoordToSvg(colIdx),
            cy: dotCoordToSvg(rowIdx),
            r: 4.1,
            class: 'grid-dot',
          })
        );
      }
    }

    var pairedOverlaps = getEdgeOverlapSet(leftPiece, rightPiece);
    var previewLeft = opts.previewLeft || null;
    var previewRight = opts.previewRight || null;
    var previewOverlaps = {};

    if (leftPiece && previewRight) {
      previewOverlaps = getEdgeOverlapSet(leftPiece, previewRight);
    } else if (previewLeft && rightPiece) {
      previewOverlaps = getEdgeOverlapSet(previewLeft, rightPiece);
    }

    if (leftPiece) {
      leftPiece.edges.forEach(function drawLeftEdge(edge) {
        var key = normalizeEdgeKey(edge);
        if (pairedOverlaps[key]) {
          return;
        }
        svg.appendChild(
          createSvgElement('line', {
            x1: dotCoordToSvg(edge[0][0]),
            y1: dotCoordToSvg(edge[0][1]),
            x2: dotCoordToSvg(edge[1][0]),
            y2: dotCoordToSvg(edge[1][1]),
            class: 'stroke-left',
          })
        );
      });
    }

    if (rightPiece) {
      rightPiece.edges.forEach(function drawRightEdge(edge) {
        var key = normalizeEdgeKey(edge);
        if (pairedOverlaps[key]) {
          return;
        }
        svg.appendChild(
          createSvgElement('line', {
            x1: dotCoordToSvg(edge[0][0]),
            y1: dotCoordToSvg(edge[0][1]),
            x2: dotCoordToSvg(edge[1][0]),
            y2: dotCoordToSvg(edge[1][1]),
            class: 'stroke-right',
          })
        );
      });
    }

    // Highlight colliding edges strictly in red on active pairings.
    if (leftPiece && rightPiece) {
      leftPiece.edges.forEach(function drawCollisionEdge(edge) {
        var key = normalizeEdgeKey(edge);
        if (!pairedOverlaps[key]) {
          return;
        }
        svg.appendChild(
          createSvgElement('line', {
            x1: dotCoordToSvg(edge[0][0]),
            y1: dotCoordToSvg(edge[0][1]),
            x2: dotCoordToSvg(edge[1][0]),
            y2: dotCoordToSvg(edge[1][1]),
            class: 'stroke-overlap',
          })
        );
      });
    }

    // Render live translucent ghost overlay for candidate previews.
    if (previewRight) {
      previewRight.edges.forEach(function drawGhostRightEdge(edge) {
        var key = normalizeEdgeKey(edge);
        svg.appendChild(
          createSvgElement('line', {
            x1: dotCoordToSvg(edge[0][0]),
            y1: dotCoordToSvg(edge[0][1]),
            x2: dotCoordToSvg(edge[1][0]),
            y2: dotCoordToSvg(edge[1][1]),
            class: previewOverlaps[key] ? 'stroke-ghost-overlap' : 'stroke-ghost',
          })
        );
      });
    }

    if (previewLeft) {
      previewLeft.edges.forEach(function drawGhostLeftEdge(edge) {
        var key = normalizeEdgeKey(edge);
        svg.appendChild(
          createSvgElement('line', {
            x1: dotCoordToSvg(edge[0][0]),
            y1: dotCoordToSvg(edge[0][1]),
            x2: dotCoordToSvg(edge[1][0]),
            y2: dotCoordToSvg(edge[1][1]),
            class: previewOverlaps[key] ? 'stroke-ghost-overlap' : 'stroke-ghost-left',
          })
        );
      });
    }

    return svg;
  }

  function createEmptyState() {
    return {
      pairings: {},
      susieLetters: ['', '', '', '', '', '', '', '', '', ''],
      answerLetters: ['', '', '', '', '', '', '', ''],
      dimUsed: true,
      showRightLabels: true,
      revealed: false,
    };
  }

  function cloneSnapshot(source) {
    return {
      pairings: Object.assign({}, source.pairings),
      susieLetters: source.susieLetters.slice(),
      answerLetters: source.answerLetters.slice(),
      dimUsed: Boolean(source.dimUsed),
      showRightLabels: Boolean(source.showRightLabels),
      revealed: Boolean(source.revealed),
    };
  }

  function sanitizeLetter(rawValue) {
    var cleaned = String(rawValue || '').toUpperCase().replace(/[^A-Z]/g, '');
    return cleaned.length > 0 ? cleaned.charAt(cleaned.length - 1) : '';
  }

  function sanitizeState(rawData) {
    var clean = createEmptyState();
    if (!rawData || typeof rawData !== 'object') {
      return clean;
    }

    if (rawData.pairings && typeof rawData.pairings === 'object') {
      var usedRights = {};
      LEFT_PIECES.forEach(function copyPairing(piece) {
        var rightId = rawData.pairings[piece.id];
        if (typeof rightId === 'string' && VALID_RIGHT_IDS[rightId] && !usedRights[rightId]) {
          clean.pairings[piece.id] = rightId;
          usedRights[rightId] = true;
        }
      });
    }

    if (Array.isArray(rawData.susieLetters)) {
      for (var susieIdx = 0; susieIdx < 10; susieIdx += 1) {
        clean.susieLetters[susieIdx] = sanitizeLetter(rawData.susieLetters[susieIdx]);
      }
    }

    if (Array.isArray(rawData.answerLetters)) {
      for (var ansIdx = 0; ansIdx < TOTAL_ANSWER_LENGTH; ansIdx += 1) {
        clean.answerLetters[ansIdx] = sanitizeLetter(rawData.answerLetters[ansIdx]);
      }
    }

    if (typeof rawData.dimUsed === 'boolean') {
      clean.dimUsed = rawData.dimUsed;
    }

    if (typeof rawData.showRightLabels === 'boolean') {
      clean.showRightLabels = rawData.showRightLabels;
    }

    if (typeof rawData.revealed === 'boolean') {
      clean.revealed = rawData.revealed;
    }

    return clean;
  }

  function loadPersistedState() {
    try {
      var stored = window.localStorage.getItem(STATE_STORAGE_KEY);
      if (!stored) {
        return createEmptyState();
      }
      var parsed = JSON.parse(stored);
      return sanitizeState(parsed);
    } catch (storageError) {
      return createEmptyState();
    }
  }

  function savePersistedState(currentState) {
    try {
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(currentState));
    } catch (storageError) {
      // Ignore quota or private-browsing storage errors.
    }
  }

  // Build DOM references
  var themeToggleBtn = document.getElementById('theme-toggle-btn');
  var pairProgressPill = document.getElementById('pair-progress-pill');
  var overlapCountPill = document.getElementById('overlap-count-pill');
  var undoBtn = document.getElementById('undo-btn');
  var redoBtn = document.getElementById('redo-btn');
  var resetAllBtn = document.getElementById('reset-all-btn');
  var revealAnswerBtn = document.getElementById('reveal-answer-btn');
  var dimUsedToggle = document.getElementById('dim-used-toggle');
  var showRightLabelsToggle = document.getElementById('show-right-labels-toggle');
  var overlapBanner = document.getElementById('overlap-banner');
  var overlapBannerText = document.getElementById('overlap-banner-text');
  var selectionStatus = document.getElementById('selection-status');
  var leftGridEl = document.getElementById('left-grid');
  var rightGridEl = document.getElementById('right-grid');
  var susieStripEl = document.getElementById('susie-strip');
  var clearSusieBtn = document.getElementById('clear-susie-btn');
  var answerBlanksEl = document.getElementById('answer-blanks');
  var checkAnswerBtn = document.getElementById('check-answer-btn');
  var clearAnswerBtn = document.getElementById('clear-answer-btn');
  var answerFeedbackEl = document.getElementById('answer-feedback');
  var solutionCalloutEl = document.getElementById('solution-callout');
  var dragGhostEl = document.getElementById('drag-ghost');
  var answerModalEl = document.getElementById('answer-modal');
  var modalCancelBtn = document.getElementById('modal-cancel-btn');
  var modalConfirmBtn = document.getElementById('modal-confirm-btn');

  // Theme management synced across pages via shared localStorage key.
  function readPreferredTheme() {
    try {
      var savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        return savedTheme;
      }
    } catch (storageError) {
      // Fall back to system preference when storage is unavailable.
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
        // Ignore storage write errors.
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
      var currentTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
      applyTheme(currentTheme === 'dark' ? 'light' : 'dark', true);
    });
  }

  window.addEventListener('pageshow', syncThemeFromStorage);
  window.addEventListener('storage', function handleThemeStorage(event) {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      syncThemeFromStorage();
    }
  });

  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function handlePrefersChange(event) {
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

  // Mutable application state
  var state = loadPersistedState();
  var undoStack = [];
  var redoStack = [];
  var selected = null; // { side: 'left' | 'right', id: string } | null
  var candidateHover = null; // { side: 'left' | 'right', id: string } | null
  var activeDrag = null;
  var suppressClickPieceId = null;
  var feedbackState = null; // { kind: 'error' | 'success' | 'info', message: string } | null

  // Cached element maps so DOM nodes stay intact (preserving focus and smooth interactions).
  var leftDom = {};
  var rightDom = {};
  var susieInputs = [];
  var susiePairHints = [];
  var answerInputs = [];

  function findLeftIdByRightId(rightId) {
    var keys = Object.keys(state.pairings);
    for (var idx = 0; idx < keys.length; idx += 1) {
      var leftId = keys[idx];
      if (state.pairings[leftId] === rightId) {
        return leftId;
      }
    }
    return null;
  }

  function snapshotsEqual(first, second) {
    return JSON.stringify(first) === JSON.stringify(second);
  }

  function pushUndoSnapshot(snapshot) {
    if (snapshotsEqual(snapshot, state)) {
      return;
    }
    undoStack.push(cloneSnapshot(snapshot));
    if (undoStack.length > MAX_HISTORY_ENTRIES) {
      undoStack.shift();
    }
    redoStack = [];
  }

  function clearFeedback() {
    feedbackState = null;
    renderAnswerFeedback();
  }

  function setFeedback(kind, message) {
    feedbackState = { kind: kind, message: message };
    renderAnswerFeedback();
  }

  function assignPair(leftId, rightId, options) {
    if (!VALID_LEFT_IDS[leftId] || !VALID_RIGHT_IDS[rightId]) {
      return false;
    }
    var opts = options || {};
    var previousLeft = findLeftIdByRightId(rightId);
    if (previousLeft === leftId && state.pairings[leftId] === rightId) {
      return false;
    }
    var snapshot = opts.snapshot || cloneSnapshot(state);
    if (previousLeft) {
      delete state.pairings[previousLeft];
    }
    state.pairings[leftId] = rightId;
    if (!opts.skipHistory) {
      pushUndoSnapshot(snapshot);
    }
    clearFeedback();
    savePersistedState(state);
    return true;
  }

  function moveOrSwapLeftSlot(sourceLeftId, targetLeftId) {
    if (!VALID_LEFT_IDS[sourceLeftId] || !VALID_LEFT_IDS[targetLeftId]) {
      return false;
    }
    if (sourceLeftId === targetLeftId) {
      return false;
    }
    var sourceRightId = state.pairings[sourceLeftId];
    if (!sourceRightId) {
      return false;
    }
    var snapshot = cloneSnapshot(state);
    var targetRightId = state.pairings[targetLeftId] || null;
    state.pairings[targetLeftId] = sourceRightId;
    if (targetRightId) {
      state.pairings[sourceLeftId] = targetRightId;
    } else {
      delete state.pairings[sourceLeftId];
    }
    pushUndoSnapshot(snapshot);
    clearFeedback();
    savePersistedState(state);
    return true;
  }

  function unpairLeft(leftId) {
    if (!state.pairings[leftId]) {
      return false;
    }
    var snapshot = cloneSnapshot(state);
    delete state.pairings[leftId];
    pushUndoSnapshot(snapshot);
    clearFeedback();
    savePersistedState(state);
    return true;
  }

  function unpairRight(rightId) {
    var leftId = findLeftIdByRightId(rightId);
    if (!leftId) {
      return false;
    }
    return unpairLeft(leftId);
  }

  function handleTileActivate(side, pieceId) {
    if (!selected) {
      selected = { side: side, id: pieceId };
      renderAll();
      return;
    }

    if (selected.side === side && selected.id === pieceId) {
      selected = null;
      renderAll();
      return;
    }

    if (selected.side === side) {
      selected = { side: side, id: pieceId };
      renderAll();
      return;
    }

    var leftId = side === 'left' ? pieceId : selected.id;
    var rightId = side === 'right' ? pieceId : selected.id;
    assignPair(leftId, rightId);
    selected = null;
    candidateHover = null;
    renderAll();
  }

  function isDesktopSideBySide() {
    return window.matchMedia && !window.matchMedia('(max-width: 720px)').matches;
  }

  function getGridColumnCount() {
    return isDesktopSideBySide() ? 2 : 5;
  }

  function focusTile(side, index) {
    var list = side === 'left' ? LEFT_PIECES : RIGHT_PIECES;
    var bounded = Math.max(0, Math.min(list.length - 1, index));
    var targetPiece = list[bounded];
    var targetEntry = side === 'left' ? leftDom[targetPiece.id] : rightDom[targetPiece.id];
    if (targetEntry && targetEntry.button) {
      targetEntry.button.focus();
    }
  }

  function handleTileKeyDown(side, pieceIndex, pieceId, event) {
    var key = event.key;
    var cols = getGridColumnCount();
    var total = 10;
    var row = Math.floor(pieceIndex / cols);
    var col = pieceIndex % cols;
    var sideBySide = isDesktopSideBySide();

    if (key === 'ArrowRight') {
      event.preventDefault();
      if (col + 1 < cols && pieceIndex + 1 < total) {
        focusTile(side, pieceIndex + 1);
      } else if (sideBySide && side === 'left') {
        focusTile('right', Math.min(total - 1, row * cols));
      }
      return;
    }

    if (key === 'ArrowLeft') {
      event.preventDefault();
      if (col - 1 >= 0) {
        focusTile(side, pieceIndex - 1);
      } else if (sideBySide && side === 'right') {
        focusTile('left', Math.min(total - 1, row * cols + (cols - 1)));
      }
      return;
    }

    if (key === 'ArrowDown') {
      event.preventDefault();
      if (pieceIndex + cols < total) {
        focusTile(side, pieceIndex + cols);
      } else if (!sideBySide && side === 'left') {
        focusTile('right', col);
      }
      return;
    }

    if (key === 'ArrowUp') {
      event.preventDefault();
      if (pieceIndex - cols >= 0) {
        focusTile(side, pieceIndex - cols);
      } else if (!sideBySide && side === 'right') {
        focusTile('left', Math.min(total - 1, total - cols + col));
      }
      return;
    }

    if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault();
      var didUnpair = side === 'left' ? unpairLeft(pieceId) : unpairRight(pieceId);
      if (didUnpair) {
        renderAll();
      }
      return;
    }

    if (key === 'Escape') {
      if (selected) {
        event.preventDefault();
        selected = null;
        candidateHover = null;
        renderAll();
      }
    }
  }

  function getLeftDropTargetFromPoint(clientX, clientY) {
    var element = document.elementFromPoint(clientX, clientY);
    if (!element) {
      return null;
    }
    var buttonEl = element.closest('.piece-btn[data-side="left"]');
    if (!buttonEl || !leftGridEl.contains(buttonEl)) {
      return null;
    }
    return buttonEl.dataset.pieceId || null;
  }

  function showDragGhost(sourceSide, sourceId, clientX, clientY) {
    dragGhostEl.innerHTML = '';
    if (sourceSide === 'right') {
      dragGhostEl.appendChild(buildDotGridSvg(null, RIGHT_BY_ID[sourceId]));
    } else {
      var pairedRightId = state.pairings[sourceId];
      dragGhostEl.appendChild(buildDotGridSvg(null, RIGHT_BY_ID[pairedRightId]));
    }
    dragGhostEl.style.left = clientX + 'px';
    dragGhostEl.style.top = clientY + 'px';
    dragGhostEl.hidden = false;
  }

  function hideDragGhost() {
    dragGhostEl.hidden = true;
    dragGhostEl.innerHTML = '';
  }

  function bindTilePointerEvents(buttonEl, side, pieceId) {
    buttonEl.addEventListener('pointerdown', function handlePointerDown(event) {
      if (event.button !== 0 && event.pointerType === 'mouse') {
        return;
      }
      suppressClickPieceId = null;
      activeDrag = {
        pointerId: event.pointerId,
        sourceSide: side,
        sourceId: pieceId,
        startX: event.clientX,
        startY: event.clientY,
        isDragging: false,
        canDrag: side === 'right' || Boolean(state.pairings[pieceId]),
        dropTargetLeftId: null,
      };
      if (buttonEl.setPointerCapture) {
        try {
          buttonEl.setPointerCapture(event.pointerId);
        } catch (captureError) {
          // Ignore pointer capture issues on synthetic events.
        }
      }
    });

    buttonEl.addEventListener('pointermove', function handlePointerMove(event) {
      if (!activeDrag || activeDrag.pointerId !== event.pointerId) {
        return;
      }
      if (!activeDrag.canDrag) {
        return;
      }
      var dx = event.clientX - activeDrag.startX;
      var dy = event.clientY - activeDrag.startY;
      if (!activeDrag.isDragging && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
        activeDrag.isDragging = true;
        selected = null;
        showDragGhost(activeDrag.sourceSide, activeDrag.sourceId, event.clientX, event.clientY);
        renderAll();
      }
      if (!activeDrag.isDragging) {
        return;
      }
      dragGhostEl.style.left = event.clientX + 'px';
      dragGhostEl.style.top = event.clientY + 'px';
      var hoveredLeftId = getLeftDropTargetFromPoint(event.clientX, event.clientY);
      if (hoveredLeftId !== activeDrag.dropTargetLeftId) {
        activeDrag.dropTargetLeftId = hoveredLeftId;
        renderBoard();
      }
    });

    function finishPointer(event, isCancelled) {
      if (!activeDrag || activeDrag.pointerId !== event.pointerId) {
        return;
      }
      var finishedDrag = activeDrag;
      activeDrag = null;
      hideDragGhost();

      if (buttonEl.releasePointerCapture) {
        try {
          buttonEl.releasePointerCapture(event.pointerId);
        } catch (releaseError) {
          // Ignore if capture was already released.
        }
      }

      if (isCancelled) {
        renderBoard();
        return;
      }

      if (finishedDrag.isDragging) {
        // Suppress the trailing click synthesized after dragging a button.
        suppressClickPieceId = finishedDrag.sourceId;
        window.setTimeout(function clearSuppressedDragClick() {
          if (suppressClickPieceId === finishedDrag.sourceId) {
            suppressClickPieceId = null;
          }
        }, 0);

        var targetLeftId = finishedDrag.dropTargetLeftId || getLeftDropTargetFromPoint(event.clientX, event.clientY);
        if (targetLeftId) {
          if (finishedDrag.sourceSide === 'right') {
            assignPair(targetLeftId, finishedDrag.sourceId);
          } else {
            moveOrSwapLeftSlot(finishedDrag.sourceId, targetLeftId);
          }
        }
        renderAll();
        return;
      }

      suppressClickPieceId = finishedDrag.sourceId;
      window.setTimeout(function clearSuppressedTapClick() {
        if (suppressClickPieceId === finishedDrag.sourceId) {
          suppressClickPieceId = null;
        }
      }, 0);
      handleTileActivate(finishedDrag.sourceSide, finishedDrag.sourceId);
    }

    buttonEl.addEventListener('pointerup', function handlePointerUp(event) {
      finishPointer(event, false);
    });

    buttonEl.addEventListener('pointercancel', function handlePointerCancel(event) {
      finishPointer(event, true);
    });

    buttonEl.addEventListener('click', function handleTileClick() {
      if (suppressClickPieceId === pieceId) {
        suppressClickPieceId = null;
        return;
      }
      handleTileActivate(side, pieceId);
    });

    buttonEl.addEventListener('pointerenter', function handlePointerEnter() {
      if (activeDrag && activeDrag.isDragging) {
        return;
      }
      candidateHover = { side: side, id: pieceId };
      renderBoard();
    });

    buttonEl.addEventListener('pointerleave', function handlePointerLeave() {
      if (candidateHover && candidateHover.side === side && candidateHover.id === pieceId) {
        candidateHover = null;
        renderBoard();
      }
    });

    buttonEl.addEventListener('focus', function handleFocus() {
      candidateHover = { side: side, id: pieceId };
      renderBoard();
    });

    buttonEl.addEventListener('blur', function handleBlur() {
      if (candidateHover && candidateHover.side === side && candidateHover.id === pieceId) {
        candidateHover = null;
        renderBoard();
      }
    });
  }

  function createBoardTiles() {
    leftGridEl.innerHTML = '';
    rightGridEl.innerHTML = '';

    LEFT_PIECES.forEach(function buildLeftTile(piece, pieceIndex) {
      var wrap = document.createElement('div');
      wrap.className = 'tile-wrap';

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'piece-btn';
      button.dataset.side = 'left';
      button.dataset.pieceId = piece.id;

      var topRow = document.createElement('div');
      topRow.className = 'piece-top-row';

      var labelSpan = document.createElement('span');
      labelSpan.className = 'piece-label';
      labelSpan.textContent = piece.label;

      var tagSpan = document.createElement('span');
      tagSpan.className = 'piece-tag';
      tagSpan.hidden = true;

      topRow.appendChild(labelSpan);
      topRow.appendChild(tagSpan);

      var svgHost = document.createElement('div');
      svgHost.className = 'svg-host';

      button.appendChild(topRow);
      button.appendChild(svgHost);

      var unpairBtn = document.createElement('button');
      unpairBtn.type = 'button';
      unpairBtn.className = 'tile-unpair-btn';
      unpairBtn.textContent = '\u00D7';
      unpairBtn.hidden = true;
      unpairBtn.setAttribute('aria-label', 'Unpair left slot ' + piece.number);
      unpairBtn.title = 'Unpair left slot ' + piece.number;
      unpairBtn.addEventListener('click', function handleUnpairClick(event) {
        event.stopPropagation();
        if (unpairLeft(piece.id)) {
          if (selected && selected.side === 'left' && selected.id === piece.id) {
            selected = null;
          }
          renderAll();
          button.focus();
        }
      });

      wrap.appendChild(button);
      wrap.appendChild(unpairBtn);
      leftGridEl.appendChild(wrap);

      button.addEventListener('keydown', function onLeftKey(event) {
        handleTileKeyDown('left', pieceIndex, piece.id, event);
      });
      bindTilePointerEvents(button, 'left', piece.id);

      leftDom[piece.id] = {
        wrap: wrap,
        button: button,
        tagSpan: tagSpan,
        svgHost: svgHost,
        unpairBtn: unpairBtn,
      };
    });

    RIGHT_PIECES.forEach(function buildRightTile(piece, pieceIndex) {
      var wrap = document.createElement('div');
      wrap.className = 'tile-wrap';

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'piece-btn';
      button.dataset.side = 'right';
      button.dataset.pieceId = piece.id;

      var topRow = document.createElement('div');
      topRow.className = 'piece-top-row';

      var idSpan = document.createElement('span');
      idSpan.className = 'piece-tag is-right-id';
      idSpan.textContent = piece.id;

      var placedSpan = document.createElement('span');
      placedSpan.className = 'piece-tag is-paired-badge';
      placedSpan.hidden = true;

      topRow.appendChild(idSpan);
      topRow.appendChild(placedSpan);

      var svgHost = document.createElement('div');
      svgHost.className = 'svg-host';

      button.appendChild(topRow);
      button.appendChild(svgHost);

      wrap.appendChild(button);
      rightGridEl.appendChild(wrap);

      button.addEventListener('keydown', function onRightKey(event) {
        handleTileKeyDown('right', pieceIndex, piece.id, event);
      });
      bindTilePointerEvents(button, 'right', piece.id);

      rightDom[piece.id] = {
        wrap: wrap,
        button: button,
        idSpan: idSpan,
        placedSpan: placedSpan,
        svgHost: svgHost,
      };
    });
  }

  function distributeLetters(inputs, groupKey, startIndex, rawText, snapshot) {
    var letters = String(rawText || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (!letters) {
      return;
    }
    var storageArray = state[groupKey];
    var changed = false;
    var cursor = startIndex;
    for (var charIdx = 0; charIdx < letters.length && cursor < inputs.length; charIdx += 1) {
      if (storageArray[cursor] !== letters.charAt(charIdx)) {
        storageArray[cursor] = letters.charAt(charIdx);
        changed = true;
      }
      cursor += 1;
    }
    if (changed) {
      pushUndoSnapshot(snapshot);
      clearFeedback();
      savePersistedState(state);
      renderLetterStrips();
      renderControls();
    }
    var focusTarget = Math.min(inputs.length - 1, cursor);
    if (inputs[focusTarget]) {
      inputs[focusTarget].focus();
    }
  }

  function bindLetterInputEvents(inputEl, inputs, groupKey, slotIndex, groupLabel) {
    inputEl.addEventListener('input', function handleLetterInput() {
      var snapshot = cloneSnapshot(state);
      var rawValue = inputEl.value;
      var cleaned = String(rawValue || '').toUpperCase().replace(/[^A-Z]/g, '');
      if (cleaned.length > 1) {
        distributeLetters(inputs, groupKey, slotIndex, cleaned, snapshot);
        return;
      }
      var nextChar = cleaned;
      inputEl.value = nextChar;
      if (state[groupKey][slotIndex] !== nextChar) {
        state[groupKey][slotIndex] = nextChar;
        pushUndoSnapshot(snapshot);
        clearFeedback();
        savePersistedState(state);
        renderControls();
      }
      inputEl.classList.toggle('is-filled', Boolean(nextChar));
      if (nextChar && slotIndex + 1 < inputs.length) {
        inputs[slotIndex + 1].focus();
      }
    });

    inputEl.addEventListener('paste', function handleLetterPaste(event) {
      var pasted = (event.clipboardData || window.clipboardData).getData('text');
      if (!pasted) {
        return;
      }
      event.preventDefault();
      distributeLetters(inputs, groupKey, slotIndex, pasted, cloneSnapshot(state));
    });

    inputEl.addEventListener('keydown', function handleLetterKeyDown(event) {
      var key = event.key;
      if (key === 'ArrowRight') {
        event.preventDefault();
        if (slotIndex + 1 < inputs.length) {
          inputs[slotIndex + 1].focus();
        }
        return;
      }
      if (key === 'ArrowLeft') {
        event.preventDefault();
        if (slotIndex - 1 >= 0) {
          inputs[slotIndex - 1].focus();
        }
        return;
      }
      if (key === 'Backspace') {
        if (inputEl.value) {
          event.preventDefault();
          var clearSnap = cloneSnapshot(state);
          state[groupKey][slotIndex] = '';
          inputEl.value = '';
          inputEl.classList.remove('is-filled');
          pushUndoSnapshot(clearSnap);
          clearFeedback();
          savePersistedState(state);
          renderControls();
        } else if (slotIndex - 1 >= 0) {
          event.preventDefault();
          var prevInput = inputs[slotIndex - 1];
          prevInput.focus();
          if (state[groupKey][slotIndex - 1]) {
            var backSnap = cloneSnapshot(state);
            state[groupKey][slotIndex - 1] = '';
            prevInput.value = '';
            prevInput.classList.remove('is-filled');
            pushUndoSnapshot(backSnap);
            clearFeedback();
            savePersistedState(state);
            renderControls();
          }
        }
        return;
      }
      if (key === 'Delete') {
        event.preventDefault();
        if (state[groupKey][slotIndex]) {
          var delSnap = cloneSnapshot(state);
          state[groupKey][slotIndex] = '';
          inputEl.value = '';
          inputEl.classList.remove('is-filled');
          pushUndoSnapshot(delSnap);
          clearFeedback();
          savePersistedState(state);
          renderControls();
        }
        return;
      }
      if (key === 'Enter' && groupLabel === 'answer') {
        event.preventDefault();
        runCheckAnswer();
      }
    });

    inputEl.addEventListener('focus', function selectOnFocus() {
      inputEl.select();
    });
  }

  function createLetterStrips() {
    susieStripEl.innerHTML = '';
    susieInputs = [];
    susiePairHints = [];

    LEFT_PIECES.forEach(function buildSusieCell(piece, idx) {
      var cell = document.createElement('div');
      cell.className = 'susie-cell';

      var indexLabel = document.createElement('span');
      indexLabel.className = 'susie-index';
      indexLabel.textContent = String(piece.number);

      var input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'text';
      input.maxLength = 1;
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.className = 'letter-input';
      input.setAttribute('aria-label', 'Susie decoded letter ' + piece.number);
      input.dataset.susieIndex = String(idx);

      var hint = document.createElement('span');
      hint.className = 'susie-pair-hint';
      hint.textContent = '\u2014';

      cell.appendChild(indexLabel);
      cell.appendChild(input);
      cell.appendChild(hint);
      susieStripEl.appendChild(cell);

      susieInputs.push(input);
      susiePairHints.push(hint);
      bindLetterInputEvents(input, susieInputs, 'susieLetters', idx, 'susie');
    });

    var wordContainers = answerBlanksEl.querySelectorAll('.answer-word');
    answerInputs = [];
    var globalIndex = 0;

    wordContainers.forEach(function buildWordSlots(wordEl, wordIdx) {
      wordEl.innerHTML = '';
      var wordLength = Number(wordEl.dataset.wordLen) || ANSWER_WORD_LENGTHS[wordIdx] || 0;
      for (var posIdx = 0; posIdx < wordLength; posIdx += 1) {
        var input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'text';
        input.maxLength = 1;
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.className = 'answer-slot';
        input.setAttribute(
          'aria-label',
          'Final answer word ' + (wordIdx + 1) + ', letter ' + (posIdx + 1) + ' of ' + wordLength
        );
        input.dataset.answerIndex = String(globalIndex);
        wordEl.appendChild(input);
        answerInputs.push(input);
        bindLetterInputEvents(input, answerInputs, 'answerLetters', globalIndex, 'answer');
        globalIndex += 1;
      }
    });
  }

  function renderBoard() {
    var pairedCount = 0;
    var overlapLeftLabels = [];
    var totalOverlapEdges = 0;

    LEFT_PIECES.forEach(function updateLeftTile(piece) {
      var entry = leftDom[piece.id];
      var pairedRightId = state.pairings[piece.id] || null;
      var pairedRight = pairedRightId ? RIGHT_BY_ID[pairedRightId] : null;
      var overlaps = pairedRight ? getEdgeOverlapSet(piece, pairedRight) : {};
      var overlapCount = countOverlapEdges(overlaps);

      if (pairedRightId) {
        pairedCount += 1;
      }
      if (overlapCount > 0) {
        overlapLeftLabels.push(String(piece.number));
        totalOverlapEdges += overlapCount;
      }

      var isSelected = Boolean(selected && selected.side === 'left' && selected.id === piece.id);
      var isDragSource = Boolean(
        activeDrag &&
          activeDrag.isDragging &&
          activeDrag.sourceSide === 'left' &&
          activeDrag.sourceId === piece.id
      );
      var isDropTarget = Boolean(
        activeDrag && activeDrag.isDragging && activeDrag.dropTargetLeftId === piece.id
      );

      // Determine live ghost preview candidate for this Left slot.
      var previewRight = null;
      var dropHasOverlap = false;
      if (isDropTarget) {
        var draggedRightId =
          activeDrag.sourceSide === 'right'
            ? activeDrag.sourceId
            : state.pairings[activeDrag.sourceId];
        if (draggedRightId) {
          previewRight = RIGHT_BY_ID[draggedRightId];
          dropHasOverlap = countOverlapEdges(getEdgeOverlapSet(piece, previewRight)) > 0;
        }
      } else if (
        selected &&
        selected.side === 'right' &&
        candidateHover &&
        candidateHover.side === 'left' &&
        candidateHover.id === piece.id &&
        selected.id !== pairedRightId
      ) {
        previewRight = RIGHT_BY_ID[selected.id];
      }

      entry.wrap.classList.toggle('has-unpair', Boolean(pairedRightId));
      entry.button.classList.toggle('is-selected', isSelected);
      entry.button.classList.toggle('is-paired-left', Boolean(pairedRightId));
      entry.button.classList.toggle('is-overlap', overlapCount > 0);
      entry.button.classList.toggle('is-drop-target', isDropTarget && !dropHasOverlap);
      entry.button.classList.toggle('is-drop-overlap', isDropTarget && dropHasOverlap);
      entry.button.classList.toggle('is-dragging-source', isDragSource);
      entry.button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

      if (pairedRightId) {
        entry.tagSpan.hidden = false;
        entry.tagSpan.textContent = overlapCount > 0 ? '!' + pairedRightId : '+' + pairedRightId;
        entry.tagSpan.className =
          overlapCount > 0 ? 'piece-tag is-overlap-badge' : 'piece-tag is-paired-badge';
        entry.unpairBtn.hidden = false;
        entry.button.setAttribute(
          'aria-label',
          'Left half ' +
            piece.number +
            ', paired with ' +
            pairedRightId +
            (overlapCount > 0 ? ', warning: ' + overlapCount + ' overlapping edge' : '')
        );
      } else {
        entry.tagSpan.hidden = true;
        entry.unpairBtn.hidden = true;
        entry.button.setAttribute('aria-label', 'Left half ' + piece.number + ', unpaired');
      }

      // Render dots + given ink + paired blue overlay + any ghost preview or red collisions.
      entry.svgHost.innerHTML = '';
      var activeRightForSvg = isDropTarget ? null : pairedRight;
      entry.svgHost.appendChild(
        buildDotGridSvg(piece, activeRightForSvg, { previewRight: previewRight })
      );
    });

    RIGHT_PIECES.forEach(function updateRightTile(piece) {
      var entry = rightDom[piece.id];
      var placedLeftId = findLeftIdByRightId(piece.id);
      var placedLeft = placedLeftId ? LEFT_BY_ID[placedLeftId] : null;
      var isSelected = Boolean(selected && selected.side === 'right' && selected.id === piece.id);
      var isDragSource = Boolean(
        activeDrag &&
          activeDrag.isDragging &&
          activeDrag.sourceSide === 'right' &&
          activeDrag.sourceId === piece.id
      );

      var previewLeft = null;
      if (
        selected &&
        selected.side === 'left' &&
        candidateHover &&
        candidateHover.side === 'right' &&
        candidateHover.id === piece.id &&
        selected.id !== placedLeftId
      ) {
        previewLeft = LEFT_BY_ID[selected.id];
      }

      entry.button.classList.toggle('is-selected', isSelected);
      entry.button.classList.toggle('is-dimmed', Boolean(placedLeftId) && state.dimUsed);
      entry.button.classList.toggle('is-dragging-source', isDragSource);
      entry.button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

      entry.idSpan.classList.toggle('is-hidden', !state.showRightLabels);

      if (placedLeft) {
        entry.placedSpan.hidden = false;
        entry.placedSpan.textContent = '\u2192 ' + placedLeft.number;
        entry.button.setAttribute(
          'aria-label',
          'Right piece ' + piece.id + ', placed on left half ' + placedLeft.number
        );
      } else {
        entry.placedSpan.hidden = true;
        entry.button.setAttribute('aria-label', 'Right piece ' + piece.id + ', available');
      }

      entry.svgHost.innerHTML = '';
      entry.svgHost.appendChild(
        buildDotGridSvg(null, piece, { previewLeft: previewLeft })
      );
    });

    pairProgressPill.textContent = pairedCount + ' / 10 paired';
    pairProgressPill.classList.toggle('is-complete', pairedCount === 10 && totalOverlapEdges === 0);

    if (overlapLeftLabels.length > 0) {
      overlapCountPill.hidden = false;
      overlapCountPill.textContent =
        overlapLeftLabels.length === 1
          ? '1 overlap warning'
          : overlapLeftLabels.length + ' overlap warnings';
      overlapBanner.hidden = false;
      overlapBannerText.textContent =
        'Overlapping stroke detected on slot ' +
        overlapLeftLabels.join(', ') +
        '. Colliding edges are highlighted in red — try a different right piece.';
    } else {
      overlapCountPill.hidden = true;
      overlapBanner.hidden = true;
    }

    // Update live selection guidance bar.
    if (selected) {
      selectionStatus.classList.add('is-selecting');
      if (selected.side === 'left') {
        var leftNum = LEFT_BY_ID[selected.id].number;
        selectionStatus.textContent =
          'Left ' +
          leftNum +
          ' selected \u2014 click any Right piece to pair (hover/focus to preview overlay, or press Escape to cancel).';
      } else {
        selectionStatus.textContent =
          'Right ' +
          selected.id +
          ' selected \u2014 click any Left slot (1\u201310) to pair (hover/focus to preview overlay, or press Escape to cancel).';
      }
    } else {
      selectionStatus.classList.remove('is-selecting');
      if (pairedCount === 10 && totalOverlapEdges === 0) {
        selectionStatus.textContent =
          'All 10 halves are paired with zero overlapping strokes. Read off Susie\u2019s 10 letters below!';
      } else {
        selectionStatus.textContent =
          'Select or drag a piece from either column to pair halves. Hover or focus a candidate to preview the overlay.';
      }
    }
  }

  function renderLetterStrips() {
    for (var susieIdx = 0; susieIdx < susieInputs.length; susieIdx += 1) {
      var val = state.susieLetters[susieIdx] || '';
      if (susieInputs[susieIdx].value !== val) {
        susieInputs[susieIdx].value = val;
      }
      susieInputs[susieIdx].classList.toggle('is-filled', Boolean(val));

      var leftPiece = LEFT_PIECES[susieIdx];
      var pairedRightId = state.pairings[leftPiece.id] || null;
      var hintEl = susiePairHints[susieIdx];
      if (pairedRightId) {
        var overlapCount = countOverlapEdges(
          getEdgeOverlapSet(leftPiece, RIGHT_BY_ID[pairedRightId])
        );
        hintEl.textContent = overlapCount > 0 ? '!' + pairedRightId : pairedRightId;
        hintEl.className =
          overlapCount > 0 ? 'susie-pair-hint is-overlap' : 'susie-pair-hint is-paired';
      } else {
        hintEl.textContent = '\u2014';
        hintEl.className = 'susie-pair-hint';
      }
    }

    for (var ansIdx = 0; ansIdx < answerInputs.length; ansIdx += 1) {
      var ansVal = state.answerLetters[ansIdx] || '';
      if (answerInputs[ansIdx].value !== ansVal) {
        answerInputs[ansIdx].value = ansVal;
      }
      answerInputs[ansIdx].classList.toggle('is-filled', Boolean(ansVal));
    }
  }

  function renderAnswerFeedback() {
    if (!feedbackState) {
      answerFeedbackEl.hidden = true;
      answerFeedbackEl.textContent = '';
      answerFeedbackEl.className = 'answer-feedback';
      return;
    }
    answerFeedbackEl.hidden = false;
    answerFeedbackEl.textContent = feedbackState.message;
    answerFeedbackEl.className = 'answer-feedback is-' + feedbackState.kind;
  }

  function renderSolutionCallout() {
    if (!state.revealed) {
      solutionCalloutEl.hidden = true;
      solutionCalloutEl.innerHTML = '';
      return;
    }
    solutionCalloutEl.hidden = false;
    solutionCalloutEl.innerHTML = '';

    var title = document.createElement('h3');
    title.className = 'solution-callout-title';
    title.textContent = 'Verified Solution Revealed';

    var intro = document.createElement('p');
    intro.style.margin = '0';
    intro.textContent =
      'Each numbered left half pairs with a unique right-side half with zero overlapping edges to form capital letters spelling Susie\u2019s phrase:';

    var mapping = document.createElement('div');
    mapping.className = 'solution-callout-mapping';
    mapping.textContent = VERIFIED_SOLUTION.mappingSummary + ' \u2192 TAKING DOWN';

    var conclusion = document.createElement('p');
    conclusion.style.margin = '0';
    var boldOpposite = document.createElement('strong');
    boldOpposite.textContent = 'GIVING UP';
    conclusion.appendChild(
      document.createTextNode(
        'Following Calvin\u2019s note to \u201Cdo the opposite\u201D of Susie, the 6+2 opposite phrase is '
      )
    );
    conclusion.appendChild(boldOpposite);
    conclusion.appendChild(document.createTextNode('.'));

    var undoNote = document.createElement('p');
    undoNote.className = 'solution-callout-note';
    undoNote.textContent = 'Press Undo to restore your exact pre-reveal state, or Reset to start over.';

    solutionCalloutEl.appendChild(title);
    solutionCalloutEl.appendChild(intro);
    solutionCalloutEl.appendChild(mapping);
    solutionCalloutEl.appendChild(conclusion);
    solutionCalloutEl.appendChild(undoNote);
  }

  function renderControls() {
    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
    dimUsedToggle.checked = state.dimUsed;
    showRightLabelsToggle.checked = state.showRightLabels;
  }

  function renderAll() {
    renderBoard();
    renderLetterStrips();
    renderAnswerFeedback();
    renderSolutionCallout();
    renderControls();
  }

  function runCheckAnswer() {
    var filledCount = state.answerLetters.filter(Boolean).length;
    if (filledCount < TOTAL_ANSWER_LENGTH) {
      setFeedback('info', 'Enter all 8 letters in the 6+2 blanks before checking.');
      return;
    }
    var guess = state.answerLetters.join('').toUpperCase();
    if (guess === VERIFIED_SOLUTION.finalAnswerCompact) {
      setFeedback('success', 'Correct! You solved On the Verge of Summer.');
    } else {
      setFeedback(
        'error',
        'Not quite \u2014 double-check your paired glyphs and remember Calvin wants to do the opposite.'
      );
    }
  }

  // Toolbar controls
  undoBtn.addEventListener('click', function handleUndo() {
    if (undoStack.length === 0) {
      return;
    }
    redoStack.push(cloneSnapshot(state));
    state = undoStack.pop();
    selected = null;
    candidateHover = null;
    clearFeedback();
    savePersistedState(state);
    renderAll();
  });

  redoBtn.addEventListener('click', function handleRedo() {
    if (redoStack.length === 0) {
      return;
    }
    undoStack.push(cloneSnapshot(state));
    state = redoStack.pop();
    selected = null;
    candidateHover = null;
    clearFeedback();
    savePersistedState(state);
    renderAll();
  });

  resetAllBtn.addEventListener('click', function handleResetAll() {
    var hasProgress =
      Object.keys(state.pairings).length > 0 ||
      state.susieLetters.some(Boolean) ||
      state.answerLetters.some(Boolean) ||
      state.revealed;
    var snapshot = hasProgress ? cloneSnapshot(state) : null;
    var preservedDim = state.dimUsed;
    var preservedLabels = state.showRightLabels;
    state = createEmptyState();
    state.dimUsed = preservedDim;
    state.showRightLabels = preservedLabels;
    if (snapshot) {
      pushUndoSnapshot(snapshot);
    }
    selected = null;
    candidateHover = null;
    activeDrag = null;
    hideDragGhost();
    clearFeedback();
    savePersistedState(state);
    renderAll();
  });

  dimUsedToggle.addEventListener('change', function handleDimToggle() {
    state.dimUsed = dimUsedToggle.checked;
    savePersistedState(state);
    renderBoard();
  });

  showRightLabelsToggle.addEventListener('change', function handleLabelToggle() {
    state.showRightLabels = showRightLabelsToggle.checked;
    savePersistedState(state);
    renderBoard();
  });

  clearSusieBtn.addEventListener('click', function handleClearSusie() {
    if (!state.susieLetters.some(Boolean)) {
      return;
    }
    var snapshot = cloneSnapshot(state);
    state.susieLetters = ['', '', '', '', '', '', '', '', '', ''];
    pushUndoSnapshot(snapshot);
    clearFeedback();
    savePersistedState(state);
    renderAll();
  });

  clearAnswerBtn.addEventListener('click', function handleClearAnswer() {
    if (!state.answerLetters.some(Boolean)) {
      clearFeedback();
      return;
    }
    var snapshot = cloneSnapshot(state);
    state.answerLetters = ['', '', '', '', '', '', '', ''];
    pushUndoSnapshot(snapshot);
    clearFeedback();
    savePersistedState(state);
    renderAll();
  });

  checkAnswerBtn.addEventListener('click', runCheckAnswer);

  // Confirmed Reveal Answer modal
  function openRevealModal() {
    if (typeof answerModalEl.showModal === 'function') {
      if (!answerModalEl.open) {
        answerModalEl.showModal();
      }
    } else {
      answerModalEl.setAttribute('open', '');
    }
    modalCancelBtn.focus();
  }

  function closeRevealModal() {
    if (typeof answerModalEl.close === 'function' && answerModalEl.open) {
      answerModalEl.close();
    } else {
      answerModalEl.removeAttribute('open');
    }
    revealAnswerBtn.focus();
  }

  revealAnswerBtn.addEventListener('click', openRevealModal);
  modalCancelBtn.addEventListener('click', closeRevealModal);

  modalConfirmBtn.addEventListener('click', function handleConfirmReveal() {
    var snapshot = cloneSnapshot(state);
    state.pairings = Object.assign({}, VERIFIED_SOLUTION.pairings);
    state.susieLetters = VERIFIED_SOLUTION.susieLetters.slice();
    state.answerLetters = VERIFIED_SOLUTION.answerLetters.slice();
    state.revealed = true;
    pushUndoSnapshot(snapshot);
    selected = null;
    candidateHover = null;
    clearFeedback();
    savePersistedState(state);
    closeRevealModal();
    renderAll();
  });

  // Clicking the dialog backdrop (outside .dialog-inner) closes without revealing.
  answerModalEl.addEventListener('click', function handleDialogBackdropClick(event) {
    if (event.target === answerModalEl) {
      closeRevealModal();
    }
  });

  answerModalEl.addEventListener('cancel', function handleDialogCancel(event) {
    event.preventDefault();
    closeRevealModal();
  });

  // Global Escape handler clears selection or cancels active drag when modal is closed.
  document.addEventListener('keydown', function handleGlobalKeyDown(event) {
    if (event.key !== 'Escape') {
      return;
    }
    if (answerModalEl.open || answerModalEl.hasAttribute('open')) {
      event.preventDefault();
      closeRevealModal();
      return;
    }
    if (activeDrag) {
      activeDrag = null;
      hideDragGhost();
      renderBoard();
      return;
    }
    if (selected) {
      selected = null;
      candidateHover = null;
      renderAll();
    }
  });

  // Initialize UI
  createBoardTiles();
  createLetterStrips();
  renderAll();
})();
