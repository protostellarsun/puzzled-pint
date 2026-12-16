/**
 * Application state, persistence, stopwatch, keyboard navigation, progress
 * checks, solve detection, and confirmation modal controllers.
 */

import {
  HIDDEN_MESSAGE,
  HIDDEN_MESSAGE_FORMATTED,
  PUZZLE_ROWS,
  buildPuzzleGraph,
  cellKey,
  getCellCenterX,
} from "./puzzle-data.js";
import { BoardView } from "./board-view.js";

const STORAGE_KEY = "taskmaster-rubber-ducks-state-v1";
const THEME_STORAGE_KEY = "puzzled-pint-theme";

const graph = buildPuzzleGraph();

const state = {
  entries: {},
  autoSync: true,
  revealed: false,
  solved: false,
  elapsedSeconds: 0,
  timerPaused: false,
  wrongKeys: new Set(),
  conflictKeys: new Set(),
  hoveredKey: null,
  focusedKey: null,
};

const elements = {
  boardMount: document.getElementById("puzzle-board"),
  themeToggleBtn: document.getElementById("theme-toggle-btn"),
  timerDisplay: document.getElementById("timer-display"),
  timerToggleBtn: document.getElementById("timer-toggle-btn"),
  hiddenMessageTrack: document.getElementById("hidden-message-track"),
  autoSyncCheckbox: document.getElementById("auto-sync-checkbox"),
  fillGivensBtn: document.getElementById("fill-givens-btn"),
  checkProgressBtn: document.getElementById("check-progress-btn"),
  resetBtn: document.getElementById("reset-btn"),
  revealTriggerBtn: document.getElementById("reveal-trigger-btn"),
  statusBanner: document.getElementById("status-banner"),
  revealModal: document.getElementById("reveal-modal"),
  revealCancelBtn: document.getElementById("reveal-cancel-btn"),
  revealConfirmBtn: document.getElementById("reveal-confirm-btn"),
  resetModal: document.getElementById("reset-modal"),
  resetCancelBtn: document.getElementById("reset-cancel-btn"),
  resetConfirmBtn: document.getElementById("reset-confirm-btn"),
};

let activeModal = null;
let lastFocusedBeforeModal = null;
let timerIntervalId = null;

function formatElapsed(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getEffectiveLetter(key) {
  const cell = graph.cellsByKey.get(key);
  if (!cell) {
    return "";
  }
  if (cell.isGiven) {
    return cell.solutionLetter;
  }
  return state.entries[key] || "";
}

function computeConflicts() {
  const conflicts = new Set();
  for (const memberKeys of graph.membersByComponent.values()) {
    if (memberKeys.length < 2) {
      continue;
    }
    const distinctLetters = new Set();
    for (const memberKey of memberKeys) {
      const letter = getEffectiveLetter(memberKey);
      if (letter) {
        distinctLetters.add(letter);
      }
    }
    if (distinctLetters.size > 1) {
      for (const memberKey of memberKeys) {
        if (getEffectiveLetter(memberKey)) {
          conflicts.add(memberKey);
        }
      }
    }
  }
  state.conflictKeys = conflicts;
}

function saveState() {
  try {
    const payload = {
      entries: state.entries,
      autoSync: state.autoSync,
      revealed: state.revealed,
      solved: state.solved,
      elapsedSeconds: state.elapsedSeconds,
      timerPaused: state.timerPaused,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-browsing errors.
  }
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return;
    }
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      if (parsed.entries && typeof parsed.entries === "object") {
        const sanitizedEntries = {};
        for (const [entryKey, entryValue] of Object.entries(parsed.entries)) {
          const cell = graph.cellsByKey.get(entryKey);
          if (
            cell &&
            !cell.isGiven &&
            typeof entryValue === "string" &&
            /^[A-Z]$/.test(entryValue)
          ) {
            sanitizedEntries[entryKey] = entryValue;
          }
        }
        state.entries = sanitizedEntries;
      }
      if (typeof parsed.autoSync === "boolean") {
        state.autoSync = parsed.autoSync;
      }
      if (typeof parsed.revealed === "boolean") {
        state.revealed = parsed.revealed;
      }
      if (typeof parsed.solved === "boolean") {
        state.solved = parsed.solved;
      }
      if (typeof parsed.elapsedSeconds === "number" && parsed.elapsedSeconds >= 0) {
        state.elapsedSeconds = Math.floor(parsed.elapsedSeconds);
      }
      if (typeof parsed.timerPaused === "boolean") {
        state.timerPaused = parsed.timerPaused;
      }
    }
  } catch {
    // Ignore malformed saved state.
  }
}

function showStatusBanner(tone, title, detail) {
  elements.statusBanner.hidden = false;
  elements.statusBanner.className = `status-banner tone-${tone}`;
  elements.statusBanner.innerHTML = "";

  const heading = document.createElement("strong");
  heading.className = "status-banner-title";
  heading.textContent = title;

  const body = document.createElement("span");
  body.className = "status-banner-detail";
  body.textContent = detail;

  elements.statusBanner.append(heading, body);
}

function hideStatusBanner() {
  elements.statusBanner.hidden = true;
  elements.statusBanner.textContent = "";
}

function buildHiddenMessageStrip() {
  elements.hiddenMessageTrack.innerHTML = "";
  const showWordBreaks = state.solved || state.revealed;
  const wordBreaks = new Set([3, 6]); // Split after index 3 (LET'S) and 6 (GET)

  for (const row of PUZZLE_ROWS) {
    const duckKey = cellKey(row.rowIndex, row.duckIndex);
    const letter = getEffectiveLetter(duckKey);

    const slot = document.createElement("button");
    slot.type = "button";
    slot.className = "duck-slot";
    if (letter) {
      slot.classList.add("is-filled");
    }
    if (state.revealed) {
      slot.classList.add("is-revealed");
    } else if (state.solved) {
      slot.classList.add("is-solved");
    }
    slot.textContent = letter || "?";
    slot.title = `Jump to bird ${row.rowIndex + 1} rubber duck`;
    slot.setAttribute(
      "aria-label",
      `Hidden letter ${row.rowIndex + 1}: ${letter || "empty"}. Click to focus duck box.`
    );
    slot.addEventListener("click", () => {
      boardView.focusCell(row.rowIndex, row.duckIndex);
    });
    elements.hiddenMessageTrack.appendChild(slot);

    if (showWordBreaks && wordBreaks.has(row.rowIndex)) {
      const spacer = document.createElement("span");
      spacer.className = "duck-slot-spacer";
      spacer.setAttribute("aria-hidden", "true");
      elements.hiddenMessageTrack.appendChild(spacer);
    }
  }
}

function updateTimerUi() {
  elements.timerDisplay.textContent = formatElapsed(state.elapsedSeconds);
  const stopped = state.solved || state.revealed;
  elements.timerToggleBtn.disabled = stopped;
  if (stopped) {
    elements.timerToggleBtn.textContent = "Stopped";
  } else {
    elements.timerToggleBtn.textContent = state.timerPaused ? "Resume" : "Pause";
  }
}

function checkSolvedState() {
  if (state.revealed) {
    return;
  }
  let duckMessage = "";
  for (const row of PUZZLE_ROWS) {
    const letter = getEffectiveLetter(cellKey(row.rowIndex, row.duckIndex));
    if (!letter) {
      state.solved = false;
      return;
    }
    duckMessage += letter;
  }

  if (duckMessage === HIDDEN_MESSAGE) {
    state.solved = true;
    showStatusBanner(
      "solved",
      "TASK COMPLETE — 5 POINTS!",
      `Hidden message: ${HIDDEN_MESSAGE_FORMATTED} · Finished in ${formatElapsed(state.elapsedSeconds)}.`
    );
  } else {
    state.solved = false;
  }
}

function refreshUi() {
  const wasSolved = state.solved;
  computeConflicts();
  checkSolvedState();
  boardView.syncState(state);
  boardView.setActiveHighlight(state.hoveredKey || state.focusedKey);
  buildHiddenMessageStrip();
  updateTimerUi();
  elements.autoSyncCheckbox.checked = state.autoSync;
  elements.fillGivensBtn.disabled = state.revealed;
  elements.checkProgressBtn.disabled = state.revealed;
  elements.revealTriggerBtn.disabled = state.revealed;

  if (wasSolved && !state.solved && !state.revealed) {
    hideStatusBanner();
  }

  if (state.revealed) {
    showStatusBanner(
      "revealed",
      `ANSWER REVEALED: ${HIDDEN_MESSAGE_FORMATTED}`,
      "All 15 feathered friends and duck letters are now filled in."
    );
  }

  saveState();
}

function setCellValue(key, rawValue) {
  if (state.revealed) {
    return;
  }
  const cell = graph.cellsByKey.get(key);
  if (!cell || cell.isGiven) {
    return;
  }

  const cleaned = (rawValue || "").toUpperCase().replace(/[^A-Z]/g, "");
  const nextLetter = cleaned.slice(-1);

  if (state.autoSync) {
    const componentId = graph.componentByKey.get(key);
    const memberKeys = graph.membersByComponent.get(componentId) || [key];
    for (const memberKey of memberKeys) {
      const memberCell = graph.cellsByKey.get(memberKey);
      if (memberCell && !memberCell.isGiven) {
        if (nextLetter) {
          state.entries[memberKey] = nextLetter;
        } else {
          delete state.entries[memberKey];
        }
        state.wrongKeys.delete(memberKey);
      }
    }
  } else {
    if (nextLetter) {
      state.entries[key] = nextLetter;
    } else {
      delete state.entries[key];
    }
    state.wrongKeys.delete(key);
  }

  if (!state.solved) {
    hideStatusBanner();
  }
  state.solved = false;
  refreshUi();
}

function findClosestColByCenterX(currentRowIndex, currentColIndex, targetRowIndex) {
  const currentCenterX = getCellCenterX(currentRowIndex, currentColIndex);
  const targetRow = PUZZLE_ROWS[targetRowIndex];
  let bestColIndex = 0;
  let bestDistance = Infinity;

  for (let colIndex = 0; colIndex < targetRow.word.length; colIndex += 1) {
    const distance = Math.abs(getCellCenterX(targetRowIndex, colIndex) - currentCenterX);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestColIndex = colIndex;
    }
  }
  return bestColIndex;
}

function findNextEditableInRow(rowIndex, startColIndex, step) {
  const row = PUZZLE_ROWS[rowIndex];
  for (
    let colIndex = startColIndex + step;
    colIndex >= 0 && colIndex < row.word.length;
    colIndex += step
  ) {
    const cell = graph.cellsByKey.get(cellKey(rowIndex, colIndex));
    if (cell && !cell.isGiven) {
      return { rowIndex, colIndex };
    }
  }
  return null;
}

function findNextRowTarget(currentRowIndex) {
  for (let offset = 1; offset <= PUZZLE_ROWS.length; offset += 1) {
    const candidateRowIndex = (currentRowIndex + offset) % PUZZLE_ROWS.length;
    const row = PUZZLE_ROWS[candidateRowIndex];
    if (row.given) {
      return { rowIndex: candidateRowIndex, colIndex: row.duckIndex };
    }
    for (let colIndex = 0; colIndex < row.word.length; colIndex += 1) {
      const key = cellKey(candidateRowIndex, colIndex);
      if (!state.entries[key]) {
        return { rowIndex: candidateRowIndex, colIndex };
      }
    }
    return { rowIndex: candidateRowIndex, colIndex: 0 };
  }
  return null;
}

function handleCellInput(key, rawValue) {
  const cell = graph.cellsByKey.get(key);
  if (!cell || cell.isGiven || state.revealed) {
    return;
  }
  const cleaned = (rawValue || "").toUpperCase().replace(/[^A-Z]/g, "");
  setCellValue(key, cleaned);

  if (cleaned.length > 0) {
    const nextInRow = findNextEditableInRow(cell.rowIndex, cell.colIndex, 1);
    if (nextInRow) {
      boardView.focusCell(nextInRow.rowIndex, nextInRow.colIndex);
    }
  }
}

function handleCellKeyDown(rowIndex, colIndex, event) {
  const key = cellKey(rowIndex, colIndex);
  const cell = graph.cellsByKey.get(key);
  if (!cell) {
    return;
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    const row = PUZZLE_ROWS[rowIndex];
    if (colIndex + 1 < row.word.length) {
      boardView.focusCell(rowIndex, colIndex + 1);
    }
    return;
  }

  if (event.key === "ArrowLeft") {
    event.preventDefault();
    if (colIndex - 1 >= 0) {
      boardView.focusCell(rowIndex, colIndex - 1);
    }
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (rowIndex + 1 < PUZZLE_ROWS.length) {
      const targetCol = findClosestColByCenterX(rowIndex, colIndex, rowIndex + 1);
      boardView.focusCell(rowIndex + 1, targetCol);
    }
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    if (rowIndex - 1 >= 0) {
      const targetCol = findClosestColByCenterX(rowIndex, colIndex, rowIndex - 1);
      boardView.focusCell(rowIndex - 1, targetCol);
    }
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    const nextRow = findNextRowTarget(rowIndex);
    if (nextRow) {
      boardView.focusCell(nextRow.rowIndex, nextRow.colIndex);
    }
    return;
  }

  if (event.key === "Backspace" && !cell.isGiven && !state.revealed) {
    event.preventDefault();
    if (state.entries[key]) {
      setCellValue(key, "");
    } else {
      const prevInRow = findNextEditableInRow(rowIndex, colIndex, -1);
      if (prevInRow) {
        boardView.focusCell(prevInRow.rowIndex, prevInRow.colIndex);
      }
    }
  }
}

function copyGivensAlongLines() {
  if (state.revealed) {
    return;
  }
  let filledCount = 0;

  for (const memberKeys of graph.membersByComponent.values()) {
    let givenLetter = null;
    for (const memberKey of memberKeys) {
      const memberCell = graph.cellsByKey.get(memberKey);
      if (memberCell && memberCell.isGiven) {
        givenLetter = memberCell.solutionLetter;
        break;
      }
    }
    if (!givenLetter) {
      continue;
    }
    for (const memberKey of memberKeys) {
      const memberCell = graph.cellsByKey.get(memberKey);
      if (memberCell && !memberCell.isGiven && !state.entries[memberKey]) {
        state.entries[memberKey] = givenLetter;
        state.wrongKeys.delete(memberKey);
        filledCount += 1;
      }
    }
  }

  if (filledCount > 0) {
    showStatusBanner(
      "info",
      `Copied ${filledCount} linked letter${filledCount === 1 ? "" : "s"}`,
      "All blank boxes wired directly to SONGBIRD, SEAGULL, and PARTRIDGE have been filled."
    );
  } else {
    showStatusBanner(
      "info",
      "Nothing new to copy",
      "Every blank box connected to the pre-filled birds already has a letter."
    );
  }
  refreshUi();
}

function checkProgress() {
  if (state.revealed) {
    return;
  }
  const wrong = new Set();
  let editableTotal = 0;
  let filledCount = 0;
  let correctCount = 0;

  for (const [key, cell] of graph.cellsByKey.entries()) {
    if (cell.isGiven) {
      continue;
    }
    editableTotal += 1;
    const entered = state.entries[key];
    if (!entered) {
      continue;
    }
    filledCount += 1;
    if (entered === cell.solutionLetter) {
      correctCount += 1;
    } else {
      wrong.add(key);
    }
  }

  state.wrongKeys = wrong;

  if (filledCount === 0) {
    showStatusBanner(
      "info",
      "No letters entered yet",
      "Type letters into the boxes or copy linked givens to start solving."
    );
  } else if (wrong.size === 0) {
    const remainingCount = editableTotal - filledCount;
    showStatusBanner(
      "success",
      `All ${correctCount} filled letter${correctCount === 1 ? "" : "s"} look right!`,
      `${remainingCount} editable box${remainingCount === 1 ? "" : "es"} remaining.`
    );
  } else {
    showStatusBanner(
      "warning",
      `${correctCount} right · ${wrong.size} need${wrong.size === 1 ? "s" : ""} another look`,
      "Highlighted boxes in amber/red do not match the bird or message yet."
    );
  }

  refreshUi();
}

function resetPuzzleConfirmed() {
  state.entries = {};
  state.revealed = false;
  state.solved = false;
  state.elapsedSeconds = 0;
  state.timerPaused = false;
  state.wrongKeys = new Set();
  state.conflictKeys = new Set();
  closeActiveModal();
  hideStatusBanner();
  refreshUi();
}

function revealAnswerConfirmed() {
  state.revealed = true;
  state.solved = false;
  state.wrongKeys = new Set();
  for (const [key, cell] of graph.cellsByKey.entries()) {
    if (!cell.isGiven) {
      state.entries[key] = cell.solutionLetter;
    }
  }
  closeActiveModal();
  refreshUi();
}

function getModalConfig(modalName) {
  if (modalName === "reveal") {
    return {
      backdrop: elements.revealModal,
      cancelBtn: elements.revealCancelBtn,
      confirmBtn: elements.revealConfirmBtn,
    };
  }
  if (modalName === "reset") {
    return {
      backdrop: elements.resetModal,
      cancelBtn: elements.resetCancelBtn,
      confirmBtn: elements.resetConfirmBtn,
    };
  }
  return null;
}

function openModal(modalName) {
  if (modalName === "reveal" && state.revealed) {
    return;
  }
  if (activeModal) {
    closeActiveModal();
  }
  const config = getModalConfig(modalName);
  if (!config) {
    return;
  }
  lastFocusedBeforeModal = document.activeElement;
  activeModal = modalName;
  config.backdrop.hidden = false;
  // Default focus on the safe cancel button so accidental Enter/Space never triggers destructive actions.
  config.cancelBtn.focus();
}

function closeActiveModal() {
  if (!activeModal) {
    return;
  }
  const config = getModalConfig(activeModal);
  activeModal = null;
  if (config) {
    config.backdrop.hidden = true;
  }
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === "function") {
    lastFocusedBeforeModal.focus();
  }
  lastFocusedBeforeModal = null;
}

function getCurrentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function syncThemeToggleUi() {
  if (!elements.themeToggleBtn) {
    return;
  }
  const isDark = getCurrentTheme() === "dark";
  elements.themeToggleBtn.classList.toggle("is-dark", isDark);
  elements.themeToggleBtn.setAttribute("aria-checked", String(isDark));
  elements.themeToggleBtn.title = isDark ? "Switch to light mode" : "Switch to dark mode";
}

function applyTheme(theme, persistChoice) {
  document.documentElement.dataset.theme = theme;
  if (persistChoice) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota or private-browsing errors.
    }
  }
  syncThemeToggleUi();
}

function readSharedTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch {
    // Ignore storage restriction errors.
  }
  const prefersDark =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  return prefersDark ? "dark" : "light";
}

function syncThemeFromStorage() {
  applyTheme(readSharedTheme(), false);
}

function initTheme() {
  syncThemeFromStorage();

  if (elements.themeToggleBtn) {
    elements.themeToggleBtn.addEventListener("click", () => {
      const nextTheme = getCurrentTheme() === "dark" ? "light" : "dark";
      applyTheme(nextTheme, true);
    });
  }

  window.addEventListener("pageshow", syncThemeFromStorage);
  window.addEventListener("storage", (event) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) {
      syncThemeFromStorage();
    }
  });

  if (window.matchMedia) {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaQuery.addEventListener("change", (event) => {
      let savedTheme = null;
      try {
        savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      } catch {
        savedTheme = null;
      }
      if (savedTheme !== "dark" && savedTheme !== "light") {
        applyTheme(event.matches ? "dark" : "light", false);
      }
    });
  }
}

initTheme();
loadState();

const boardView = new BoardView(elements.boardMount, graph, {
  onHighlightKey: (key) => {
    state.hoveredKey = key;
    boardView.setActiveHighlight(state.hoveredKey || state.focusedKey);
  },
  onFocusKey: (key) => {
    state.focusedKey = key;
    boardView.setActiveHighlight(state.hoveredKey || state.focusedKey);
  },
  onBlurKey: () => {
    state.focusedKey = null;
    boardView.setActiveHighlight(state.hoveredKey || state.focusedKey);
  },
  onInput: (key, value) => handleCellInput(key, value),
  onKeyDown: (rowIndex, colIndex, event) => handleCellKeyDown(rowIndex, colIndex, event),
});

elements.autoSyncCheckbox.addEventListener("change", (event) => {
  state.autoSync = Boolean(event.target.checked);
  refreshUi();
});

elements.timerToggleBtn.addEventListener("click", () => {
  if (state.solved || state.revealed) {
    return;
  }
  state.timerPaused = !state.timerPaused;
  updateTimerUi();
  saveState();
});

elements.fillGivensBtn.addEventListener("click", copyGivensAlongLines);
elements.checkProgressBtn.addEventListener("click", checkProgress);
elements.resetBtn.addEventListener("click", () => openModal("reset"));
elements.revealTriggerBtn.addEventListener("click", () => openModal("reveal"));
elements.revealCancelBtn.addEventListener("click", closeActiveModal);
elements.revealConfirmBtn.addEventListener("click", revealAnswerConfirmed);
elements.resetCancelBtn.addEventListener("click", closeActiveModal);
elements.resetConfirmBtn.addEventListener("click", resetPuzzleConfirmed);

elements.revealModal.addEventListener("click", (event) => {
  if (event.target === elements.revealModal) {
    closeActiveModal();
  }
});

elements.resetModal.addEventListener("click", (event) => {
  if (event.target === elements.resetModal) {
    closeActiveModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (!activeModal) {
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    closeActiveModal();
    return;
  }
  if (event.key === "Tab") {
    const config = getModalConfig(activeModal);
    if (!config) {
      return;
    }
    const focusable = [config.cancelBtn, config.confirmBtn];
    const currentIndex = focusable.indexOf(document.activeElement);
    event.preventDefault();
    if (event.shiftKey) {
      const prevIndex = currentIndex <= 0 ? focusable.length - 1 : currentIndex - 1;
      focusable[prevIndex].focus();
    } else {
      const nextIndex = currentIndex === focusable.length - 1 ? 0 : currentIndex + 1;
      focusable[nextIndex].focus();
    }
  }
});

timerIntervalId = window.setInterval(() => {
  if (state.timerPaused || state.solved || state.revealed || document.hidden) {
    return;
  }
  state.elapsedSeconds += 1;
  elements.timerDisplay.textContent = formatElapsed(state.elapsedSeconds);
  if (state.elapsedSeconds % 5 === 0) {
    saveState();
  }
}, 1000);

window.addEventListener("beforeunload", () => {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
  }
  saveState();
});

refreshUi();
