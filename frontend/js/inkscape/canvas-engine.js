/**
 * HuyRoom Inkscape §4.12 SVG Vector Canvas Engine
 * Pure SVG engine outputting 100% standard Inkscape-compatible .svg files.
 * Implements:
 *  - Select (1st click: move/scale handles; 2nd click on selected: rotate handles)
 *  - Rectangle (with Shift/Ctrl square & rx rounded corners)
 *  - Ellipse / Circle (with Shift/Ctrl perfect circle)
 *  - Star / Polygon (mode: star|polygon, corners default 5, spokeRatio default 0.4)
 *  - Fill (Click) & Stroke (Shift+Click)
 *  - Duplicate (Ctrl+D), Delete, Undo/Redo, Z-Order (Raise/Lower)
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const PAGE_W = 800;
const PAGE_H = 520;

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function buildStarPolygonPoints(cx, cy, outerR, corners, spokeRatio, isStar) {
  const n = Math.max(3, Math.min(32, Math.round(corners)));
  const ratio = Math.max(0.05, Math.min(0.99, Number(spokeRatio) || 0.4));
  const innerR = outerR * ratio;
  const pts = [];
  const startAngle = -Math.PI / 2; // Top point straight up (Vietnam flag star)

  if (isStar) {
    const total = n * 2;
    for (let i = 0; i < total; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = startAngle + (i * Math.PI) / n;
      const x = cx + r * Math.cos(angle);
      const y = cy + r * Math.sin(angle);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
  } else {
    for (let i = 0; i < n; i++) {
      const angle = startAngle + (i * 2 * Math.PI) / n;
      const x = cx + outerR * Math.cos(angle);
      const y = cy + outerR * Math.sin(angle);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }
  return pts.join(" ");
}

function getTransformData(el) {
  const tx = parseFloat(el.dataset.tx || "0") || 0;
  const ty = parseFloat(el.dataset.ty || "0") || 0;
  const rot = parseFloat(el.dataset.rot || "0") || 0;
  return { tx, ty, rot };
}

function applyTransformData(el, { tx = 0, ty = 0, rot = 0 }) {
  el.dataset.tx = String(Number(tx.toFixed(2)));
  el.dataset.ty = String(Number(ty.toFixed(2)));
  el.dataset.rot = String(Number(rot.toFixed(1)));

  const baseBox = getBaseShapeBounds(el);
  const cx = baseBox.x + baseBox.w / 2;
  const cy = baseBox.y + baseBox.h / 2;

  const parts = [];
  if (Math.abs(tx) > 0.01 || Math.abs(ty) > 0.01) {
    parts.push(`translate(${tx.toFixed(2)}, ${ty.toFixed(2)})`);
  }
  if (Math.abs(rot) > 0.05) {
    parts.push(`rotate(${rot.toFixed(1)}, ${cx.toFixed(2)}, ${cy.toFixed(2)})`);
  }
  if (parts.length > 0) {
    el.setAttribute("transform", parts.join(" "));
  } else {
    el.removeAttribute("transform");
  }
}

function getBaseShapeBounds(el) {
  const tag = el.tagName.toLowerCase();
  if (tag === "rect") {
    return {
      x: parseFloat(el.getAttribute("x") || "0"),
      y: parseFloat(el.getAttribute("y") || "0"),
      w: parseFloat(el.getAttribute("width") || "0"),
      h: parseFloat(el.getAttribute("height") || "0"),
    };
  }
  if (tag === "ellipse") {
    const cx = parseFloat(el.getAttribute("cx") || "0");
    const cy = parseFloat(el.getAttribute("cy") || "0");
    const rx = parseFloat(el.getAttribute("rx") || "0");
    const ry = parseFloat(el.getAttribute("ry") || "0");
    return { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 };
  }
  if (tag === "circle") {
    const cx = parseFloat(el.getAttribute("cx") || "0");
    const cy = parseFloat(el.getAttribute("cy") || "0");
    const r = parseFloat(el.getAttribute("r") || "0");
    return { x: cx - r, y: cy - r, w: r * 2, h: r * 2 };
  }
  if (tag === "polygon") {
    const raw = (el.getAttribute("points") || "").trim();
    if (!raw) return { x: 0, y: 0, w: 0, h: 0 };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pair of raw.split(/\s+/)) {
      const [px, py] = pair.split(",").map(Number);
      if (Number.isFinite(px) && Number.isFinite(py)) {
        if (px < minX) minX = px;
        if (py < minY) minY = py;
        if (px > maxX) maxX = px;
        if (py > maxY) maxY = py;
      }
    }
    if (!Number.isFinite(minX)) return { x: 0, y: 0, w: 0, h: 0 };
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }
  try {
    const b = el.getBBox();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  } catch {
    return { x: 0, y: 0, w: 0, h: 0 };
  }
}

export class InkscapeCanvasEngine {
  constructor({
    container,
    onChange,
    onSelectionChange,
    onCursorMove,
    onContextMenu,
    readOnly = false,
  }) {
    this.container = container;
    this.onChange = onChange || (() => {});
    this.onSelectionChange = onSelectionChange || (() => {});
    this.onCursorMove = onCursorMove || (() => {});
    this.onContextMenu = onContextMenu || (() => {});
    this.readOnly = readOnly;

    this.activeTool = "select";
    this.selectMode = "scale"; // "scale" (1st click) | "rotate" (2nd click)
    this.selectedEl = null;

    this.defaultFill = "#5B6CFF";
    this.defaultStroke = "#232946";
    this.defaultStrokeWidth = 2;

    this.starSettings = {
      isStar: true,
      corners: 5,
      spokeRatio: 0.4,
    };
    this.rectRx = 0;

    this.zoom = 1;
    this.history = [];
    this.historyIndex = -1;
    this.maxHistory = 60;
    this.isApplyingRemote = false;
    this.changeDebounceTimer = null;

    this.dragState = null;

    this._buildDOM();
    this._bindEvents();
    this._pushHistory();
  }

  _buildDOM() {
    this.container.innerHTML = "";
    this.wrapper = document.createElement("div");
    this.wrapper.className = "hr-ink-viewport";

    this.svg = createSvgEl("svg", {
      viewBox: `0 0 ${PAGE_W} ${PAGE_H}`,
      width: PAGE_W,
      height: PAGE_H,
      class: "hr-ink-svg",
    });

    // White Inkscape Artboard Page with subtle border
    this.pageBg = createSvgEl("rect", {
      x: 0,
      y: 0,
      width: PAGE_W,
      height: PAGE_H,
      fill: "#FFFFFF",
      "data-role": "page-bg",
    });

    this.artLayer = createSvgEl("g", { id: "layer1", "data-role": "art-layer" });
    this.overlayLayer = createSvgEl("g", { "data-role": "overlay-layer" });

    this.svg.append(this.pageBg, this.artLayer, this.overlayLayer);
    this.wrapper.appendChild(this.svg);
    this.container.appendChild(this.wrapper);
    this.setZoom(1);
  }

  setZoom(scale) {
    this.zoom = Math.max(0.5, Math.min(2.0, Number(scale) || 1));
    this.svg.style.width = `${Math.round(PAGE_W * this.zoom)}px`;
    this.svg.style.height = `${Math.round(PAGE_H * this.zoom)}px`;
  }

  setTool(toolId) {
    this.activeTool = toolId;
    this.selectMode = "scale";
    this.svg.style.cursor = toolId === "select" ? "default" : "crosshair";
    this._renderOverlay();
  }

  _getSvgPoint(evt) {
    const rect = this.svg.getBoundingClientRect();
    const x = ((evt.clientX - rect.left) / rect.width) * PAGE_W;
    const y = ((evt.clientY - rect.top) / rect.height) * PAGE_H;
    return { x, y };
  }

  _bindEvents() {
    this.svg.addEventListener("pointerdown", (e) => this._onPointerDown(e));
    window.addEventListener("pointermove", (e) => this._onPointerMove(e));
    window.addEventListener("pointerup", (e) => this._onPointerUp(e));
    this.svg.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (this.readOnly) return;
      const targetShape = this._findShapeFromTarget(e.target);
      if (targetShape) {
        this.selectElement(targetShape, "scale");
      }
      this.onContextMenu({
        clientX: e.clientX,
        clientY: e.clientY,
        hasSelection: Boolean(this.selectedEl),
      });
    });
  }

  _findShapeFromTarget(target) {
    let cur = target;
    while (cur && cur !== this.svg) {
      if (cur.parentNode === this.artLayer) return cur;
      cur = cur.parentNode;
    }
    return null;
  }

  _onPointerDown(e) {
    if (this.readOnly || e.button !== 0) return;
    const pt = this._getSvgPoint(e);

    // Check if user clicked a resize/rotate handle on overlay
    const handleType = e.target?.dataset?.handle;
    if (handleType && this.selectedEl) {
      e.stopPropagation();
      const t = getTransformData(this.selectedEl);
      const base = getBaseShapeBounds(this.selectedEl);
      const cx = base.x + base.w / 2 + t.tx;
      const cy = base.y + base.h / 2 + t.ty;

      if (handleType.startsWith("rot-")) {
        const startAngle = Math.atan2(pt.y - cy, pt.x - cx) * (180 / Math.PI);
        this.dragState = {
          kind: "rotate",
          el: this.selectedEl,
          cx,
          cy,
          startAngle,
          origRot: t.rot,
          origTx: t.tx,
          origTy: t.ty,
          moved: false,
        };
      } else {
        this.dragState = {
          kind: "scale",
          el: this.selectedEl,
          handle: handleType,
          startPt: pt,
          origBase: { ...base },
          origT: { ...t },
          origTag: this.selectedEl.tagName.toLowerCase(),
          origStarR: parseFloat(this.selectedEl.dataset.r || String(Math.max(base.w, base.h) / 2)),
          moved: false,
        };
      }
      return;
    }

    if (this.activeTool === "select") {
      const shape = this._findShapeFromTarget(e.target);
      if (!shape) {
        this.selectElement(null);
        return;
      }

      const wasSelected = this.selectedEl === shape;
      if (!wasSelected) {
        this.selectElement(shape, "scale");
      }

      const t = getTransformData(shape);
      this.dragState = {
        kind: "move",
        el: shape,
        startPt: pt,
        origTx: t.tx,
        origTy: t.ty,
        origRot: t.rot,
        wasSelected,
        moved: false,
      };
      return;
    }

    // Drawing new shape (rect, ellipse, star)
    this.selectElement(null);
    let el = null;
    if (this.activeTool === "rect") {
      el = createSvgEl("rect", {
        x: pt.x.toFixed(1),
        y: pt.y.toFixed(1),
        width: 2,
        height: 2,
        rx: this.rectRx,
        fill: this.defaultFill,
        stroke: this.defaultStroke,
        "stroke-width": this.defaultStroke === "none" ? 0 : this.defaultStrokeWidth,
      });
    } else if (this.activeTool === "ellipse") {
      el = createSvgEl("ellipse", {
        cx: pt.x.toFixed(1),
        cy: pt.y.toFixed(1),
        rx: 1,
        ry: 1,
        fill: this.defaultFill,
        stroke: this.defaultStroke,
        "stroke-width": this.defaultStroke === "none" ? 0 : this.defaultStrokeWidth,
      });
    } else if (this.activeTool === "star") {
      const pts = buildStarPolygonPoints(
        pt.x,
        pt.y,
        2,
        this.starSettings.corners,
        this.starSettings.spokeRatio,
        this.starSettings.isStar
      );
      el = createSvgEl("polygon", {
        points: pts,
        fill: this.defaultFill,
        stroke: this.defaultStroke,
        "stroke-width": this.defaultStroke === "none" ? 0 : this.defaultStrokeWidth,
        "data-shape": this.starSettings.isStar ? "star" : "polygon",
        "data-corners": this.starSettings.corners,
        "data-spoke-ratio": this.starSettings.spokeRatio,
        "data-cx": pt.x.toFixed(1),
        "data-cy": pt.y.toFixed(1),
        "data-r": "2",
      });
    }

    if (el) {
      this.artLayer.appendChild(el);
      this.dragState = {
        kind: "draw",
        tool: this.activeTool,
        el,
        startPt: pt,
        moved: false,
      };
    }
  }

  _onPointerMove(e) {
    const pt = this._getSvgPoint(e);
    if (pt.x >= 0 && pt.x <= PAGE_W && pt.y >= 0 && pt.y <= PAGE_H) {
      this.onCursorMove({ x: Math.round(pt.x), y: Math.round(pt.y) });
    }

    if (!this.dragState) return;
    const d = this.dragState;

    if (d.kind === "move") {
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true;
      if (d.moved) {
        applyTransformData(d.el, {
          tx: d.origTx + dx,
          ty: d.origTy + dy,
          rot: d.origRot,
        });
        this._renderOverlay();
        this._emitSelectionState();
      }
      return;
    }

    if (d.kind === "rotate") {
      const curAngle = Math.atan2(pt.y - d.cy, pt.x - d.cx) * (180 / Math.PI);
      let nextRot = d.origRot + (curAngle - d.startAngle);
      if (e.ctrlKey || e.shiftKey) {
        nextRot = Math.round(nextRot / 15) * 15;
      }
      d.moved = true;
      applyTransformData(d.el, { tx: d.origTx, ty: d.origTy, rot: nextRot });
      this._renderOverlay();
      this._emitSelectionState();
      return;
    }

    if (d.kind === "scale") {
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      d.moved = true;
      const b = d.origBase;
      let newX = b.x;
      let newY = b.y;
      let newW = b.w;
      let newH = b.h;

      if (d.handle.includes("e")) newW = Math.max(10, b.w + dx);
      if (d.handle.includes("s")) newH = Math.max(10, b.h + dy);
      if (d.handle.includes("w")) {
        const clamped = Math.min(dx, b.w - 10);
        newX = b.x + clamped;
        newW = b.w - clamped;
      }
      if (d.handle.includes("n")) {
        const clamped = Math.min(dy, b.h - 10);
        newY = b.y + clamped;
        newH = b.h - clamped;
      }

      if (e.ctrlKey || e.shiftKey) {
        const ratio = b.h > 0 ? b.w / b.h : 1;
        newH = Math.max(10, newW / ratio);
      }

      if (d.origTag === "rect") {
        d.el.setAttribute("x", newX.toFixed(1));
        d.el.setAttribute("y", newY.toFixed(1));
        d.el.setAttribute("width", newW.toFixed(1));
        d.el.setAttribute("height", newH.toFixed(1));
      } else if (d.origTag === "ellipse") {
        d.el.setAttribute("cx", (newX + newW / 2).toFixed(1));
        d.el.setAttribute("cy", (newY + newH / 2).toFixed(1));
        d.el.setAttribute("rx", (newW / 2).toFixed(1));
        d.el.setAttribute("ry", (newH / 2).toFixed(1));
      } else if (d.origTag === "polygon") {
        const cx = newX + newW / 2;
        const cy = newY + newH / 2;
        const r = Math.max(8, Math.max(newW, newH) / 2);
        const corners = parseInt(d.el.dataset.corners || "5", 10);
        const spokeRatio = parseFloat(d.el.dataset.spokeRatio || "0.4");
        const isStar = (d.el.dataset.shape || "star") === "star";
        d.el.dataset.cx = cx.toFixed(1);
        d.el.dataset.cy = cy.toFixed(1);
        d.el.dataset.r = r.toFixed(1);
        d.el.setAttribute("points", buildStarPolygonPoints(cx, cy, r, corners, spokeRatio, isStar));
      }

      applyTransformData(d.el, d.origT);
      this._renderOverlay();
      this._emitSelectionState();
      return;
    }

    if (d.kind === "draw") {
      let dx = pt.x - d.startPt.x;
      let dy = pt.y - d.startPt.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;

      if (d.tool === "rect") {
        if (e.ctrlKey || e.shiftKey) {
          const s = Math.max(Math.abs(dx), Math.abs(dy));
          dx = Math.sign(dx || 1) * s;
          dy = Math.sign(dy || 1) * s;
        }
        const x = dx >= 0 ? d.startPt.x : d.startPt.x + dx;
        const y = dy >= 0 ? d.startPt.y : d.startPt.y + dy;
        d.el.setAttribute("x", x.toFixed(1));
        d.el.setAttribute("y", y.toFixed(1));
        d.el.setAttribute("width", Math.max(2, Math.abs(dx)).toFixed(1));
        d.el.setAttribute("height", Math.max(2, Math.abs(dy)).toFixed(1));
      } else if (d.tool === "ellipse") {
        if (e.ctrlKey || e.shiftKey) {
          const s = Math.max(Math.abs(dx), Math.abs(dy));
          dx = Math.sign(dx || 1) * s;
          dy = Math.sign(dy || 1) * s;
        }
        const cx = d.startPt.x + dx / 2;
        const cy = d.startPt.y + dy / 2;
        d.el.setAttribute("cx", cx.toFixed(1));
        d.el.setAttribute("cy", cy.toFixed(1));
        d.el.setAttribute("rx", Math.max(2, Math.abs(dx) / 2).toFixed(1));
        d.el.setAttribute("ry", Math.max(2, Math.abs(dy) / 2).toFixed(1));
      } else if (d.tool === "star") {
        const r = Math.max(4, Math.hypot(dx, dy));
        const pts = buildStarPolygonPoints(
          d.startPt.x,
          d.startPt.y,
          r,
          this.starSettings.corners,
          this.starSettings.spokeRatio,
          this.starSettings.isStar
        );
        d.el.setAttribute("points", pts);
        d.el.dataset.r = r.toFixed(1);
      }
    }
  }

  _onPointerUp() {
    if (!this.dragState) return;
    const d = this.dragState;
    this.dragState = null;

    if (d.kind === "move") {
      if (!d.moved && d.wasSelected) {
        // Inkscape signature behavior: 2nd click on selected object toggles Scale <-> Rotate!
        this.selectMode = this.selectMode === "scale" ? "rotate" : "scale";
        this._renderOverlay();
        this._emitSelectionState();
      } else if (d.moved) {
        this._commitChange();
      }
      return;
    }

    if (d.kind === "rotate" || d.kind === "scale") {
      if (d.moved) this._commitChange();
      return;
    }

    if (d.kind === "draw") {
      if (!d.moved) {
        d.el.remove();
        return;
      }
      this.selectElement(d.el, "scale");
      this._commitChange();
    }
  }

  selectElement(el, mode = "scale") {
    this.selectedEl = el;
    this.selectMode = mode;
    this._renderOverlay();
    this._emitSelectionState();
  }

  _emitSelectionState() {
    if (!this.selectedEl) {
      this.onSelectionChange(null);
      return;
    }
    const base = getBaseShapeBounds(this.selectedEl);
    const t = getTransformData(this.selectedEl);
    this.onSelectionChange({
      tag: this.selectedEl.tagName.toLowerCase(),
      shape: this.selectedEl.dataset.shape || this.selectedEl.tagName.toLowerCase(),
      mode: this.selectMode,
      x: Math.round(base.x + t.tx),
      y: Math.round(base.y + t.ty),
      w: Math.round(base.w),
      h: Math.round(base.h),
      rot: Math.round(t.rot),
      rx: Math.round(parseFloat(this.selectedEl.getAttribute("rx") || "0")),
      fill: this.selectedEl.getAttribute("fill") || "none",
      stroke: this.selectedEl.getAttribute("stroke") || "none",
      strokeWidth: parseFloat(this.selectedEl.getAttribute("stroke-width") || "0"),
      corners: parseInt(this.selectedEl.dataset.corners || String(this.starSettings.corners), 10),
      spokeRatio: parseFloat(this.selectedEl.dataset.spokeRatio || String(this.starSettings.spokeRatio)),
    });
  }

  _renderOverlay() {
    this.overlayLayer.innerHTML = "";
    if (!this.selectedEl || !this.artLayer.contains(this.selectedEl)) return;

    const base = getBaseShapeBounds(this.selectedEl);
    const t = getTransformData(this.selectedEl);
    const cx = base.x + base.w / 2;
    const cy = base.y + base.h / 2;

    const g = createSvgEl("g", {});
    const parts = [];
    if (Math.abs(t.tx) > 0.01 || Math.abs(t.ty) > 0.01) parts.push(`translate(${t.tx}, ${t.ty})`);
    if (Math.abs(t.rot) > 0.05) parts.push(`rotate(${t.rot}, ${cx}, ${cy})`);
    if (parts.length) g.setAttribute("transform", parts.join(" "));

    const pad = 4;
    const bx = base.x - pad;
    const by = base.y - pad;
    const bw = base.w + pad * 2;
    const bh = base.h + pad * 2;

    const box = createSvgEl("rect", {
      x: bx,
      y: by,
      width: bw,
      height: bh,
      fill: "none",
      stroke: this.selectMode === "rotate" ? "#FF9F43" : "#5B6CFF",
      "stroke-width": 1.4,
      "stroke-dasharray": "5 3",
      "pointer-events": "none",
    });
    g.appendChild(box);

    if (this.selectMode === "scale") {
      const handles = [
        { id: "nw", x: bx, y: by, cursor: "nwse-resize" },
        { id: "n", x: bx + bw / 2, y: by, cursor: "ns-resize" },
        { id: "ne", x: bx + bw, y: by, cursor: "nesw-resize" },
        { id: "e", x: bx + bw, y: by + bh / 2, cursor: "ew-resize" },
        { id: "se", x: bx + bw, y: by + bh, cursor: "nwse-resize" },
        { id: "s", x: bx + bw / 2, y: by + bh, cursor: "ns-resize" },
        { id: "sw", x: bx, y: by + bh, cursor: "nesw-resize" },
        { id: "w", x: bx, y: by + bh / 2, cursor: "ew-resize" },
      ];
      for (const h of handles) {
        const r = createSvgEl("rect", {
          x: h.x - 4.5,
          y: h.y - 4.5,
          width: 9,
          height: 9,
          rx: 1.5,
          fill: "#FFFFFF",
          stroke: "#5B6CFF",
          "stroke-width": 1.8,
          "data-handle": h.id,
          style: `cursor:${h.cursor}`,
        });
        g.appendChild(r);
      }
    } else {
      // Rotate Mode: Center crosshair + 4 curved rotation handles (Inkscape Hình 12.5d)
      const cross = createSvgEl("path", {
        d: `M${cx - 6},${cy} L${cx + 6},${cy} M${cx},${cy - 6} L${cx},${cy + 6}`,
        stroke: "#FF9F43",
        "stroke-width": 1.6,
        "pointer-events": "none",
      });
      g.appendChild(cross);

      const corners = [
        { id: "rot-nw", x: bx - 4, y: by - 4 },
        { id: "rot-ne", x: bx + bw + 4, y: by - 4 },
        { id: "rot-se", x: bx + bw + 4, y: by + bh + 4 },
        { id: "rot-sw", x: bx - 4, y: by + bh + 4 },
      ];
      for (const c of corners) {
        const dot = createSvgEl("circle", {
          cx: c.x,
          cy: c.y,
          r: 6.5,
          fill: "#FFF1E6",
          stroke: "#FF9F43",
          "stroke-width": 2,
          "data-handle": c.id,
          style: "cursor:grab",
        });
        g.appendChild(dot);
      }
    }

    this.overlayLayer.appendChild(g);
  }

  applyFill(color) {
    this.defaultFill = color;
    if (this.selectedEl) {
      this.selectedEl.setAttribute("fill", color);
      this._emitSelectionState();
      this._commitChange();
    }
  }

  applyStroke(color) {
    this.defaultStroke = color;
    if (this.selectedEl) {
      this.selectedEl.setAttribute("stroke", color);
      if (color === "none") {
        this.selectedEl.setAttribute("stroke-width", "0");
      } else {
        const curW = parseFloat(this.selectedEl.getAttribute("stroke-width") || "0");
        this.selectedEl.setAttribute("stroke-width", String(curW > 0 ? curW : 2));
      }
      this._emitSelectionState();
      this._commitChange();
    }
  }

  setStarSettings({ isStar, corners, spokeRatio }) {
    if (typeof isStar === "boolean") this.starSettings.isStar = isStar;
    if (Number.isFinite(Number(corners))) {
      this.starSettings.corners = Math.max(3, Math.min(24, Math.round(Number(corners))));
    }
    if (Number.isFinite(Number(spokeRatio))) {
      this.starSettings.spokeRatio = Math.max(0.05, Math.min(0.95, Number(spokeRatio)));
    }

    if (this.selectedEl && this.selectedEl.tagName.toLowerCase() === "polygon") {
      const base = getBaseShapeBounds(this.selectedEl);
      const cx = parseFloat(this.selectedEl.dataset.cx || String(base.x + base.w / 2));
      const cy = parseFloat(this.selectedEl.dataset.cy || String(base.y + base.h / 2));
      const r = parseFloat(this.selectedEl.dataset.r || String(Math.max(base.w, base.h) / 2));
      this.selectedEl.dataset.shape = this.starSettings.isStar ? "star" : "polygon";
      this.selectedEl.dataset.corners = String(this.starSettings.corners);
      this.selectedEl.dataset.spokeRatio = String(this.starSettings.spokeRatio);
      this.selectedEl.setAttribute(
        "points",
        buildStarPolygonPoints(cx, cy, r, this.starSettings.corners, this.starSettings.spokeRatio, this.starSettings.isStar)
      );
      this._renderOverlay();
      this._emitSelectionState();
      this._commitChange();
    }
  }

  setRectRx(rx) {
    const val = Math.max(0, Math.min(100, Number(rx) || 0));
    this.rectRx = val;
    if (this.selectedEl && this.selectedEl.tagName.toLowerCase() === "rect") {
      this.selectedEl.setAttribute("rx", String(val));
      this._emitSelectionState();
      this._commitChange();
    }
  }

  rotateSelectedBy(deltaDeg) {
    if (!this.selectedEl) return;
    const t = getTransformData(this.selectedEl);
    applyTransformData(this.selectedEl, { tx: t.tx, ty: t.ty, rot: t.rot + deltaDeg });
    this._renderOverlay();
    this._emitSelectionState();
    this._commitChange();
  }

  duplicateSelected() {
    if (!this.selectedEl) return;
    const clone = this.selectedEl.cloneNode(true);
    const t = getTransformData(clone);
    applyTransformData(clone, { tx: t.tx + 18, ty: t.ty + 18, rot: t.rot });
    this.artLayer.appendChild(clone);
    this.selectElement(clone, "scale");
    this._commitChange();
  }

  deleteSelected() {
    if (!this.selectedEl) return;
    this.selectedEl.remove();
    this.selectElement(null);
    this._commitChange();
  }

  raiseToTop() {
    if (!this.selectedEl) return;
    this.artLayer.appendChild(this.selectedEl);
    this._commitChange();
  }

  raise() {
    if (!this.selectedEl || !this.selectedEl.nextElementSibling) return;
    this.artLayer.insertBefore(this.selectedEl.nextElementSibling, this.selectedEl);
    this._commitChange();
  }

  lower() {
    if (!this.selectedEl || !this.selectedEl.previousElementSibling) return;
    this.artLayer.insertBefore(this.selectedEl, this.selectedEl.previousElementSibling);
    this._commitChange();
  }

  lowerToBottom() {
    if (!this.selectedEl || this.artLayer.firstElementChild === this.selectedEl) return;
    this.artLayer.insertBefore(this.selectedEl, this.artLayer.firstElementChild);
    this._commitChange();
  }

  clear() {
    this.artLayer.innerHTML = "";
    this.selectElement(null);
    this._commitChange();
  }

  _pushHistory() {
    const snap = this.artLayer.innerHTML;
    if (this.history[this.historyIndex] === snap) return;
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(snap);
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
    this.historyIndex = this.history.length - 1;
  }

  undo() {
    if (this.historyIndex <= 0) return false;
    this.historyIndex -= 1;
    this.artLayer.innerHTML = this.history[this.historyIndex];
    this.selectElement(null);
    this._notifyChange();
    return true;
  }

  redo() {
    if (this.historyIndex >= this.history.length - 1) return false;
    this.historyIndex += 1;
    this.artLayer.innerHTML = this.history[this.historyIndex];
    this.selectElement(null);
    this._notifyChange();
    return true;
  }

  _commitChange() {
    this._pushHistory();
    this._notifyChange();
  }

  _notifyChange() {
    if (this.isApplyingRemote) return;
    window.clearTimeout(this.changeDebounceTimer);
    this.changeDebounceTimer = window.setTimeout(() => {
      this.onChange(this.exportSVG());
    }, 220);
  }

  exportSVG() {
    const inner = this.artLayer.innerHTML.trim();
    return [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}">`,
      `  <g id="layer1">${inner}</g>`,
      `</svg>`,
    ].join("\n");
  }

  importSVG(svgText, { recordHistory = false } = {}) {
    if (!svgText || typeof svgText !== "string") return;
    this.isApplyingRemote = true;
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgText, "image/svg+xml");
      const rootSvg = doc.querySelector("svg");
      if (!rootSvg) return;

      const sourceGroup = rootSvg.querySelector("#layer1") || rootSvg;
      const allowedTags = new Set(["rect", "ellipse", "circle", "polygon", "path", "line", "polyline"]);
      this.artLayer.innerHTML = "";

      for (const child of Array.from(sourceGroup.children)) {
        const tag = child.tagName.toLowerCase();
        if (!allowedTags.has(tag)) continue;
        if (child.getAttribute("data-role") === "page-bg") continue;
        const imported = document.importNode(child, true);
        this.artLayer.appendChild(imported);
      }

      this.selectElement(null);
      if (recordHistory) {
        this._pushHistory();
      } else {
        this.history = [this.artLayer.innerHTML];
        this.historyIndex = 0;
      }
    } finally {
      this.isApplyingRemote = false;
    }
  }

  getSummary() {
    const children = Array.from(this.artLayer.children);
    let rects = 0;
    let ellipses = 0;
    let stars = 0;
    let polygons = 0;
    for (const el of children) {
      const tag = el.tagName.toLowerCase();
      if (tag === "rect") rects += 1;
      else if (tag === "ellipse" || tag === "circle") ellipses += 1;
      else if (tag === "polygon") {
        if (el.dataset.shape === "polygon") polygons += 1;
        else stars += 1;
      }
    }
    return { total: children.length, rects, ellipses, stars, polygons };
  }
}
