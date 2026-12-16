/**
 * Renders the dual-layer orthogonal wire SVG and percentage-positioned cell
 * inputs for the Taskmaster Rubber Ducks puzzle board.
 */

import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  CONNECTORS,
  PUZZLE_ROWS,
  buildConnectorPath,
  cellKey,
  getCellGeometry,
} from "./puzzle-data.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgElement(tagName, attributes) {
  const element = document.createElementNS(SVG_NS, tagName);
  for (const [attrName, attrValue] of Object.entries(attributes)) {
    element.setAttribute(attrName, String(attrValue));
  }
  return element;
}

/**
 * Inline rubber duck silhouette matching the classic upright profile from the PDF.
 */
function createDuckIcon() {
  const svg = createSvgElement("svg", {
    viewBox: "0 0 48 45",
    class: "duck-icon",
    "aria-hidden": "true",
    focusable: "false",
  });

  // Body & head silhouette
  const body = createSvgElement("path", {
    d: [
      "M 27 8",
      "C 21.5 8 17.5 11.8 17.5 16.8",
      "C 17.5 19.3 18.7 21.4 20.5 22.8",
      "C 18.2 24.4 15.2 24.7 12.6 23.4",
      "C 10.6 22.4 8.7 20.3 7.7 18.2",
      "C 7.1 22.8 8.3 28.4 11.5 32.5",
      "C 14.9 36.8 20.4 38.6 26.8 38.6",
      "C 34.4 38.6 39.8 34.7 39.8 28.9",
      "C 39.8 24.8 36.8 22.4 33.4 21.8",
      "C 34.6 20.4 35.3 18.6 35.3 16.5",
      "C 35.3 11.5 31.7 8 27 8 Z",
    ].join(" "),
    class: "duck-body",
  });

  // Beak pointing right
  const beak = createSvgElement("path", {
    d: "M 34.8 14.5 C 37.8 14.1 40.8 14.6 41.7 16.1 C 40.5 17.6 37.7 18.1 34.8 17.7 Z",
    class: "duck-beak",
  });

  // Wing curve
  const wing = createSvgElement("path", {
    d: "M 17.5 27.2 C 21.5 25.4 28.2 26.1 30.8 29.2 C 28.5 32.5 21.6 33.4 17.2 31.1",
    class: "duck-wing",
  });

  // Eye dot
  const eye = createSvgElement("circle", {
    cx: "30.3",
    cy: "13.8",
    r: "1.45",
    class: "duck-eye",
  });

  svg.append(body, beak, wing, eye);
  return svg;
}

export class BoardView {
  constructor(mountElement, graph, callbacks) {
    this.mountElement = mountElement;
    this.graph = graph;
    this.callbacks = callbacks;
    this.basePathsByConnectorId = new Map();
    this.highlightPathsByConnectorId = new Map();
    this.cellWrappersByKey = new Map();
    this.inputsByKey = new Map();
    this.render();
  }

  render() {
    this.mountElement.innerHTML = "";
    this.mountElement.style.aspectRatio = `${BOARD_WIDTH} / ${BOARD_HEIGHT}`;

    const svg = createSvgElement("svg", {
      viewBox: `0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`,
      class: "wires-svg",
      "aria-hidden": "true",
    });

    const baseLayer = createSvgElement("g", { class: "wires-layer-base" });
    const highlightLayer = createSvgElement("g", { class: "wires-layer-highlight" });

    for (const connector of CONNECTORS) {
      const pathData = buildConnectorPath(connector);

      const basePath = createSvgElement("path", {
        d: pathData,
        class: "wire-path-base",
        "data-connector-id": connector.id,
      });
      baseLayer.appendChild(basePath);
      this.basePathsByConnectorId.set(connector.id, basePath);

      const highlightPath = createSvgElement("path", {
        d: pathData,
        class: "wire-path-highlight",
        "data-connector-id": connector.id,
      });
      highlightLayer.appendChild(highlightPath);
      this.highlightPathsByConnectorId.set(connector.id, highlightPath);
    }

    svg.append(baseLayer, highlightLayer);
    this.mountElement.appendChild(svg);

    const cellsLayer = document.createElement("div");
    cellsLayer.className = "cells-layer";
    cellsLayer.setAttribute("role", "grid");
    cellsLayer.setAttribute("aria-label", "Taskmaster Rubber Ducks letter grid");

    for (const row of PUZZLE_ROWS) {
      const rowElement = document.createElement("div");
      rowElement.className = "puzzle-row";
      rowElement.setAttribute("role", "row");
      rowElement.setAttribute("aria-label", `Bird ${row.rowIndex + 1}, ${row.word.length} letters`);

      for (let colIndex = 0; colIndex < row.word.length; colIndex += 1) {
        const cell = getCellGeometry(row.rowIndex, colIndex);
        const wrapper = document.createElement("div");
        wrapper.className = "cell-box";
        if (cell.isDuck) {
          wrapper.classList.add("is-duck");
        }
        if (cell.isGiven) {
          wrapper.classList.add("is-given");
        }
        if (colIndex === 0) {
          wrapper.classList.add("is-row-start");
        }
        if (colIndex === row.word.length - 1) {
          wrapper.classList.add("is-row-end");
        }

        wrapper.style.left = `${(cell.xLeft / BOARD_WIDTH) * 100}%`;
        wrapper.style.top = `${(cell.yTop / BOARD_HEIGHT) * 100}%`;
        wrapper.style.width = `${(cell.width / BOARD_WIDTH) * 100}%`;
        wrapper.style.height = `${(cell.height / BOARD_HEIGHT) * 100}%`;
        wrapper.dataset.cellKey = cell.key;

        if (cell.isDuck) {
          wrapper.appendChild(createDuckIcon());
        }

        const input = document.createElement("input");
        input.type = "text";
        input.maxLength = 2;
        input.autocomplete = "off";
        input.autocapitalize = "characters";
        input.spellcheck = false;
        input.className = "cell-input";
        input.dataset.rowIndex = String(row.rowIndex);
        input.dataset.colIndex = String(colIndex);
        input.dataset.cellKey = cell.key;
        input.setAttribute("inputmode", "text");
        input.setAttribute(
          "aria-label",
          `Row ${row.rowIndex + 1} letter ${colIndex + 1}${cell.isDuck ? " (rubber duck)" : ""}${cell.isGiven ? ", given letter" : ""}`
        );

        if (cell.isGiven) {
          input.value = cell.solutionLetter;
          input.readOnly = true;
          input.setAttribute("aria-readonly", "true");
        }

        wrapper.addEventListener("mouseenter", () => {
          this.callbacks.onHighlightKey(cell.key);
        });
        wrapper.addEventListener("mouseleave", () => {
          this.callbacks.onHighlightKey(null);
        });
        input.addEventListener("focus", () => {
          this.callbacks.onFocusKey(cell.key);
          if (!input.readOnly) {
            input.select();
          }
        });
        input.addEventListener("blur", () => {
          this.callbacks.onBlurKey(cell.key);
        });
        input.addEventListener("input", (event) => {
          this.callbacks.onInput(cell.key, event.target.value, event);
        });
        input.addEventListener("keydown", (event) => {
          this.callbacks.onKeyDown(cell.rowIndex, cell.colIndex, event);
        });

        wrapper.appendChild(input);
        rowElement.appendChild(wrapper);

        this.cellWrappersByKey.set(cell.key, wrapper);
        this.inputsByKey.set(cell.key, input);
      }

      cellsLayer.appendChild(rowElement);
    }

    this.mountElement.appendChild(cellsLayer);
  }

  /**
   * Updates all input values and visual state classes from current app state.
   */
  syncState(state) {
    for (const [key, cell] of this.graph.cellsByKey.entries()) {
      const wrapper = this.cellWrappersByKey.get(key);
      const input = this.inputsByKey.get(key);
      const value = cell.isGiven ? cell.solutionLetter : (state.entries[key] || "");

      if (input.value !== value) {
        input.value = value;
      }

      wrapper.classList.toggle("has-value", value.length > 0);
      wrapper.classList.toggle("is-revealed", Boolean(state.revealed && !cell.isGiven));
      wrapper.classList.toggle("is-wrong", state.wrongKeys.has(key));
      wrapper.classList.toggle("is-conflict", state.conflictKeys.has(key));
      wrapper.classList.toggle("is-solved-cell", Boolean(state.solved && !state.revealed));

      if (!cell.isGiven) {
        input.readOnly = Boolean(state.revealed);
      }
    }
  }

  /**
   * Highlights every wire and box belonging to the active cell's connected component.
   */
  setActiveHighlight(activeKey) {
    for (const pathElement of this.highlightPathsByConnectorId.values()) {
      pathElement.classList.remove("is-active");
    }
    for (const wrapper of this.cellWrappersByKey.values()) {
      wrapper.classList.remove("is-linked", "is-active-cell");
    }

    if (!activeKey) {
      return;
    }

    const componentId = this.graph.componentByKey.get(activeKey);
    if (!componentId) {
      return;
    }

    const connectorIds = this.graph.connectorsByComponent.get(componentId) || [];
    for (const connectorId of connectorIds) {
      const highlightPath = this.highlightPathsByConnectorId.get(connectorId);
      if (highlightPath) {
        highlightPath.classList.add("is-active");
      }
    }

    const memberKeys = this.graph.membersByComponent.get(componentId) || [];
    for (const memberKey of memberKeys) {
      const wrapper = this.cellWrappersByKey.get(memberKey);
      if (wrapper) {
        wrapper.classList.add("is-linked");
      }
    }

    const activeWrapper = this.cellWrappersByKey.get(activeKey);
    if (activeWrapper) {
      activeWrapper.classList.add("is-active-cell");
    }
  }

  focusCell(rowIndex, colIndex) {
    const key = cellKey(rowIndex, colIndex);
    const input = this.inputsByKey.get(key);
    if (input) {
      input.focus();
      input.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }
}
