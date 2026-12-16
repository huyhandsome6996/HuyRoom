/**
 * HuyRoom Inkscape §4.12 SVG Vector Canvas Engine
 * A4 Portrait Artboard (210mm × 297mm, internal 3px = 1mm -> 630 × 891)
 * Authentic Inkscape Desk (#555555) with crisp white A4 page frame.
 * Outputs 100% standard Inkscape-compatible .svg files.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
export const PX_PER_MM = 3;
export const PAGE_W_MM = 210;
export const PAGE_H_MM = 297;
export const PAGE_W = PAGE_W_MM * PX_PER_MM; // 630
export const PAGE_H = PAGE_H_MM * PX_PER_MM; // 891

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
  const startAngle = -Math.PI / 2;

  if (isStar) {
    const total = n * 2;
    for (let i = 0; i < total; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = startAngle + (i * Math.PI) / n;
      pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
    }
  } else {
    for (let i = 0; i < n; i++) {
      const angle = startAngle + (i * 2 * Math.PI) / n;
      pts.push(`${(cx + outerR * Math.cos(angle)).toFixed(1)},${(cy + outerR * Math.sin(angle)).toFixed(1)}`);
    }
  }
  return pts.join(" ");
}

function getTransformData(el) {
  return {
    tx: parseFloat(el.dataset.tx || "0") || 0,
    ty: parseFloat(el.dataset.ty || "0") || 0,
    rot: parseFloat(el.dataset.rot || "0") || 0,
    sx: parseFloat(el.dataset.sx || "1") || 1,
    sy: parseFloat(el.dataset.sy || "1") || 1,
  };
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
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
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

function applyTransformData(el, { tx = 0, ty = 0, rot = 0, sx = 1, sy = 1 }) {
  el.dataset.tx = String(Number(tx.toFixed(2)));
  el.dataset.ty = String(Number(ty.toFixed(2)));
  el.dataset.rot = String(Number(rot.toFixed(1)));
  el.dataset.sx = String(sx);
  el.dataset.sy = String(sy);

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
  if (sx !== 1 || sy !== 1) {
    parts.push(`translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) scale(${sx}, ${sy}) translate(${(-cx).toFixed(2)}, ${(-cy).toFixed(2)})`);
  }
  if (parts.length > 0) el.setAttribute("transform", parts.join(" "));
  else el.removeAttribute("transform");
}

export class InkscapeCanvasEngine {
  constructor({
    container,
    onChange,
    onSelectionChange,
    onCursorMove,
    onContextMenu,
    onViewportChange,
    readOnly = false,
    initialZoom = 0.66,
  }) {
    this.container = container;
    this.onChange = onChange || (() => {});
    this.onSelectionChange = onSelectionChange || (() => {});
    this.onCursorMove = onCursorMove || (() => {});
    this.onContextMenu = onContextMenu || (() => {});
    this.onViewportChange = onViewportChange || (() => {});
    this.readOnly = readOnly;

    this.activeTool = "select";
    this.selectMode = "scale";
    this.selectedEl = null;

    this.defaultFill = "#DA251D";
    this.defaultStroke = "#000000";
    this.defaultStrokeWidth = 2;

    this.starSettings = {
      isStar: true,
      corners: 5,
      spokeRatio: 0.4,
    };
    this.rectRx = 0;

    this.zoom = initialZoom;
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
    this.wrapper.className = "ink-desk-viewport";

    this.svg = createSvgEl("svg", {
      viewBox: `0 0 ${PAGE_W} ${PAGE_H}`,
      width: PAGE_W,
      height: PAGE_H,
      class: "ink-a4-svg",
    });

    // Authentic Inkscape Dark Page (matching desktop screenshot #555555 with crisp #D8D8D8 page border)
    this.pageBg = createSvgEl("rect", {
      x: 0,
      y: 0,
      width: PAGE_W,
      height: PAGE_H,
      fill: "#555555",
      stroke: "#D8D8D8",
      "stroke-width": 1.2,
      "data-role": "page-bg",
    });

    this.artLayer = createSvgEl("g", { id: "layer1", "data-role": "art-layer" });
    this.overlayLayer = createSvgEl("g", { "data-role": "overlay-layer" });

    this.svg.append(this.pageBg, this.artLayer, this.overlayLayer);
    this.wrapper.appendChild(this.svg);
    this.container.appendChild(this.wrapper);
    this.setZoom(this.zoom);
  }

  setZoom(scale) {
    this.zoom = Math.max(0.2, Math.min(2.5, Number(scale) || 0.66));
    this.svg.style.width = `${Math.round(PAGE_W * this.zoom)}px`;
    this.svg.style.height = `${Math.round(PAGE_H * this.zoom)}px`;
    this.onViewportChange(this.getViewportMetrics());
  }

  fitPage(padding = 20) {
    const rect = this.wrapper.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scaleX = (rect.width - padding * 2) / PAGE_W;
    const scaleY = (rect.height - padding * 2) / PAGE_H;
    const best = Math.max(0.2, Math.min(1.5, Math.min(scaleX, scaleY)));
    this.setZoom(best);
    this.wrapper.scrollLeft = Math.max(0, (this.wrapper.scrollWidth - this.wrapper.clientWidth) / 2);
    this.wrapper.scrollTop = Math.max(0, (this.wrapper.scrollHeight - this.wrapper.clientHeight) / 2);
    this.onViewportChange(this.getViewportMetrics());
  }

  getViewportMetrics() {
    const wrapRect = this.wrapper.getBoundingClientRect();
    const svgRect = this.svg.getBoundingClientRect();
    return {
      zoom: this.zoom,
      pxPerMmOnScreen: (svgRect.width || PAGE_W * this.zoom) / PAGE_W_MM,
      originX: svgRect.left - wrapRect.left,
      originY: svgRect.top - wrapRect.top,
      width: wrapRect.width,
      height: wrapRect.height,
    };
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
    this.wrapper.addEventListener("scroll", () => {
      this.onViewportChange(this.getViewportMetrics());
    });
    window.addEventListener("resize", () => {
      this.onViewportChange(this.getViewportMetrics());
    });
    this.svg.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      if (this.readOnly) return;
      const targetShape = this._findShapeFromTarget(e.target);
      if (targetShape) this.selectElement(targetShape, "scale");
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
          origT: { ...t },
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
      if (!wasSelected) this.selectElement(shape, "scale");
      const t = getTransformData(shape);
      this.dragState = {
        kind: "move",
        el: shape,
        startPt: pt,
        origT: { ...t },
        wasSelected,
        moved: false,
      };
      return;
    }

    // Draw new shape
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
      this.dragState = { kind: "draw", tool: this.activeTool, el, startPt: pt, moved: false };
    }
  }

  _onPointerMove(e) {
    const pt = this._getSvgPoint(e);
    this.onCursorMove({
      xMm: pt.x / PX_PER_MM,
      yMm: pt.y / PX_PER_MM,
      clientX: e.clientX,
      clientY: e.clientY,
    });

    if (!this.dragState) return;
    const d = this.dragState;

    if (d.kind === "move") {
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true;
      if (d.moved) {
        applyTransformData(d.el, {
          ...d.origT,
          tx: d.origT.tx + dx,
          ty: d.origT.ty + dy,
        });
        this._renderOverlay();
        this._emitSelectionState();
      }
      return;
    }

    if (d.kind === "rotate") {
      const curAngle = Math.atan2(pt.y - d.cy, pt.x - d.cx) * (180 / Math.PI);
      let nextRot = d.origT.rot + (curAngle - d.startAngle);
      if (e.ctrlKey || e.shiftKey) nextRot = Math.round(nextRot / 15) * 15;
      d.moved = true;
      applyTransformData(d.el, { ...d.origT, rot: nextRot });
      this._renderOverlay();
      this._emitSelectionState();
      return;
    }

    if (d.kind === "scale") {
      const dx = pt.x - d.startPt.x;
      const dy = pt.y - d.startPt.y;
      d.moved = true;
      const b = d.origBase;
      let newX = b.x, newY = b.y, newW = b.w, newH = b.h;

      if (d.handle.includes("e")) newW = Math.max(9, b.w + dx);
      if (d.handle.includes("s")) newH = Math.max(9, b.h + dy);
      if (d.handle.includes("w")) {
        const clamped = Math.min(dx, b.w - 9);
        newX = b.x + clamped;
        newW = b.w - clamped;
      }
      if (d.handle.includes("n")) {
        const clamped = Math.min(dy, b.h - 9);
        newY = b.y + clamped;
        newH = b.h - clamped;
      }
      if (e.ctrlKey || e.shiftKey) {
        const ratio = b.h > 0 ? b.w / b.h : 1;
        newH = Math.max(9, newW / ratio);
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
        const r = Math.max(6, Math.max(newW, newH) / 2);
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
        d.el.setAttribute("cx", (d.startPt.x + dx / 2).toFixed(1));
        d.el.setAttribute("cy", (d.startPt.y + dy / 2).toFixed(1));
        d.el.setAttribute("rx", Math.max(2, Math.abs(dx) / 2).toFixed(1));
        d.el.setAttribute("ry", Math.max(2, Math.abs(dy) / 2).toFixed(1));
      } else if (d.tool === "star") {
        const r = Math.max(4, Math.hypot(dx, dy));
        d.el.setAttribute(
          "points",
          buildStarPolygonPoints(
            d.startPt.x,
            d.startPt.y,
            r,
            this.starSettings.corners,
            this.starSettings.spokeRatio,
            this.starSettings.isStar
          )
        );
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
      xMm: Number(((base.x + t.tx) / PX_PER_MM).toFixed(3)),
      yMm: Number(((base.y + t.ty) / PX_PER_MM).toFixed(3)),
      wMm: Number((base.w / PX_PER_MM).toFixed(3)),
      hMm: Number((base.h / PX_PER_MM).toFixed(3)),
      rot: Number(t.rot.toFixed(1)),
      rxMm: Number((parseFloat(this.selectedEl.getAttribute("rx") || "0") / PX_PER_MM).toFixed(1)),
      fill: this.selectedEl.getAttribute("fill") || "none",
      stroke: this.selectedEl.getAttribute("stroke") || "none",
      strokeWidth: parseFloat(this.selectedEl.getAttribute("stroke-width") || "0"),
      corners: parseInt(this.selectedEl.dataset.corners || String(this.starSettings.corners), 10),
      spokeRatio: parseFloat(this.selectedEl.dataset.spokeRatio || String(this.starSettings.spokeRatio)),
    });
  }

  setSelectedBoundsMm({ xMm, yMm, wMm, hMm }) {
    if (!this.selectedEl) return;
    const base = getBaseShapeBounds(this.selectedEl);
    const t = getTransformData(this.selectedEl);

    let nextTx = t.tx;
    let nextTy = t.ty;
    if (Number.isFinite(xMm)) nextTx = xMm * PX_PER_MM - base.x;
    if (Number.isFinite(yMm)) nextTy = yMm * PX_PER_MM - base.y;

    const tag = this.selectedEl.tagName.toLowerCase();
    const newW = Number.isFinite(wMm) ? Math.max(3, wMm * PX_PER_MM) : base.w;
    const newH = Number.isFinite(hMm) ? Math.max(3, hMm * PX_PER_MM) : base.h;

    if (tag === "rect") {
      this.selectedEl.setAttribute("width", newW.toFixed(1));
      this.selectedEl.setAttribute("height", newH.toFixed(1));
    } else if (tag === "ellipse") {
      this.selectedEl.setAttribute("rx", (newW / 2).toFixed(1));
      this.selectedEl.setAttribute("ry", (newH / 2).toFixed(1));
    } else if (tag === "polygon") {
      const cx = base.x + newW / 2;
      const cy = base.y + newH / 2;
      const r = Math.max(6, Math.max(newW, newH) / 2);
      const corners = parseInt(this.selectedEl.dataset.corners || "5", 10);
      const spokeRatio = parseFloat(this.selectedEl.dataset.spokeRatio || "0.4");
      const isStar = (this.selectedEl.dataset.shape || "star") === "star";
      this.selectedEl.dataset.cx = cx.toFixed(1);
      this.selectedEl.dataset.cy = cy.toFixed(1);
      this.selectedEl.dataset.r = r.toFixed(1);
      this.selectedEl.setAttribute("points", buildStarPolygonPoints(cx, cy, r, corners, spokeRatio, isStar));
    }

    applyTransformData(this.selectedEl, { ...t, tx: nextTx, ty: nextTy });
    this._renderOverlay();
    this._emitSelectionState();
    this._commitChange();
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

    g.appendChild(
      createSvgEl("rect", {
        x: bx,
        y: by,
        width: bw,
        height: bh,
        fill: "none",
        stroke: "#EAEAEA",
        "stroke-width": 1.2,
        "stroke-dasharray": "4 3",
        "pointer-events": "none",
      })
    );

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
        g.appendChild(
          createSvgEl("rect", {
            x: h.x - 4.5,
            y: h.y - 4.5,
            width: 9,
            height: 9,
            fill: "#2A6EC4",
            stroke: "#FFFFFF",
            "stroke-width": 1.4,
            "data-handle": h.id,
            style: `cursor:${h.cursor}`,
          })
        );
      }
    } else {
      g.appendChild(
        createSvgEl("path", {
          d: `M${cx - 6},${cy} L${cx + 6},${cy} M${cx},${cy - 6} L${cx},${cy + 6}`,
          stroke: "#FACC15",
          "stroke-width": 1.6,
          "pointer-events": "none",
        })
      );
      const corners = [
        { id: "rot-nw", x: bx - 5, y: by - 5 },
        { id: "rot-ne", x: bx + bw + 5, y: by - 5 },
        { id: "rot-se", x: bx + bw + 5, y: by + bh + 5 },
        { id: "rot-sw", x: bx - 5, y: by + bh + 5 },
      ];
      for (const c of corners) {
        g.appendChild(
          createSvgEl("circle", {
            cx: c.x,
            cy: c.y,
            r: 6,
            fill: "#FACC15",
            stroke: "#1E1E1E",
            "stroke-width": 1.6,
            "data-handle": c.id,
            style: "cursor:grab",
          })
        );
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

  setRectRxMm(rxMm) {
    const val = Math.max(0, Math.min(100, Number(rxMm) || 0)) * PX_PER_MM;
    this.rectRx = val;
    if (this.selectedEl && this.selectedEl.tagName.toLowerCase() === "rect") {
      this.selectedEl.setAttribute("rx", val.toFixed(1));
      this._emitSelectionState();
      this._commitChange();
    }
  }

  rotateSelectedBy(deltaDeg) {
    if (!this.selectedEl) return;
    const t = getTransformData(this.selectedEl);
    applyTransformData(this.selectedEl, { ...t, rot: t.rot + deltaDeg });
    this._renderOverlay();
    this._emitSelectionState();
    this._commitChange();
  }

  flipHorizontal() {
    if (!this.selectedEl) return;
    const t = getTransformData(this.selectedEl);
    applyTransformData(this.selectedEl, { ...t, sx: t.sx * -1 });
    this._renderOverlay();
    this._commitChange();
  }

  flipVertical() {
    if (!this.selectedEl) return;
    const t = getTransformData(this.selectedEl);
    applyTransformData(this.selectedEl, { ...t, sy: t.sy * -1 });
    this._renderOverlay();
    this._commitChange();
  }

  duplicateSelected() {
    if (!this.selectedEl) return;
    const clone = this.selectedEl.cloneNode(true);
    const t = getTransformData(clone);
    applyTransformData(clone, { ...t, tx: t.tx + 18, ty: t.ty + 18 });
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
    if (this.history.length > this.maxHistory) this.history.shift();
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
      `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W_MM}mm" height="${PAGE_H_MM}mm" viewBox="0 0 ${PAGE_W} ${PAGE_H}">`,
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
        this.artLayer.appendChild(document.importNode(child, true));
      }

      this.selectElement(null);
      if (recordHistory) this._pushHistory();
      else {
        this.history = [this.artLayer.innerHTML];
        this.historyIndex = 0;
      }
    } finally {
      this.isApplyingRemote = false;
    }
  }

  getSummary() {
    const children = Array.from(this.artLayer.children);
    let rects = 0, ellipses = 0, stars = 0, polygons = 0;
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
