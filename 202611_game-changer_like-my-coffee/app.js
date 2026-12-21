(function initLikeMyCoffeeApp() {
  'use strict';

  var THEME_STORAGE_KEY = 'puzzled-pint-theme';
  var STATE_STORAGE_KEY = 'puzzled-pint-like-my-coffee-state-v1';
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var HIT_THRESHOLD_PT = 10.0;
  var SNAP_RADIUS_SVG = 28;
  var DRAG_THRESHOLD_PX = 6;
  var MAX_HISTORY_ENTRIES = 120;

  // Exact PDF vector coordinates transformed via x_svg = x_pdf and y_svg = 620 - y_pdf.
  var TOP_NODES = [
    { index: 0, id: 'top-0', label: 'With good bedside manner', lines: ['With good', 'bedside', 'manner'], coordX: 48.16, coordY: 40.59, radius: 4.8 },
    { index: 1, id: 'top-1', label: 'Colombian', lines: ['Colombian'], coordX: 122.88, coordY: 40.59, radius: 4.8 },
    { index: 2, id: 'top-2', label: 'Well-read', lines: ['Well-', 'read'], coordX: 197.61, coordY: 40.59, radius: 4.8 },
    { index: 3, id: 'top-3', label: 'Sweet', lines: ['Sweet'], coordX: 260.46, coordY: 40.59, radius: 4.8 },
    { index: 4, id: 'top-4', label: 'Finely aged', lines: ['Finely aged'], coordX: 347.51, coordY: 40.59, radius: 4.8 },
    { index: 5, id: 'top-5', label: 'Fully charged', lines: ['Fully', 'charged'], coordX: 425.54, coordY: 40.59, radius: 4.8 },
    { index: 6, id: 'top-6', label: 'Waxed', lines: ['Waxed'], coordX: 495.4, coordY: 40.59, radius: 4.8 },
    { index: 7, id: 'top-7', label: 'Relaxed', lines: ['Relaxed'], coordX: 571.9, coordY: 40.59, radius: 4.8 },
  ];

  var BOTTOM_NODES = [
    { index: 0, id: 'bot-0', label: 'Good at communication', lines: ['Good at', 'communi-', 'cation'], coordX: 50.75, coordY: 318.2, radius: 4.8 },
    { index: 1, id: 'bot-1', label: 'Self-driven', lines: ['Self-', 'driven'], coordX: 125.48, coordY: 318.2, radius: 4.8 },
    { index: 2, id: 'bot-2', label: 'In my city', lines: ['In my city'], coordX: 200.2, coordY: 318.2, radius: 4.8 },
    { index: 3, id: 'bot-3', label: 'Steaming hot', lines: ['Steaming', 'hot'], coordX: 263.05, coordY: 318.2, radius: 4.8 },
    { index: 4, id: 'bot-4', label: 'Hard to put down', lines: ['Hard to put', 'down'], coordX: 345.59, coordY: 318.2, radius: 4.8 },
    { index: 5, id: 'bot-5', label: 'Perfectly matched', lines: ['Perfectly', 'matched'], coordX: 421.79, coordY: 318.2, radius: 4.8 },
    { index: 6, id: 'bot-6', label: 'Rich', lines: ['Rich'], coordX: 486.75, coordY: 318.21, radius: 4.8 },
    { index: 7, id: 'bot-7', label: 'Full bodied', lines: ['Full bodied'], coordX: 562.28, coordY: 318.2, radius: 4.8 },
  ];

  // Visual centers of all 44 scattered letters in SVG coordinates.
  var LETTERS = [
    { index: 0, char: 'L', coordX: 47.25, coordY: 97.71 },
    { index: 1, char: 'O', coordX: 67.31, coordY: 275.46 },
    { index: 2, char: 'O', coordX: 80.88, coordY: 179.99 },
    { index: 3, char: 'K', coordX: 114.04, coordY: 127.65 },
    { index: 4, char: 'W', coordX: 121.34, coordY: 179.12 },
    { index: 5, char: 'F', coordX: 129.83, coordY: 233.28 },
    { index: 6, char: 'L', coordX: 142.03, coordY: 69.33 },
    { index: 7, char: 'M', coordX: 155.04, coordY: 243.95 },
    { index: 8, char: 'O', coordX: 169.37, coordY: 197.23 },
    { index: 9, char: 'R', coordX: 175.55, coordY: 103.21 },
    { index: 10, char: 'A', coordX: 181.05, coordY: 281.28 },
    { index: 11, char: 'T', coordX: 183.0, coordY: 150.22 },
    { index: 12, char: 'S', coordX: 210.09, coordY: 208.99 },
    { index: 13, char: 'X', coordX: 221.77, coordY: 158.14 },
    { index: 14, char: 'N', coordX: 224.44, coordY: 79.24 },
    { index: 15, char: 'S', coordX: 226.91, coordY: 245.67 },
    { index: 16, char: 'R', coordX: 248.66, coordY: 201.91 },
    { index: 17, char: 'N', coordX: 248.66, coordY: 285.22 },
    { index: 18, char: 'A', coordX: 263.56, coordY: 163.43 },
    { index: 19, char: 'A', coordX: 271.85, coordY: 273.08 },
    { index: 20, char: 'T', coordX: 279.61, coordY: 126.63 },
    { index: 21, char: 'G', coordX: 287.23, coordY: 197.23 },
    { index: 22, char: 'T', coordX: 309.19, coordY: 249.77 },
    { index: 23, char: 'R', coordX: 322.19, coordY: 174.26 },
    { index: 24, char: 'E', coordX: 322.4, coordY: 204.18 },
    { index: 25, char: 'E', coordX: 328.73, coordY: 119.44 },
    { index: 26, char: 'O', coordX: 335.64, coordY: 288.91 },
    { index: 27, char: 'D', coordX: 338.39, coordY: 74.4 },
    { index: 28, char: 'C', coordX: 352.69, coordY: 147.5 },
    { index: 29, char: 'L', coordX: 369.69, coordY: 272.37 },
    { index: 30, char: 'H', coordX: 375.06, coordY: 80.68 },
    { index: 31, char: 'A', coordX: 390.64, coordY: 197.23 },
    { index: 32, char: 'A', coordX: 397.55, coordY: 112.53 },
    { index: 33, char: 'E', coordX: 401.62, coordY: 245.67 },
    { index: 34, char: 'E', coordX: 422.3, coordY: 141.78 },
    { index: 35, char: 'T', coordX: 428.81, coordY: 179.12 },
    { index: 36, char: 'I', coordX: 448.84, coordY: 269.18 },
    { index: 37, char: 'T', coordX: 455.44, coordY: 105.91 },
    { index: 38, char: 'R', coordX: 476.56, coordY: 214.35 },
    { index: 39, char: 'E', coordX: 478.1, coordY: 150.12 },
    { index: 40, char: 'R', coordX: 518.67, coordY: 190.07 },
    { index: 41, char: 'T', coordX: 523.83, coordY: 129.22 },
    { index: 42, char: 'F', coordX: 525.06, coordY: 269.67 },
    { index: 43, char: 'S', coordX: 557.25, coordY: 105.91 },
  ];

  var PROMPTS = [
    { index: 0, category: 'books' },
    { index: 1, category: 'cars' },
    { index: 2, category: 'clothes' },
    { index: 3, category: 'coffee' },
    { index: 4, category: 'desserts' },
    { index: 5, category: 'doctors' },
    { index: 6, category: 'phones' },
    { index: 7, category: 'wine' },
  ];

  // Strictly non-red high-contrast line palette for Light and Dark modes.
  var LINE_PALETTE = [
    { name: 'Blue', light: '#2563eb', dark: '#60a5fa' },
    { name: 'Teal', light: '#0f766e', dark: '#2dd4bf' },
    { name: 'Indigo', light: '#4f46e5', dark: '#818cf8' },
    { name: 'Emerald', light: '#047857', dark: '#34d399' },
    { name: 'Amber', light: '#b45309', dark: '#fbbf24' },
    { name: 'Purple', light: '#7c3aed', dark: '#c084fc' },
    { name: 'Sky', light: '#0284c7', dark: '#38bdf8' },
    { name: 'Olive', light: '#4d7c0f', dark: '#a3e635' },
  ];

  // Verified node-pair indices used only after explicit modal confirmation.
  var VERIFIED_PAIRS = [
    { category: 'books', topIndex: 2, bottomIndex: 4, colorIndex: 0 },
    { category: 'cars', topIndex: 6, bottomIndex: 1, colorIndex: 1 },
    { category: 'clothes', topIndex: 7, bottomIndex: 5, colorIndex: 2 },
    { category: 'coffee', topIndex: 1, bottomIndex: 3, colorIndex: 3 },
    { category: 'desserts', topIndex: 3, bottomIndex: 6, colorIndex: 4 },
    { category: 'doctors', topIndex: 0, bottomIndex: 2, colorIndex: 5 },
    { category: 'phones', topIndex: 5, bottomIndex: 0, colorIndex: 6 },
    { category: 'wine', topIndex: 4, bottomIndex: 7, colorIndex: 7 },
  ];

  // Word-break group lengths applied strictly when rendering the confirmed solution.
  var EXTRACTION_WORD_SIZES = [4, 3, 1, 5, 7];
  var ANSWER_WORD_SIZES = [7, 5];

  var themeToggleBtn = document.getElementById('theme-toggle-btn');
  var undoBtn = document.getElementById('undo-btn');
  var redoBtn = document.getElementById('redo-btn');
  var resetBtn = document.getElementById('reset-btn');
  var progressChip = document.getElementById('progress-chip');
  var highlightToggle = document.getElementById('highlight-crossings-toggle');
  var readoutToggle = document.getElementById('live-readout-toggle');
  var showAnswerBtn = document.getElementById('show-answer-btn');
  var puzzleSvg = document.getElementById('puzzle-svg');
  var guidesLayer = document.getElementById('guides-layer');
  var linesLayer = document.getElementById('lines-layer');
  var previewLayer = document.getElementById('preview-layer');
  var lettersLayer = document.getElementById('letters-layer');
  var nodesLayer = document.getElementById('nodes-layer');
  var crossingLegend = document.getElementById('crossing-legend');
  var unlinkedPanel = document.getElementById('unlinked-lines-panel');
  var unlinkedList = document.getElementById('unlinked-lines-list');
  var readoutPanel = document.getElementById('live-readout-panel');
  var statusBanner = document.getElementById('status-banner');
  var promptsList = document.getElementById('prompts-list');
  var revealedSection = document.getElementById('revealed-answer-section');
  var notesTextarea = document.getElementById('notes-textarea');
  var answerModal = document.getElementById('answer-modal');
  var answerCancelBtn = document.getElementById('answer-cancel-btn');
  var answerConfirmBtn = document.getElementById('answer-confirm-btn');

  var state = createEmptyState();
  var undoStack = [];
  var redoStack = [];
  var pendingNode = null;
  var activeDrag = null;
  var lastPointerHandled = { key: '', time: 0 };
  var statusTimer = null;
  var notesBurstActive = false;
  var notesBurstTimer = null;
  var modalLastTrigger = null;

  var topNodeElements = [];
  var bottomNodeElements = [];
  var letterElements = [];
  var promptRowControls = {};

  function createEmptyDrafts() {
    var drafts = {};
    PROMPTS.forEach(function initDraft(promptItem) {
      drafts[promptItem.category] = { topIndex: null, bottomIndex: null };
    });
    return drafts;
  }

  function createEmptyState() {
    return {
      version: 1,
      lines: [],
      promptDrafts: createEmptyDrafts(),
      markedLetters: [],
      highlightCrossings: false,
      liveReadout: false,
      notes: '',
      answerRevealed: false,
    };
  }

  function cloneState(sourceState) {
    return JSON.parse(JSON.stringify(sourceState));
  }

  function isValidIndex(value, maxExclusive) {
    return Number.isInteger(value) && value >= 0 && value < maxExclusive;
  }

  function sanitizeState(rawData) {
    var cleanState = createEmptyState();
    if (!rawData || typeof rawData !== 'object') {
      return cleanState;
    }

    var usedTops = new Set();
    var usedBots = new Set();
    var usedCategories = new Set();
    var validCategories = new Set(
      PROMPTS.map(function getCategory(promptItem) {
        return promptItem.category;
      })
    );

    if (Array.isArray(rawData.lines)) {
      rawData.lines.forEach(function validateLine(lineItem) {
        if (!lineItem || typeof lineItem !== 'object') {
          return;
        }
        var topIndex = lineItem.topIndex;
        var bottomIndex = lineItem.bottomIndex;
        if (!isValidIndex(topIndex, TOP_NODES.length) || !isValidIndex(bottomIndex, BOTTOM_NODES.length)) {
          return;
        }
        if (usedTops.has(topIndex) || usedBots.has(bottomIndex)) {
          return;
        }
        var category =
          typeof lineItem.category === 'string' &&
          validCategories.has(lineItem.category) &&
          !usedCategories.has(lineItem.category)
            ? lineItem.category
            : null;
        var colorIndex = isValidIndex(lineItem.colorIndex, LINE_PALETTE.length)
          ? lineItem.colorIndex
          : cleanState.lines.length % LINE_PALETTE.length;

        usedTops.add(topIndex);
        usedBots.add(bottomIndex);
        if (category) {
          usedCategories.add(category);
          cleanState.promptDrafts[category] = { topIndex: topIndex, bottomIndex: bottomIndex };
        }
        cleanState.lines.push({
          topIndex: topIndex,
          bottomIndex: bottomIndex,
          category: category,
          colorIndex: colorIndex,
        });
      });
    }

    if (rawData.promptDrafts && typeof rawData.promptDrafts === 'object') {
      PROMPTS.forEach(function restoreDraft(promptItem) {
        var category = promptItem.category;
        if (usedCategories.has(category)) {
          return;
        }
        var draft = rawData.promptDrafts[category];
        if (!draft || typeof draft !== 'object') {
          return;
        }
        var topCandidate = isValidIndex(draft.topIndex, TOP_NODES.length) && !usedTops.has(draft.topIndex)
          ? draft.topIndex
          : null;
        var botCandidate = isValidIndex(draft.bottomIndex, BOTTOM_NODES.length) && !usedBots.has(draft.bottomIndex)
          ? draft.bottomIndex
          : null;
        if (topCandidate !== null && botCandidate !== null) {
          topCandidate = null;
          botCandidate = null;
        }
        cleanState.promptDrafts[category] = {
          topIndex: topCandidate,
          bottomIndex: botCandidate,
        };
      });
    }

    if (Array.isArray(rawData.markedLetters)) {
      var markSet = new Set();
      rawData.markedLetters.forEach(function validateMark(letterIndex) {
        if (isValidIndex(letterIndex, LETTERS.length)) {
          markSet.add(letterIndex);
        }
      });
      cleanState.markedLetters = Array.from(markSet).sort(function sortAsc(first, second) {
        return first - second;
      });
    }

    cleanState.highlightCrossings = Boolean(rawData.highlightCrossings);
    cleanState.liveReadout = Boolean(rawData.liveReadout);
    cleanState.notes = typeof rawData.notes === 'string' ? rawData.notes : '';
    cleanState.answerRevealed = Boolean(rawData.answerRevealed);
    return cleanState;
  }

  function loadStateFromStorage() {
    try {
      var rawText = window.localStorage.getItem(STATE_STORAGE_KEY);
      if (!rawText) {
        return createEmptyState();
      }
      var parsed = JSON.parse(rawText);
      return sanitizeState(parsed);
    } catch (storageError) {
      return createEmptyState();
    }
  }

  function saveStateToStorage() {
    try {
      window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
    } catch (storageError) {
      // Ignore quota or storage restriction errors.
    }
  }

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

  function getCurrentTheme() {
    return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  }

  function getLineColor(colorIndex) {
    var entry = LINE_PALETTE[colorIndex % LINE_PALETTE.length];
    return getCurrentTheme() === 'dark' ? entry.dark : entry.light;
  }

  function applyTheme(theme, persistChoice) {
    document.documentElement.dataset.theme = theme;
    if (persistChoice) {
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch (storageError) {
        // Ignore storage errors in private browsing.
      }
    }
    if (themeToggleBtn) {
      var isDark = theme === 'dark';
      themeToggleBtn.classList.toggle('is-dark', isDark);
      themeToggleBtn.setAttribute('aria-checked', isDark ? 'true' : 'false');
      themeToggleBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    }
    renderAll();
  }

  function syncThemeFromStorage() {
    applyTheme(readPreferredTheme(), false);
  }

  function pushUndoSnapshot(snapshotState) {
    var serialized = JSON.stringify(snapshotState);
    if (undoStack.length > 0 && JSON.stringify(undoStack[undoStack.length - 1]) === serialized) {
      return;
    }
    undoStack.push(snapshotState);
    if (undoStack.length > MAX_HISTORY_ENTRIES) {
      undoStack.shift();
    }
    redoStack = [];
  }

  function applyStateMutation(mutator, statusMessage) {
    var previousSnapshot = cloneState(state);
    var beforeJson = JSON.stringify(previousSnapshot);
    var dynamicMessage = mutator(state);
    var afterJson = JSON.stringify(state);
    if (beforeJson === afterJson) {
      return false;
    }
    notesBurstActive = false;
    if (notesBurstTimer) {
      window.clearTimeout(notesBurstTimer);
      notesBurstTimer = null;
    }
    pushUndoSnapshot(previousSnapshot);
    saveStateToStorage();
    renderAll();
    var finalMessage = typeof dynamicMessage === 'string' ? dynamicMessage : statusMessage;
    if (finalMessage) {
      showStatus(finalMessage);
    }
    return true;
  }

  function performUndo() {
    if (undoStack.length === 0) {
      return;
    }
    notesBurstActive = false;
    if (notesBurstTimer) {
      window.clearTimeout(notesBurstTimer);
      notesBurstTimer = null;
    }
    redoStack.push(cloneState(state));
    state = sanitizeState(undoStack.pop());
    pendingNode = null;
    clearDragPreview();
    saveStateToStorage();
    renderAll();
    showStatus('Undid last change.');
  }

  function performRedo() {
    if (redoStack.length === 0) {
      return;
    }
    notesBurstActive = false;
    if (notesBurstTimer) {
      window.clearTimeout(notesBurstTimer);
      notesBurstTimer = null;
    }
    undoStack.push(cloneState(state));
    state = sanitizeState(redoStack.pop());
    pendingNode = null;
    clearDragPreview();
    saveStateToStorage();
    renderAll();
    showStatus('Redid change.');
  }

  function performReset() {
    var emptyState = createEmptyState();
    var hadData = JSON.stringify(state) !== JSON.stringify(emptyState);
    pendingNode = null;
    clearDragPreview();
    if (!hadData) {
      renderAll();
      showStatus('Board is already clear.');
      return;
    }
    pushUndoSnapshot(cloneState(state));
    state = emptyState;
    notesBurstActive = false;
    if (notesBurstTimer) {
      window.clearTimeout(notesBurstTimer);
      notesBurstTimer = null;
    }
    saveStateToStorage();
    renderAll();
    showStatus('Puzzle reset — Undo restores your progress.');
  }

  function showStatus(message) {
    if (!statusBanner) {
      return;
    }
    statusBanner.textContent = message;
    statusBanner.hidden = false;
    if (statusTimer) {
      window.clearTimeout(statusTimer);
    }
    statusTimer = window.setTimeout(function hideBanner() {
      statusBanner.hidden = true;
    }, 3400);
  }

  function pointToSegmentDistance(pointX, pointY, startX, startY, endX, endY) {
    var deltaX = endX - startX;
    var deltaY = endY - startY;
    var lengthSq = deltaX * deltaX + deltaY * deltaY;
    if (lengthSq === 0) {
      return Math.hypot(pointX - startX, pointY - startY);
    }
    var projection = ((pointX - startX) * deltaX + (pointY - startY) * deltaY) / lengthSq;
    var clamped = Math.max(0, Math.min(1, projection));
    var closestX = startX + clamped * deltaX;
    var closestY = startY + clamped * deltaY;
    return Math.hypot(pointX - closestX, pointY - closestY);
  }

  function computeCrossings(linesCollection) {
    var countsByIndex = new Array(LETTERS.length).fill(0);
    var zeroLetters = [];
    var oneLetters = [];
    var multiLetters = [];

    LETTERS.forEach(function classifyLetter(letterItem) {
      var hitCount = 0;
      linesCollection.forEach(function checkLine(lineItem) {
        var topNode = TOP_NODES[lineItem.topIndex];
        var bottomNode = BOTTOM_NODES[lineItem.bottomIndex];
        var distance = pointToSegmentDistance(
          letterItem.coordX,
          letterItem.coordY,
          topNode.coordX,
          topNode.coordY,
          bottomNode.coordX,
          bottomNode.coordY
        );
        if (distance <= HIT_THRESHOLD_PT) {
          hitCount += 1;
        }
      });
      countsByIndex[letterItem.index] = hitCount;
      if (hitCount === 0) {
        zeroLetters.push(letterItem);
      } else if (hitCount === 1) {
        oneLetters.push(letterItem);
      } else {
        multiLetters.push(letterItem);
      }
    });

    return {
      countsByIndex: countsByIndex,
      zeroLetters: zeroLetters,
      oneLetters: oneLetters,
      multiLetters: multiLetters,
    };
  }

  function pickNextColorIndex(draftState, preferredCategory) {
    if (preferredCategory) {
      var matchedPrompt = PROMPTS.find(function findPrompt(promptItem) {
        return promptItem.category === preferredCategory;
      });
      if (matchedPrompt) {
        return matchedPrompt.index % LINE_PALETTE.length;
      }
    }
    var usedColors = new Set(
      draftState.lines.map(function getColorIdx(lineItem) {
        return lineItem.colorIndex;
      })
    );
    for (var colorIdx = 0; colorIdx < LINE_PALETTE.length; colorIdx += 1) {
      if (!usedColors.has(colorIdx)) {
        return colorIdx;
      }
    }
    return draftState.lines.length % LINE_PALETTE.length;
  }

  function removeConflictingLinesAndDrafts(draftState, topIndex, bottomIndex, keepCategory) {
    var removedNotes = [];
    if (topIndex !== null) {
      draftState.lines = draftState.lines.filter(function keepTop(lineItem) {
        if (lineItem.topIndex === topIndex) {
          if (lineItem.category && lineItem.category !== keepCategory) {
            draftState.promptDrafts[lineItem.category].topIndex = null;
            draftState.promptDrafts[lineItem.category].bottomIndex = null;
            removedNotes.push(TOP_NODES[topIndex].label + ' from ' + lineItem.category);
          }
          return false;
        }
        return true;
      });
      PROMPTS.forEach(function clearDraftTop(promptItem) {
        if (promptItem.category !== keepCategory && draftState.promptDrafts[promptItem.category].topIndex === topIndex) {
          draftState.promptDrafts[promptItem.category].topIndex = null;
        }
      });
    }
    if (bottomIndex !== null) {
      draftState.lines = draftState.lines.filter(function keepBottom(lineItem) {
        if (lineItem.bottomIndex === bottomIndex) {
          if (lineItem.category && lineItem.category !== keepCategory) {
            draftState.promptDrafts[lineItem.category].topIndex = null;
            draftState.promptDrafts[lineItem.category].bottomIndex = null;
            removedNotes.push(BOTTOM_NODES[bottomIndex].label + ' from ' + lineItem.category);
          }
          return false;
        }
        return true;
      });
      PROMPTS.forEach(function clearDraftBottom(promptItem) {
        if (promptItem.category !== keepCategory && draftState.promptDrafts[promptItem.category].bottomIndex === bottomIndex) {
          draftState.promptDrafts[promptItem.category].bottomIndex = null;
        }
      });
    }
    return removedNotes;
  }

  function connectEndpointsOnBoard(topIndex, bottomIndex) {
    applyStateMutation(function mutateConnect(draftState) {
      var exactExisting = draftState.lines.find(function matchExact(lineItem) {
        return lineItem.topIndex === topIndex && lineItem.bottomIndex === bottomIndex;
      });
      if (exactExisting) {
        return '';
      }

      var matchingDraftCategory = null;
      PROMPTS.forEach(function checkDraft(promptItem) {
        var draft = draftState.promptDrafts[promptItem.category];
        if (draft.topIndex === topIndex && draft.bottomIndex === bottomIndex) {
          matchingDraftCategory = promptItem.category;
        }
      });

      var conflicts = removeConflictingLinesAndDrafts(
        draftState,
        topIndex,
        bottomIndex,
        matchingDraftCategory
      );

      draftState.lines.push({
        topIndex: topIndex,
        bottomIndex: bottomIndex,
        category: matchingDraftCategory,
        colorIndex: pickNextColorIndex(draftState, matchingDraftCategory),
      });

      if (conflicts.length > 0) {
        return 'Updated line (unlinked ' + conflicts.join(', ') + ').';
      }
      return 'Connected ' + TOP_NODES[topIndex].label + ' & ' + BOTTOM_NODES[bottomIndex].label + '.';
    }, '');
  }

  function removeLineAtEndpoints(topIndex, bottomIndex) {
    applyStateMutation(function mutateRemoveLine(draftState) {
      var targetLine = draftState.lines.find(function matchEndpoints(lineItem) {
        return lineItem.topIndex === topIndex && lineItem.bottomIndex === bottomIndex;
      });
      if (!targetLine) {
        return;
      }
      draftState.lines = draftState.lines.filter(function keepOther(lineItem) {
        return !(lineItem.topIndex === topIndex && lineItem.bottomIndex === bottomIndex);
      });
      if (targetLine.category) {
        draftState.promptDrafts[targetLine.category] = { topIndex: null, bottomIndex: null };
      }
    }, 'Line removed — Undo to restore.');
  }

  function disconnectNode(rowName, nodeIndex) {
    var targetLine = state.lines.find(function matchNode(lineItem) {
      return rowName === 'top' ? lineItem.topIndex === nodeIndex : lineItem.bottomIndex === nodeIndex;
    });
    if (!targetLine) {
      return false;
    }
    removeLineAtEndpoints(targetLine.topIndex, targetLine.bottomIndex);
    return true;
  }

  function toggleManualLetter(letterIndex) {
    applyStateMutation(function mutateLetter(draftState) {
      var foundAt = draftState.markedLetters.indexOf(letterIndex);
      if (foundAt === -1) {
        draftState.markedLetters.push(letterIndex);
        draftState.markedLetters.sort(function sortAsc(first, second) {
          return first - second;
        });
      } else {
        draftState.markedLetters.splice(foundAt, 1);
      }
    }, '');
  }

  function handlePromptTraitChange(category, side, rawValue) {
    var parsedValue = rawValue === '' ? null : Number.parseInt(rawValue, 10);
    if (parsedValue !== null && !Number.isInteger(parsedValue)) {
      return;
    }
    applyStateMutation(function mutatePrompt(draftState) {
      var currentDraft = draftState.promptDrafts[category];
      var previousLine = draftState.lines.find(function matchCategory(lineItem) {
        return lineItem.category === category;
      });

      // Detach this row's existing line so partial changes keep board and prompts consistent.
      if (previousLine) {
        draftState.lines = draftState.lines.filter(function dropPrev(lineItem) {
          return lineItem.category !== category;
        });
      }

      var nextTop = side === 'top' ? parsedValue : currentDraft.topIndex;
      var nextBottom = side === 'bottom' ? parsedValue : currentDraft.bottomIndex;
      var conflicts = [];

      if (nextTop !== null && nextBottom !== null) {
        var matchingBoardLine = draftState.lines.find(function matchUnlinked(lineItem) {
          return lineItem.topIndex === nextTop && lineItem.bottomIndex === nextBottom && lineItem.category === null;
        });
        if (matchingBoardLine) {
          matchingBoardLine.category = category;
          matchingBoardLine.colorIndex = pickNextColorIndex(draftState, category);
          draftState.promptDrafts[category] = { topIndex: nextTop, bottomIndex: nextBottom };
          return 'Linked board line to ' + category + '.';
        }
        conflicts = removeConflictingLinesAndDrafts(draftState, nextTop, nextBottom, category);
        draftState.promptDrafts[category] = { topIndex: nextTop, bottomIndex: nextBottom };
        draftState.lines.push({
          topIndex: nextTop,
          bottomIndex: nextBottom,
          category: category,
          colorIndex: pickNextColorIndex(draftState, category),
        });
        if (conflicts.length > 0) {
          return 'Assigned to ' + category + ' (reassigned ' + conflicts.join(', ') + ').';
        }
        return '';
      }

      conflicts = removeConflictingLinesAndDrafts(
        draftState,
        side === 'top' ? parsedValue : null,
        side === 'bottom' ? parsedValue : null,
        category
      );
      draftState.promptDrafts[category] = { topIndex: nextTop, bottomIndex: nextBottom };
      if (conflicts.length > 0) {
        return 'Reassigned ' + conflicts.join(', ') + ' to ' + category + '.';
      }
      return '';
    }, '');
  }

  function clearPromptRow(category) {
    applyStateMutation(function mutateClearPrompt(draftState) {
      draftState.promptDrafts[category] = { topIndex: null, bottomIndex: null };
      draftState.lines = draftState.lines.filter(function dropCategory(lineItem) {
        return lineItem.category !== category;
      });
    }, 'Cleared ' + category + ' prompt.');
  }

  function linkBoardLineToCategory(topIndex, bottomIndex, category) {
    if (!category) {
      return;
    }
    applyStateMutation(function mutateLinkLine(draftState) {
      var targetLine = draftState.lines.find(function matchEndpoints(lineItem) {
        return lineItem.topIndex === topIndex && lineItem.bottomIndex === bottomIndex;
      });
      if (!targetLine) {
        return;
      }
      // Remove any previous line that belonged to the target category.
      draftState.lines = draftState.lines.filter(function dropPrevCategory(lineItem) {
        return lineItem.category !== category || lineItem === targetLine;
      });
      PROMPTS.forEach(function ensureUnique(promptItem) {
        if (promptItem.category !== category) {
          var draft = draftState.promptDrafts[promptItem.category];
          if (draft.topIndex === topIndex) {
            draft.topIndex = null;
          }
          if (draft.bottomIndex === bottomIndex) {
            draft.bottomIndex = null;
          }
        }
      });
      targetLine.category = category;
      targetLine.colorIndex = pickNextColorIndex(draftState, category);
      draftState.promptDrafts[category] = { topIndex: topIndex, bottomIndex: bottomIndex };
    }, 'Linked line to ' + category + '.');
  }

  function getNodeObject(rowName, nodeIndex) {
    return rowName === 'top' ? TOP_NODES[nodeIndex] : BOTTOM_NODES[nodeIndex];
  }

  function getNodeElement(rowName, nodeIndex) {
    return rowName === 'top' ? topNodeElements[nodeIndex] : bottomNodeElements[nodeIndex];
  }

  function handleNodeActivate(rowName, nodeIndex) {
    if (!pendingNode) {
      pendingNode = { row: rowName, index: nodeIndex };
      renderNodes();
      return;
    }
    if (pendingNode.row === rowName && pendingNode.index === nodeIndex) {
      pendingNode = null;
      renderNodes();
      return;
    }
    if (pendingNode.row === rowName) {
      pendingNode = { row: rowName, index: nodeIndex };
      renderNodes();
      return;
    }
    var topIndex = pendingNode.row === 'top' ? pendingNode.index : nodeIndex;
    var bottomIndex = pendingNode.row === 'bottom' ? pendingNode.index : nodeIndex;
    pendingNode = null;
    connectEndpointsOnBoard(topIndex, bottomIndex);
  }

  function clientToSvgPoint(clientX, clientY) {
    var matrix = puzzleSvg.getScreenCTM();
    if (!matrix) {
      return { coordX: 0, coordY: 0 };
    }
    var svgPoint = puzzleSvg.createSVGPoint();
    svgPoint.x = clientX;
    svgPoint.y = clientY;
    var transformed = svgPoint.matrixTransform(matrix.inverse());
    return { coordX: transformed.x, coordY: transformed.y };
  }

  function findOppositeSnapTarget(sourceRow, coordX, coordY) {
    var candidates = sourceRow === 'top' ? BOTTOM_NODES : TOP_NODES;
    var bestNode = null;
    var bestDist = SNAP_RADIUS_SVG;
    candidates.forEach(function checkCandidate(candidate) {
      var distance = Math.hypot(coordX - candidate.coordX, coordY - candidate.coordY);
      if (distance <= bestDist) {
        bestDist = distance;
        bestNode = candidate;
      }
    });
    return bestNode;
  }

  function clearDragPreview() {
    previewLayer.innerHTML = '';
    puzzleSvg.classList.remove('is-dragging');
    topNodeElements.forEach(function clearTopSnap(nodeEl) {
      nodeEl.classList.remove('is-snap-target');
    });
    bottomNodeElements.forEach(function clearBotSnap(nodeEl) {
      nodeEl.classList.remove('is-snap-target');
    });
  }

  function updateDragPreview(startNode, targetX, targetY, snapNode) {
    previewLayer.innerHTML = '';
    var previewLine = document.createElementNS(SVG_NS, 'line');
    previewLine.setAttribute('class', 'preview-line');
    previewLine.setAttribute('x1', String(startNode.coordX));
    previewLine.setAttribute('y1', String(startNode.coordY));
    previewLine.setAttribute('x2', String(snapNode ? snapNode.coordX : targetX));
    previewLine.setAttribute('y2', String(snapNode ? snapNode.coordY : targetY));
    previewLayer.appendChild(previewLine);

    topNodeElements.forEach(function updateTopSnap(nodeEl) {
      nodeEl.classList.remove('is-snap-target');
    });
    bottomNodeElements.forEach(function updateBotSnap(nodeEl) {
      nodeEl.classList.remove('is-snap-target');
    });
    if (snapNode && activeDrag) {
      var oppositeRow = activeDrag.row === 'top' ? 'bottom' : 'top';
      var snapEl = getNodeElement(oppositeRow, snapNode.index);
      if (snapEl) {
        snapEl.classList.add('is-snap-target');
      }
    }
  }

  function createSvgElement(tagName, attributes) {
    var element = document.createElementNS(SVG_NS, tagName);
    Object.keys(attributes).forEach(function applyAttr(attrName) {
      element.setAttribute(attrName, String(attributes[attrName]));
    });
    return element;
  }

  function buildStaticBoard() {
    // Faint horizontal guide lines echoing the PDF circle rows.
    guidesLayer.appendChild(
      createSvgElement('line', {
        class: 'guide-line',
        x1: 24,
        y1: 40.59,
        x2: 588,
        y2: 40.59,
      })
    );
    guidesLayer.appendChild(
      createSvgElement('line', {
        class: 'guide-line',
        x1: 24,
        y1: 318.2,
        x2: 588,
        y2: 318.2,
      })
    );

    // Build all 44 scattered letter buttons.
    LETTERS.forEach(function createLetterNode(letterItem) {
      var letterGroup = createSvgElement('g', {
        class: 'letter-item',
        role: 'button',
        tabindex: '0',
        'data-letter-index': letterItem.index,
        'aria-label': 'Letter ' + letterItem.char + ' — click to toggle mark',
      });
      var haloCircle = createSvgElement('circle', {
        class: 'letter-halo',
        cx: letterItem.coordX,
        cy: letterItem.coordY,
        r: 11.2,
      });
      var manualRing = createSvgElement('circle', {
        class: 'letter-manual-ring',
        cx: letterItem.coordX,
        cy: letterItem.coordY,
        r: 11.4,
      });
      var hitCircle = createSvgElement('circle', {
        class: 'letter-hit',
        cx: letterItem.coordX,
        cy: letterItem.coordY,
        r: 11.5,
      });
      var textEl = createSvgElement('text', {
        class: 'letter-glyph',
        x: letterItem.coordX,
        y: letterItem.coordY + 0.5,
      });
      textEl.textContent = letterItem.char;

      letterGroup.appendChild(haloCircle);
      letterGroup.appendChild(manualRing);
      letterGroup.appendChild(textEl);
      letterGroup.appendChild(hitCircle);

      letterGroup.addEventListener('click', function onLetterClick(event) {
        event.stopPropagation();
        toggleManualLetter(letterItem.index);
      });
      letterGroup.addEventListener('keydown', function onLetterKeydown(event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleManualLetter(letterItem.index);
        }
      });

      lettersLayer.appendChild(letterGroup);
      letterElements.push(letterGroup);
    });

    // Build all 16 circle nodes and multi-line labels.
    function buildNodeRow(nodesCollection, rowName) {
      var targetArray = rowName === 'top' ? topNodeElements : bottomNodeElements;
      nodesCollection.forEach(function createNode(nodeItem) {
        var nodeGroup = createSvgElement('g', {
          class: 'node-group',
          role: 'button',
          tabindex: '0',
          id: nodeItem.id,
          'data-row': rowName,
          'data-index': nodeItem.index,
          'aria-label': (rowName === 'top' ? 'Top trait: ' : 'Bottom trait: ') + nodeItem.label,
        });

        var focusRing = createSvgElement('circle', {
          class: 'node-focus-ring',
          cx: nodeItem.coordX,
          cy: nodeItem.coordY,
          r: 10.5,
        });
        var visibleCircle = createSvgElement('circle', {
          class: 'node-circle',
          cx: nodeItem.coordX,
          cy: nodeItem.coordY,
          r: nodeItem.radius + 0.6,
        });
        var hitCircle = createSvgElement('circle', {
          class: 'node-hit',
          cx: nodeItem.coordX,
          cy: nodeItem.coordY,
          r: 16,
        });

        var labelText = createSvgElement('text', {
          class: 'node-label',
          x: nodeItem.coordX,
        });
        var lineCount = nodeItem.lines.length;
        nodeItem.lines.forEach(function createLabelLine(lineText, lineIndex) {
          var baselineY;
          if (rowName === 'top') {
            baselineY = nodeItem.coordY - 13.5 - (lineCount - 1 - lineIndex) * 12.2;
          } else {
            baselineY = nodeItem.coordY + 20.5 + lineIndex * 12.2;
          }
          var tspan = createSvgElement('tspan', {
            x: nodeItem.coordX,
            y: baselineY.toFixed(2),
          });
          tspan.textContent = lineText;
          labelText.appendChild(tspan);
        });

        nodeGroup.appendChild(focusRing);
        nodeGroup.appendChild(visibleCircle);
        nodeGroup.appendChild(labelText);
        nodeGroup.appendChild(hitCircle);

        nodeGroup.addEventListener('pointerdown', function onNodePointerDown(event) {
          if (event.button !== 0 && event.pointerType === 'mouse') {
            return;
          }
          event.stopPropagation();
          nodeGroup.focus();
          activeDrag = {
            pointerId: event.pointerId,
            row: rowName,
            index: nodeItem.index,
            startClientX: event.clientX,
            startClientY: event.clientY,
            moved: false,
            snapNode: null,
          };
        });

        nodeGroup.addEventListener('click', function onNodeClick(event) {
          event.stopPropagation();
          var nodeKey = rowName + ':' + nodeItem.index;
          if (lastPointerHandled.key === nodeKey && Date.now() - lastPointerHandled.time < 220) {
            return;
          }
          handleNodeActivate(rowName, nodeItem.index);
        });

        nodeGroup.addEventListener('keydown', function onNodeKeydown(event) {
          if (event.key === 'ArrowLeft') {
            event.preventDefault();
            var prevIndex = Math.max(0, nodeItem.index - 1);
            getNodeElement(rowName, prevIndex).focus();
          } else if (event.key === 'ArrowRight') {
            event.preventDefault();
            var nextIndex = Math.min(nodesCollection.length - 1, nodeItem.index + 1);
            getNodeElement(rowName, nextIndex).focus();
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            if (rowName === 'bottom') {
              getNodeElement('top', nodeItem.index).focus();
            }
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            if (rowName === 'top') {
              getNodeElement('bottom', nodeItem.index).focus();
            }
          } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleNodeActivate(rowName, nodeItem.index);
          } else if (event.key === 'Backspace' || event.key === 'Delete') {
            event.preventDefault();
            var removed = disconnectNode(rowName, nodeItem.index);
            if (!removed && pendingNode && pendingNode.row === rowName && pendingNode.index === nodeItem.index) {
              pendingNode = null;
              renderNodes();
            }
          } else if (event.key === 'Escape') {
            if (pendingNode) {
              event.preventDefault();
              pendingNode = null;
              renderNodes();
            }
          }
        });

        nodesLayer.appendChild(nodeGroup);
        targetArray.push(nodeGroup);
      });
    }

    buildNodeRow(TOP_NODES, 'top');
    buildNodeRow(BOTTOM_NODES, 'bottom');
  }

  function buildPromptRows() {
    promptsList.innerHTML = '';
    PROMPTS.forEach(function createPromptRow(promptItem) {
      var category = promptItem.category;
      var rowEl = document.createElement('div');
      rowEl.className = 'prompt-row';
      rowEl.dataset.category = category;

      var dotEl = document.createElement('span');
      dotEl.className = 'color-dot';
      dotEl.setAttribute('aria-hidden', 'true');

      var sentenceEl = document.createElement('span');
      sentenceEl.className = 'prompt-sentence';
      sentenceEl.appendChild(document.createTextNode('I like my partners like I like my '));
      var strongCat = document.createElement('strong');
      strongCat.textContent = category;
      sentenceEl.appendChild(strongCat);
      sentenceEl.appendChild(document.createTextNode(':'));

      var topSelect = document.createElement('select');
      topSelect.className = 'trait-select prompt-top-select';
      topSelect.setAttribute('aria-label', 'Top trait for ' + category);
      topSelect.dataset.category = category;
      topSelect.dataset.side = 'top';

      var blankTop = document.createElement('option');
      blankTop.value = '';
      blankTop.textContent = 'Top trait…';
      topSelect.appendChild(blankTop);
      TOP_NODES.forEach(function addTopOpt(nodeItem) {
        var opt = document.createElement('option');
        opt.value = String(nodeItem.index);
        opt.textContent = nodeItem.label;
        topSelect.appendChild(opt);
      });

      var ampEl = document.createElement('span');
      ampEl.className = 'prompt-amp';
      ampEl.textContent = '&';
      ampEl.setAttribute('aria-hidden', 'true');

      var botSelect = document.createElement('select');
      botSelect.className = 'trait-select prompt-bottom-select';
      botSelect.setAttribute('aria-label', 'Bottom trait for ' + category);
      botSelect.dataset.category = category;
      botSelect.dataset.side = 'bottom';

      var blankBot = document.createElement('option');
      blankBot.value = '';
      blankBot.textContent = 'Bottom trait…';
      botSelect.appendChild(blankBot);
      BOTTOM_NODES.forEach(function addBotOpt(nodeItem) {
        var opt = document.createElement('option');
        opt.value = String(nodeItem.index);
        opt.textContent = nodeItem.label;
        botSelect.appendChild(opt);
      });

      var clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'btn btn-icon prompt-clear-btn';
      clearBtn.setAttribute('aria-label', 'Clear ' + category + ' prompt');
      clearBtn.title = 'Clear ' + category;
      clearBtn.textContent = '×';

      topSelect.addEventListener('change', function onTopChange() {
        handlePromptTraitChange(category, 'top', topSelect.value);
      });
      botSelect.addEventListener('change', function onBotChange() {
        handlePromptTraitChange(category, 'bottom', botSelect.value);
      });
      clearBtn.addEventListener('click', function onClearClick() {
        clearPromptRow(category);
      });

      rowEl.appendChild(dotEl);
      rowEl.appendChild(sentenceEl);
      rowEl.appendChild(topSelect);
      rowEl.appendChild(ampEl);
      rowEl.appendChild(botSelect);
      rowEl.appendChild(clearBtn);
      promptsList.appendChild(rowEl);

      promptRowControls[category] = {
        rowEl: rowEl,
        dotEl: dotEl,
        topSelect: topSelect,
        botSelect: botSelect,
        clearBtn: clearBtn,
      };
    });
  }

  function renderLines() {
    linesLayer.innerHTML = '';
    state.lines.forEach(function drawLine(lineItem) {
      var topNode = TOP_NODES[lineItem.topIndex];
      var bottomNode = BOTTOM_NODES[lineItem.bottomIndex];
      var strokeColor = getLineColor(lineItem.colorIndex);
      var lineGroup = createSvgElement('g', {
        class: 'line-group',
        'data-top-index': lineItem.topIndex,
        'data-bottom-index': lineItem.bottomIndex,
      });

      var titleEl = document.createElementNS(SVG_NS, 'title');
      var descLabel = topNode.label + ' — ' + bottomNode.label;
      if (lineItem.category) {
        descLabel = lineItem.category + ': ' + descLabel;
      }
      titleEl.textContent = 'Click to remove line (' + descLabel + ')';
      lineGroup.appendChild(titleEl);

      var hitLine = createSvgElement('line', {
        class: 'line-hit',
        x1: topNode.coordX,
        y1: topNode.coordY,
        x2: bottomNode.coordX,
        y2: bottomNode.coordY,
      });
      var visibleLine = createSvgElement('line', {
        class: 'line-stroke',
        x1: topNode.coordX,
        y1: topNode.coordY,
        x2: bottomNode.coordX,
        y2: bottomNode.coordY,
        stroke: strokeColor,
      });

      hitLine.addEventListener('click', function onLineClick(event) {
        event.stopPropagation();
        removeLineAtEndpoints(lineItem.topIndex, lineItem.bottomIndex);
      });

      lineGroup.appendChild(hitLine);
      lineGroup.appendChild(visibleLine);
      linesLayer.appendChild(lineGroup);
    });
  }

  function renderNodes() {
    var topColorMap = {};
    var bottomColorMap = {};
    state.lines.forEach(function mapColors(lineItem) {
      var color = getLineColor(lineItem.colorIndex);
      topColorMap[lineItem.topIndex] = color;
      bottomColorMap[lineItem.bottomIndex] = color;
    });

    TOP_NODES.forEach(function updateTopNode(nodeItem) {
      var nodeEl = topNodeElements[nodeItem.index];
      var circleEl = nodeEl.querySelector('.node-circle');
      var color = topColorMap[nodeItem.index] || '';
      var isPending = pendingNode && pendingNode.row === 'top' && pendingNode.index === nodeItem.index;
      nodeEl.classList.toggle('is-connected', Boolean(color));
      nodeEl.classList.toggle('is-pending', Boolean(isPending));
      nodeEl.setAttribute('aria-pressed', isPending ? 'true' : 'false');
      if (isPending) {
        circleEl.style.stroke = '';
        circleEl.style.fill = '';
      } else if (color) {
        circleEl.style.stroke = color;
        circleEl.style.fill = color;
      } else {
        circleEl.style.stroke = '';
        circleEl.style.fill = '';
      }
    });

    BOTTOM_NODES.forEach(function updateBottomNode(nodeItem) {
      var nodeEl = bottomNodeElements[nodeItem.index];
      var circleEl = nodeEl.querySelector('.node-circle');
      var color = bottomColorMap[nodeItem.index] || '';
      var isPending = pendingNode && pendingNode.row === 'bottom' && pendingNode.index === nodeItem.index;
      nodeEl.classList.toggle('is-connected', Boolean(color));
      nodeEl.classList.toggle('is-pending', Boolean(isPending));
      nodeEl.setAttribute('aria-pressed', isPending ? 'true' : 'false');
      if (isPending) {
        circleEl.style.stroke = '';
        circleEl.style.fill = '';
      } else if (color) {
        circleEl.style.stroke = color;
        circleEl.style.fill = color;
      } else {
        circleEl.style.stroke = '';
        circleEl.style.fill = '';
      }
    });
  }

  function renderLetters(crossingData) {
    var markSet = new Set(state.markedLetters);
    var showCrossings = state.highlightCrossings && state.lines.length > 0;

    LETTERS.forEach(function updateLetter(letterItem) {
      var letterEl = letterElements[letterItem.index];
      var isMarked = markSet.has(letterItem.index);
      var hitCount = crossingData.countsByIndex[letterItem.index];
      letterEl.classList.toggle('is-marked', isMarked);
      letterEl.classList.toggle('cross-zero', showCrossings && hitCount === 0);
      letterEl.classList.toggle('cross-one', showCrossings && hitCount === 1);
      letterEl.classList.toggle('cross-multi', showCrossings && hitCount >= 2);
      letterEl.setAttribute('aria-pressed', isMarked ? 'true' : 'false');
    });

    crossingLegend.hidden = !state.highlightCrossings;
  }

  function renderUnlinkedLines() {
    var unlinked = state.lines.filter(function isUnlinked(lineItem) {
      return lineItem.category === null;
    });
    if (unlinked.length === 0) {
      unlinkedPanel.hidden = true;
      unlinkedList.innerHTML = '';
      return;
    }

    var usedCategories = new Set(
      state.lines
        .filter(function hasCategory(lineItem) {
          return lineItem.category !== null;
        })
        .map(function getCat(lineItem) {
          return lineItem.category;
        })
    );

    unlinkedList.innerHTML = '';
    unlinked.forEach(function buildUnlinkedRow(lineItem) {
      var listItem = document.createElement('li');
      listItem.className = 'unlinked-row';

      var pairWrap = document.createElement('span');
      pairWrap.className = 'unlinked-pair';
      var dotEl = document.createElement('span');
      dotEl.className = 'color-dot';
      var color = getLineColor(lineItem.colorIndex);
      dotEl.style.background = color;
      dotEl.style.borderColor = color;
      pairWrap.appendChild(dotEl);
      pairWrap.appendChild(
        document.createTextNode(
          TOP_NODES[lineItem.topIndex].label + ' ↔ ' + BOTTOM_NODES[lineItem.bottomIndex].label
        )
      );

      var controlsWrap = document.createElement('span');
      controlsWrap.className = 'unlinked-controls';

      var linkSelect = document.createElement('select');
      linkSelect.className = 'trait-select';
      linkSelect.setAttribute(
        'aria-label',
        'Link ' + TOP_NODES[lineItem.topIndex].label + ' and ' + BOTTOM_NODES[lineItem.bottomIndex].label + ' to a prompt'
      );
      var promptPlaceholder = document.createElement('option');
      promptPlaceholder.value = '';
      promptPlaceholder.textContent = 'Link to prompt…';
      linkSelect.appendChild(promptPlaceholder);

      PROMPTS.forEach(function addCategoryOpt(promptItem) {
        var opt = document.createElement('option');
        opt.value = promptItem.category;
        opt.textContent = usedCategories.has(promptItem.category)
          ? promptItem.category + ' (replace)'
          : promptItem.category;
        linkSelect.appendChild(opt);
      });
      linkSelect.addEventListener('change', function onLinkSelect() {
        linkBoardLineToCategory(lineItem.topIndex, lineItem.bottomIndex, linkSelect.value);
      });

      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-icon';
      removeBtn.textContent = '×';
      removeBtn.title = 'Remove line';
      removeBtn.setAttribute(
        'aria-label',
        'Remove line between ' + TOP_NODES[lineItem.topIndex].label + ' and ' + BOTTOM_NODES[lineItem.bottomIndex].label
      );
      removeBtn.addEventListener('click', function onRemoveUnlinked() {
        removeLineAtEndpoints(lineItem.topIndex, lineItem.bottomIndex);
      });

      controlsWrap.appendChild(linkSelect);
      controlsWrap.appendChild(removeBtn);
      listItem.appendChild(pairWrap);
      listItem.appendChild(controlsWrap);
      unlinkedList.appendChild(listItem);
    });

    unlinkedPanel.hidden = false;
  }

  function renderReadout(crossingData) {
    if (!state.liveReadout) {
      readoutPanel.hidden = true;
      readoutPanel.innerHTML = '';
      return;
    }

    readoutPanel.hidden = false;
    readoutPanel.innerHTML = '';

    if (state.lines.length === 0) {
      var emptyMsg = document.createElement('p');
      emptyMsg.className = 'readout-empty';
      emptyMsg.textContent =
        'Draw one or more lines on the board to see which letters are uncrossed or crossed by multiple lines (left to right).';
      readoutPanel.appendChild(emptyMsg);
      return;
    }

    function appendReadoutRow(titleText, itemsList, chipClassName) {
      var row = document.createElement('div');
      row.className = 'readout-row';

      var labelRow = document.createElement('div');
      labelRow.className = 'readout-label-row';
      var labelSpan = document.createElement('span');
      labelSpan.className = 'readout-label';
      labelSpan.textContent = titleText;
      var countSpan = document.createElement('span');
      countSpan.className = 'readout-count';
      countSpan.textContent = itemsList.length + (itemsList.length === 1 ? ' letter' : ' letters');
      labelRow.appendChild(labelSpan);
      labelRow.appendChild(countSpan);

      var chipsWrap = document.createElement('div');
      chipsWrap.className = 'readout-chips';
      if (itemsList.length === 0) {
        var noneText = document.createElement('span');
        noneText.className = 'readout-count';
        noneText.textContent = 'None yet';
        chipsWrap.appendChild(noneText);
      } else {
        itemsList.forEach(function addChip(letterItem) {
          var chip = document.createElement('span');
          chip.className = 'readout-chip ' + chipClassName;
          chip.textContent = letterItem.char;
          chipsWrap.appendChild(chip);
        });
      }

      row.appendChild(labelRow);
      row.appendChild(chipsWrap);
      readoutPanel.appendChild(row);
    }

    appendReadoutRow('Uncrossed (0 lines)', crossingData.zeroLetters, 'chip-zero');
    appendReadoutRow('Crossed (2+ lines)', crossingData.multiLetters, 'chip-multi');
    appendReadoutRow('Single pass (1 line)', crossingData.oneLetters, 'chip-one');
  }

  function renderPrompts() {
    var topUsage = {};
    var bottomUsage = {};
    state.lines.forEach(function recordLineUsage(lineItem) {
      topUsage[lineItem.topIndex] = lineItem.category || 'board';
      bottomUsage[lineItem.bottomIndex] = lineItem.category || 'board';
    });
    PROMPTS.forEach(function recordDraftUsage(promptItem) {
      var draft = state.promptDrafts[promptItem.category];
      if (draft.topIndex !== null && !topUsage[draft.topIndex]) {
        topUsage[draft.topIndex] = promptItem.category;
      }
      if (draft.bottomIndex !== null && !bottomUsage[draft.bottomIndex]) {
        bottomUsage[draft.bottomIndex] = promptItem.category;
      }
    });

    PROMPTS.forEach(function updatePromptRow(promptItem) {
      var category = promptItem.category;
      var controls = promptRowControls[category];
      var draft = state.promptDrafts[category];
      var linkedLine = state.lines.find(function findLinked(lineItem) {
        return lineItem.category === category;
      });

      controls.topSelect.value = draft.topIndex === null ? '' : String(draft.topIndex);
      controls.botSelect.value = draft.bottomIndex === null ? '' : String(draft.bottomIndex);
      controls.topSelect.classList.toggle('is-filled', draft.topIndex !== null);
      controls.botSelect.classList.toggle('is-filled', draft.bottomIndex !== null);
      controls.clearBtn.disabled = draft.topIndex === null && draft.bottomIndex === null && !linkedLine;

      Array.from(controls.topSelect.options).forEach(function labelTopOption(optionEl) {
        if (optionEl.value === '') {
          return;
        }
        var idx = Number.parseInt(optionEl.value, 10);
        var usedBy = topUsage[idx];
        var baseLabel = TOP_NODES[idx].label;
        optionEl.textContent = usedBy && usedBy !== category ? baseLabel + ' (used)' : baseLabel;
      });
      Array.from(controls.botSelect.options).forEach(function labelBotOption(optionEl) {
        if (optionEl.value === '') {
          return;
        }
        var idx = Number.parseInt(optionEl.value, 10);
        var usedBy = bottomUsage[idx];
        var baseLabel = BOTTOM_NODES[idx].label;
        optionEl.textContent = usedBy && usedBy !== category ? baseLabel + ' (used)' : baseLabel;
      });

      if (linkedLine) {
        var lineColor = getLineColor(linkedLine.colorIndex);
        controls.dotEl.style.background = lineColor;
        controls.dotEl.style.borderColor = lineColor;
        controls.rowEl.style.borderLeftColor = lineColor;
      } else {
        controls.dotEl.style.background = 'transparent';
        controls.dotEl.style.borderColor = '';
        controls.rowEl.style.borderLeftColor = '';
      }
    });
  }

  function formatWithWordSizes(rawText, wordSizes) {
    var cursor = 0;
    var parts = [];
    wordSizes.forEach(function sliceWord(size) {
      parts.push(rawText.slice(cursor, cursor + size));
      cursor += size;
    });
    if (cursor < rawText.length) {
      parts.push(rawText.slice(cursor));
    }
    return parts.join(' ');
  }

  function renderRevealedAnswer() {
    if (!state.answerRevealed) {
      revealedSection.hidden = true;
      revealedSection.innerHTML = '';
      return;
    }

    var solutionCrossings = computeCrossings(VERIFIED_PAIRS);
    var zeroRaw = solutionCrossings.zeroLetters
      .map(function getChar(letterItem) {
        return letterItem.char;
      })
      .join('');
    var multiRaw = solutionCrossings.multiLetters
      .map(function getChar(letterItem) {
        return letterItem.char;
      })
      .join('');
    var extractionPhrase = formatWithWordSizes(zeroRaw, EXTRACTION_WORD_SIZES);
    var finalAnswer = formatWithWordSizes(multiRaw, ANSWER_WORD_SIZES);

    revealedSection.innerHTML = '';

    var headerDiv = document.createElement('div');
    headerDiv.className = 'revealed-header';

    var titleEl = document.createElement('h2');
    titleEl.id = 'revealed-heading';
    titleEl.className = 'section-title';
    titleEl.textContent = 'Verified Solution';

    var actionsDiv = document.createElement('div');
    actionsDiv.className = 'revealed-actions';

    var applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'btn btn-accent btn-compact';
    applyBtn.textContent = 'Apply Lines to Board';
    applyBtn.addEventListener('click', function onApplySolution() {
      applyStateMutation(function mutateApplySolution(draftState) {
        draftState.lines = VERIFIED_PAIRS.map(function copyPair(pair) {
          return {
            topIndex: pair.topIndex,
            bottomIndex: pair.bottomIndex,
            category: pair.category,
            colorIndex: pair.colorIndex,
          };
        });
        draftState.promptDrafts = createEmptyDrafts();
        VERIFIED_PAIRS.forEach(function setDraft(pair) {
          draftState.promptDrafts[pair.category] = {
            topIndex: pair.topIndex,
            bottomIndex: pair.bottomIndex,
          };
        });
        draftState.highlightCrossings = true;
        draftState.liveReadout = true;
      }, 'Applied all 8 solution lines to the board.');
    });

    var hideBtn = document.createElement('button');
    hideBtn.type = 'button';
    hideBtn.className = 'btn btn-secondary btn-compact';
    hideBtn.textContent = 'Hide Answer';
    hideBtn.addEventListener('click', function onHideAnswer() {
      applyStateMutation(function mutateHide(draftState) {
        draftState.answerRevealed = false;
      }, 'Solution hidden.');
    });

    actionsDiv.appendChild(applyBtn);
    actionsDiv.appendChild(hideBtn);
    headerDiv.appendChild(titleEl);
    headerDiv.appendChild(actionsDiv);

    var pairsGrid = document.createElement('div');
    pairsGrid.className = 'revealed-grid';
    VERIFIED_PAIRS.forEach(function renderPair(pair) {
      var item = document.createElement('div');
      item.className = 'revealed-pair-item';
      var dot = document.createElement('span');
      dot.className = 'color-dot';
      var pairColor = getLineColor(pair.colorIndex);
      dot.style.background = pairColor;
      dot.style.borderColor = pairColor;
      var textWrap = document.createElement('span');
      var catStrong = document.createElement('strong');
      catStrong.textContent = pair.category + ': ';
      textWrap.appendChild(catStrong);
      textWrap.appendChild(
        document.createTextNode(
          TOP_NODES[pair.topIndex].label + ' & ' + BOTTOM_NODES[pair.bottomIndex].label
        )
      );
      item.appendChild(dot);
      item.appendChild(textWrap);
      pairsGrid.appendChild(item);
    });

    var summaryDiv = document.createElement('div');
    summaryDiv.className = 'revealed-summary';

    var phraseLine = document.createElement('p');
    phraseLine.className = 'revealed-phrase-line';
    var phraseStrong = document.createElement('strong');
    phraseStrong.textContent = 'Uncrossed letters: ';
    phraseLine.appendChild(phraseStrong);
    phraseLine.appendChild(document.createTextNode(extractionPhrase));

    var answerLine = document.createElement('p');
    answerLine.className = 'revealed-final-answer';
    answerLine.textContent = finalAnswer;

    summaryDiv.appendChild(phraseLine);
    summaryDiv.appendChild(answerLine);

    revealedSection.appendChild(headerDiv);
    revealedSection.appendChild(pairsGrid);
    revealedSection.appendChild(summaryDiv);
    revealedSection.hidden = false;
  }

  function renderAll() {
    var crossingData = computeCrossings(state.lines);
    progressChip.textContent = state.lines.length + ' / 8 lines';
    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
    highlightToggle.checked = state.highlightCrossings;
    readoutToggle.checked = state.liveReadout;
    if (notesTextarea.value !== state.notes) {
      notesTextarea.value = state.notes;
    }

    renderLines();
    renderNodes();
    renderLetters(crossingData);
    renderUnlinkedLines();
    renderReadout(crossingData);
    renderPrompts();
    renderRevealedAnswer();
  }

  function openAnswerModal() {
    if (state.answerRevealed) {
      revealedSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    modalLastTrigger = document.activeElement;
    answerModal.hidden = false;
    answerCancelBtn.focus();
  }

  function closeAnswerModal(restoreFocus) {
    answerModal.hidden = true;
    if (restoreFocus && modalLastTrigger && typeof modalLastTrigger.focus === 'function') {
      modalLastTrigger.focus();
    }
    modalLastTrigger = null;
  }

  function bindGlobalEvents() {
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', function onThemeToggle() {
        var nextTheme = getCurrentTheme() === 'dark' ? 'light' : 'dark';
        applyTheme(nextTheme, true);
      });
    }

    window.addEventListener('pageshow', syncThemeFromStorage);
    window.addEventListener('storage', function onStorageSync(event) {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        syncThemeFromStorage();
      }
    });

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function onSystemThemeChange(event) {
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

    undoBtn.addEventListener('click', performUndo);
    redoBtn.addEventListener('click', performRedo);
    resetBtn.addEventListener('click', performReset);

    highlightToggle.addEventListener('change', function onHighlightToggle() {
      applyStateMutation(function mutateHighlight(draftState) {
        draftState.highlightCrossings = highlightToggle.checked;
      }, '');
    });

    readoutToggle.addEventListener('change', function onReadoutToggle() {
      applyStateMutation(function mutateReadout(draftState) {
        draftState.liveReadout = readoutToggle.checked;
      }, '');
    });

    showAnswerBtn.addEventListener('click', openAnswerModal);

    answerCancelBtn.addEventListener('click', function onModalCancel() {
      closeAnswerModal(true);
    });

    answerConfirmBtn.addEventListener('click', function onModalConfirm() {
      closeAnswerModal(false);
      applyStateMutation(function mutateReveal(draftState) {
        draftState.answerRevealed = true;
      }, 'Solution revealed below.');
      revealedSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    answerModal.addEventListener('click', function onBackdropClick(event) {
      if (event.target === answerModal) {
        closeAnswerModal(true);
      }
    });

    answerModal.addEventListener('keydown', function onModalKeydown(event) {
      if (event.key === 'Tab') {
        var focusables = [answerCancelBtn, answerConfirmBtn];
        var currentIdx = focusables.indexOf(document.activeElement);
        if (event.shiftKey) {
          if (currentIdx <= 0) {
            event.preventDefault();
            focusables[focusables.length - 1].focus();
          }
        } else if (currentIdx === focusables.length - 1) {
          event.preventDefault();
          focusables[0].focus();
        }
      }
    });

    notesTextarea.addEventListener('input', function onNotesInput() {
      if (!notesBurstActive) {
        pushUndoSnapshot(cloneState(state));
        notesBurstActive = true;
      }
      state.notes = notesTextarea.value;
      saveStateToStorage();
      undoBtn.disabled = undoStack.length === 0;
      redoBtn.disabled = redoStack.length === 0;
      if (notesBurstTimer) {
        window.clearTimeout(notesBurstTimer);
      }
      notesBurstTimer = window.setTimeout(function endNotesBurst() {
        notesBurstActive = false;
        notesBurstTimer = null;
      }, 900);
    });

    // Global pointer tracking for rubber-band line dragging.
    window.addEventListener('pointermove', function onPointerMove(event) {
      if (!activeDrag || event.pointerId !== activeDrag.pointerId) {
        return;
      }
      var deltaPx = Math.hypot(
        event.clientX - activeDrag.startClientX,
        event.clientY - activeDrag.startClientY
      );
      if (!activeDrag.moved && deltaPx >= DRAG_THRESHOLD_PX) {
        activeDrag.moved = true;
        puzzleSvg.classList.add('is-dragging');
      }
      if (activeDrag.moved) {
        var startNode = getNodeObject(activeDrag.row, activeDrag.index);
        var svgPt = clientToSvgPoint(event.clientX, event.clientY);
        var snapNode = findOppositeSnapTarget(activeDrag.row, svgPt.coordX, svgPt.coordY);
        activeDrag.snapNode = snapNode;
        updateDragPreview(startNode, svgPt.coordX, svgPt.coordY, snapNode);
      }
    });

    window.addEventListener('pointerup', function onPointerUp(event) {
      if (!activeDrag || event.pointerId !== activeDrag.pointerId) {
        return;
      }
      var finishedDrag = activeDrag;
      activeDrag = null;
      clearDragPreview();

      if (finishedDrag.moved) {
        lastPointerHandled = { key: finishedDrag.row + ':' + finishedDrag.index, time: Date.now() };
        var oppositeRow = finishedDrag.row === 'top' ? 'bottom' : 'top';
        var directTargetEl = document.elementFromPoint(event.clientX, event.clientY);
        var directNodeGroup = directTargetEl ? directTargetEl.closest('.node-group') : null;
        var resolvedTargetIndex = null;
        if (directNodeGroup && directNodeGroup.dataset.row === oppositeRow) {
          resolvedTargetIndex = Number.parseInt(directNodeGroup.dataset.index, 10);
        } else if (finishedDrag.snapNode) {
          resolvedTargetIndex = finishedDrag.snapNode.index;
        }
        if (resolvedTargetIndex !== null && Number.isInteger(resolvedTargetIndex)) {
          var topIdx = finishedDrag.row === 'top' ? finishedDrag.index : resolvedTargetIndex;
          var botIdx = finishedDrag.row === 'bottom' ? finishedDrag.index : resolvedTargetIndex;
          pendingNode = null;
          connectEndpointsOnBoard(topIdx, botIdx);
        } else {
          pendingNode = null;
          renderNodes();
        }
        return;
      }

      lastPointerHandled = { key: finishedDrag.row + ':' + finishedDrag.index, time: Date.now() };
      handleNodeActivate(finishedDrag.row, finishedDrag.index);
    });

    window.addEventListener('pointercancel', function onPointerCancel() {
      if (!activeDrag) {
        return;
      }
      activeDrag = null;
      clearDragPreview();
    });

    puzzleSvg.addEventListener('click', function onSvgBackgroundClick(event) {
      if (event.target === puzzleSvg && pendingNode) {
        pendingNode = null;
        renderNodes();
      }
    });

    document.addEventListener('keydown', function onGlobalKeydown(event) {
      if (event.key === 'Escape') {
        if (!answerModal.hidden) {
          event.preventDefault();
          closeAnswerModal(true);
          return;
        }
        if (activeDrag) {
          event.preventDefault();
          activeDrag = null;
          clearDragPreview();
          return;
        }
        if (pendingNode) {
          event.preventDefault();
          pendingNode = null;
          renderNodes();
        }
        return;
      }

      var isMod = event.metaKey || event.ctrlKey;
      var activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
      if (isMod && activeTag !== 'textarea' && activeTag !== 'input') {
        var lowerKey = event.key.toLowerCase();
        if (lowerKey === 'z' && event.shiftKey) {
          event.preventDefault();
          performRedo();
        } else if (lowerKey === 'z') {
          event.preventDefault();
          performUndo();
        } else if (lowerKey === 'y' && event.ctrlKey) {
          event.preventDefault();
          performRedo();
        }
      }
    });
  }

  state = loadStateFromStorage();
  buildStaticBoard();
  buildPromptRows();
  bindGlobalEvents();
  syncThemeFromStorage();
})();
