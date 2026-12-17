/**
 * Automated verification for grid tilings, unique solvability, and puzzle engine logic.
 * Prints zero spoiler patterns for Grid 1 or Grid 2.
 */
var assert = require('assert');
var fs = require('fs');
var path = require('path');

var PUZZLE_DATA = require('./puzzle-data.js');
var PUZZLE_ENGINE = require('./puzzle-engine.js');

function solveUniquely(gridDef) {
  var rows = gridDef.rows;
  var cols = gridDef.cols;
  var total = gridDef.balloons.length;

  var rowBalloons = [];
  for (var rowIndex = 0; rowIndex < rows; rowIndex += 1) {
    rowBalloons.push([]);
  }
  var colBalloons = [];
  for (var colIndex = 0; colIndex < cols; colIndex += 1) {
    colBalloons.push([]);
  }

  gridDef.balloons.forEach(function (balloon, index) {
    for (var deltaRow = 0; deltaRow < balloon.height; deltaRow += 1) {
      rowBalloons[balloon.row + deltaRow].push({ index: index, weight: balloon.width });
    }
    for (var deltaCol = 0; deltaCol < balloon.width; deltaCol += 1) {
      colBalloons[balloon.col + deltaCol].push({ index: index, weight: balloon.height });
    }
  });

  function propagateLine(stateArray, lineItems, targetClue) {
    var currentSum = 0;
    var unknownSum = 0;
    var unknownItems = [];

    lineItems.forEach(function (entry) {
      var val = stateArray[entry.index];
      if (val === PUZZLE_ENGINE.INFLATED) {
        currentSum += entry.weight;
      } else if (val === PUZZLE_ENGINE.UNKNOWN) {
        unknownSum += entry.weight;
        unknownItems.push(entry);
      }
    });

    if (currentSum > targetClue || currentSum + unknownSum < targetClue) {
      return { conflict: true, changed: false };
    }

    var changed = false;
    if (currentSum === targetClue && unknownItems.length > 0) {
      unknownItems.forEach(function (entry) {
        stateArray[entry.index] = PUZZLE_ENGINE.POPPED;
      });
      changed = true;
    } else if (currentSum + unknownSum === targetClue && unknownItems.length > 0) {
      unknownItems.forEach(function (entry) {
        stateArray[entry.index] = PUZZLE_ENGINE.INFLATED;
      });
      changed = true;
    } else {
      unknownItems.forEach(function (entry) {
        if (currentSum + entry.weight > targetClue) {
          stateArray[entry.index] = PUZZLE_ENGINE.POPPED;
          changed = true;
        } else if (currentSum + unknownSum - entry.weight < targetClue) {
          stateArray[entry.index] = PUZZLE_ENGINE.INFLATED;
          changed = true;
        }
      });
    }

    return { conflict: false, changed: changed };
  }

  function propagate(stateArray) {
    var next = stateArray.slice();
    var changed = true;
    while (changed) {
      changed = false;
      for (var rowIdx = 0; rowIdx < rows; rowIdx += 1) {
        var rowOutcome = propagateLine(next, rowBalloons[rowIdx], gridDef.rowClues[rowIdx]);
        if (rowOutcome.conflict) {
          return null;
        }
        if (rowOutcome.changed) {
          changed = true;
        }
      }
      for (var colIdx = 0; colIdx < cols; colIdx += 1) {
        var colOutcome = propagateLine(next, colBalloons[colIdx], gridDef.colClues[colIdx]);
        if (colOutcome.conflict) {
          return null;
        }
        if (colOutcome.changed) {
          changed = true;
        }
      }
    }
    return next;
  }

  var solutions = [];

  function search(stateArray) {
    if (solutions.length >= 2) {
      return;
    }
    var propagated = propagate(stateArray);
    if (!propagated) {
      return;
    }

    var pickIndex = -1;
    var bestArea = -1;
    for (var idx = 0; idx < total; idx += 1) {
      if (propagated[idx] === PUZZLE_ENGINE.UNKNOWN) {
        var balloon = gridDef.balloons[idx];
        var area = balloon.height * balloon.width;
        if (area > bestArea) {
          bestArea = area;
          pickIndex = idx;
        }
      }
    }

    if (pickIndex === -1) {
      solutions.push(propagated);
      return;
    }

    var branchInflated = propagated.slice();
    branchInflated[pickIndex] = PUZZLE_ENGINE.INFLATED;
    search(branchInflated);

    var branchPopped = propagated.slice();
    branchPopped[pickIndex] = PUZZLE_ENGINE.POPPED;
    search(branchPopped);
  }

  search(PUZZLE_ENGINE.createInitialStates(gridDef));
  return solutions;
}

// 1. Validate grid definitions and unique solvability
['example', 'left', 'right'].forEach(function (gridId) {
  var gridDef = PUZZLE_DATA[gridId];
  assert.strictEqual(PUZZLE_ENGINE.validateGridDefinition(gridDef), true);
  var solutions = solveUniquely(gridDef);
  assert.strictEqual(
    solutions.length,
    1,
    gridId + ' expected exactly 1 unique solution, found ' + solutions.length
  );

  var solvedStats = PUZZLE_ENGINE.computeLineStats(gridDef, solutions[0]);
  var solvedSummary = PUZZLE_ENGINE.computeGridSummary(gridDef, solutions[0], solvedStats);
  assert.strictEqual(solvedSummary.isSolved, true, gridId + ' solution must satisfy summary.isSolved');
  assert.strictEqual(solvedSummary.contradictionCount, 0);

  if (gridId === 'example') {
    var actualInflated = [];
    solutions[0].forEach(function (value, idx) {
      if (value === PUZZLE_ENGINE.INFLATED) {
        actualInflated.push(idx);
      }
    });
    assert.deepStrictEqual(actualInflated, gridDef.exampleSolution);
  }
  console.log('PASS grid check:', gridId, '(' + gridDef.balloons.length + ' balloons, unique solutions = 1)');
});

// 2. Unit test computeLineStats & computeGridSummary on the 4x4 example
(function testEngineStats() {
  var ex = PUZZLE_DATA.example;
  var initial = PUZZLE_ENGINE.createInitialStates(ex);
  var initStats = PUZZLE_ENGINE.computeLineStats(ex, initial);
  var initSummary = PUZZLE_ENGINE.computeGridSummary(ex, initial, initStats);
  assert.strictEqual(initSummary.isSolved, false);
  assert.strictEqual(initSummary.decidedBalloons, 0);
  assert.strictEqual(initStats.rows[0].status, 'in-progress');

  // Over-fill row 0 (clue 2) with balloons 0,1,2 (all touch row 0, 3 squares > 2)
  var overFilled = initial.slice();
  overFilled[0] = PUZZLE_ENGINE.INFLATED;
  overFilled[1] = PUZZLE_ENGINE.INFLATED;
  overFilled[2] = PUZZLE_ENGINE.INFLATED;
  var overStats = PUZZLE_ENGINE.computeLineStats(ex, overFilled);
  assert.strictEqual(overStats.rows[0].status, 'contradiction');
  var overSummary = PUZZLE_ENGINE.computeGridSummary(ex, overFilled, overStats);
  assert.ok(overSummary.contradictionCount >= 1);

  // Under-fillable row 0 (pop balloons 0,1,2 leaving max 1 square < clue 2)
  var underFilled = initial.slice();
  underFilled[0] = PUZZLE_ENGINE.POPPED;
  underFilled[1] = PUZZLE_ENGINE.POPPED;
  underFilled[2] = PUZZLE_ENGINE.POPPED;
  var underStats = PUZZLE_ENGINE.computeLineStats(ex, underFilled);
  assert.strictEqual(underStats.rows[0].status, 'contradiction');

  // Satisfied row 0 with remaining unknowns: inflate balloons 0 and 1 (sum = 2), leave 2 and 3 unknown
  var satisfied = initial.slice();
  satisfied[0] = PUZZLE_ENGINE.INFLATED;
  satisfied[1] = PUZZLE_ENGINE.INFLATED;
  var satStats = PUZZLE_ENGINE.computeLineStats(ex, satisfied);
  assert.strictEqual(satStats.rows[0].status, 'satisfied');

  // Every balloon decided, but wrongly (all popped): nothing may count as solved.
  var allPopped = initial.map(function () {
    return PUZZLE_ENGINE.POPPED;
  });
  var allPoppedSummary = PUZZLE_ENGINE.computeGridSummary(ex, allPopped);
  assert.strictEqual(allPoppedSummary.decidedBalloons, ex.balloons.length);
  assert.strictEqual(allPoppedSummary.isSolved, false);
  assert.ok(allPoppedSummary.contradictionCount > 0);

  // The PDF's worked example must mark every line 'complete' and the grid solved.
  var exampleSolved = initial.map(function (value, idx) {
    return ex.exampleSolution.indexOf(idx) !== -1 ? PUZZLE_ENGINE.INFLATED : PUZZLE_ENGINE.POPPED;
  });
  var exampleStats = PUZZLE_ENGINE.computeLineStats(ex, exampleSolved);
  exampleStats.rows.concat(exampleStats.cols).forEach(function (line) {
    assert.strictEqual(line.status, 'complete');
  });
  assert.strictEqual(PUZZLE_ENGINE.computeGridSummary(ex, exampleSolved, exampleStats).isSolved, true);

  console.log('PASS engine stats & summary assertions');
})();

// 3. Unit test getNextState & history manager
(function testInteractionsAndHistory() {
  assert.strictEqual(PUZZLE_ENGINE.getNextState('unknown', 'dual', false), 'inflated');
  assert.strictEqual(PUZZLE_ENGINE.getNextState('inflated', 'dual', false), 'unknown');
  assert.strictEqual(PUZZLE_ENGINE.getNextState('unknown', 'dual', true), 'popped');
  assert.strictEqual(PUZZLE_ENGINE.getNextState('popped', 'dual', true), 'unknown');
  assert.strictEqual(PUZZLE_ENGINE.getNextState('unknown', 'inflate', false), 'inflated');
  assert.strictEqual(PUZZLE_ENGINE.getNextState('unknown', 'pop', false), 'popped');
  assert.strictEqual(PUZZLE_ENGINE.getNextState('unknown', 'cycle', false), 'inflated');
  assert.strictEqual(PUZZLE_ENGINE.getNextState('inflated', 'cycle', false), 'popped');
  assert.strictEqual(PUZZLE_ENGINE.getNextState('popped', 'cycle', false), 'unknown');

  var history = PUZZLE_ENGINE.createHistoryManager(10);
  assert.strictEqual(history.canUndo(), false);
  history.push({ step: 1 });
  history.push({ step: 2 });
  assert.strictEqual(history.canUndo(), true);
  assert.deepStrictEqual(history.undo(), { step: 2 });
  assert.strictEqual(history.canRedo(), true);
  assert.deepStrictEqual(history.redo(), { step: 2 });
  history.undo();
  history.push({ step: 3 });
  assert.strictEqual(history.canRedo(), false);

  // Bounded history evicts the oldest entry when exceeding maxLength.
  var bounded = PUZZLE_ENGINE.createHistoryManager(2);
  bounded.push({ step: 1 });
  bounded.push({ step: 2 });
  bounded.push({ step: 3 });
  assert.deepStrictEqual(bounded.sizes(), { undo: 2, redo: 0 });
  assert.deepStrictEqual(bounded.undo(), { step: 3 });
  assert.deepStrictEqual(bounded.undo(), { step: 2 });
  assert.strictEqual(bounded.undo(), null);

  console.log('PASS interaction modes & history manager assertions');
})();

// 4. Verify index.html uses relative asset references compatible with file://
(function testOfflineAssetRefs() {
  var htmlPath = path.join(__dirname, 'index.html');
  var html = fs.readFileSync(htmlPath, 'utf8');
  assert.ok(html.indexOf('href="styles.css"') !== -1);
  assert.ok(html.indexOf('src="puzzle-data.js"') !== -1);
  assert.ok(html.indexOf('src="puzzle-engine.js"') !== -1);
  assert.ok(html.indexOf('src="app.js"') !== -1);
  assert.strictEqual(html.indexOf('type="module"'), -1, 'Avoid ES module script tags for file:// compatibility');
  assert.ok(html.indexOf('Taskmaster_MainSet4.pdf') !== -1, 'Official puzzle PDF link must be present');
  console.log('PASS offline file:// asset compatibility check');
})();

// 5. Hidden UI must really hide: component display rules would otherwise override [hidden].
(function testHiddenAttributeWins() {
  var css = fs.readFileSync(path.join(__dirname, 'styles.css'), 'utf8');
  assert.ok(
    /\[hidden\]\s*\{\s*display:\s*none\s*!important;?\s*\}/.test(css),
    'styles.css needs [hidden] { display: none !important; }'
  );
  console.log('PASS [hidden] override check');
})();
