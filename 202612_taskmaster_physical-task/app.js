/**
 * Interactive UI controller for Puzzled Pint December 2026: PHYSICAL TASK.
 * Works offline via file:// or HTTP with zero external dependencies.
 */
(function () {
  var STORAGE_KEY = 'physical_task_puzzle_v1';
  var THEME_STORAGE_KEY = 'puzzled-pint-theme';
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var GRID_IDS = ['left', 'right', 'example'];

  function getPreferredTheme() {
    try {
      var savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark' || savedTheme === 'light') {
        return savedTheme;
      }
    } catch (error) {
      // Ignore storage restriction errors.
    }
    var prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function saveSharedTheme(theme) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      // Ignore quota or storage restriction errors.
    }
  }

  var data = window.PUZZLE_DATA;
  var engine = window.PUZZLE_ENGINE;

  if (!data || !engine) {
    return;
  }

  // Validate static definitions on startup so coordinate bugs surface immediately.
  GRID_IDS.forEach(function (gridId) {
    engine.validateGridDefinition(data[gridId]);
  });

  var historyManager = engine.createHistoryManager(200);

  var appState = {
    view: 'both',
    clickMode: 'dual',
    theme: getPreferredTheme(),
    showCounts: true,
    studyMode: false,
    studyTarget: 'inflated',
    hideGridLines: false,
    tightSpacing: false,
    showExampleSolution: false,
    bannerDismissedKey: '',
    elapsedSeconds: 0,
    timerRunning: false,
    scratchpad: ['', '', '', '', ''],
    grids: {
      left: engine.createInitialStates(data.left),
      right: engine.createInitialStates(data.right),
      example: engine.createInitialStates(data.example),
    },
    checkpoints: {
      left: null,
      right: null,
      example: null,
    },
    pinnedLines: {
      left: { rows: {}, cols: {} },
      right: { rows: {}, cols: {} },
      example: { rows: {}, cols: {} },
    },
  };

  var activeDrag = null;
  var timerIntervalId = null;
  var boardRefs = {};

  // DOM References
  var gridStageEl = document.getElementById('grid-stage');
  var timerDisplayEl = document.getElementById('timer-display');
  var timerToggleBtn = document.getElementById('timer-toggle-btn');
  var timerResetBtn = document.getElementById('timer-reset-btn');
  var rulesToggleBtn = document.getElementById('rules-toggle-btn');
  var rulesDrawerEl = document.getElementById('rules-drawer');
  var themeToggleBtn = document.getElementById('theme-toggle-btn');
  var toggleCountsBtn = document.getElementById('toggle-counts-btn');
  var toggleStudyBtn = document.getElementById('toggle-study-btn');
  var studySubbarEl = document.getElementById('study-subbar');
  var studyHideLinesBtn = document.getElementById('study-hide-lines-btn');
  var studyTightSpacingBtn = document.getElementById('study-tight-spacing-btn');
  var undoBtn = document.getElementById('undo-btn');
  var redoBtn = document.getElementById('redo-btn');
  var saveCheckpointBtn = document.getElementById('save-checkpoint-btn');
  var restoreCheckpointBtn = document.getElementById('restore-checkpoint-btn');
  var checkpointIndicatorEl = document.getElementById('checkpoint-indicator');
  var resetActiveBtn = document.getElementById('reset-active-btn');
  var hoverReadoutEl = document.getElementById('hover-readout');
  var completionBannerEl = document.getElementById('completion-banner');
  var completionTitleEl = document.getElementById('completion-title');
  var completionMessageEl = document.getElementById('completion-message');
  var bannerStudyBtn = document.getElementById('banner-study-btn');
  var bannerDismissBtn = document.getElementById('banner-dismiss-btn');
  var clearScratchpadBtn = document.getElementById('clear-scratchpad-btn');

  var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
  var modeButtons = Array.prototype.slice.call(document.querySelectorAll('.mode-btn'));
  var studyTargetButtons = Array.prototype.slice.call(document.querySelectorAll('.seg-btn'));
  var letterSlots = Array.prototype.slice.call(document.querySelectorAll('.letter-slot'));

  function cloneStates(statesArray) {
    return statesArray.slice();
  }

  function sanitizeGridStates(gridId, rawStates) {
    var expectedLength = data[gridId].balloons.length;
    if (!Array.isArray(rawStates) || rawStates.length !== expectedLength) {
      return null;
    }
    return rawStates.map(function (value) {
      if (value === engine.INFLATED || value === engine.POPPED || value === engine.UNKNOWN) {
        return value;
      }
      return engine.UNKNOWN;
    });
  }

  function loadFromStorage() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return;
      }
      if (['both', 'left', 'right', 'example'].indexOf(parsed.view) !== -1) {
        appState.view = parsed.view;
      }
      if (['dual', 'inflate', 'pop', 'cycle'].indexOf(parsed.clickMode) !== -1) {
        appState.clickMode = parsed.clickMode;
      }
      if (typeof parsed.showCounts === 'boolean') {
        appState.showCounts = parsed.showCounts;
      }
      if (typeof parsed.studyMode === 'boolean') {
        appState.studyMode = parsed.studyMode;
      }
      if (parsed.studyTarget === 'inflated' || parsed.studyTarget === 'popped') {
        appState.studyTarget = parsed.studyTarget;
      }
      if (typeof parsed.hideGridLines === 'boolean') {
        appState.hideGridLines = parsed.hideGridLines;
      }
      if (typeof parsed.tightSpacing === 'boolean') {
        appState.tightSpacing = parsed.tightSpacing;
      }
      if (typeof parsed.elapsedSeconds === 'number' && parsed.elapsedSeconds >= 0) {
        appState.elapsedSeconds = Math.floor(parsed.elapsedSeconds);
      }
      if (Array.isArray(parsed.scratchpad) && parsed.scratchpad.length === 5) {
        appState.scratchpad = parsed.scratchpad.map(function (letter) {
          return typeof letter === 'string' ? letter.slice(0, 1).toUpperCase() : '';
        });
      }
      if (parsed.grids && typeof parsed.grids === 'object') {
        GRID_IDS.forEach(function (gridId) {
          var clean = sanitizeGridStates(gridId, parsed.grids[gridId]);
          if (clean) {
            appState.grids[gridId] = clean;
          }
        });
      }
      if (parsed.checkpoints && typeof parsed.checkpoints === 'object') {
        GRID_IDS.forEach(function (gridId) {
          var cleanCheckpoint = sanitizeGridStates(gridId, parsed.checkpoints[gridId]);
          if (cleanCheckpoint) {
            appState.checkpoints[gridId] = cleanCheckpoint;
          }
        });
      }
    } catch (error) {
      // Ignore malformed storage entries and continue with defaults.
    }
  }

  function saveToStorage() {
    try {
      var payload = {
        view: appState.view,
        clickMode: appState.clickMode,
        showCounts: appState.showCounts,
        studyMode: appState.studyMode,
        studyTarget: appState.studyTarget,
        hideGridLines: appState.hideGridLines,
        tightSpacing: appState.tightSpacing,
        elapsedSeconds: appState.elapsedSeconds,
        scratchpad: appState.scratchpad,
        grids: appState.grids,
        checkpoints: appState.checkpoints,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      // Ignore quota or storage restriction errors.
    }
  }

  function getActiveGridIds() {
    if (appState.view === 'both') {
      return ['left', 'right'];
    }
    return [appState.view];
  }

  function formatDuration(totalSeconds) {
    var minutes = Math.floor(totalSeconds / 60);
    var seconds = totalSeconds % 60;
    var minText = minutes < 10 ? '0' + minutes : String(minutes);
    var secText = seconds < 10 ? '0' + seconds : String(seconds);
    return minText + ':' + secText;
  }

  function renderTimer() {
    timerDisplayEl.textContent = formatDuration(appState.elapsedSeconds);
    timerToggleBtn.textContent = appState.timerRunning ? 'Pause' : 'Start';
  }

  function startTimer() {
    if (appState.timerRunning) {
      return;
    }
    appState.timerRunning = true;
    renderTimer();
    timerIntervalId = window.setInterval(function () {
      appState.elapsedSeconds += 1;
      renderTimer();
      if (appState.elapsedSeconds % 5 === 0) {
        saveToStorage();
      }
    }, 1000);
  }

  function pauseTimer() {
    if (!appState.timerRunning) {
      return;
    }
    appState.timerRunning = false;
    if (timerIntervalId !== null) {
      window.clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
    renderTimer();
    saveToStorage();
  }

  function resetTimer() {
    pauseTimer();
    appState.elapsedSeconds = 0;
    renderTimer();
    saveToStorage();
  }

  function createSvgElement(tagName, attrs) {
    var element = document.createElementNS(SVG_NS, tagName);
    Object.keys(attrs).forEach(function (attrKey) {
      element.setAttribute(attrKey, String(attrs[attrKey]));
    });
    return element;
  }

  /**
   * Build the SVG interior for one balloon: study fill rect, inner cell lines,
   * authentic teardrop/capsule balloon outline with knot, and popped X marks.
   */
  function buildBalloonSvg(balloon) {
    var svgWidth = balloon.width * 100;
    var svgHeight = balloon.height * 100;
    var svg = createSvgElement('svg', {
      viewBox: '0 0 ' + svgWidth + ' ' + svgHeight,
      class: 'balloon-svg',
      'aria-hidden': 'true',
      preserveAspectRatio: 'none',
    });

    svg.appendChild(
      createSvgElement('rect', {
        x: 0,
        y: 0,
        width: svgWidth,
        height: svgHeight,
        class: 'study-rect',
      })
    );

    // Thin internal gridlines so multi-cell balloons align cleanly with surrounding cells.
    for (var colStep = 1; colStep < balloon.width; colStep += 1) {
      var lineX = colStep * 100;
      svg.appendChild(
        createSvgElement('line', {
          x1: lineX,
          y1: 0,
          x2: lineX,
          y2: svgHeight,
          class: 'svg-cell-line',
        })
      );
    }
    for (var rowStep = 1; rowStep < balloon.height; rowStep += 1) {
      var lineY = rowStep * 100;
      svg.appendChild(
        createSvgElement('line', {
          x1: 0,
          y1: lineY,
          x2: svgWidth,
          y2: lineY,
          class: 'svg-cell-line',
        })
      );
    }

    if (balloon.width > balloon.height) {
      // Horizontal capsule balloon with knot on the left end (matching PDF).
      var padX = 16;
      var padY = 14;
      var knotWidth = 10;
      var bodyLeft = padX + knotWidth;
      var bodyRight = svgWidth - padX;
      var bodyWidth = bodyRight - bodyLeft;
      var bodyHeight = svgHeight - padY * 2;
      var radius = bodyHeight / 2;
      var midY = svgHeight / 2;

      svg.appendChild(
        createSvgElement('polygon', {
          points:
            bodyLeft +
            ',' +
            midY +
            ' ' +
            padX +
            ',' +
            (midY - 8) +
            ' ' +
            padX +
            ',' +
            (midY + 8),
          class: 'svg-balloon-knot',
        })
      );

      svg.appendChild(
        createSvgElement('rect', {
          x: bodyLeft,
          y: padY,
          width: bodyWidth,
          height: bodyHeight,
          rx: radius,
          ry: radius,
          class: 'svg-balloon-shape',
        })
      );

      svg.appendChild(
        createSvgElement('path', {
          d:
            'M ' +
            (bodyRight - 36) +
            ' ' +
            (padY + 13) +
            ' Q ' +
            (bodyRight - 14) +
            ' ' +
            (padY + 15) +
            ' ' +
            (bodyRight - 12) +
            ' ' +
            (padY + 33),
          class: 'svg-balloon-shine',
        })
      );
    } else if (balloon.height > balloon.width) {
      // Vertical capsule balloon with knot at the bottom.
      var vPadX = 14;
      var vPadY = 12;
      var knotHeight = 11;
      var vBottom = svgHeight - vPadY - knotHeight;
      var vWidth = svgWidth - vPadX * 2;
      var vHeight = vBottom - vPadY;
      var vRadius = vWidth / 2;
      var midX = svgWidth / 2;

      svg.appendChild(
        createSvgElement('polygon', {
          points:
            midX +
            ',' +
            vBottom +
            ' ' +
            (midX - 8) +
            ',' +
            (svgHeight - vPadY) +
            ' ' +
            (midX + 8) +
            ',' +
            (svgHeight - vPadY),
          class: 'svg-balloon-knot',
        })
      );

      svg.appendChild(
        createSvgElement('rect', {
          x: vPadX,
          y: vPadY,
          width: vWidth,
          height: vHeight,
          rx: vRadius,
          ry: vRadius,
          class: 'svg-balloon-shape',
        })
      );

      svg.appendChild(
        createSvgElement('path', {
          d:
            'M ' +
            (vPadX + 14) +
            ' ' +
            (vPadY + 35) +
            ' Q ' +
            (vPadX + 16) +
            ' ' +
            (vPadY + 14) +
            ' ' +
            (vPadX + 36) +
            ' ' +
            (vPadY + 12),
          class: 'svg-balloon-shine',
        })
      );
    } else {
      // Square balloon (1x1, 2x2, 3x3): teardrop shape with bottom knot.
      var scale = balloon.width;
      var centerX = svgWidth / 2;
      var topY = 11 * scale;
      var bottomBodyY = svgHeight - 18 * scale;
      var knotBottomY = svgHeight - 7 * scale;
      var leftCtrl = 10 * scale;
      var rightCtrl = svgWidth - 10 * scale;
      var shoulderY = topY + 26 * scale;
      var waistY = bottomBodyY - 12 * scale;

      svg.appendChild(
        createSvgElement('polygon', {
          points:
            centerX +
            ',' +
            bottomBodyY +
            ' ' +
            (centerX - 8 * scale) +
            ',' +
            knotBottomY +
            ' ' +
            (centerX + 8 * scale) +
            ',' +
            knotBottomY,
          class: 'svg-balloon-knot',
        })
      );

      var teardropPath = [
        'M', centerX, topY,
        'C', rightCtrl, topY, rightCtrl, shoulderY + 16 * scale, centerX + 26 * scale, waistY,
        'Q', centerX + 12 * scale, bottomBodyY, centerX, bottomBodyY,
        'Q', centerX - 12 * scale, bottomBodyY, centerX - 26 * scale, waistY,
        'C', leftCtrl, shoulderY + 16 * scale, leftCtrl, topY, centerX, topY,
        'Z',
      ].join(' ');

      svg.appendChild(
        createSvgElement('path', {
          d: teardropPath,
          class: 'svg-balloon-shape',
        })
      );

      svg.appendChild(
        createSvgElement('path', {
          d:
            'M ' +
            26 * scale +
            ' ' +
            36 * scale +
            ' Q ' +
            28 * scale +
            ' ' +
            22 * scale +
            ' ' +
            42 * scale +
            ' ' +
            19 * scale,
          class: 'svg-balloon-shine',
        })
      );
    }

    // Popped X marker centered inside every 100x100 square of the balloon.
    for (var deltaRow = 0; deltaRow < balloon.height; deltaRow += 1) {
      for (var deltaCol = 0; deltaCol < balloon.width; deltaCol += 1) {
        var cellLeft = deltaCol * 100 + 28;
        var cellRight = deltaCol * 100 + 72;
        var cellTop = deltaRow * 100 + 28;
        var cellBottom = deltaRow * 100 + 72;

        svg.appendChild(
          createSvgElement('line', {
            x1: cellLeft,
            y1: cellTop,
            x2: cellRight,
            y2: cellBottom,
            class: 'svg-popped-x',
          })
        );
        svg.appendChild(
          createSvgElement('line', {
            x1: cellRight,
            y1: cellTop,
            x2: cellLeft,
            y2: cellBottom,
            class: 'svg-popped-x',
          })
        );
      }
    }

    return svg;
  }

  function getDisplayedGridStates(gridId) {
    if (gridId === 'example' && appState.showExampleSolution) {
      var preview = engine.createInitialStates(data.example);
      data.example.balloons.forEach(function (balloon, index) {
        if (data.example.exampleSolution.indexOf(index) !== -1) {
          preview[index] = engine.INFLATED;
        } else {
          preview[index] = engine.POPPED;
        }
      });
      return preview;
    }
    return appState.grids[gridId];
  }

  function applyBalloonHover(gridId, balloon) {
    var ref = boardRefs[gridId];
    if (!ref) {
      return;
    }
    ref.rowClues.forEach(function (clueEl, rowIndex) {
      var touched =
        balloon !== null &&
        rowIndex >= balloon.row &&
        rowIndex < balloon.row + balloon.height;
      clueEl.classList.toggle('is-hovered', touched);
    });
    ref.colClues.forEach(function (clueEl, colIndex) {
      var touched =
        balloon !== null &&
        colIndex >= balloon.col &&
        colIndex < balloon.col + balloon.width;
      clueEl.classList.toggle('is-hovered', touched);
    });
    ref.balloonButtons.forEach(function (btn, index) {
      if (balloon === null) {
        btn.classList.remove('is-line-hovered');
        return;
      }
      var candidate = data[gridId].balloons[index];
      var sharesRow =
        candidate.row < balloon.row + balloon.height &&
        candidate.row + candidate.height > balloon.row;
      var sharesCol =
        candidate.col < balloon.col + balloon.width &&
        candidate.col + candidate.width > balloon.col;
      btn.classList.toggle('is-line-hovered', sharesRow || sharesCol);
    });

    if (balloon === null) {
      hoverReadoutEl.textContent =
        'Hover a balloon to highlight its row & column clues, or click a clue to pin a ruler guide.';
      return;
    }

    var rowEnd = balloon.row + balloon.height;
    var colEnd = balloon.col + balloon.width;
    var rowLabel = balloon.height === 1 ? 'Row ' + (balloon.row + 1) : 'Rows ' + (balloon.row + 1) + '\u2013' + rowEnd;
    var colLabel = balloon.width === 1 ? 'Col ' + (balloon.col + 1) : 'Cols ' + (balloon.col + 1) + '\u2013' + colEnd;
    hoverReadoutEl.textContent =
      data[gridId].title +
      ' \u00b7 ' +
      rowLabel +
      ', ' +
      colLabel +
      ' (' +
      balloon.height +
      '\u00d7' +
      balloon.width +
      ' balloon)';
  }

  function applyPinnedRulers(gridId) {
    var ref = boardRefs[gridId];
    if (!ref) {
      return;
    }
    var pinned = appState.pinnedLines[gridId];
    ref.rowClues.forEach(function (clueEl, rowIndex) {
      clueEl.classList.toggle('is-pinned', Boolean(pinned.rows[rowIndex]));
    });
    ref.colClues.forEach(function (clueEl, colIndex) {
      clueEl.classList.toggle('is-pinned', Boolean(pinned.cols[colIndex]));
    });
    ref.balloonButtons.forEach(function (btn, index) {
      var balloon = data[gridId].balloons[index];
      var hitRow = false;
      for (var deltaRow = 0; deltaRow < balloon.height; deltaRow += 1) {
        if (pinned.rows[balloon.row + deltaRow]) {
          hitRow = true;
          break;
        }
      }
      var hitCol = false;
      for (var deltaCol = 0; deltaCol < balloon.width; deltaCol += 1) {
        if (pinned.cols[balloon.col + deltaCol]) {
          hitCol = true;
          break;
        }
      }
      btn.classList.toggle('is-line-pinned', hitRow || hitCol);
    });
  }

  function applyBalloonState(gridId, balloonIndex, targetState) {
    if (gridId === 'example' && appState.showExampleSolution) {
      return false;
    }
    var states = appState.grids[gridId];
    if (states[balloonIndex] === targetState) {
      return false;
    }
    states[balloonIndex] = targetState;
    return true;
  }

  function commitDragHistory() {
    if (!activeDrag) {
      return;
    }
    if (activeDrag.changed) {
      var afterSnapshot = cloneStates(appState.grids[activeDrag.gridId]);
      historyManager.push({
        gridId: activeDrag.gridId,
        before: activeDrag.beforeSnapshot,
        after: afterSnapshot,
      });
      saveToStorage();
      updateHistoryControls();
      updateCompletionBanner();
    }
    activeDrag = null;
  }

  /** Build the DOM for a single grid card once and cache references for fast updates. */
  function createGridCard(gridId) {
    var gridDef = data[gridId];
    var card = document.createElement('section');
    card.className = 'grid-card';
    card.dataset.gridId = gridId;

    var header = document.createElement('div');
    header.className = 'grid-card-header';

    var titleWrap = document.createElement('div');
    titleWrap.className = 'grid-card-title';
    var heading = document.createElement('h2');
    heading.textContent = gridDef.title;
    var subtitle = document.createElement('span');
    subtitle.className = 'grid-card-subtitle';
    subtitle.textContent = gridDef.subtitle;
    titleWrap.appendChild(heading);
    titleWrap.appendChild(subtitle);

    var metaWrap = document.createElement('div');
    metaWrap.className = 'grid-card-meta';

    var progressPill = document.createElement('span');
    progressPill.className = 'pill';

    var contradictionPill = document.createElement('span');
    contradictionPill.className = 'pill pill-error';
    contradictionPill.hidden = true;

    var solvedPill = document.createElement('span');
    solvedPill.className = 'pill pill-solved';
    solvedPill.textContent = 'Solved';
    solvedPill.hidden = true;

    metaWrap.appendChild(progressPill);
    metaWrap.appendChild(contradictionPill);
    metaWrap.appendChild(solvedPill);

    var exampleToggleBtn = null;
    if (gridId === 'example') {
      exampleToggleBtn = document.createElement('button');
      exampleToggleBtn.type = 'button';
      exampleToggleBtn.className = 'btn btn-compact btn-secondary';
      exampleToggleBtn.textContent = 'Show PDF Solution';
      exampleToggleBtn.addEventListener('click', function () {
        appState.showExampleSolution = !appState.showExampleSolution;
        updateGridCard(gridId);
      });
      metaWrap.appendChild(exampleToggleBtn);
    }

    var cardResetBtn = document.createElement('button');
    cardResetBtn.type = 'button';
    cardResetBtn.className = 'btn btn-compact btn-danger-ghost';
    cardResetBtn.textContent = 'Reset';
    cardResetBtn.addEventListener('click', function () {
      resetGrids([gridId]);
    });
    metaWrap.appendChild(cardResetBtn);

    header.appendChild(titleWrap);
    header.appendChild(metaWrap);
    card.appendChild(header);

    var boardScroll = document.createElement('div');
    boardScroll.className = 'board-scroll';

    var board = document.createElement('div');
    board.className = 'puzzle-board';
    board.style.setProperty('--rows', String(gridDef.rows));
    board.style.setProperty('--cols', String(gridDef.cols));

    var corner = document.createElement('div');
    corner.className = 'board-corner';
    board.appendChild(corner);

    var colClues = gridDef.colClues.map(function (clueValue, colIndex) {
      var clueBtn = document.createElement('button');
      clueBtn.type = 'button';
      clueBtn.className = 'clue-cell col-clue';
      clueBtn.style.gridRow = '1';
      clueBtn.style.gridColumn = String(colIndex + 2);
      clueBtn.title = 'Click to pin/unpin column ' + (colIndex + 1) + ' ruler guide';

      var numSpan = document.createElement('span');
      numSpan.className = 'clue-number';
      numSpan.textContent = String(clueValue);

      var subSpan = document.createElement('span');
      subSpan.className = 'clue-sub';

      clueBtn.appendChild(numSpan);
      clueBtn.appendChild(subSpan);

      clueBtn.addEventListener('click', function () {
        var pinnedCols = appState.pinnedLines[gridId].cols;
        pinnedCols[colIndex] = !pinnedCols[colIndex];
        applyPinnedRulers(gridId);
      });

      board.appendChild(clueBtn);
      return clueBtn;
    });

    var rowClues = gridDef.rowClues.map(function (clueValue, rowIndex) {
      var clueBtn = document.createElement('button');
      clueBtn.type = 'button';
      clueBtn.className = 'clue-cell row-clue';
      clueBtn.style.gridRow = String(rowIndex + 2);
      clueBtn.style.gridColumn = '1';
      clueBtn.title = 'Click to pin/unpin row ' + (rowIndex + 1) + ' ruler guide';

      var numSpan = document.createElement('span');
      numSpan.className = 'clue-number';
      numSpan.textContent = String(clueValue);

      var subSpan = document.createElement('span');
      subSpan.className = 'clue-sub';

      clueBtn.appendChild(numSpan);
      clueBtn.appendChild(subSpan);

      clueBtn.addEventListener('click', function () {
        var pinnedRows = appState.pinnedLines[gridId].rows;
        pinnedRows[rowIndex] = !pinnedRows[rowIndex];
        applyPinnedRulers(gridId);
      });

      board.appendChild(clueBtn);
      return clueBtn;
    });

    var balloonGrid = document.createElement('div');
    balloonGrid.className = 'balloon-grid';
    balloonGrid.style.setProperty('--rows', String(gridDef.rows));
    balloonGrid.style.setProperty('--cols', String(gridDef.cols));
    balloonGrid.addEventListener('contextmenu', function (event) {
      event.preventDefault();
    });
    balloonGrid.addEventListener('pointerleave', function () {
      applyBalloonHover(gridId, null);
    });

    var balloonButtons = gridDef.balloons.map(function (balloon, index) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'balloon-btn';
      btn.dataset.state = engine.UNKNOWN;
      btn.style.gridRow = String(balloon.row + 1) + ' / span ' + String(balloon.height);
      btn.style.gridColumn = String(balloon.col + 1) + ' / span ' + String(balloon.width);
      btn.style.setProperty('--aspect', balloon.width + ' / ' + balloon.height);
      btn.setAttribute(
        'aria-label',
        gridDef.title +
          ' row ' +
          (balloon.row + 1) +
          ' col ' +
          (balloon.col + 1) +
          ' size ' +
          balloon.height +
          ' by ' +
          balloon.width
      );

      btn.appendChild(buildBalloonSvg(balloon));

      btn.addEventListener('pointerdown', function (event) {
        if (event.button !== 0 && event.button !== 1 && event.button !== 2) {
          return;
        }
        event.preventDefault();
        if (gridId === 'example' && appState.showExampleSolution) {
          return;
        }

        var currentStates = appState.grids[gridId];
        var currentState = currentStates[index];
        var targetState;
        if (event.shiftKey || event.button === 1) {
          targetState = engine.UNKNOWN;
        } else {
          var isRightClick = event.button === 2;
          targetState = engine.getNextState(currentState, appState.clickMode, isRightClick);
        }

        activeDrag = {
          gridId: gridId,
          targetState: targetState,
          beforeSnapshot: cloneStates(currentStates),
          changed: false,
        };

        if (applyBalloonState(gridId, index, targetState)) {
          activeDrag.changed = true;
          updateGridCard(gridId);
        }
      });

      btn.addEventListener('pointerenter', function () {
        applyBalloonHover(gridId, balloon);
        if (activeDrag && activeDrag.gridId === gridId && activeDrag.targetState) {
          if (applyBalloonState(gridId, index, activeDrag.targetState)) {
            activeDrag.changed = true;
            updateGridCard(gridId);
          }
        }
      });

      btn.addEventListener('focus', function () {
        applyBalloonHover(gridId, balloon);
      });

      btn.addEventListener('blur', function () {
        applyBalloonHover(gridId, null);
      });

      btn.addEventListener('keydown', function (event) {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          if (gridId === 'example' && appState.showExampleSolution) {
            return;
          }
          var before = cloneStates(appState.grids[gridId]);
          var next = engine.getNextState(appState.grids[gridId][index], appState.clickMode, false);
          if (applyBalloonState(gridId, index, next)) {
            historyManager.push({
              gridId: gridId,
              before: before,
              after: cloneStates(appState.grids[gridId]),
            });
            saveToStorage();
            updateGridCard(gridId);
            updateHistoryControls();
            updateCompletionBanner();
          }
        }
      });

      balloonGrid.appendChild(btn);
      return btn;
    });

    board.appendChild(balloonGrid);
    boardScroll.appendChild(board);
    card.appendChild(boardScroll);

    boardRefs[gridId] = {
      card: card,
      progressPill: progressPill,
      contradictionPill: contradictionPill,
      solvedPill: solvedPill,
      exampleToggleBtn: exampleToggleBtn,
      rowClues: rowClues,
      colClues: colClues,
      balloonButtons: balloonButtons,
    };

    return card;
  }

  function updateClueElement(clueEl, lineStat) {
    clueEl.classList.remove(
      'status-in-progress',
      'status-satisfied',
      'status-complete',
      'status-contradiction'
    );
    clueEl.classList.add('status-' + lineStat.status);

    var subEl = clueEl.querySelector('.clue-sub');
    if (lineStat.status === 'complete') {
      subEl.textContent = '\u2713';
    } else if (lineStat.status === 'contradiction') {
      subEl.textContent = lineStat.inflated + '/' + lineStat.clue + '!';
    } else {
      subEl.textContent = lineStat.inflated + '/' + lineStat.clue;
    }
  }

  function updateGridCard(gridId) {
    var ref = boardRefs[gridId];
    if (!ref) {
      return;
    }
    var gridDef = data[gridId];
    var states = getDisplayedGridStates(gridId);
    var lineStats = engine.computeLineStats(gridDef, states);
    var summary = engine.computeGridSummary(gridDef, states, lineStats);

    ref.card.classList.toggle('hide-counts', !appState.showCounts);

    ref.progressPill.textContent =
      summary.decidedBalloons + '/' + summary.totalBalloons + ' balloons';

    if (summary.contradictionCount > 0) {
      ref.contradictionPill.hidden = false;
      ref.contradictionPill.textContent =
        summary.contradictionCount +
        (summary.contradictionCount === 1 ? ' conflict' : ' conflicts');
    } else {
      ref.contradictionPill.hidden = true;
    }

    ref.solvedPill.hidden = !summary.isSolved;

    if (ref.exampleToggleBtn) {
      ref.exampleToggleBtn.textContent = appState.showExampleSolution
        ? 'Back to My Attempt'
        : 'Show PDF Solution';
      ref.exampleToggleBtn.classList.toggle('is-active', appState.showExampleSolution);
    }

    lineStats.rows.forEach(function (lineStat, rowIndex) {
      updateClueElement(ref.rowClues[rowIndex], lineStat);
    });
    lineStats.cols.forEach(function (lineStat, colIndex) {
      updateClueElement(ref.colClues[colIndex], lineStat);
    });

    ref.balloonButtons.forEach(function (btn, index) {
      var balloonState = states[index];
      btn.dataset.state = balloonState;
      btn.setAttribute('aria-pressed', balloonState === engine.INFLATED ? 'true' : 'false');
    });

    applyPinnedRulers(gridId);
  }

  function renderStageLayout() {
    gridStageEl.classList.remove('view-both', 'view-single', 'view-example');
    if (appState.view === 'both') {
      gridStageEl.classList.add('view-both');
    } else if (appState.view === 'example') {
      gridStageEl.classList.add('view-example');
    } else {
      gridStageEl.classList.add('view-single');
    }

    gridStageEl.classList.toggle('is-study-mode', appState.studyMode);
    gridStageEl.classList.toggle('is-hide-lines', appState.studyMode && appState.hideGridLines);
    gridStageEl.classList.toggle(
      'is-tight-spacing',
      appState.studyMode && appState.tightSpacing && appState.view === 'both'
    );
    gridStageEl.dataset.studyTarget = appState.studyTarget;

    var activeIds = getActiveGridIds();
    GRID_IDS.forEach(function (gridId) {
      var card = boardRefs[gridId].card;
      var visible = activeIds.indexOf(gridId) !== -1;
      card.hidden = !visible;
      if (visible) {
        updateGridCard(gridId);
      }
    });
  }

  function updateToolbarControls() {
    var isDark = appState.theme === 'dark';
    document.documentElement.dataset.theme = appState.theme;
    themeToggleBtn.classList.toggle('is-dark', isDark);
    themeToggleBtn.setAttribute('aria-checked', isDark ? 'true' : 'false');
    themeToggleBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';

    tabButtons.forEach(function (btn) {
      var active = btn.dataset.view === appState.view;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    modeButtons.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.mode === appState.clickMode);
    });

    toggleCountsBtn.classList.toggle('is-active', appState.showCounts);
    toggleCountsBtn.setAttribute('aria-pressed', appState.showCounts ? 'true' : 'false');

    toggleStudyBtn.classList.toggle('is-active', appState.studyMode);
    toggleStudyBtn.setAttribute('aria-pressed', appState.studyMode ? 'true' : 'false');

    studySubbarEl.hidden = !appState.studyMode;
    studyTargetButtons.forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.studyTarget === appState.studyTarget);
    });
    studyHideLinesBtn.classList.toggle('is-active', appState.hideGridLines);
    studyHideLinesBtn.setAttribute('aria-pressed', appState.hideGridLines ? 'true' : 'false');
    studyTightSpacingBtn.classList.toggle('is-active', appState.tightSpacing);
    studyTightSpacingBtn.setAttribute('aria-pressed', appState.tightSpacing ? 'true' : 'false');

    updateHistoryControls();
  }

  function updateHistoryControls() {
    undoBtn.disabled = !historyManager.canUndo();
    redoBtn.disabled = !historyManager.canRedo();

    var activeIds = getActiveGridIds();
    var hasCheckpoint = activeIds.some(function (gridId) {
      return Array.isArray(appState.checkpoints[gridId]);
    });
    restoreCheckpointBtn.disabled = !hasCheckpoint;
    checkpointIndicatorEl.hidden = !hasCheckpoint;
  }

  function updateCompletionBanner() {
    var leftSummary = engine.computeGridSummary(data.left, appState.grids.left);
    var rightSummary = engine.computeGridSummary(data.right, appState.grids.right);
    var solvedKey = '';

    if (leftSummary.isSolved && rightSummary.isSolved) {
      solvedKey = 'both';
      completionTitleEl.textContent = 'Both Grids Complete!';
      completionMessageEl.textContent =
        'All row and column clues are satisfied. Switch to Study Result mode to inspect the pattern.';
    } else if (leftSummary.isSolved) {
      solvedKey = 'left';
      completionTitleEl.textContent = 'Grid 1 Complete!';
      completionMessageEl.textContent =
        'All row and column clues for Grid 1 are satisfied.';
    } else if (rightSummary.isSolved) {
      solvedKey = 'right';
      completionTitleEl.textContent = 'Grid 2 Complete!';
      completionMessageEl.textContent =
        'All row and column clues for Grid 2 are satisfied.';
    }

    if (!solvedKey || appState.bannerDismissedKey === solvedKey) {
      completionBannerEl.hidden = true;
      return;
    }

    completionBannerEl.hidden = false;
    completionBannerEl.dataset.solvedKey = solvedKey;
  }

  function resetGrids(gridIds) {
    var changedAny = false;
    gridIds.forEach(function (gridId) {
      if (gridId === 'example') {
        appState.showExampleSolution = false;
      }
      var before = cloneStates(appState.grids[gridId]);
      var fresh = engine.createInitialStates(data[gridId]);
      var differs = before.some(function (value, index) {
        return value !== fresh[index];
      });
      if (differs) {
        appState.grids[gridId] = fresh;
        historyManager.push({
          gridId: gridId,
          before: before,
          after: cloneStates(fresh),
        });
        changedAny = true;
      }
      appState.pinnedLines[gridId] = { rows: {}, cols: {} };
    });

    if (changedAny) {
      appState.bannerDismissedKey = '';
      saveToStorage();
    }
    renderStageLayout();
    updateHistoryControls();
    updateCompletionBanner();
  }

  function handleUndo() {
    var entry = historyManager.undo();
    if (!entry) {
      return;
    }
    appState.grids[entry.gridId] = cloneStates(entry.before);
    saveToStorage();
    updateGridCard(entry.gridId);
    updateHistoryControls();
    updateCompletionBanner();
  }

  function handleRedo() {
    var entry = historyManager.redo();
    if (!entry) {
      return;
    }
    appState.grids[entry.gridId] = cloneStates(entry.after);
    saveToStorage();
    updateGridCard(entry.gridId);
    updateHistoryControls();
    updateCompletionBanner();
  }

  function renderScratchpad() {
    letterSlots.forEach(function (input, index) {
      input.value = appState.scratchpad[index] || '';
    });
  }

  function initDomEvents() {
    window.addEventListener('pointerup', commitDragHistory);
    window.addEventListener('pointercancel', commitDragHistory);

    timerToggleBtn.addEventListener('click', function () {
      if (appState.timerRunning) {
        pauseTimer();
      } else {
        startTimer();
      }
    });
    timerResetBtn.addEventListener('click', resetTimer);

    rulesToggleBtn.addEventListener('click', function () {
      var expanded = rulesDrawerEl.hidden;
      rulesDrawerEl.hidden = !expanded;
      rulesToggleBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    });

    themeToggleBtn.addEventListener('click', function () {
      appState.theme = appState.theme === 'dark' ? 'light' : 'dark';
      saveSharedTheme(appState.theme);
      updateToolbarControls();
    });

    window.addEventListener('pageshow', function () {
      appState.theme = getPreferredTheme();
      updateToolbarControls();
    });

    window.addEventListener('storage', function (event) {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        appState.theme = getPreferredTheme();
        updateToolbarControls();
      }
    });

    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (event) {
        var savedTheme = null;
        try {
          savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
        } catch (error) {
          savedTheme = null;
        }
        if (savedTheme !== 'dark' && savedTheme !== 'light') {
          appState.theme = event.matches ? 'dark' : 'light';
          updateToolbarControls();
        }
      });
    }

    tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        appState.view = btn.dataset.view;
        updateToolbarControls();
        renderStageLayout();
        saveToStorage();
      });
    });

    modeButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        appState.clickMode = btn.dataset.mode;
        updateToolbarControls();
        saveToStorage();
      });
    });

    toggleCountsBtn.addEventListener('click', function () {
      appState.showCounts = !appState.showCounts;
      updateToolbarControls();
      renderStageLayout();
      saveToStorage();
    });

    toggleStudyBtn.addEventListener('click', function () {
      appState.studyMode = !appState.studyMode;
      updateToolbarControls();
      renderStageLayout();
      saveToStorage();
    });

    studyTargetButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        appState.studyTarget = btn.dataset.studyTarget;
        updateToolbarControls();
        renderStageLayout();
        saveToStorage();
      });
    });

    studyHideLinesBtn.addEventListener('click', function () {
      appState.hideGridLines = !appState.hideGridLines;
      updateToolbarControls();
      renderStageLayout();
      saveToStorage();
    });

    studyTightSpacingBtn.addEventListener('click', function () {
      appState.tightSpacing = !appState.tightSpacing;
      updateToolbarControls();
      renderStageLayout();
      saveToStorage();
    });

    undoBtn.addEventListener('click', handleUndo);
    redoBtn.addEventListener('click', handleRedo);

    saveCheckpointBtn.addEventListener('click', function () {
      getActiveGridIds().forEach(function (gridId) {
        appState.checkpoints[gridId] = cloneStates(appState.grids[gridId]);
      });
      saveToStorage();
      updateHistoryControls();
    });

    restoreCheckpointBtn.addEventListener('click', function () {
      var restoredAny = false;
      getActiveGridIds().forEach(function (gridId) {
        var saved = appState.checkpoints[gridId];
        if (!Array.isArray(saved)) {
          return;
        }
        var before = cloneStates(appState.grids[gridId]);
        var target = cloneStates(saved);
        appState.grids[gridId] = target;
        historyManager.push({
          gridId: gridId,
          before: before,
          after: cloneStates(target),
        });
        restoredAny = true;
      });
      if (restoredAny) {
        saveToStorage();
        renderStageLayout();
        updateHistoryControls();
        updateCompletionBanner();
      }
    });

    resetActiveBtn.addEventListener('click', function () {
      resetGrids(getActiveGridIds());
    });

    bannerStudyBtn.addEventListener('click', function () {
      appState.studyMode = true;
      updateToolbarControls();
      renderStageLayout();
      saveToStorage();
    });

    bannerDismissBtn.addEventListener('click', function () {
      appState.bannerDismissedKey = completionBannerEl.dataset.solvedKey || '';
      completionBannerEl.hidden = true;
    });

    // Scratchpad 5-letter input handlers
    letterSlots.forEach(function (input, index) {
      input.addEventListener('input', function () {
        var cleaned = input.value.replace(/[^a-zA-Z]/g, '').toUpperCase();
        if (cleaned.length > 1) {
          for (var offset = 0; offset < cleaned.length && index + offset < letterSlots.length; offset += 1) {
            appState.scratchpad[index + offset] = cleaned[offset];
          }
          renderScratchpad();
          var nextFocus = Math.min(letterSlots.length - 1, index + cleaned.length);
          letterSlots[nextFocus].focus();
        } else {
          appState.scratchpad[index] = cleaned;
          input.value = cleaned;
          if (cleaned && index + 1 < letterSlots.length) {
            letterSlots[index + 1].focus();
          }
        }
        saveToStorage();
      });

      input.addEventListener('keydown', function (event) {
        if (event.key === 'Backspace' && !input.value && index > 0) {
          appState.scratchpad[index - 1] = '';
          letterSlots[index - 1].value = '';
          letterSlots[index - 1].focus();
          saveToStorage();
        } else if (event.key === 'ArrowLeft' && index > 0) {
          event.preventDefault();
          letterSlots[index - 1].focus();
        } else if (event.key === 'ArrowRight' && index + 1 < letterSlots.length) {
          event.preventDefault();
          letterSlots[index + 1].focus();
        }
      });

      input.addEventListener('paste', function (event) {
        var text = (event.clipboardData || window.clipboardData).getData('text');
        var letters = text.replace(/[^a-zA-Z]/g, '').toUpperCase();
        if (!letters) {
          return;
        }
        event.preventDefault();
        for (var offset = 0; offset < letters.length && index + offset < letterSlots.length; offset += 1) {
          appState.scratchpad[index + offset] = letters[offset];
        }
        renderScratchpad();
        var nextFocus = Math.min(letterSlots.length - 1, index + letters.length);
        letterSlots[nextFocus].focus();
        saveToStorage();
      });
    });

    clearScratchpadBtn.addEventListener('click', function () {
      appState.scratchpad = ['', '', '', '', ''];
      renderScratchpad();
      saveToStorage();
    });

    // Global keyboard shortcuts (disabled when typing inside inputs)
    document.addEventListener('keydown', function (event) {
      var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') {
        return;
      }
      var hasMeta = event.metaKey || event.ctrlKey;
      var lowerKey = event.key.toLowerCase();

      if (hasMeta && lowerKey === 'z') {
        event.preventDefault();
        if (event.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if (hasMeta && lowerKey === 'y') {
        event.preventDefault();
        handleRedo();
        return;
      }
      if (hasMeta || event.altKey) {
        return;
      }

      if (lowerKey === 's') {
        event.preventDefault();
        appState.studyMode = !appState.studyMode;
        updateToolbarControls();
        renderStageLayout();
        saveToStorage();
      } else if (event.key === '1') {
        appState.clickMode = 'dual';
        updateToolbarControls();
        saveToStorage();
      } else if (event.key === '2') {
        appState.clickMode = 'inflate';
        updateToolbarControls();
        saveToStorage();
      } else if (event.key === '3') {
        appState.clickMode = 'pop';
        updateToolbarControls();
        saveToStorage();
      } else if (event.key === '4') {
        appState.clickMode = 'cycle';
        updateToolbarControls();
        saveToStorage();
      }
    });
  }

  function init() {
    loadFromStorage();
    GRID_IDS.forEach(function (gridId) {
      var card = createGridCard(gridId);
      gridStageEl.appendChild(card);
    });
    initDomEvents();
    renderTimer();
    renderScratchpad();
    updateToolbarControls();
    renderStageLayout();
    updateCompletionBanner();
  }

  init();
})();
