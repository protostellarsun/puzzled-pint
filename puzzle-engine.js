/**
 * Pure puzzle rules, validation, line statistics, and undo/redo history helpers.
 */
(function (globalScope) {
  var UNKNOWN = 'unknown';
  var INFLATED = 'inflated';
  var POPPED = 'popped';

  /** Verify grid tiling covers every cell exactly once and row/col clue sums match. */
  function validateGridDefinition(gridDef) {
    if (!gridDef || typeof gridDef !== 'object') {
      throw new Error('Grid definition must be an object.');
    }
    var rows = gridDef.rows;
    var cols = gridDef.cols;
    if (gridDef.rowClues.length !== rows) {
      throw new Error(gridDef.id + ': rowClues length mismatch.');
    }
    if (gridDef.colClues.length !== cols) {
      throw new Error(gridDef.id + ': colClues length mismatch.');
    }

    var occupancy = [];
    for (var row = 0; row < rows; row += 1) {
      var rowArray = [];
      for (var col = 0; col < cols; col += 1) {
        rowArray.push(-1);
      }
      occupancy.push(rowArray);
    }

    gridDef.balloons.forEach(function (balloon, index) {
      if (balloon.height < 1 || balloon.width < 1) {
        throw new Error(gridDef.id + ': invalid balloon dimensions at ' + index);
      }
      for (var deltaRow = 0; deltaRow < balloon.height; deltaRow += 1) {
        for (var deltaCol = 0; deltaCol < balloon.width; deltaCol += 1) {
          var targetRow = balloon.row + deltaRow;
          var targetCol = balloon.col + deltaCol;
          if (targetRow < 0 || targetRow >= rows || targetCol < 0 || targetCol >= cols) {
            throw new Error(gridDef.id + ': balloon ' + index + ' out of bounds.');
          }
          if (occupancy[targetRow][targetCol] !== -1) {
            throw new Error(
              gridDef.id + ': overlap at (' + targetRow + ',' + targetCol + ')'
            );
          }
          occupancy[targetRow][targetCol] = index;
        }
      }
    });

    for (var checkRow = 0; checkRow < rows; checkRow += 1) {
      for (var checkCol = 0; checkCol < cols; checkCol += 1) {
        if (occupancy[checkRow][checkCol] === -1) {
          throw new Error(gridDef.id + ': uncovered cell at (' + checkRow + ',' + checkCol + ')');
        }
      }
    }

    var rowSum = gridDef.rowClues.reduce(function (acc, val) {
      return acc + val;
    }, 0);
    var colSum = gridDef.colClues.reduce(function (acc, val) {
      return acc + val;
    }, 0);
    if (rowSum !== colSum) {
      throw new Error(
        gridDef.id + ': clue sum mismatch (rows=' + rowSum + ', cols=' + colSum + ')'
      );
    }
    return true;
  }

  /** Create an initial array of 'unknown' states matching the grid's balloons. */
  function createInitialStates(gridDef) {
    return gridDef.balloons.map(function () {
      return UNKNOWN;
    });
  }

  /** Compute per-row and per-column square counts and constraint statuses. */
  function computeLineStats(gridDef, states) {
    var rowBuckets = gridDef.rowClues.map(function (clue) {
      return { clue: clue, inflated: 0, popped: 0, unknown: 0 };
    });
    var colBuckets = gridDef.colClues.map(function (clue) {
      return { clue: clue, inflated: 0, popped: 0, unknown: 0 };
    });

    gridDef.balloons.forEach(function (balloon, index) {
      var state = states[index] || UNKNOWN;
      for (var deltaRow = 0; deltaRow < balloon.height; deltaRow += 1) {
        rowBuckets[balloon.row + deltaRow][state] += balloon.width;
      }
      for (var deltaCol = 0; deltaCol < balloon.width; deltaCol += 1) {
        colBuckets[balloon.col + deltaCol][state] += balloon.height;
      }
    });

    function finalizeLine(bucket) {
      var remaining = bucket.clue - bucket.inflated;
      var status = 'in-progress';
      if (bucket.inflated > bucket.clue || bucket.inflated + bucket.unknown < bucket.clue) {
        status = 'contradiction';
      } else if (bucket.inflated === bucket.clue && bucket.unknown === 0) {
        status = 'complete';
      } else if (bucket.inflated === bucket.clue && bucket.unknown > 0) {
        status = 'satisfied';
      }
      return {
        clue: bucket.clue,
        inflated: bucket.inflated,
        popped: bucket.popped,
        unknown: bucket.unknown,
        remaining: remaining,
        status: status,
      };
    }

    return {
      rows: rowBuckets.map(finalizeLine),
      cols: colBuckets.map(finalizeLine),
    };
  }

  /** Summarize overall progress, contradictions, and solved state for one grid. */
  function computeGridSummary(gridDef, states, lineStats) {
    var stats = lineStats || computeLineStats(gridDef, states);
    var totalBalloons = gridDef.balloons.length;
    var inflatedBalloons = 0;
    var poppedBalloons = 0;

    for (var index = 0; index < totalBalloons; index += 1) {
      if (states[index] === INFLATED) {
        inflatedBalloons += 1;
      } else if (states[index] === POPPED) {
        poppedBalloons += 1;
      }
    }

    var decidedBalloons = inflatedBalloons + poppedBalloons;
    var contradictionCount = 0;
    var allComplete = decidedBalloons === totalBalloons;

    stats.rows.forEach(function (line) {
      if (line.status === 'contradiction') {
        contradictionCount += 1;
      }
      if (line.status !== 'complete') {
        allComplete = false;
      }
    });

    stats.cols.forEach(function (line) {
      if (line.status === 'contradiction') {
        contradictionCount += 1;
      }
      if (line.status !== 'complete') {
        allComplete = false;
      }
    });

    return {
      totalBalloons: totalBalloons,
      decidedBalloons: decidedBalloons,
      inflatedBalloons: inflatedBalloons,
      poppedBalloons: poppedBalloons,
      contradictionCount: contradictionCount,
      isSolved: allComplete && contradictionCount === 0,
    };
  }

  /** Determine next balloon state from current state, interaction mode, and button. */
  function getNextState(currentState, mode, isRightClick) {
    if (isRightClick) {
      return currentState === POPPED ? UNKNOWN : POPPED;
    }
    if (mode === 'dual' || mode === 'inflate') {
      return currentState === INFLATED ? UNKNOWN : INFLATED;
    }
    if (mode === 'pop') {
      return currentState === POPPED ? UNKNOWN : POPPED;
    }
    if (mode === 'cycle') {
      if (currentState === UNKNOWN) {
        return INFLATED;
      }
      if (currentState === INFLATED) {
        return POPPED;
      }
      return UNKNOWN;
    }
    return currentState === INFLATED ? UNKNOWN : INFLATED;
  }

  /** Create a bounded undo/redo history manager storing whole-stroke snapshots. */
  function createHistoryManager(maxLength) {
    var limit = typeof maxLength === 'number' && maxLength > 0 ? maxLength : 200;
    var undoStack = [];
    var redoStack = [];

    return {
      push: function (entry) {
        undoStack.push(entry);
        if (undoStack.length > limit) {
          undoStack.shift();
        }
        redoStack.length = 0;
      },
      canUndo: function () {
        return undoStack.length > 0;
      },
      canRedo: function () {
        return redoStack.length > 0;
      },
      undo: function () {
        if (undoStack.length === 0) {
          return null;
        }
        var entry = undoStack.pop();
        redoStack.push(entry);
        return entry;
      },
      redo: function () {
        if (redoStack.length === 0) {
          return null;
        }
        var entry = redoStack.pop();
        undoStack.push(entry);
        return entry;
      },
      clear: function () {
        undoStack.length = 0;
        redoStack.length = 0;
      },
      sizes: function () {
        return { undo: undoStack.length, redo: redoStack.length };
      },
    };
  }

  var PUZZLE_ENGINE = {
    UNKNOWN: UNKNOWN,
    INFLATED: INFLATED,
    POPPED: POPPED,
    validateGridDefinition: validateGridDefinition,
    createInitialStates: createInitialStates,
    computeLineStats: computeLineStats,
    computeGridSummary: computeGridSummary,
    getNextState: getNextState,
    createHistoryManager: createHistoryManager,
  };

  globalScope.PUZZLE_ENGINE = PUZZLE_ENGINE;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PUZZLE_ENGINE;
  }
})(typeof window !== 'undefined' ? window : globalThis);
