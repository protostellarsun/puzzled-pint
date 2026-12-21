(function initHomicidalPsychoJungleCatApp() {
  'use strict';

  var THEME_STORAGE_KEY = 'puzzled-pint-theme';
  var STATE_STORAGE_KEY = 'puzzled-pint-202610-homicidal-psycho-jungle-cat-v1';
  var GRID_ROWS = 7;
  var GRID_COLS = 8;
  var ANSWER_LENGTH = 11;
  var MAX_HISTORY = 120;
  var PATH_IDS = ['path1', 'path2', 'path3'];
  var PATH_LABELS = {
    path1: 'Path 1',
    path2: 'Path 2',
    path3: 'Path 3',
  };
  var PATH_COLORS = {
    path1: 'var(--path1)',
    path2: 'var(--path2)',
    path3: 'var(--path3)',
  };
  var PATH_OFFSETS = {
    path1: { dx: 0, dy: 0 },
    path2: { dx: 4, dy: -4 },
    path3: { dx: -4, dy: 4 },
  };
  var SVG_NS = 'http://www.w3.org/2000/svg';

  // Verified 7x8 door matrix from CalvinHobbes_MainSet1.pdf page 1.
  // Each door entry is [char, frame, window, handle].
  var DOOR_MATRIX = [
    [
      ['P', 'square', 'circle', 'lever'],
      ['A', 'rounded', 'fan', 'knob'],
      ['K', 'square', 'diamond', 'knob'],
      ['T', 'chamfered', 'fan', 'knob'],
      ['S', 'square', 'diamond', 'pull'],
      ['E', 'square', 'fan', 'pull'],
      ['D', 'chamfered', 'fan', 'lever'],
      ['2', 'rounded', 'diamond', 'knob'],
    ],
    [
      ['O', 'rounded', 'circle', 'knob'],
      ['1', 'chamfered', 'diamond', 'knob'],
      ['E', 'square', 'fan', 'knob'],
      ['H', 'rounded', 'circle', 'knob'],
      ['A', 'rounded', 'circle', 'lever'],
      ['N', 'chamfered', 'circle', 'lever'],
      ['L', 'square', 'fan', 'lever'],
      ['A', 'rounded', 'circle', 'lever'],
    ],
    [
      ['H', 'chamfered', 'fan', 'knob'],
      ['M', 'square', 'circle', 'knob'],
      ['A', 'chamfered', 'diamond', 'lever'],
      ['R', 'chamfered', 'diamond', 'knob'],
      ['D', 'square', 'circle', 'knob'],
      ['3', 'rounded', 'diamond', 'knob'],
      ['S', 'rounded', 'diamond', 'lever'],
      ['T', 'chamfered', 'fan', 'knob'],
    ],
    [
      ['T', 'square', 'diamond', 'pull'],
      ['O', 'rounded', 'circle', 'lever'],
      ['T', 'rounded', 'fan', 'lever'],
      ['E', 'square', 'circle', 'lever'],
      ['T', 'chamfered', 'fan', 'pull'],
      ['O', 'rounded', 'fan', 'pull'],
      ['P', 'square', 'diamond', 'pull'],
      ['O', 'chamfered', 'diamond', 'pull'],
    ],
    [
      ['R', 'chamfered', 'diamond', 'pull'],
      ['Y', 'chamfered', 'circle', 'pull'],
      ['B', 'rounded', 'circle', 'pull'],
      ['4', 'chamfered', 'fan', 'lever'],
      ['S', 'square', 'circle', 'knob'],
      ['U', 'square', 'circle', 'lever'],
      ['T', 'chamfered', 'fan', 'pull'],
      ['5', 'square', 'circle', 'pull'],
    ],
    [
      ['7', 'square', 'fan', 'knob'],
      ['P', 'rounded', 'diamond', 'knob'],
      ['O', 'square', 'circle', 'lever'],
      ['W', 'square', 'diamond', 'lever'],
      ['I', 'rounded', 'fan', 'knob'],
      ['N', 'chamfered', 'circle', 'lever'],
      ['M', 'rounded', 'fan', 'lever'],
      ['O', 'square', 'fan', 'knob'],
    ],
    [
      ['S', 'square', 'fan', 'lever'],
      ['E', 'chamfered', 'fan', 'knob'],
      ['L', 'chamfered', 'diamond', 'knob'],
      ['N', 'rounded', 'circle', 'lever'],
      ['U', 'chamfered', 'diamond', 'lever'],
      ['6', 'square', 'fan', 'knob'],
      ['A', 'rounded', 'diamond', 'knob'],
      ['R', 'chamfered', 'circle', 'knob'],
    ],
  ];

  // Strictly isolated inside the confirmed Show Answer modal; never rendered prior to Confirm.
  var MODAL_ONLY_SOLUTION = {
    answer: 'BEST FRIENDS',
    answerLetters: ['B', 'E', 'S', 'T', 'F', 'R', 'I', 'E', 'N', 'D', 'S'],
    path1: [
      [3, 0],
      [4, 0],
      [4, 1],
      [4, 2],
      [3, 1],
      [3, 2],
      [4, 3],
      [3, 4],
      [3, 5],
      [4, 6],
      [3, 7],
      [3, 6],
      [4, 7],
    ],
    path2: [
      [6, 3],
      [5, 2],
      [5, 3],
      [6, 4],
      [5, 5],
      [4, 5],
      [4, 4],
      [3, 3],
      [2, 4],
      [1, 3],
      [1, 4],
      [1, 5],
      [0, 6],
      [1, 6],
      [0, 5],
      [0, 4],
    ],
    steps: [
      {
        title: 'First route (Start to End)',
        body: 'Starting at Row 4, Col 1 (T) and exiting at Row 5, Col 8 (5), the unique 13-door route using the 2-in-common rule spells: ',
        code: 'TRY BOT 4 TO TOP 5',
      },
      {
        title: 'Second route (Bottom 4 to Top 5)',
        body: 'Following the instruction from Row 7, Col 4 (N) to Row 1, Col 5 (S) produces a unique 16-door route that spells: ',
        code: 'NOW UNUSED HANDLES',
      },
      {
        title: 'Read remaining handles in Morse code',
        body: 'Every unused door has either a round knob (spot = dot ".") or a horizontal lever (dash "-"). Reading contiguous runs row-by-row gives:',
        morseLines: [
          'Row 1: -... (B)   . (E)',
          'Row 2: ... (S)    - (T)',
          'Row 3: ..-. (F)   .-. (R)',
          'Row 6: .. (I)     . (E)     -. (N)',
          'Row 7: -.. (D)    ... (S)',
        ],
      },
    ],
  };

  function createDefaultState() {
    return {
      activePathId: 'path1',
      paths: {
        path1: [],
        path2: [],
        path3: [],
      },
      enforceRule: true,
      highlightValid: false,
      dimUsed: false,
      answerLetters: new Array(ANSWER_LENGTH).fill(''),
      scratchpad: '',
      scratchpadOpen: false,
    };
  }

  function cloneSnapshot(sourceState) {
    return {
      activePathId: sourceState.activePathId,
      paths: {
        path1: sourceState.paths.path1.map(function copyPoint(pair) {
          return [pair[0], pair[1]];
        }),
        path2: sourceState.paths.path2.map(function copyPoint(pair) {
          return [pair[0], pair[1]];
        }),
        path3: sourceState.paths.path3.map(function copyPoint(pair) {
          return [pair[0], pair[1]];
        }),
      },
      answerLetters: sourceState.answerLetters.slice(),
      scratchpad: sourceState.scratchpad,
    };
  }

  function snapshotsEqual(firstSnap, secondSnap) {
    if (!firstSnap || !secondSnap) {
      return false;
    }
    if (firstSnap.scratchpad !== secondSnap.scratchpad) {
      return false;
    }
    for (var letterIdx = 0; letterIdx < ANSWER_LENGTH; letterIdx += 1) {
      if (firstSnap.answerLetters[letterIdx] !== secondSnap.answerLetters[letterIdx]) {
        return false;
      }
    }
    for (var pathIdx = 0; pathIdx < PATH_IDS.length; pathIdx += 1) {
      var pathId = PATH_IDS[pathIdx];
      var listA = firstSnap.paths[pathId];
      var listB = secondSnap.paths[pathId];
      if (listA.length !== listB.length) {
        return false;
      }
      for (var stepIdx = 0; stepIdx < listA.length; stepIdx += 1) {
        if (listA[stepIdx][0] !== listB[stepIdx][0] || listA[stepIdx][1] !== listB[stepIdx][1]) {
          return false;
        }
      }
    }
    return true;
  }

  function sanitizePathArray(rawList) {
    if (!Array.isArray(rawList)) {
      return [];
    }
    var seenKeys = new Set();
    var cleaned = [];
    for (var itemIdx = 0; itemIdx < rawList.length; itemIdx += 1) {
      var entry = rawList[itemIdx];
      if (!Array.isArray(entry) || entry.length !== 2) {
        continue;
      }
      var row = entry[0];
      var col = entry[1];
      if (
        typeof row === 'number' &&
        typeof col === 'number' &&
        Number.isInteger(row) &&
        Number.isInteger(col) &&
        row >= 0 &&
        row < GRID_ROWS &&
        col >= 0 &&
        col < GRID_COLS
      ) {
        var key = row + ',' + col;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          cleaned.push([row, col]);
        }
      }
    }
    return cleaned;
  }

  function loadPersistedState() {
    var fallback = createDefaultState();
    try {
      var rawText = window.localStorage.getItem(STATE_STORAGE_KEY);
      if (!rawText) {
        return fallback;
      }
      var parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object') {
        return fallback;
      }
      var activePathId =
        PATH_IDS.indexOf(parsed.activePathId) >= 0 ? parsed.activePathId : fallback.activePathId;
      var rawPaths = parsed.paths && typeof parsed.paths === 'object' ? parsed.paths : {};
      var cleanedLetters = new Array(ANSWER_LENGTH).fill('');
      if (Array.isArray(parsed.answerLetters)) {
        for (var idx = 0; idx < ANSWER_LENGTH; idx += 1) {
          var rawChar = parsed.answerLetters[idx];
          if (typeof rawChar === 'string') {
            var filtered = rawChar.toUpperCase().replace(/[^A-Z]/g, '');
            cleanedLetters[idx] = filtered ? filtered.charAt(0) : '';
          }
        }
      }
      return {
        activePathId: activePathId,
        paths: {
          path1: sanitizePathArray(rawPaths.path1),
          path2: sanitizePathArray(rawPaths.path2),
          path3: sanitizePathArray(rawPaths.path3),
        },
        enforceRule: typeof parsed.enforceRule === 'boolean' ? parsed.enforceRule : true,
        highlightValid: typeof parsed.highlightValid === 'boolean' ? parsed.highlightValid : false,
        dimUsed: typeof parsed.dimUsed === 'boolean' ? parsed.dimUsed : false,
        answerLetters: cleanedLetters,
        scratchpad: typeof parsed.scratchpad === 'string' ? parsed.scratchpad : '',
        scratchpadOpen: typeof parsed.scratchpadOpen === 'boolean' ? parsed.scratchpadOpen : false,
      };
    } catch (parseError) {
      return fallback;
    }
  }

  function persistState() {
    try {
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
    } catch (storageError) {
      // Gracefully ignore storage quota or private-browsing errors.
    }
  }

  // Theme toggle wiring (matches shared repo key 'puzzled-pint-theme').
  var themeToggleBtn = document.getElementById('theme-toggle-btn');

  function readPreferredTheme() {
    try {
      var savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        return savedTheme;
      }
    } catch (storageError) {
      // Ignore storage restriction errors.
    }
    var prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function applyTheme(themeName, shouldPersist) {
    var normalized = themeName === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = normalized;
    if (shouldPersist) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, normalized);
      } catch (storageError) {
        // Ignore storage errors.
      }
    }
    if (themeToggleBtn) {
      var isDark = normalized === 'dark';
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
    window
      .matchMedia('(prefers-color-scheme: dark)')
      .addEventListener('change', function handleSystemThemeChange(event) {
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

  // Puzzle state and history.
  var state = loadPersistedState();
  var undoStack = [];
  var redoStack = [];
  var focusedDoor = { row: 3, col: 0 };
  var inspectedDoor = { row: 3, col: 0 };
  var dragState = null;
  var scratchpadPendingSnapshot = null;

  // DOM references.
  var doorGridEl = document.getElementById('door-grid');
  var pathOverlayEl = document.getElementById('path-overlay');
  var badgeOverlayEl = document.getElementById('badge-overlay');
  var pathTabButtons = Array.prototype.slice.call(document.querySelectorAll('.path-tab'));
  var undoBtn = document.getElementById('undo-btn');
  var redoBtn = document.getElementById('redo-btn');
  var clearPathBtn = document.getElementById('clear-path-btn');
  var resetAllBtn = document.getElementById('reset-all-btn');
  var showAnswerBtn = document.getElementById('show-answer-btn');
  var enforceRuleToggle = document.getElementById('enforce-rule-toggle');
  var highlightValidToggle = document.getElementById('highlight-valid-toggle');
  var dimUsedToggle = document.getElementById('dim-used-toggle');
  var errorBannerEl = document.getElementById('error-banner');
  var errorMessageEl = document.getElementById('error-message');
  var errorDismissBtn = document.getElementById('error-dismiss-btn');
  var inspectorCoordEl = document.getElementById('inspector-coord');
  var traitFrameEl = document.getElementById('trait-frame');
  var traitWindowEl = document.getElementById('trait-window');
  var traitHandleEl = document.getElementById('trait-handle');
  var inspectorMatchEl = document.getElementById('inspector-match');
  var answerWordEls = Array.prototype.slice.call(document.querySelectorAll('.answer-word'));
  var clearAnswerBtn = document.getElementById('clear-answer-btn');
  var scratchpadDetailsEl = document.getElementById('scratchpad-details');
  var scratchpadTextarea = document.getElementById('scratchpad-textarea');
  var scratchpadStatus = document.getElementById('scratchpad-status');
  var answerModal = document.getElementById('answer-modal');
  var modalConfirmView = document.getElementById('modal-confirm-view');
  var modalRevealedView = document.getElementById('modal-revealed-view');
  var revealedContentEl = document.getElementById('revealed-content');
  var modalCancelBtn = document.getElementById('modal-cancel-btn');
  var modalConfirmBtn = document.getElementById('modal-confirm-btn');
  var modalCloseBtn = document.getElementById('modal-close-btn');
  var modalHideBtn = document.getElementById('modal-hide-btn');

  var doorButtonMap = [];
  var answerInputEls = [];

  function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function getDoor(row, col) {
    var entry = DOOR_MATRIX[row][col];
    return {
      char: entry[0],
      frame: entry[1],
      windowShape: entry[2],
      handle: entry[3],
    };
  }

  function compareDoors(firstDoor, secondDoor) {
    var shared = [];
    if (firstDoor.frame === secondDoor.frame) {
      shared.push('frame (' + firstDoor.frame + ')');
    }
    if (firstDoor.windowShape === secondDoor.windowShape) {
      shared.push('window (' + firstDoor.windowShape + ')');
    }
    if (firstDoor.handle === secondDoor.handle) {
      shared.push('handle (' + firstDoor.handle + ')');
    }
    return {
      count: shared.length,
      shared: shared,
    };
  }

  function areAdjacent(rowA, colA, rowB, colB) {
    var deltaRow = Math.abs(rowA - rowB);
    var deltaCol = Math.abs(colA - colB);
    return (deltaRow > 0 || deltaCol > 0) && deltaRow <= 1 && deltaCol <= 1;
  }

  function findIndexInPath(pathCoords, row, col) {
    for (var stepIdx = 0; stepIdx < pathCoords.length; stepIdx += 1) {
      if (pathCoords[stepIdx][0] === row && pathCoords[stepIdx][1] === col) {
        return stepIdx;
      }
    }
    return -1;
  }

  function getActivePath() {
    return state.paths[state.activePathId];
  }

  function pushHistorySnapshot(snapshot) {
    if (undoStack.length > 0 && snapshotsEqual(undoStack[undoStack.length - 1], snapshot)) {
      return;
    }
    undoStack.push(snapshot);
    if (undoStack.length > MAX_HISTORY) {
      undoStack.shift();
    }
    redoStack = [];
  }

  function restoreSnapshot(snapshot) {
    if (PATH_IDS.indexOf(snapshot.activePathId) >= 0) {
      state.activePathId = snapshot.activePathId;
    }
    state.paths = {
      path1: snapshot.paths.path1.map(function copyCoord(pair) {
        return [pair[0], pair[1]];
      }),
      path2: snapshot.paths.path2.map(function copyCoord(pair) {
        return [pair[0], pair[1]];
      }),
      path3: snapshot.paths.path3.map(function copyCoord(pair) {
        return [pair[0], pair[1]];
      }),
    };
    state.answerLetters = snapshot.answerLetters.slice();
    state.scratchpad = snapshot.scratchpad;
    syncAnswerInputsFromState();
    scratchpadTextarea.value = state.scratchpad;
    clearErrorBanner();
    persistState();
    renderAll();
  }

  function performUndo() {
    if (scratchpadPendingSnapshot && !snapshotsEqual(scratchpadPendingSnapshot, cloneSnapshot(state))) {
      pushHistorySnapshot(scratchpadPendingSnapshot);
      scratchpadPendingSnapshot = null;
    }
    if (undoStack.length === 0) {
      return;
    }
    redoStack.push(cloneSnapshot(state));
    var previous = undoStack.pop();
    restoreSnapshot(previous);
  }

  function performRedo() {
    if (redoStack.length === 0) {
      return;
    }
    undoStack.push(cloneSnapshot(state));
    var nextSnapshot = redoStack.pop();
    restoreSnapshot(nextSnapshot);
  }

  function showErrorBanner(message) {
    errorMessageEl.textContent = message;
    errorBannerEl.hidden = false;
  }

  function clearErrorBanner() {
    errorMessageEl.textContent = '';
    errorBannerEl.hidden = true;
  }

  // Create SVG elements for door frame, window, handle, and character.
  function createSvgElement(tagName, attrs) {
    var element = document.createElementNS(SVG_NS, tagName);
    var attrKeys = Object.keys(attrs);
    for (var keyIdx = 0; keyIdx < attrKeys.length; keyIdx += 1) {
      var attrName = attrKeys[keyIdx];
      element.setAttribute(attrName, String(attrs[attrName]));
    }
    return element;
  }

  function getFramePathData(frameType) {
    // Matches CalvinHobbes_MainSet1.pdf: top corners differ; bottom corners are always square.
    if (frameType === 'rounded') {
      return 'M8 66 L8 22 A18 18 0 0 1 26 4 L38 4 A18 18 0 0 1 56 22 L56 66 Z';
    }
    if (frameType === 'chamfered') {
      return 'M8 66 L8 18 L21 4 L43 4 L56 18 L56 66 Z';
    }
    return 'M8 4 L56 4 L56 66 L8 66 Z';
  }

  function buildDoorSvg(doorInfo) {
    var svg = createSvgElement('svg', {
      viewBox: '0 0 64 70',
      class: 'door-svg',
      'aria-hidden': 'true',
      focusable: 'false',
    });

    svg.appendChild(
      createSvgElement('path', {
        d: getFramePathData(doorInfo.frame),
        class: 'door-frame-path',
      })
    );

    if (doorInfo.windowShape === 'circle') {
      svg.appendChild(
        createSvgElement('circle', {
          cx: 32,
          cy: 20,
          r: 9.5,
          class: 'door-feature',
        })
      );
      svg.appendChild(
        createSvgElement('circle', {
          cx: 32,
          cy: 20,
          r: 3.2,
          class: 'door-feature-line',
        })
      );
      svg.appendChild(
        createSvgElement('line', { x1: 32, y1: 10.5, x2: 32, y2: 16.8, class: 'door-feature-line' })
      );
      svg.appendChild(
        createSvgElement('line', { x1: 32, y1: 23.2, x2: 32, y2: 29.5, class: 'door-feature-line' })
      );
      svg.appendChild(
        createSvgElement('line', { x1: 22.5, y1: 20, x2: 28.8, y2: 20, class: 'door-feature-line' })
      );
      svg.appendChild(
        createSvgElement('line', { x1: 35.2, y1: 20, x2: 41.5, y2: 20, class: 'door-feature-line' })
      );
    } else if (doorInfo.windowShape === 'fan') {
      svg.appendChild(
        createSvgElement('path', {
          d: 'M19.5 24 A12.5 12.5 0 0 1 44.5 24 Z',
          class: 'door-feature',
        })
      );
      svg.appendChild(
        createSvgElement('line', { x1: 32, y1: 24, x2: 25.8, y2: 13.2, class: 'door-feature-line' })
      );
      svg.appendChild(
        createSvgElement('line', { x1: 32, y1: 24, x2: 38.2, y2: 13.2, class: 'door-feature-line' })
      );
    } else {
      // Diamond window with internal '+' cross matching the PDF artwork.
      svg.appendChild(
        createSvgElement('polygon', {
          points: '32,9.5 43,20 32,30.5 21,20',
          class: 'door-feature',
        })
      );
      svg.appendChild(
        createSvgElement('line', { x1: 32, y1: 9.5, x2: 32, y2: 30.5, class: 'door-feature-line' })
      );
      svg.appendChild(
        createSvgElement('line', { x1: 21, y1: 20, x2: 43, y2: 20, class: 'door-feature-line' })
      );
    }

    if (doorInfo.handle === 'knob') {
      svg.appendChild(
        createSvgElement('circle', {
          cx: 17.5,
          cy: 40,
          r: 3.8,
          class: 'door-feature',
        })
      );
    } else if (doorInfo.handle === 'lever') {
      svg.appendChild(
        createSvgElement('rect', {
          x: 13.5,
          y: 35.2,
          width: 4.6,
          height: 9.6,
          rx: 0.8,
          class: 'door-feature',
        })
      );
      svg.appendChild(
        createSvgElement('rect', {
          x: 15.5,
          y: 38.3,
          width: 12.5,
          height: 3.4,
          rx: 1.4,
          class: 'door-feature',
        })
      );
    } else {
      // Pull bar with top and bottom horizontal mounting caps.
      svg.appendChild(
        createSvgElement('path', {
          d: 'M14 33 H20.8 V35.8 H18.9 V44.2 H20.8 V47 H14 V44.2 H15.9 V35.8 H14 Z',
          class: 'door-feature',
        })
      );
    }

    var charText = createSvgElement('text', {
      x: 32,
      y: 56.5,
      class: 'door-char',
    });
    charText.textContent = doorInfo.char;
    svg.appendChild(charText);

    return svg;
  }

  function buildDoorGrid() {
    doorGridEl.innerHTML = '';
    doorButtonMap = [];

    for (var rowIdx = 0; rowIdx < GRID_ROWS; rowIdx += 1) {
      var rowButtons = [];
      for (var colIdx = 0; colIdx < GRID_COLS; colIdx += 1) {
        var doorInfo = getDoor(rowIdx, colIdx);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'door-cell';
        btn.setAttribute('role', 'gridcell');
        btn.dataset.row = String(rowIdx);
        btn.dataset.col = String(colIdx);
        btn.setAttribute(
          'aria-label',
          'Row ' +
            (rowIdx + 1) +
            ', Column ' +
            (colIdx + 1) +
            ', letter ' +
            doorInfo.char +
            ', ' +
            doorInfo.frame +
            ' frame, ' +
            doorInfo.windowShape +
            ' window, ' +
            doorInfo.handle +
            ' handle'
        );
        btn.tabIndex = rowIdx === focusedDoor.row && colIdx === focusedDoor.col ? 0 : -1;
        btn.appendChild(buildDoorSvg(doorInfo));

        doorGridEl.appendChild(btn);
        rowButtons.push(btn);
      }
      doorButtonMap.push(rowButtons);
    }
  }

  function attachAnswerHandlers(inputEl, inputIndex) {
    function commitAnswerChar(nextChar) {
      if (state.answerLetters[inputIndex] !== nextChar) {
        pushHistorySnapshot(cloneSnapshot(state));
        state.answerLetters[inputIndex] = nextChar;
        persistState();
        renderReadoutsAndControls();
      }
      inputEl.value = nextChar;
      if (nextChar && inputIndex < answerInputEls.length - 1) {
        answerInputEls[inputIndex + 1].focus();
      }
    }

    inputEl.addEventListener('focus', function handleAnswerFocus() {
      if (typeof inputEl.select === 'function') {
        inputEl.select();
      }
    });

    inputEl.addEventListener('input', function handleAnswerInput(event) {
      var rawSource = '';
      if (event && typeof event.data === 'string' && event.data.length > 0) {
        rawSource = event.data;
        var filteredData = rawSource.toUpperCase().replace(/[^A-Z]/g, '');
        if (!filteredData) {
          // Ignore non-letter insertions without erasing an existing valid letter.
          inputEl.value = state.answerLetters[inputIndex] || '';
          return;
        }
        commitAnswerChar(filteredData.charAt(filteredData.length - 1));
        return;
      }

      var cleaned = inputEl.value.toUpperCase().replace(/[^A-Z]/g, '');
      var nextChar = cleaned ? cleaned.charAt(cleaned.length - 1) : '';
      commitAnswerChar(nextChar);
    });

    inputEl.addEventListener('keydown', function handleAnswerKeydown(event) {
      var key = event.key;
      if (key === 'ArrowLeft') {
        event.preventDefault();
        if (inputIndex > 0) {
          answerInputEls[inputIndex - 1].focus();
        }
      } else if (key === 'ArrowRight') {
        event.preventDefault();
        if (inputIndex < answerInputEls.length - 1) {
          answerInputEls[inputIndex + 1].focus();
        }
      } else if (key === 'Backspace') {
        if (inputEl.value || state.answerLetters[inputIndex]) {
          event.preventDefault();
          pushHistorySnapshot(cloneSnapshot(state));
          state.answerLetters[inputIndex] = '';
          inputEl.value = '';
          persistState();
          renderReadoutsAndControls();
        } else if (inputIndex > 0) {
          event.preventDefault();
          pushHistorySnapshot(cloneSnapshot(state));
          state.answerLetters[inputIndex - 1] = '';
          answerInputEls[inputIndex - 1].value = '';
          answerInputEls[inputIndex - 1].focus();
          persistState();
          renderReadoutsAndControls();
        }
      } else if (key === 'Delete') {
        if (inputEl.value || state.answerLetters[inputIndex]) {
          event.preventDefault();
          pushHistorySnapshot(cloneSnapshot(state));
          state.answerLetters[inputIndex] = '';
          inputEl.value = '';
          persistState();
          renderReadoutsAndControls();
        }
      } else if (
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        key.length === 1 &&
        /^[a-zA-Z]$/.test(key)
      ) {
        event.preventDefault();
        commitAnswerChar(key.toUpperCase());
      }
    });

    inputEl.addEventListener('paste', function handleAnswerPaste(event) {
      var pastedText =
        event.clipboardData && typeof event.clipboardData.getData === 'function'
          ? event.clipboardData.getData('text')
          : '';
      var letters = pastedText.toUpperCase().replace(/[^A-Z]/g, '');
      if (!letters) {
        return;
      }
      event.preventDefault();
      var snapshotBefore = cloneSnapshot(state);
      var changed = false;
      var cursor = inputIndex;
      for (var charIdx = 0; charIdx < letters.length && cursor < ANSWER_LENGTH; charIdx += 1) {
        var nextLetter = letters.charAt(charIdx);
        if (state.answerLetters[cursor] !== nextLetter) {
          changed = true;
        }
        state.answerLetters[cursor] = nextLetter;
        answerInputEls[cursor].value = nextLetter;
        cursor += 1;
      }
      if (changed) {
        pushHistorySnapshot(snapshotBefore);
        persistState();
        renderReadoutsAndControls();
      }
      if (cursor < ANSWER_LENGTH) {
        answerInputEls[cursor].focus();
      } else {
        answerInputEls[ANSWER_LENGTH - 1].focus();
      }
    });
  }

  function buildAnswerBlanks() {
    answerInputEls = [];
    var globalIndex = 0;

    answerWordEls.forEach(function setupWord(wordContainer) {
      wordContainer.innerHTML = '';
      var wordLength = Number(wordContainer.getAttribute('data-word-len')) || 0;
      for (var slotIdx = 0; slotIdx < wordLength; slotIdx += 1) {
        var currentIndex = globalIndex;
        var inputEl = document.createElement('input');
        inputEl.type = 'text';
        inputEl.className = 'answer-slot';
        inputEl.inputMode = 'text';
        inputEl.autocomplete = 'off';
        inputEl.spellcheck = false;
        inputEl.placeholder = ' ';
        inputEl.dataset.answerIndex = String(currentIndex);
        inputEl.setAttribute('aria-label', 'Answer letter ' + (currentIndex + 1) + ' of 11');
        wordContainer.appendChild(inputEl);
        answerInputEls.push(inputEl);
        attachAnswerHandlers(inputEl, currentIndex);
        globalIndex += 1;
      }
    });

    syncAnswerInputsFromState();
  }

  function syncAnswerInputsFromState() {
    for (var inputIdx = 0; inputIdx < answerInputEls.length; inputIdx += 1) {
      answerInputEls[inputIdx].value = state.answerLetters[inputIdx] || '';
    }
  }

  function setFocusedDoor(row, col, moveDomFocus) {
    var clampedRow = Math.max(0, Math.min(GRID_ROWS - 1, row));
    var clampedCol = Math.max(0, Math.min(GRID_COLS - 1, col));
    var prevBtn = doorButtonMap[focusedDoor.row][focusedDoor.col];
    if (prevBtn) {
      prevBtn.tabIndex = -1;
    }
    focusedDoor = { row: clampedRow, col: clampedCol };
    inspectedDoor = { row: clampedRow, col: clampedCol };
    var nextBtn = doorButtonMap[clampedRow][clampedCol];
    if (nextBtn) {
      nextBtn.tabIndex = 0;
      if (moveDomFocus) {
        nextBtn.focus();
      }
    }
    renderInspector();
  }

  function queueClearError(isDragStep) {
    if (isDragStep && dragState) {
      dragState.pendingClearError = true;
      dragState.pendingErrorMessage = null;
    } else {
      clearErrorBanner();
    }
  }

  function queueShowError(message, isDragStep) {
    if (isDragStep && dragState) {
      dragState.pendingErrorMessage = message;
      dragState.pendingClearError = false;
    } else {
      showErrorBanner(message);
    }
  }

  function flushPendingDragError(completedDrag) {
    if (completedDrag.pendingErrorMessage) {
      showErrorBanner(completedDrag.pendingErrorMessage);
    } else if (completedDrag.pendingClearError) {
      clearErrorBanner();
    }
  }

  // Attempt to step into or toggle a door on the active path.
  // Returns true if the path state changed.
  function applyDoorStep(row, col, options) {
    var isDragStep = Boolean(options && options.isDragStep);
    var snapshotBefore = options && options.skipHistory ? null : cloneSnapshot(state);
    var activePath = getActivePath();
    var existingIndex = findIndexInPath(activePath, row, col);

    inspectedDoor = { row: row, col: col };

    if (activePath.length === 0) {
      activePath.push([row, col]);
      if (snapshotBefore) {
        pushHistorySnapshot(snapshotBefore);
      }
      queueClearError(isDragStep);
      persistState();
      renderAll();
      return true;
    }

    if (existingIndex === activePath.length - 1) {
      // Clicking the tip backtracks by one; dragging off the tip does not remove it.
      if (isDragStep) {
        return false;
      }
      activePath.pop();
      if (snapshotBefore) {
        pushHistorySnapshot(snapshotBefore);
      }
      queueClearError(isDragStep);
      persistState();
      renderAll();
      return true;
    }

    if (existingIndex >= 0) {
      // During drag, only backtrack when returning to the immediately preceding door.
      if (isDragStep && existingIndex !== activePath.length - 2) {
        return false;
      }
      activePath.splice(existingIndex + 1);
      if (snapshotBefore) {
        pushHistorySnapshot(snapshotBefore);
      }
      queueClearError(isDragStep);
      persistState();
      renderAll();
      return true;
    }

    var tipCoord = activePath[activePath.length - 1];
    var tipDoor = getDoor(tipCoord[0], tipCoord[1]);
    var targetDoor = getDoor(row, col);
    var adjacent = areAdjacent(tipCoord[0], tipCoord[1], row, col);
    var comparison = compareDoors(tipDoor, targetDoor);

    if (state.enforceRule) {
      if (!adjacent) {
        queueShowError(
          'Blocked: Row ' +
            (row + 1) +
            ', Col ' +
            (col + 1) +
            ' (' +
            targetDoor.char +
            ') is not adjacent to Row ' +
            (tipCoord[0] + 1) +
            ', Col ' +
            (tipCoord[1] + 1) +
            ' (' +
            tipDoor.char +
            '). Move to one of the 8 surrounding doors.',
          isDragStep
        );
        renderInspector();
        return false;
      }
      if (comparison.count !== 2) {
        var sharedSummary =
          comparison.count === 0 ? 'none' : comparison.shared.join(', ');
        queueShowError(
          'Blocked: "' +
            targetDoor.char +
            '" (R' +
            (row + 1) +
            ', C' +
            (col + 1) +
            ') shares ' +
            comparison.count +
            '/3 attributes with "' +
            tipDoor.char +
            '" (need exactly 2). Shared: ' +
            sharedSummary +
            '.',
          isDragStep
        );
        renderInspector();
        return false;
      }
    }

    activePath.push([row, col]);
    if (snapshotBefore) {
      pushHistorySnapshot(snapshotBefore);
    }
    queueClearError(isDragStep);
    persistState();
    renderAll();
    return true;
  }

  function renderPathOverlay() {
    pathOverlayEl.innerHTML = '';
    pathOverlayEl.classList.toggle('dim-used', state.dimUsed);

    var defs = createSvgElement('defs', {});
    pathOverlayEl.appendChild(defs);

    var cellWidth = 800 / GRID_COLS;
    var cellHeight = 700 / GRID_ROWS;

    // Build map of how many paths touch each edge so overlapping paths offset cleanly.
    var pathOrder = PATH_IDS.filter(function excludeActive(pathId) {
      return pathId !== state.activePathId;
    });
    pathOrder.push(state.activePathId);

    pathOrder.forEach(function drawSinglePath(pathId) {
      var coords = state.paths[pathId];
      if (coords.length === 0) {
        return;
      }
      var isActive = pathId === state.activePathId;
      var offset = PATH_OFFSETS[pathId];
      var colorVar = PATH_COLORS[pathId];

      if (coords.length >= 2) {
        var pointsStr = coords
          .map(function mapToSvgCenter(pair) {
            var centerX = pair[1] * cellWidth + cellWidth / 2 + offset.dx;
            var centerY = pair[0] * cellHeight + cellHeight / 2 + offset.dy;
            return centerX.toFixed(1) + ',' + centerY.toFixed(1);
          })
          .join(' ');

        pathOverlayEl.appendChild(
          createSvgElement('polyline', {
            points: pointsStr,
            fill: 'none',
            stroke: colorVar,
            'stroke-width': isActive ? 5.5 : 4,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
            opacity: isActive ? 0.88 : 0.62,
          })
        );
      }

      var startCoord = coords[0];
      var startX = startCoord[1] * cellWidth + cellWidth / 2 + offset.dx;
      var startY = startCoord[0] * cellHeight + cellHeight / 2 + offset.dy;
      pathOverlayEl.appendChild(
        createSvgElement('circle', {
          cx: startX.toFixed(1),
          cy: startY.toFixed(1),
          r: isActive ? 6.5 : 5,
          fill: colorVar,
          opacity: isActive ? 0.92 : 0.68,
        })
      );

      if (coords.length >= 2) {
        var endCoord = coords[coords.length - 1];
        var endX = endCoord[1] * cellWidth + cellWidth / 2 + offset.dx;
        var endY = endCoord[0] * cellHeight + cellHeight / 2 + offset.dy;
        pathOverlayEl.appendChild(
          createSvgElement('circle', {
            cx: endX.toFixed(1),
            cy: endY.toFixed(1),
            r: isActive ? 8 : 6,
            fill: 'none',
            stroke: colorVar,
            'stroke-width': 3,
            opacity: isActive ? 0.96 : 0.72,
          })
        );
      }
    });
  }

  function renderGridClasses() {
    doorGridEl.classList.toggle('dim-used', state.dimUsed);
    badgeOverlayEl.classList.toggle('dim-used', state.dimUsed);
    badgeOverlayEl.innerHTML = '';

    var membershipMap = new Map();
    PATH_IDS.forEach(function recordPathMembership(pathId) {
      var coords = state.paths[pathId];
      for (var stepIdx = 0; stepIdx < coords.length; stepIdx += 1) {
        var key = coords[stepIdx][0] + ',' + coords[stepIdx][1];
        if (!membershipMap.has(key)) {
          membershipMap.set(key, []);
        }
        membershipMap.get(key).push({
          pathId: pathId,
          stepNumber: stepIdx + 1,
          isTip: stepIdx === coords.length - 1,
        });
      }
    });

    var activePath = getActivePath();
    var tipCoord = activePath.length > 0 ? activePath[activePath.length - 1] : null;
    var tipDoor = tipCoord ? getDoor(tipCoord[0], tipCoord[1]) : null;

    for (var rowIdx = 0; rowIdx < GRID_ROWS; rowIdx += 1) {
      for (var colIdx = 0; colIdx < GRID_COLS; colIdx += 1) {
        var btn = doorButtonMap[rowIdx][colIdx];
        var key = rowIdx + ',' + colIdx;
        var entries = membershipMap.get(key) || [];
        var activeEntry = null;
        for (var entryIdx = 0; entryIdx < entries.length; entryIdx += 1) {
          if (entries[entryIdx].pathId === state.activePathId) {
            activeEntry = entries[entryIdx];
            break;
          }
        }
        var displayEntry = activeEntry || (entries.length > 0 ? entries[entries.length - 1] : null);

        btn.classList.toggle('is-on-any-path', entries.length > 0);
        btn.classList.toggle('on-path1', Boolean(displayEntry && displayEntry.pathId === 'path1'));
        btn.classList.toggle('on-path2', Boolean(displayEntry && displayEntry.pathId === 'path2'));
        btn.classList.toggle('on-path3', Boolean(displayEntry && displayEntry.pathId === 'path3'));
        btn.classList.toggle('is-tip', Boolean(activeEntry && activeEntry.isTip));

        var isValidNext = false;
        if (state.highlightValid && tipCoord && tipDoor && !activeEntry) {
          if (areAdjacent(tipCoord[0], tipCoord[1], rowIdx, colIdx)) {
            var comparison = compareDoors(tipDoor, getDoor(rowIdx, colIdx));
            isValidNext = comparison.count === 2;
          }
        }
        btn.classList.toggle('is-valid-next', isValidNext);

        if (displayEntry) {
          var badgeEl = document.createElement('span');
          badgeEl.className = 'door-step-badge badge-' + displayEntry.pathId;
          badgeEl.style.gridRow = String(rowIdx + 1);
          badgeEl.style.gridColumn = String(colIdx + 1);
          badgeEl.textContent = String(displayEntry.stepNumber);
          badgeOverlayEl.appendChild(badgeEl);
        }
      }
    }
  }

  function renderInspector() {
    var row = inspectedDoor.row;
    var col = inspectedDoor.col;
    var doorInfo = getDoor(row, col);

    inspectorCoordEl.textContent = 'R' + (row + 1) + ', C' + (col + 1) + ' \u00b7 ' + doorInfo.char;
    traitFrameEl.textContent = 'Frame: ' + capitalize(doorInfo.frame);
    traitWindowEl.textContent = 'Window: ' + capitalize(doorInfo.windowShape);
    traitHandleEl.textContent = 'Handle: ' + capitalize(doorInfo.handle);

    inspectorMatchEl.classList.remove('is-valid', 'is-invalid');
    var activePath = getActivePath();
    if (activePath.length === 0) {
      inspectorMatchEl.textContent = 'Click or drag to start ' + PATH_LABELS[state.activePathId];
      return;
    }

    var existingIndex = findIndexInPath(activePath, row, col);
    if (existingIndex === activePath.length - 1) {
      inspectorMatchEl.textContent =
        PATH_LABELS[state.activePathId] + ' tip (step ' + activePath.length + ')';
      return;
    }
    if (existingIndex >= 0) {
      inspectorMatchEl.textContent =
        'Step ' + (existingIndex + 1) + ' of ' + PATH_LABELS[state.activePathId];
      return;
    }

    var tipCoord = activePath[activePath.length - 1];
    var tipDoor = getDoor(tipCoord[0], tipCoord[1]);
    var comparison = compareDoors(tipDoor, doorInfo);
    var adjacent = areAdjacent(tipCoord[0], tipCoord[1], row, col);

    if (!adjacent) {
      inspectorMatchEl.textContent =
        'Not adjacent to "' + tipDoor.char + '" (' + comparison.count + '/3 traits shared)';
      inspectorMatchEl.classList.add('is-invalid');
    } else if (comparison.count === 2) {
      inspectorMatchEl.textContent =
        '2/3 match with "' + tipDoor.char + '" \u2014 safe move';
      inspectorMatchEl.classList.add('is-valid');
    } else {
      inspectorMatchEl.textContent =
        comparison.count + '/3 match with "' + tipDoor.char + '" (need 2)';
      inspectorMatchEl.classList.add('is-invalid');
    }
  }

  function renderReadoutsAndControls() {
    PATH_IDS.forEach(function updatePathUi(pathId) {
      var coords = state.paths[pathId];
      var countEl = document.querySelector('[data-count-for="' + pathId + '"]');
      if (countEl) {
        countEl.textContent = String(coords.length);
      }

      var tabBtn = document.querySelector('.path-tab[data-path-id="' + pathId + '"]');
      if (tabBtn) {
        var isActive = pathId === state.activePathId;
        tabBtn.classList.toggle('is-active', isActive);
        tabBtn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      }

      var readoutRow = document.querySelector('[data-readout-row="' + pathId + '"]');
      if (readoutRow) {
        readoutRow.classList.toggle('is-active', pathId === state.activePathId);
      }

      var readoutValue = document.getElementById('readout-' + pathId);
      if (readoutValue) {
        if (coords.length === 0) {
          readoutValue.textContent = 'No doors selected yet';
          readoutValue.classList.add('is-empty');
        } else {
          var collected = coords
            .map(function mapChar(pair) {
              return getDoor(pair[0], pair[1]).char;
            })
            .join('');
          readoutValue.textContent = collected;
          readoutValue.classList.remove('is-empty');
        }
      }
    });

    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
    clearPathBtn.disabled = getActivePath().length === 0;
    enforceRuleToggle.checked = state.enforceRule;
    highlightValidToggle.checked = state.highlightValid;
    dimUsedToggle.checked = state.dimUsed;
  }

  function renderAll() {
    renderGridClasses();
    renderPathOverlay();
    renderInspector();
    renderReadoutsAndControls();
  }

  function getDoorCoordsFromPoint(clientX, clientY) {
    var element = document.elementFromPoint(clientX, clientY);
    if (!element) {
      return null;
    }
    var cellEl = element.closest('.door-cell');
    if (!cellEl || !doorGridEl.contains(cellEl)) {
      return null;
    }
    return {
      row: Number(cellEl.dataset.row),
      col: Number(cellEl.dataset.col),
    };
  }

  // Pointer drag & click handling for accurate mouse/touch tracing.
  doorGridEl.addEventListener('pointerdown', function handleGridPointerDown(event) {
    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }
    var targetCell = event.target.closest('.door-cell');
    if (!targetCell) {
      return;
    }
    var row = Number(targetCell.dataset.row);
    var col = Number(targetCell.dataset.col);

    dragState = {
      pointerId: event.pointerId,
      startRow: row,
      startCol: col,
      lastKey: row + ',' + col,
      didDrag: false,
      startCommitted: false,
      snapshotBeforeDrag: cloneSnapshot(state),
      mutated: false,
      pendingClearError: false,
      pendingErrorMessage: null,
    };

    setFocusedDoor(row, col, false);
    if (doorGridEl.setPointerCapture) {
      try {
        doorGridEl.setPointerCapture(event.pointerId);
      } catch (captureError) {
        // Ignore pointer capture issues on synthetic test events.
      }
    }
  });

  doorGridEl.addEventListener('pointermove', function handleGridPointerMove(event) {
    var hovered = getDoorCoordsFromPoint(event.clientX, event.clientY);
    if (!dragState) {
      if (hovered && (hovered.row !== inspectedDoor.row || hovered.col !== inspectedDoor.col)) {
        inspectedDoor = hovered;
        renderInspector();
      }
      return;
    }
    if (event.pointerId !== dragState.pointerId || !hovered) {
      return;
    }

    var currentKey = hovered.row + ',' + hovered.col;
    if (currentKey === dragState.lastKey) {
      return;
    }

    dragState.didDrag = true;
    dragState.lastKey = currentKey;

    if (!dragState.startCommitted) {
      dragState.startCommitted = true;
      var activePath = getActivePath();
      var startIndex = findIndexInPath(activePath, dragState.startRow, dragState.startCol);
      if (activePath.length === 0 || startIndex === -1) {
        var addedStart = applyDoorStep(dragState.startRow, dragState.startCol, {
          isDragStep: true,
          skipHistory: true,
        });
        if (addedStart) {
          dragState.mutated = true;
        }
      }
    }

    var stepped = applyDoorStep(hovered.row, hovered.col, {
      isDragStep: true,
      skipHistory: true,
    });
    if (stepped) {
      dragState.mutated = true;
    }
    setFocusedDoor(hovered.row, hovered.col, false);
  });

  function finishPointerDrag(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) {
      return;
    }
    var currentDrag = dragState;
    dragState = null;

    if (doorGridEl.releasePointerCapture) {
      try {
        doorGridEl.releasePointerCapture(event.pointerId);
      } catch (releaseError) {
        // Ignore if capture was already released.
      }
    }

    if (!currentDrag.didDrag) {
      applyDoorStep(currentDrag.startRow, currentDrag.startCol, {
        isDragStep: false,
        skipHistory: false,
      });
    } else {
      if (currentDrag.mutated) {
        pushHistorySnapshot(currentDrag.snapshotBeforeDrag);
        renderReadoutsAndControls();
      }
      flushPendingDragError(currentDrag);
    }
  }

  doorGridEl.addEventListener('pointerup', finishPointerDrag);
  doorGridEl.addEventListener('pointercancel', function handlePointerCancel(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) {
      return;
    }
    var currentDrag = dragState;
    dragState = null;
    if (currentDrag.mutated) {
      pushHistorySnapshot(currentDrag.snapshotBeforeDrag);
      renderReadoutsAndControls();
    }
    flushPendingDragError(currentDrag);
  });

  doorGridEl.addEventListener('mouseleave', function handleGridMouseLeave() {
    if (!dragState) {
      inspectedDoor = { row: focusedDoor.row, col: focusedDoor.col };
      renderInspector();
    }
  });

  // Fallback for programmatic or assistive-tech synthetic clicks without pointer events.
  doorGridEl.addEventListener('click', function handleGridSyntheticClick(event) {
    if (event.detail !== 0 || dragState) {
      return;
    }
    var targetCell = event.target.closest('.door-cell');
    if (!targetCell) {
      return;
    }
    var row = Number(targetCell.dataset.row);
    var col = Number(targetCell.dataset.col);
    setFocusedDoor(row, col, false);
    applyDoorStep(row, col, { isDragStep: false, skipHistory: false });
  });

  // Keyboard support inside the 7x8 door grid (arrow keys, Enter/Space, Backspace/Delete).
  doorGridEl.addEventListener('keydown', function handleGridKeydown(event) {
    var key = event.key;
    if (key === 'ArrowUp') {
      event.preventDefault();
      setFocusedDoor(focusedDoor.row - 1, focusedDoor.col, true);
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      setFocusedDoor(focusedDoor.row + 1, focusedDoor.col, true);
    } else if (key === 'ArrowLeft') {
      event.preventDefault();
      setFocusedDoor(focusedDoor.row, focusedDoor.col - 1, true);
    } else if (key === 'ArrowRight') {
      event.preventDefault();
      setFocusedDoor(focusedDoor.row, focusedDoor.col + 1, true);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      applyDoorStep(focusedDoor.row, focusedDoor.col, { isDragStep: false, skipHistory: false });
    } else if (key === 'Backspace' || key === 'Delete') {
      event.preventDefault();
      var activePath = getActivePath();
      if (activePath.length > 0) {
        pushHistorySnapshot(cloneSnapshot(state));
        activePath.pop();
        clearErrorBanner();
        persistState();
        renderAll();
      }
    }
  });

  doorGridEl.addEventListener('focusin', function handleGridFocusIn(event) {
    var cellEl = event.target.closest('.door-cell');
    if (!cellEl) {
      return;
    }
    var row = Number(cellEl.dataset.row);
    var col = Number(cellEl.dataset.col);
    setFocusedDoor(row, col, false);
  });

  // Path switching buttons.
  pathTabButtons.forEach(function attachPathTab(tabBtn) {
    tabBtn.addEventListener('click', function handlePathTabClick() {
      var nextId = tabBtn.dataset.pathId;
      if (!nextId || PATH_IDS.indexOf(nextId) === -1 || state.activePathId === nextId) {
        return;
      }
      state.activePathId = nextId;
      clearErrorBanner();
      persistState();
      renderAll();
    });
  });

  // Toolbar controls.
  undoBtn.addEventListener('click', performUndo);
  redoBtn.addEventListener('click', performRedo);

  clearPathBtn.addEventListener('click', function handleClearPath() {
    var activePath = getActivePath();
    if (activePath.length === 0) {
      return;
    }
    pushHistorySnapshot(cloneSnapshot(state));
    state.paths[state.activePathId] = [];
    clearErrorBanner();
    persistState();
    renderAll();
  });

  resetAllBtn.addEventListener('click', function handleResetAll() {
    var hasAnyData =
      state.paths.path1.length > 0 ||
      state.paths.path2.length > 0 ||
      state.paths.path3.length > 0 ||
      state.answerLetters.some(Boolean) ||
      state.scratchpad.length > 0;
    if (hasAnyData) {
      pushHistorySnapshot(cloneSnapshot(state));
    }
    state.paths = { path1: [], path2: [], path3: [] };
    state.answerLetters = new Array(ANSWER_LENGTH).fill('');
    state.scratchpad = '';
    syncAnswerInputsFromState();
    scratchpadTextarea.value = '';
    scratchpadPendingSnapshot = null;
    clearErrorBanner();
    persistState();
    renderAll();
  });

  enforceRuleToggle.addEventListener('change', function handleEnforceToggle() {
    state.enforceRule = enforceRuleToggle.checked;
    clearErrorBanner();
    persistState();
    renderAll();
  });

  highlightValidToggle.addEventListener('change', function handleHighlightToggle() {
    state.highlightValid = highlightValidToggle.checked;
    persistState();
    renderAll();
  });

  dimUsedToggle.addEventListener('change', function handleDimToggle() {
    state.dimUsed = dimUsedToggle.checked;
    persistState();
    renderAll();
  });

  errorDismissBtn.addEventListener('click', clearErrorBanner);

  // Answer blank event handlers are attached inside buildAnswerBlanks().
  clearAnswerBtn.addEventListener('click', function handleClearAnswer() {
    if (!state.answerLetters.some(Boolean)) {
      return;
    }
    pushHistorySnapshot(cloneSnapshot(state));
    state.answerLetters = new Array(ANSWER_LENGTH).fill('');
    syncAnswerInputsFromState();
    persistState();
    renderReadoutsAndControls();
    if (answerInputEls[0]) {
      answerInputEls[0].focus();
    }
  });

  // Scratchpad persistence (text and expanded/collapsed state).
  scratchpadTextarea.value = state.scratchpad;
  if (scratchpadDetailsEl) {
    scratchpadDetailsEl.open = Boolean(state.scratchpadOpen);
    scratchpadDetailsEl.addEventListener('toggle', function handleScratchpadToggle() {
      if (state.scratchpadOpen !== scratchpadDetailsEl.open) {
        state.scratchpadOpen = scratchpadDetailsEl.open;
        persistState();
      }
    });
  }
  scratchpadTextarea.addEventListener('focus', function handleScratchpadFocus() {
    scratchpadPendingSnapshot = cloneSnapshot(state);
  });
  scratchpadTextarea.addEventListener('input', function handleScratchpadInput() {
    state.scratchpad = scratchpadTextarea.value;
    scratchpadStatus.textContent = 'Saved locally';
    persistState();
  });
  scratchpadTextarea.addEventListener('blur', function handleScratchpadBlur() {
    if (scratchpadPendingSnapshot && !snapshotsEqual(scratchpadPendingSnapshot, cloneSnapshot(state))) {
      pushHistorySnapshot(scratchpadPendingSnapshot);
      renderReadoutsAndControls();
    }
    scratchpadPendingSnapshot = null;
  });

  // Global keyboard shortcuts (Undo/Redo, Escape, quick path switching 1/2/3).
  document.addEventListener('keydown', function handleGlobalKeydown(event) {
    var activeEl = document.activeElement;
    var activeTag = activeEl ? activeEl.tagName : '';
    var activeType = activeTag === 'INPUT' && activeEl.type ? activeEl.type.toLowerCase() : '';
    var isTextInputType =
      activeType === 'text' ||
      activeType === 'search' ||
      activeType === 'url' ||
      activeType === 'email' ||
      activeType === 'password' ||
      activeType === 'number' ||
      activeType === 'tel';
    var isTextControl =
      activeTag === 'TEXTAREA' ||
      (activeTag === 'INPUT' && isTextInputType) ||
      Boolean(activeEl && activeEl.isContentEditable);

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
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

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
      if (activeTag === 'TEXTAREA') {
        return;
      }
      event.preventDefault();
      performRedo();
      return;
    }

    if (event.key === 'Escape') {
      if (answerModal.open) {
        closeAnswerModal();
      } else if (!errorBannerEl.hidden) {
        clearErrorBanner();
      }
      return;
    }

    if (!isTextControl && !event.metaKey && !event.ctrlKey && !event.altKey) {
      if (event.key === '1' || event.key === '2' || event.key === '3') {
        var nextPathId = 'path' + event.key;
        if (state.activePathId !== nextPathId) {
          state.activePathId = nextPathId;
          clearErrorBanner();
          persistState();
          renderAll();
        }
      }
    }
  });

  // Show Answer confirmation modal (zero spoilers outside confirmed state).
  function resetModalToConfirmView() {
    revealedContentEl.innerHTML = '';
    modalRevealedView.hidden = true;
    modalConfirmView.hidden = false;
  }

  function renderConfirmedSolution() {
    revealedContentEl.innerHTML = '';

    var answerBox = document.createElement('div');
    answerBox.className = 'solution-answer-box';

    var labelEl = document.createElement('div');
    labelEl.className = 'solution-answer-label';
    labelEl.textContent = 'Final Answer (4, 7)';

    var valueEl = document.createElement('div');
    valueEl.className = 'solution-answer-value';
    valueEl.textContent = MODAL_ONLY_SOLUTION.answer;

    answerBox.appendChild(labelEl);
    answerBox.appendChild(valueEl);
    revealedContentEl.appendChild(answerBox);

    var listEl = document.createElement('ol');
    listEl.className = 'solution-steps';

    MODAL_ONLY_SOLUTION.steps.forEach(function appendStep(stepItem) {
      var listItem = document.createElement('li');
      var headingEl = document.createElement('strong');
      headingEl.textContent = stepItem.title + ': ';
      listItem.appendChild(headingEl);
      listItem.appendChild(document.createTextNode(stepItem.body));

      if (stepItem.code) {
        var codeEl = document.createElement('code');
        codeEl.textContent = stepItem.code;
        listItem.appendChild(codeEl);
      }

      if (stepItem.morseLines) {
        var breakdownBox = document.createElement('div');
        breakdownBox.className = 'solution-breakdown';
        stepItem.morseLines.forEach(function appendLine(lineText, lineIdx) {
          if (lineIdx > 0) {
            breakdownBox.appendChild(document.createElement('br'));
          }
          breakdownBox.appendChild(document.createTextNode(lineText));
        });
        listItem.appendChild(breakdownBox);
      }

      listEl.appendChild(listItem);
    });

    revealedContentEl.appendChild(listEl);
  }

  function openAnswerModal() {
    resetModalToConfirmView();
    if (typeof answerModal.showModal === 'function') {
      answerModal.showModal();
    } else {
      answerModal.setAttribute('open', '');
    }
    modalCancelBtn.focus();
  }

  function closeAnswerModal() {
    resetModalToConfirmView();
    if (typeof answerModal.close === 'function' && answerModal.open) {
      answerModal.close();
    } else {
      answerModal.removeAttribute('open');
    }
    showAnswerBtn.focus();
  }

  showAnswerBtn.addEventListener('click', openAnswerModal);
  modalCancelBtn.addEventListener('click', closeAnswerModal);
  modalCloseBtn.addEventListener('click', closeAnswerModal);
  modalHideBtn.addEventListener('click', closeAnswerModal);

  modalConfirmBtn.addEventListener('click', function handleConfirmReveal() {
    var currentSnapshot = cloneSnapshot(state);
    var solvedSnapshot = {
      activePathId: 'path1',
      paths: {
        path1: MODAL_ONLY_SOLUTION.path1.map(function copyPoint(pair) {
          return [pair[0], pair[1]];
        }),
        path2: MODAL_ONLY_SOLUTION.path2.map(function copyPoint(pair) {
          return [pair[0], pair[1]];
        }),
        path3: [],
      },
      answerLetters: MODAL_ONLY_SOLUTION.answerLetters.slice(),
      scratchpad: state.scratchpad,
    };

    if (!snapshotsEqual(currentSnapshot, solvedSnapshot)) {
      pushHistorySnapshot(currentSnapshot);
    }

    state.activePathId = solvedSnapshot.activePathId;
    state.paths = solvedSnapshot.paths;
    state.answerLetters = solvedSnapshot.answerLetters;
    clearErrorBanner();
    syncAnswerInputsFromState();
    persistState();
    renderAll();

    renderConfirmedSolution();
    modalConfirmView.hidden = true;
    modalRevealedView.hidden = false;
    modalHideBtn.focus();
  });

  // Clicking the modal backdrop closes without revealing.
  answerModal.addEventListener('click', function handleBackdropClick(event) {
    if (event.target === answerModal) {
      closeAnswerModal();
    }
  });

  answerModal.addEventListener('cancel', function handleDialogCancel(event) {
    event.preventDefault();
    closeAnswerModal();
  });

  // Initial render.
  buildDoorGrid();
  buildAnswerBlanks();
  renderAll();
})();
