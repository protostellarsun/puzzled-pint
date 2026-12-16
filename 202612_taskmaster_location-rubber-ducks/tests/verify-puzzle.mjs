import assert from "node:assert/strict";
import {
  CONNECTORS,
  HIDDEN_MESSAGE,
  PUZZLE_ROWS,
  buildConnectorPath,
  buildPuzzleGraph,
  cellKey,
} from "../src/puzzle-data.js";

assert.equal(PUZZLE_ROWS.length, 15, "Expected exactly 15 bird rows");

let totalBoxes = 0;
let givenRows = 0;
let duckMessage = "";

for (const row of PUZZLE_ROWS) {
  totalBoxes += row.word.length;
  if (row.given) {
    givenRows += 1;
  }
  assert.ok(
    row.duckIndex >= 0 && row.duckIndex < row.word.length,
    `Invalid duckIndex for row ${row.rowIndex}`
  );
  duckMessage += row.word[row.duckIndex];
}

assert.equal(totalBoxes, 113, "Expected 113 total letter boxes");
assert.equal(givenRows, 3, "Expected 3 pre-filled rows (SONGBIRD, SEAGULL, PARTRIDGE)");
assert.equal(duckMessage, HIDDEN_MESSAGE, "Duck cells must spell LETSGETQUACKING");
assert.equal(CONNECTORS.length, 41, "Expected 41 orthogonal wire connectors");

for (const connector of CONNECTORS) {
  const attachedCells = [...connector.upper, ...connector.lower];
  assert.ok(attachedCells.length >= 2, `Connector ${connector.id} must link at least 2 cells`);

  const letters = new Set(
    attachedCells.map(([rowIndex, colIndex]) => PUZZLE_ROWS[rowIndex].word[colIndex])
  );
  assert.equal(
    letters.size,
    1,
    `Connector ${connector.id} joins mismatched letters: ${[...letters].join(", ")}`
  );

  const svgPath = buildConnectorPath(connector);
  assert.ok(svgPath.length > 0, `Connector ${connector.id} produced an empty SVG path`);
}

const graph = buildPuzzleGraph();
assert.equal(graph.cellsByKey.size, 113, "Graph must index all 113 cells");

for (const [componentId, memberKeys] of graph.membersByComponent.entries()) {
  const letters = new Set(
    memberKeys.map((memberKey) => graph.cellsByKey.get(memberKey).solutionLetter)
  );
  assert.equal(
    letters.size,
    1,
    `Connected component ${componentId} has mismatched letters: ${[...letters].join(", ")}`
  );
}

// Verify a multi-hop equivalence chain: (0,8) -> (1,3) -> (2,1) are all S
assert.equal(
  graph.componentByKey.get(cellKey(0, 8)),
  graph.componentByKey.get(cellKey(2, 1)),
  "Expected (0,8) and (2,1) to share a connected component"
);

console.log(
  `Verified ${PUZZLE_ROWS.length} rows, ${totalBoxes} boxes, ${CONNECTORS.length} connectors, and ${graph.membersByComponent.size} connected components. Duck message: ${duckMessage}`
);
