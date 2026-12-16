/**
 * Exact geometry, bird rows, orthogonal wire connectors, and Union-Find
 * equivalence graph for Puzzled Pint "Location: Rubber Ducks" (Taskmaster).
 */

export const BOARD_WIDTH = 621;
export const BOARD_HEIGHT = 1365;
export const CELL_WIDTH = 48;
export const CELL_HEIGHT = 45;
export const ROW_PITCH = 90;
export const TOP_MARGIN = 30;
export const CENTER_X = 306;

export const HIDDEN_MESSAGE = "LETSGETQUACKING";
export const HIDDEN_MESSAGE_FORMATTED = "LET'S GET QUACKING";
export const HIDDEN_MESSAGE_GROUPS = [4, 3, 8]; // LET'S / GET / QUACKING

export const PUZZLE_ROWS = [
  { rowIndex: 0, word: "ALBATROSS", duckIndex: 1, given: false },
  { rowIndex: 1, word: "ROOSTER", duckIndex: 5, given: false },
  { rowIndex: 2, word: "OSTRICH", duckIndex: 2, given: false },
  { rowIndex: 3, word: "SONGBIRD", duckIndex: 0, given: true },
  { rowIndex: 4, word: "FLAMINGO", duckIndex: 6, given: false },
  { rowIndex: 5, word: "NIGHTINGALE", duckIndex: 10, given: false },
  { rowIndex: 6, word: "STARLING", duckIndex: 1, given: false },
  { rowIndex: 7, word: "QUAIL", duckIndex: 0, given: false },
  { rowIndex: 8, word: "SEAGULL", duckIndex: 4, given: true },
  { rowIndex: 9, word: "EAGLE", duckIndex: 1, given: false },
  { rowIndex: 10, word: "PELICAN", duckIndex: 4, given: false },
  { rowIndex: 11, word: "PEACOCK", duckIndex: 6, given: false },
  { rowIndex: 12, word: "CHICKEN", duckIndex: 2, given: false },
  { rowIndex: 13, word: "CARDINAL", duckIndex: 5, given: false },
  { rowIndex: 14, word: "PARTRIDGE", duckIndex: 7, given: true },
].map((row) => {
  const xStart = CENTER_X - (row.word.length * CELL_WIDTH) / 2;
  const yTop = TOP_MARGIN + row.rowIndex * ROW_PITCH;
  return {
    ...row,
    xStart,
    yTop,
    yBot: yTop + CELL_HEIGHT,
  };
});

/**
 * All 41 orthogonal connectors linking cells that share the same letter.
 * Each connector lists cells attaching via their bottom edge (`upper`),
 * cells attaching via their top edge (`lower`), and the horizontal bus `laneY`.
 */
export const CONNECTORS = [
  // Above row 0
  { id: 1, upper: [], lower: [[0, 0], [0, 3]], laneY: 10 },
  { id: 2, upper: [], lower: [[0, 7], [0, 8]], laneY: 10 },
  // Gap 0 -> 1
  { id: 3, upper: [[0, 5]], lower: [[1, 0], [1, 6]], laneY: 90 },
  { id: 4, upper: [[0, 8]], lower: [[1, 3]], laneY: 105 },
  { id: 5, upper: [], lower: [[1, 1], [1, 2]], laneY: 105 },
  // Gap 1 -> 2
  { id: 6, upper: [[1, 3]], lower: [[2, 1]], laneY: 180 },
  { id: 7, upper: [[1, 4]], lower: [[2, 2]], laneY: 195 },
  // Gap 2 -> 3
  { id: 8, upper: [[2, 0]], lower: [[3, 1]], laneY: 270 },
  { id: 9, upper: [[2, 4]], lower: [[3, 5]], laneY: 270 },
  // Gap 3 -> 4
  { id: 10, upper: [[3, 1]], lower: [[4, 7]], laneY: 360 },
  { id: 11, upper: [[3, 3]], lower: [[4, 6]], laneY: 375 },
  // Gap 4 -> 5
  { id: 12, upper: [[4, 2]], lower: [[5, 8]], laneY: 450 },
  { id: 13, upper: [[4, 6]], lower: [[5, 2], [5, 7]], laneY: 465 },
  // Gap 5 -> 6
  { id: 14, upper: [[5, 4]], lower: [[6, 1]], laneY: 540 },
  { id: 15, upper: [[5, 9]], lower: [[6, 4]], laneY: 540 },
  { id: 16, upper: [[5, 7]], lower: [[6, 7]], laneY: 555 },
  // Gap 6 -> 7
  { id: 17, upper: [[6, 2]], lower: [[7, 2]], laneY: 630 },
  { id: 18, upper: [[6, 4]], lower: [[7, 4]], laneY: 630 },
  // Gap 7 -> 8
  { id: 19, upper: [[7, 1]], lower: [[8, 4]], laneY: 720 },
  { id: 20, upper: [[7, 4]], lower: [[8, 5], [8, 6]], laneY: 720 },
  { id: 21, upper: [[7, 2]], lower: [[8, 2]], laneY: 735 },
  // Gap 8 -> 9
  { id: 22, upper: [[8, 2]], lower: [[9, 1]], laneY: 810 },
  { id: 23, upper: [[8, 3]], lower: [[9, 2]], laneY: 810 },
  { id: 24, upper: [[8, 5], [8, 6]], lower: [[9, 3]], laneY: 825 },
  // Gap 9 -> 10
  { id: 25, upper: [[9, 0]], lower: [[10, 1]], laneY: 900 },
  { id: 26, upper: [[9, 1]], lower: [[10, 5]], laneY: 900 },
  { id: 27, upper: [[9, 3]], lower: [[10, 2]], laneY: 915 },
  // Gap 10 -> 11
  { id: 28, upper: [[10, 0]], lower: [[11, 0]], laneY: 990 },
  { id: 29, upper: [[10, 1]], lower: [[11, 1]], laneY: 990 },
  { id: 30, upper: [[10, 4]], lower: [[11, 3], [11, 5]], laneY: 1005 },
  // Gap 11 -> 12
  { id: 31, upper: [[11, 1]], lower: [[12, 5]], laneY: 1080 },
  { id: 32, upper: [[11, 6]], lower: [[12, 4]], laneY: 1095 },
  { id: 33, upper: [], lower: [[12, 0], [12, 3]], laneY: 1095 },
  // Gap 12 -> 13
  { id: 34, upper: [[12, 0]], lower: [[13, 0]], laneY: 1170 },
  { id: 35, upper: [[12, 2]], lower: [[13, 4]], laneY: 1170 },
  { id: 36, upper: [[12, 6]], lower: [[13, 5]], laneY: 1170 },
  // Gap 13 -> 14
  { id: 37, upper: [[13, 1]], lower: [[14, 1]], laneY: 1260 },
  { id: 38, upper: [[13, 2]], lower: [[14, 2]], laneY: 1260 },
  { id: 39, upper: [[13, 3]], lower: [[14, 6]], laneY: 1260 },
  { id: 40, upper: [[13, 4]], lower: [[14, 5]], laneY: 1275 },
  // Below row 14
  { id: 41, upper: [[14, 2], [14, 4]], lower: [], laneY: 1350 },
];

export function cellKey(rowIndex, colIndex) {
  return `${rowIndex},${colIndex}`;
}

export function getCellCenterX(rowIndex, colIndex) {
  const row = PUZZLE_ROWS[rowIndex];
  return row.xStart + colIndex * CELL_WIDTH + CELL_WIDTH / 2;
}

export function getCellGeometry(rowIndex, colIndex) {
  const row = PUZZLE_ROWS[rowIndex];
  const xLeft = row.xStart + colIndex * CELL_WIDTH;
  return {
    rowIndex,
    colIndex,
    key: cellKey(rowIndex, colIndex),
    xLeft,
    yTop: row.yTop,
    width: CELL_WIDTH,
    height: CELL_HEIGHT,
    centerX: xLeft + CELL_WIDTH / 2,
    isDuck: colIndex === row.duckIndex,
    isGiven: row.given && colIndex !== row.duckIndex,
    solutionLetter: row.word[colIndex],
  };
}

/**
 * Returns the SVG path string drawing all orthogonal segments for one connector.
 */
export function buildConnectorPath(connector) {
  const commands = [];
  const xCoords = [];

  for (const [rowIndex, colIndex] of connector.upper) {
    const centerX = getCellCenterX(rowIndex, colIndex);
    const yStart = PUZZLE_ROWS[rowIndex].yBot;
    commands.push(`M ${centerX} ${yStart} L ${centerX} ${connector.laneY}`);
    xCoords.push(centerX);
  }

  for (const [rowIndex, colIndex] of connector.lower) {
    const centerX = getCellCenterX(rowIndex, colIndex);
    const yEnd = PUZZLE_ROWS[rowIndex].yTop;
    commands.push(`M ${centerX} ${connector.laneY} L ${centerX} ${yEnd}`);
    xCoords.push(centerX);
  }

  if (xCoords.length > 0) {
    const minX = Math.min(...xCoords);
    const maxX = Math.max(...xCoords);
    if (minX !== maxX) {
      commands.push(`M ${minX} ${connector.laneY} L ${maxX} ${connector.laneY}`);
    }
  }

  return commands.join(" ");
}

/**
 * Builds Union-Find connected components across all cells and maps each
 * component ID to its member keys and connector IDs.
 */
export function buildPuzzleGraph() {
  const parent = new Map();
  const cellsByKey = new Map();

  for (const row of PUZZLE_ROWS) {
    for (let colIndex = 0; colIndex < row.word.length; colIndex += 1) {
      const cell = getCellGeometry(row.rowIndex, colIndex);
      parent.set(cell.key, cell.key);
      cellsByKey.set(cell.key, cell);
    }
  }

  function findRoot(key) {
    let cursor = key;
    while (parent.get(cursor) !== cursor) {
      cursor = parent.get(cursor);
    }
    let compressCursor = key;
    while (compressCursor !== cursor) {
      const nextCursor = parent.get(compressCursor);
      parent.set(compressCursor, cursor);
      compressCursor = nextCursor;
    }
    return cursor;
  }

  function unionKeys(firstKey, secondKey) {
    const firstRoot = findRoot(firstKey);
    const secondRoot = findRoot(secondKey);
    if (firstRoot !== secondRoot) {
      parent.set(secondRoot, firstRoot);
    }
  }

  for (const connector of CONNECTORS) {
    const memberKeys = [
      ...connector.upper.map(([rowIndex, colIndex]) => cellKey(rowIndex, colIndex)),
      ...connector.lower.map(([rowIndex, colIndex]) => cellKey(rowIndex, colIndex)),
    ];
    for (let memberIndex = 1; memberIndex < memberKeys.length; memberIndex += 1) {
      unionKeys(memberKeys[0], memberKeys[memberIndex]);
    }
  }

  const componentByKey = new Map();
  const membersByComponent = new Map();
  const connectorsByComponent = new Map();

  for (const key of cellsByKey.keys()) {
    const root = findRoot(key);
    componentByKey.set(key, root);
    if (!membersByComponent.has(root)) {
      membersByComponent.set(root, []);
    }
    membersByComponent.get(root).push(key);
  }

  for (const connector of CONNECTORS) {
    const firstCell = connector.upper[0] || connector.lower[0];
    if (!firstCell) {
      continue;
    }
    const root = findRoot(cellKey(firstCell[0], firstCell[1]));
    if (!connectorsByComponent.has(root)) {
      connectorsByComponent.set(root, []);
    }
    connectorsByComponent.get(root).push(connector.id);
  }

  return {
    cellsByKey,
    componentByKey,
    membersByComponent,
    connectorsByComponent,
  };
}
