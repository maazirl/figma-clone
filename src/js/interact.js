/* ============================================================
   interact.js — tools, pointer interaction, keyboard, App API
   ============================================================ */
(function () {
  const App = {};
  const canvasArea = () => document.getElementById("canvas-area");
  const overlay = () => document.getElementById("overlay");
  let drag = null;
  let spaceDown = false;
  let rafPending = false;

  /* ------------------------------------------------------------------
     RENDER ORCHESTRATION
     ------------------------------------------------------------------ */
  App.render = function () {
    if (S.state.editingId) return;
    App.revealSelection();
    R.render();
    P.renderLayers();
    P.syncFields();
    P.renderStyles();
  };
  App.renderCanvas = function () {
    if (S.state.editingId) return;
    R.render();
    P.syncFields();
  };
  App.fullRender = function () {
    R.render();
    P.renderPages();
    P.renderLayers();
    P.renderDesign();
    P.renderStyles();
    P.renderPrototype();
    P.renderInspect();
  };
  App.revealSelection = function () {
    S.state.selection.forEach((id) => {
      S.ancestors(id).forEach((a) => { S.state.expanded[a.id] = true; });
    });
  };

  App.onToolChange = function (tool) {
    canvasArea().style.cursor = "";
    S.state.hoverId = null;
    R.renderOverlay();
    if (tool === "comment") {
      P.toast("Comments: click anywhere on the canvas to leave a note");
    }
  };

  /* ------------------------------------------------------------------
     VIEW / ZOOM
     ------------------------------------------------------------------ */
  App.setZoom = function (z, anchor) {
    const v = S.state.view;
    z = U.clamp(z, 0.02, 64);
    const cx = anchor ? anchor.x : canvasArea().clientWidth / 2;
    const cy = anchor ? anchor.y : canvasArea().clientHeight / 2;
    const wx = (cx - v.x) / v.zoom;
    const wy = (cy - v.y) / v.zoom;
    v.zoom = z;
    v.x = cx - wx * z;
    v.y = cy - wy * z;
    R.renderView();
    R.renderOverlay();
  };
  App.zoomBy = function (f) {
    App.setZoom(S.state.view.zoom * f);
  };
  App.zoomToFit = function () {
    const nodes = S.page().nodes.filter((n) => n.visible !== false);
    const ca = canvasArea();
    if (!nodes.length) {
      S.state.view = { x: ca.clientWidth / 2, y: ca.clientHeight / 2, zoom: 1 };
      R.renderView(); R.renderOverlay();
      return;
    }
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    nodes.forEach((n) => {
      const b = S.absBounds(n);
      x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y);
      x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h);
    });
    const pad = 80;
    const z = Math.min((ca.clientWidth - pad * 2) / (x2 - x1), (ca.clientHeight - pad * 2) / (y2 - y1), 4);
    S.state.view.zoom = U.clamp(z, 0.02, 4);
    S.state.view.x = ca.clientWidth / 2 - ((x1 + x2) / 2) * S.state.view.zoom;
    S.state.view.y = ca.clientHeight / 2 - ((y1 + y2) / 2) * S.state.view.zoom;
    R.renderView(); R.renderOverlay();
  };
  App.zoomToSelection = function () {
    const b = S.selectionBounds();
    if (!b) return App.zoomToFit();
    const ca = canvasArea();
    const z = Math.min((ca.clientWidth - 160) / b.w, (ca.clientHeight - 160) / b.h, 4);
    S.state.view.zoom = U.clamp(z, 0.02, 4);
    S.state.view.x = ca.clientWidth / 2 - (b.x + b.w / 2) * S.state.view.zoom;
    S.state.view.y = ca.clientHeight / 2 - (b.y + b.h / 2) * S.state.view.zoom;
    R.renderView(); R.renderOverlay();
  };

  /* ------------------------------------------------------------------
     HELPERS
     ------------------------------------------------------------------ */
  function localPoint(e) {
    const r = canvasArea().getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function worldPoint(e) {
    const p = localPoint(e);
    return S.screenToWorld(p.x, p.y);
  }
  App.localPoint = localPoint;

  function parentIdOf(node) {
    const e = S.parentOf(node.id);
    return e && e.parent ? e.parent.id : null;
  }
  function parentAbsOf(node) {
    const e = S.parentOf(node.id);
    return e && e.parent ? S.abs(e.parent) : { x: 0, y: 0 };
  }

  /* deepest node element under the pointer */
  function nodeFromEvent(e) {
    const el = e.target.closest && e.target.closest(".node");
    if (!el) return null;
    return S.find(el.dataset.id);
  }

  function selectTarget(n, deep) {
    if (!n) return null;
    if (deep) return n;
    let cur = n;
    for (;;) {
      const e = S.parentOf(cur.id);
      if (!e || !e.parent) break;
      if (e.parent.type === "frame") break;
      cur = e.parent;
    }
    return cur;
  }

  /* ------------------------------------------------------------------
     SNAPPING
     ------------------------------------------------------------------ */
  function snapTargets(primary, excludeIds) {
    const e = S.parentOf(primary.id);
    const list = e ? e.list : S.page().nodes;
    const out = [];
    list.forEach((n) => {
      if (excludeIds.includes(n.id) || n.visible === false) return;
      const b = S.absBounds(n);
      out.push(b);
    });
    if (e && e.parent) {
      const p = S.abs(e.parent);
      out.push({ x: p.x, y: p.y, w: e.parent.w, h: e.parent.h });
    }
    return out;
  }

  function computeSnap(bounds, targets, threshold) {
    let bestX = null, bestY = null;
    const movingX = [bounds.x, bounds.x + bounds.w / 2, bounds.x + bounds.w];
    const movingY = [bounds.y, bounds.y + bounds.h / 2, bounds.y + bounds.h];
    targets.forEach((t) => {
      const tx = [t.x, t.x + t.w / 2, t.x + t.w];
      const ty = [t.y, t.y + t.h / 2, t.y + t.h];
      movingX.forEach((mx) => tx.forEach((cx) => {
        const d = cx - mx;
        if (Math.abs(d) <= threshold && (!bestX || Math.abs(d) < Math.abs(bestX.d))) bestX = { d, at: cx, ty: t };
      }));
      movingY.forEach((my) => ty.forEach((cy) => {
        const d = cy - my;
        if (Math.abs(d) <= threshold && (!bestY || Math.abs(d) < Math.abs(bestY.d))) bestY = { d, at: cy, tx: t };
      }));
    });
    return { bestX, bestY };
  }

  function drawSnapGuides(snap, bounds) {
    const items = [];
    if (snap.bestX) {
      const s = S.worldToScreen(snap.bestX.at, 0);
      items.push({ type: "v", at: s.x });
    }
    if (snap.bestY) {
      const s = S.worldToScreen(0, snap.bestY.at);
      items.push({ type: "h", at: s.y });
    }
    R.drawGuides(items);
  }

  /* ------------------------------------------------------------------
     POINTER DOWN
     ------------------------------------------------------------------ */
  canvasArea().addEventListener("pointerdown", (e) => {
    if (e.button === 2) return;
    if (e.button === 1 || spaceDown || S.state.tool === "hand") {
      startPan(e);
      return;
    }
    P.closePopover();
    if (S.state.editingId) return commitTextEdit();

    const tool = S.state.tool;
    if (tool === "comment") {
      createComment(e);
      return;
    }
    if (tool === "pen") { handlePenDown(e); return; }

    const handleEl = tool === "move"
      ? (e.target.closest(".handle") || (e.target.classList && e.target.classList.contains("rot") ? e.target : null))
      : null;
    if (handleEl && S.state.selection.length && !S.state.editingId) {
      const h = handleEl.dataset.handle;
      if (h === "rot") startRotate(e);
      else startResize(h, e);
      return;
    }

    const node = nodeFromEvent(e);

    if (["rect", "ellipse", "line", "frame", "polygon", "star"].includes(tool)) {
      startDraw(tool, e);
      return;
    }
    if (tool === "text") {
      e.preventDefault();
      const w = worldPoint(e);
      const t = S.createNode("text", { text: "" });
      t.x = w.x; t.y = w.y;
      t.fill = { color: "#000000", opacity: 1 };
      t.w = 1; t.h = 1;
      const parent = S.frameAt(w.x, w.y);
      if (parent) { t.x = w.x - S.abs(parent).x; t.y = w.y - S.abs(parent).y; }
      S.insert(t, parent ? parent.id : null);
      S.select([t.id]);
      App.render();
      App.startTextEdit(t.id, true);
      S.commit("Add text");
      return;
    }

    /* ---- move tool ---- */
    if (!node) {
      if (!e.shiftKey) S.clearSelection();
      App.render();
      startMarquee(e, null);
      return;
    }
    const target = selectTarget(node, e.metaKey || e.ctrlKey);
    if (!target) return;
    if (target === node && node.type === "frame" && !S.isSelected(node.id) && !e.shiftKey) {
      S.select([node.id]);
      App.render();
      P.renderDesign();
      startMarquee(e, node);
      return;
    }
    if (e.shiftKey) {
      S.select([target.id], true);
    } else if (!S.isSelected(target.id)) {
      S.select([target.id]);
    }
    App.render();
    P.renderDesign();
    if (!S.isSelected(target.id)) return;
    startMove(e);
  });

  /* ------------------------------------------------------------------
     PAN
     ------------------------------------------------------------------ */
  function startPan(e) {
    const v = S.state.view;
    const start = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y };
    canvasArea().classList.add("dragging");
    const move = (ev) => {
      v.x = start.vx + (ev.clientX - start.x);
      v.y = start.vy + (ev.clientY - start.y);
      R.renderView();
      R.renderOverlay();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      canvasArea().classList.remove("dragging");
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  /* ------------------------------------------------------------------
     MOVE
     ------------------------------------------------------------------ */
  function startMove(e) {
    const startW = worldPoint(e);
    let ids = S.state.selection.slice();
    if (e.altKey) {
      ids = S.duplicate(ids, 10);
      App.render();
    }
    const nodes = ids.map((id) => {
      const n = S.find(id);
      return { n, x: n.x, y: n.y, abs: S.abs(n) };
    });
    const primary = S.find(ids[0]);
    const targets = snapTargets(primary, ids);
    const startBounds = S.selectionBounds();
    drag = { type: "move", startW, nodes, targets, startBounds, moved: false };
    canvasArea().style.cursor = "move";

    const move = (ev) => {
      if (!drag) return;
      let w = worldPoint(ev);
      let dx = w.x - drag.startW.x;
      let dy = w.y - drag.startW.y;
      if (ev.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0;
      }
      const b = { x: drag.startBounds.x + dx, y: drag.startBounds.y + dy, w: drag.startBounds.w, h: drag.startBounds.h };
      const snap = computeSnap(b, drag.targets, 6 / S.state.view.zoom);
      let adx = dx, ady = dy;
      if (snap.bestX && !ev.metaKey) { adx += snap.bestX.d; }
      if (snap.bestY && !ev.metaKey) { ady += snap.bestY.d; }
      drag.nodes.forEach((o) => {
        o.n.x = o.x + adx;
        o.n.y = o.y + ady;
      });
      drag.moved = true;
      R.renderNodes();
      R.renderOverlay();
      if (snap.bestX || snap.bestY) {
        const nb = { x: drag.startBounds.x + adx, y: drag.startBounds.y + ady, w: drag.startBounds.w, h: drag.startBounds.h };
        drawSnapGuides({ bestX: ev.metaKey ? null : snap.bestX, bestY: ev.metaKey ? null : snap.bestY }, nb);
      } else R.clearGuides();
      P.syncFields();
      if (drag.nodes.length === 1) {
        R.showSizeTag(`${U.round(drag.nodes[0].n.w)} × ${U.round(drag.nodes[0].n.h)}`);
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      R.clearGuides();
      R.hideSizeTag();
      if (drag && drag.moved) S.commit("Move");
      drag = null;
      canvasArea().style.cursor = "";
      App.render();
      P.renderDesign();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  /* ------------------------------------------------------------------
     RESIZE
     ------------------------------------------------------------------ */
  function startResize(handle, e) {
    const nodes = S.selected();
    const single = nodes.length === 1 ? nodes[0] : null;
    drag = buildResizeDrag(handle, e, single);
    if (!drag) return;
    const move = (ev) => doResize(ev);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      R.clearGuides();
      R.hideSizeTag();
      S.commit("Resize");
      drag = null;
      App.render();
      P.renderDesign();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function buildResizeDrag(handle, e, single) {
    const b = S.selectionBounds();
    if (!b) return null;
    const rotated = single && single.rotation;
    const start = worldPoint(e);
    const center = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    return {
      type: "resize", handle, start, b0: b, center, single, rotated: !!rotated,
      nodes: S.selected().map((n) => ({ n, x: n.x, y: n.y, w: n.w, h: n.h, abs: S.abs(n), rot: n.rotation || 0 })),
      startAbs: single ? S.abs(single) : null,
    };
  }

  const HANDLE_DIR = {
    nw: [-1, -1], n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0],
  };

  function doResize(ev) {
    if (!drag) return;
    const d = drag;
    const wpt = worldPoint(ev);
    let dx = wpt.x - d.start.x;
    let dy = wpt.y - d.start.y;
    const [hx, hy] = HANDLE_DIR[d.handle];
    const b0 = d.b0;

    const lockAspect = (d.single && d.single.aspectLock) || false;
    if (d.single && d.rotated) {
      /* rotate delta into node-local space */
      const local = U.rot(dx, dy, -d.single.rotation);
      let nw = Math.max(1, d.nodes[0].w + hx * local.x);
      let nh = Math.max(1, d.nodes[0].h + hy * local.y);
      if ((ev.shiftKey || lockAspect) && hx && hy) {
        const ratio = d.nodes[0].w / d.nodes[0].h;
        nh = nw / ratio;
      }
      const n = d.nodes[0];
      const ax = -hx, ay = -hy;           // anchor in local dir
      const worldAnchor = ev.altKey ? null : (() => {
        const c0 = { x: n.abs.x + n.w / 2, y: n.abs.y + n.h / 2 };
        const a0 = U.rot((ax * n.w) / 2, (ay * n.h) / 2, n.rot);
        return { x: c0.x + a0.x, y: c0.y + a0.y };
      })();
      let cx, cy;
      if (worldAnchor) {
        const a1 = U.rot((ax * nw) / 2, (ay * nh) / 2, n.rot);
        cx = worldAnchor.x - a1.x; cy = worldAnchor.y - a1.y;
      } else {
        cx = n.abs.x + n.w / 2; cy = n.abs.y + n.h / 2;
      }
      const sx = cx - nw / 2, sy = cy - nh / 2;
      const pAbs = parentAbsOf(d.single);
      n.n.w = nw; n.n.h = nh;
      n.n.x = sx - pAbs.x; n.n.y = sy - pAbs.y;
      R.renderNodes(); R.renderOverlay();
      R.showSizeTag(`${U.round(nw)} × ${U.round(nh)}`);
      P.syncFields();
      return;
    }

    /* generic AABB resize */
    let x1 = b0.x, y1 = b0.y, x2 = b0.x + b0.w, y2 = b0.y + b0.h;
    if (hx < 0) x1 += dx;
    if (hx > 0) x2 += dx;
    if (hy < 0) y1 += dy;
    if (hy > 0) y2 += dy;
    if (ev.altKey) {
      const cx = b0.x + b0.w / 2, cy = b0.y + b0.h / 2;
      if (hx < 0) x1 = cx + (x1 - cx) * 2, x2 = cx + (b0.w / 2) * 2 * 0 + x2;
      if (hx > 0) x1 = b0.x, x2 = cx + (x2 - cx) * 2;
      if (hy < 0) y1 = cy + (y1 - cy) * 2, y2 = b0.y + b0.h;
      if (hy > 0) y1 = b0.y, y2 = cy + (y2 - cy) * 2;
      if (hx === 0) { x1 = b0.x; x2 = b0.x + b0.w; }
      if (hy === 0) { y1 = b0.y; y2 = b0.y + b0.h; }
    }
    if ((ev.shiftKey || lockAspect) && hx && hy) {
      const ratio = b0.w / b0.h;
      let w = x2 - x1, h = y2 - y1;
      if (Math.abs(w) / Math.abs(h) > ratio) w = h * ratio; else h = w / ratio;
      if (hx < 0) x1 = x2 - w; else x2 = x1 + w;
      if (hy < 0) y1 = y2 - h; else y2 = y1 + h;
    }
    if (x2 < x1) { const t = x1; x1 = x2; x2 = t; }
    if (y2 < y1) { const t = y1; y1 = y2; y2 = t; }
    const nb = { x: x1, y: y1, w: Math.max(1, x2 - x1), h: Math.max(1, y2 - y1) };

    /* snap the moving edges */
    const targets = d.nodes.length ? snapTargets(d.nodes[0].n, d.nodes.map((o) => o.n.id)) : [];
    if (targets.length && !ev.metaKey) {
      const edgesX = [];
      if (hx < 0) edgesX.push({ v: nb.x, set: (v) => { nb.w += nb.x - v; nb.x = v; } });
      if (hx > 0) edgesX.push({ v: nb.x + nb.w, set: (v) => { nb.w = v - nb.x; } });
      const edgesY = [];
      if (hy < 0) edgesY.push({ v: nb.y, set: (v) => { nb.h += nb.y - v; nb.y = v; } });
      if (hy > 0) edgesY.push({ v: nb.y + nb.h, set: (v) => { nb.h = v - nb.y; } });
      const th = 6 / S.state.view.zoom;
      const candsX = [], candsY = [];
      targets.forEach((t) => { candsX.push(t.x, t.x + t.w / 2, t.x + t.w); candsY.push(t.y, t.y + t.h / 2, t.y + t.h); });
      /* simple snap: compare direct edges */
      let gx = null, gy = null;
      if (hx !== 0) {
        const edgeVal = hx < 0 ? nb.x : nb.x + nb.w;
        let best = null;
        candsX.forEach((c) => { const dd = c - edgeVal; if (Math.abs(dd) <= th && (!best || Math.abs(dd) < Math.abs(best.d))) best = { d: dd, c }; });
        if (best) { if (hx < 0) { nb.w -= best.d; nb.x += best.d; } else nb.w += best.d; gx = best.c; }
      }
      if (hy !== 0) {
        const edgeVal = hy < 0 ? nb.y : nb.y + nb.h;
        let best = null;
        candsY.forEach((c) => { const dd = c - edgeVal; if (Math.abs(dd) <= th && (!best || Math.abs(dd) < Math.abs(best.d))) best = { d: dd, c }; });
        if (best) { if (hy < 0) { nb.h -= best.d; nb.y += best.d; } else nb.h += best.d; gy = best.c; }
      }
      const items = [];
      if (gx != null) items.push({ type: "v", at: S.worldToScreen(gx, 0).x });
      if (gy != null) items.push({ type: "h", at: S.worldToScreen(0, gy).y });
      R.drawGuides(items);
    } else R.clearGuides();

    const sx = nb.w / b0.w, sy = nb.h / b0.h;
    d.nodes.forEach((o) => {
      const pAbs = parentAbsOf(o.n);
      const absX = nb.x + (o.abs.x - b0.x) * sx;
      const absY = nb.y + (o.abs.y - b0.y) * sy;
      o.n.x = absX - pAbs.x;
      o.n.y = absY - pAbs.y;
      o.n.w = Math.max(1, o.w * sx);
      o.n.h = Math.max(1, o.h * sy);
      if (o.n.type === "text") o.n.autoWidth = false;
    });
    R.renderNodes();
    R.renderOverlay();
    R.showSizeTag(`${U.round(nb.w)} × ${U.round(nb.h)}`);
    P.syncFields();
  }

  /* ------------------------------------------------------------------
     ROTATE
     ------------------------------------------------------------------ */
  function startRotate(e) {
    const nodes = S.selected();
    if (nodes.length !== 1) return;
    const n = nodes[0];
    const b = S.absBounds(n);
    const center = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const p = worldPoint(e);
    const startAngle = Math.atan2(p.y - center.y, p.x - center.x) * 180 / Math.PI;
    const startRot = n.rotation || 0;
    const move = (ev) => {
      const q = worldPoint(ev);
      let a = Math.atan2(q.y - center.y, q.x - center.x) * 180 / Math.PI;
      let rot = startRot + (a - startAngle);
      if (ev.shiftKey) rot = Math.round(rot / 15) * 15;
      n.rotation = Math.round(rot * 10) / 10;
      R.renderNodes(); R.renderOverlay();
      P.syncFields();
      R.showSizeTag(U.round(n.rotation) + "°");
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      R.hideSizeTag();
      S.commit("Rotate");
      App.render();
      P.renderDesign();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  /* ------------------------------------------------------------------
     DRAW NEW SHAPES
     ------------------------------------------------------------------ */
  function startDraw(tool, e) {
    const startW = worldPoint(e);
    const parent = tool === "frame" ? S.frameAt(startW.x, startW.y) : S.frameAt(startW.x, startW.y);
    const pAbs = parent ? S.abs(parent) : { x: 0, y: 0 };
    let node;
    if (tool === "polygon" || tool === "star") {
      node = S.createNode("path");
      node.name = S.uniqueName(tool === "star" ? "Star" : "Polygon");
      node.fill = { color: "#D9D9D9", opacity: 1 };
      node.stroke = { color: "#000000", opacity: 0, width: 1 };
      node.shapeKind = tool;
      node.closed = true;
    } else if (tool === "frame") {
      node = S.createNode("frame");
      node.name = S.uniqueName("Frame");
      node.fill = { color: "#FFFFFF", opacity: 1 };
    } else {
      node = S.createNode(tool);
    }
    node.x = startW.x - pAbs.x;
    node.y = startW.y - pAbs.y;
    node.w = 1; node.h = 1;
    if (tool === "line") node.h = 0;
    S.insert(node, parent ? parent.id : null);
    S.stale(); S.buildIndex();
    S.select([node.id]);
    App.render();
    P.renderDesign();

    drag = { type: "draw", node, startW, pAbs, tool, moved: false };

    const move = (ev) => {
      const w = worldPoint(ev);
      let x1 = Math.min(drag.startW.x, w.x), y1 = Math.min(drag.startW.y, w.y);
      let x2 = Math.max(drag.startW.x, w.x), y2 = Math.max(drag.startW.y, w.y);
      if (ev.shiftKey) {
        const s = Math.max(x2 - x1, y2 - y1);
        if (w.x < drag.startW.x) x1 = drag.startW.x - s; else x2 = drag.startW.x + s;
        if (w.y < drag.startW.y) y1 = drag.startW.y - s; else y2 = drag.startW.y + s;
      }
      if (ev.altKey) {
        const dx = Math.abs(w.x - drag.startW.x), dy = Math.abs(w.y - drag.startW.y);
        x1 = drag.startW.x - dx; x2 = drag.startW.x + dx;
        y1 = drag.startW.y - dy; y2 = drag.startW.y + dy;
      }
      drag.node.x = x1 - drag.pAbs.x;
      drag.node.y = y1 - drag.pAbs.y;
      drag.node.w = Math.max(1, x2 - x1);
      drag.node.h = tool === "line" ? Math.max(0, y2 - y1) : Math.max(1, y2 - y1);
      if (tool === "line") drag.node.lineDir = (w.x >= drag.startW.x) === (w.y >= drag.startW.y) ? "tlbr" : "trbl";
      if (drag.node.shapeKind) buildPolyPoints(drag.node);
      drag.moved = true;
      R.renderNodes(); R.renderOverlay();
      R.showSizeTag(`${U.round(drag.node.w)} × ${U.round(drag.node.h)}`);
      P.syncFields();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      R.hideSizeTag();
      const n = drag.node;
      if (!drag.moved || (n.w < 3 && n.h < 3)) {
        n.w = n.type === "line" ? 100 : 100;
        n.h = n.type === "line" ? 0 : 100;
      }
      if (n.shapeKind) buildPolyPoints(n);
      drag = null;
      S.commit("Add " + n.type);
      P.setTool("move");
      App.render();
      P.renderDesign();
      if (n.type === "frame") S.state.expanded[n.id] = true;
      P.renderLayers();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function buildPolyPoints(node) {
    const w = Math.max(1, node.w), h = Math.max(1, node.h);
    const pts = [];
    if (node.shapeKind === "polygon") {
      const n = 6, r = Math.min(w, h) / 2;
      for (let i = 0; i < n; i++) {
        const a = (-Math.PI / 2) + (i * 2 * Math.PI) / n;
        pts.push({ x: w / 2 + Math.cos(a) * r, y: h / 2 + Math.sin(a) * r * (h / Math.max(w, h)) * (w / Math.max(w, h)) });
      }
    } else {
      const n = 5, R1 = Math.min(w, h) / 2, R2 = R1 * 0.42;
      for (let i = 0; i < n * 2; i++) {
        const a = (-Math.PI / 2) + (i * Math.PI) / n;
        const r = i % 2 === 0 ? R1 : R2;
        pts.push({ x: w / 2 + Math.cos(a) * r, y: h / 2 + Math.sin(a) * r });
      }
    }
    node.points = pts;
  }

  /* ------------------------------------------------------------------
     PEN TOOL
     ------------------------------------------------------------------ */
  let pen = null;
  function handlePenDown(e) {
    const w = worldPoint(e);
    if (!pen) {
      pen = { points: [{ x: w.x, y: w.y }], path: null };
      const parent = S.frameAt(w.x, w.y);
      const pAbs = parent ? S.abs(parent) : { x: 0, y: 0 };
      const n = S.createNode("path");
      n.fill = null;
      n.stroke = { color: "#000000", opacity: 1, width: 2 };
      n.x = w.x - pAbs.x; n.y = w.y - pAbs.y; n.w = 1; n.h = 1;
      n.points = [{ x: 0, y: 0 }];
      S.insert(n, parent ? parent.id : null);
      S.stale(); S.buildIndex();
      pen.path = n; pen.parentAbs = pAbs; pen.absPts = [{ x: w.x, y: w.y }];
      S.select([n.id]);
      App.render();
      const mv = (ev) => {
        if (!pen) return;
        const q = worldPoint(ev);
        pen.hover = q;
        updatePenPath(q, false);
      };
      window.addEventListener("pointermove", mv);
      pen.mv = mv;
      return;
    }
    // add point
    pen.absPts.push({ x: w.x, y: w.y });
    updatePenPath(null, false);
    App.render();
  }

  function updatePenPath(hover, close) {
    if (!pen || !pen.path) return;
    const n = pen.path;
    const pts = pen.absPts.slice();
    if (hover) pts.push(hover);
    const b = U.boundsOfPoints(pts);
    n.x = b.x - pen.parentAbs.x;
    n.y = b.y - pen.parentAbs.y;
    n.w = Math.max(1, b.w);
    n.h = Math.max(1, b.h);
    n.points = pts.map((p) => ({ x: p.x - b.x, y: p.y - b.y }));
    R.renderNodes(); R.renderOverlay();
  }

  function finishPen() {
    if (!pen) return;
    const n = pen.path;
    window.removeEventListener("pointermove", pen.mv);
    const pts = pen.absPts;
    if (pts.length < 2) {
      S.remove([n.id]);
      App.render();
    } else {
      updatePenPath(null, true);
      S.commit("Add vector");
    }
    pen = null;
    R.hideSizeTag();
    P.setTool("move");
    App.render();
    P.renderDesign();
  }
  App.cancelPen = function () { if (pen) finishPen(); };

  /* ------------------------------------------------------------------
     MARQUEE
     ------------------------------------------------------------------ */
  function startMarquee(e, container) {
    const p0 = localPoint(e);
    const mq = document.getElementById("marquee");
    const startW = worldPoint(e);
    const scope = container || S.frameAt(startW.x, startW.y);
    const candidates = scope ? (scope.children || []) : S.page().nodes;
    const baseSel = e.shiftKey ? S.state.selection.slice() : [];
    let started = false;
    const move = (ev) => {
      const p1 = localPoint(ev);
      if (!started && Math.hypot(p1.x - p0.x, p1.y - p0.y) < 3) return;
      started = true;
      mq.style.display = "block";
      const x = Math.min(p0.x, p1.x), y = Math.min(p0.y, p1.y);
      const w = Math.abs(p1.x - p0.x), h = Math.abs(p1.y - p0.y);
      mq.style.left = x + "px"; mq.style.top = y + "px";
      mq.style.width = w + "px"; mq.style.height = h + "px";
      const rect = { x, y, w, h };
      const hit = [];
      candidates.forEach((n) => {
        if (n.visible === false || n.locked) return;
        const r = R.screenRect(n.id);
        if (r && r.w > 0.5 && U.rectsIntersect(rect, r)) hit.push(n.id);
      });
      S.state.selection = Array.from(new Set(baseSel.concat(hit)));
      R.renderNodes();
      R.renderOverlay();
      P.renderLayers();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      mq.style.display = "none";
      if (started) { P.renderDesign(); S.commit("Select"); }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  /* ------------------------------------------------------------------
     TEXT EDITING
     ------------------------------------------------------------------ */
  App.startTextEdit = function (id, isNew) {
    const n = S.find(id);
    if (!n || n.type !== "text") return;
    if (!n.text) n.text = "";
    S.state.editingId = id;
    S.state.selection = [id];
    const el = R.el(id);
    if (!el) return;
    R.renderOverlay();
    el.classList.add("editing");
    el.innerHTML = "";
    el.textContent = n.text;
    el.setAttribute("contenteditable", "true");
    el.style.cursor = "text";
    el.style.outline = "none";
    setTimeout(() => el.focus(), 0);
    el.focus();
    const sel = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(el);
    if (isNew) range.collapse(false);
    sel.removeAllRanges();
    sel.addRange(range);

    const onInput = () => {
      n.text = el.innerText.replace(/\n$/, "");
      if (n.autoWidth) { el.style.width = "max-content"; }
      P.syncFields();
    };
    const onBlur = () => { cleanup(); commitTextEdit(); };
    const onKey = (ev) => {
      ev.stopPropagation();
      if (ev.key === "Escape") { ev.preventDefault(); cleanup(); commitTextEdit(); }
    };
    function cleanup() {
      el.removeEventListener("input", onInput);
      el.removeEventListener("blur", onBlur);
      el.removeEventListener("keydown", onKey);
      el.removeAttribute("contenteditable");
      el.classList.remove("editing");
    }
    el.addEventListener("input", onInput);
    el.addEventListener("blur", onBlur);
    el.addEventListener("keydown", onKey);
    App._textCleanup = cleanup;
    P.renderDesign();
  };

  function commitTextEdit() {
    const id = S.state.editingId;
    if (!id) return;
    const n = S.find(id);
    const el = R.el(id);
    if (el && n) {
      n.text = (el.innerText || "").replace(/\n$/, "");
      if (n.type === "text" && !(n.text || "").trim()) {
        n.text = "";
        S.remove([n.id]);
      }
    }
    if (App._textCleanup) { try { App._textCleanup(); } catch (e) {} App._textCleanup = null; }
    S.state.editingId = null;
    if (S.state.tool === "text") P.setTool("move");
    S.commit("Edit text");
    R.renderNodes();
    if (!S.find(id)) { App.render(); P.renderDesign(); return; }
    R.renderOverlay();
    P.renderLayers();
    P.renderDesign();
  }
  App.commitTextEdit = commitTextEdit;

  /* ------------------------------------------------------------------
     COMMENTS
     ------------------------------------------------------------------ */
  function createComment(e) {
    const w = worldPoint(e);
    const n = S.createNode("rect", { name: "Comment" });
    Object.assign(n, { x: w.x, y: w.y, w: 24, h: 24, type: "ellipse", fill: { color: "#0d99ff", opacity: 1 }, isComment: true, text: "" });
    n.text = prompt("Leave a comment") || "";
    if (!n.text) return;
    S.insert(n, null);
    S.commit("Add comment");
    P.setTool("move");
    App.render();
    P.toast("Comment added");
  }

  /* ------------------------------------------------------------------
     ALIGN / DISTRIBUTE / FLIP
     ------------------------------------------------------------------ */
  App.align = function (dir) {
    const nodes = S.selected();
    if (!nodes.length) return;
    if (nodes.length === 1) {
      const parentE = S.parentOf(nodes[0].id);
      if (!parentE || !parentE.parent) return;
      const p = parentE.parent, n = nodes[0];
      const b = S.absBounds(n);
      if (dir === "left") n.x = 0;
      if (dir === "right") n.x = p.w - b.w;
      if (dir === "hcenter") n.x = (p.w - b.w) / 2;
      if (dir === "top") n.y = 0;
      if (dir === "bottom") n.y = p.h - b.h;
      if (dir === "vcenter") n.y = (p.h - b.h) / 2;
    } else {
      const b = S.selectionBounds();
      nodes.forEach((n) => {
        const nb = S.absBounds(n);
        const pAbs = parentAbsOf(n);
        if (dir === "left") n.x += b.x - nb.x;
        if (dir === "right") n.x += b.x + b.w - (nb.x + nb.w);
        if (dir === "hcenter") n.x += b.x + b.w / 2 - (nb.x + nb.w / 2);
        if (dir === "top") n.y += b.y - nb.y;
        if (dir === "bottom") n.y += b.y + b.h - (nb.y + nb.h);
        if (dir === "vcenter") n.y += b.y + b.h / 2 - (nb.y + nb.h / 2);
      });
    }
    S.commit("Align");
    App.render();
    P.renderDesign();
  };

  App.distribute = function (axis) {
    const nodes = S.selected();
    if (nodes.length < 3) return;
    const items = nodes.map((n) => ({ n, b: S.absBounds(n) }));
    items.sort((a, b) => (axis === "h" ? a.b.x - b.b.x : a.b.y - b.b.y));
    const first = items[0].b, last = items[items.length - 1].b;
    const total = axis === "h" ? (last.x + last.w) - first.x : (last.y + last.h) - first.y;
    const sum = items.reduce((s, it) => s + (axis === "h" ? it.b.w : it.b.h), 0);
    const gap = (total - sum) / (items.length - 1);
    let cursor = axis === "h" ? first.x : first.y;
    items.forEach((it) => {
      const cur = axis === "h" ? it.b.x : it.b.y;
      const d = cursor - cur;
      if (axis === "h") it.n.x += d; else it.n.y += d;
      cursor += (axis === "h" ? it.b.w : it.b.h) + gap;
    });
    S.commit("Distribute");
    App.render();
    P.renderDesign();
  };

  App.flip = function (axis) {
    S.selected().forEach((n) => {
      if (n.type === "path" && n.points) {
        n.points = n.points.map((p) => ({ x: axis === "h" ? n.w - p.x : p.x, y: axis === "v" ? n.h - p.y : p.y }));
      } else if (n.children) {
        n.children.forEach((c) => {
          if (axis === "h") c.x = n.w - c.x - c.w;
          else c.y = n.h - c.y - c.h;
        });
      }
    });
    S.commit("Flip");
    App.render();
  };

  /* ------------------------------------------------------------------
     LAYER COMMANDS + MENUS
     ------------------------------------------------------------------ */
  App.layerMenuItems = function () {
    const ids = S.state.selection;
    const one = ids.length === 1 ? S.find(ids[0]) : null;
    return [
      { label: "Copy", icon: "copy", shortcut: "⌘C", onClick: () => App.copy() },
      { label: "Paste here", shortcut: "⌘V", onClick: () => App.paste() },
      { label: "Duplicate", icon: "copy", shortcut: "⌘D", onClick: () => { S.duplicate(ids); S.commit("Duplicate"); App.render(); P.renderDesign(); } },
      { label: "Delete", icon: "trash", shortcut: "⌫", danger: true, onClick: () => App.deleteSelection() },
      { separator: true },
      { label: "Group selection", icon: "groupIcon", shortcut: "⌘G", onClick: () => App.group() },
      { label: "Ungroup", shortcut: "⇧⌘G", onClick: () => App.ungroup() },
      { label: "Frame selection", icon: "frame", shortcut: "⌥⌘G", onClick: () => App.frameSelection() },
      { separator: true },
      { label: "Bring to front", shortcut: "] ", onClick: () => { S.reorder(ids, "front"); S.commit("Reorder"); App.render(); } },
      { label: "Bring forward", shortcut: "⌘]", onClick: () => { S.reorder(ids, "forward"); S.commit("Reorder"); App.render(); } },
      { label: "Send backward", shortcut: "⌘[", onClick: () => { S.reorder(ids, "backward"); S.commit("Reorder"); App.render(); } },
      { label: "Send to back", shortcut: "[", onClick: () => { S.reorder(ids, "back"); S.commit("Reorder"); App.render(); } },
      { separator: true },
      ...(one ? [
        { label: one.locked ? "Unlock" : "Lock", icon: one.locked ? "unlock" : "lock", shortcut: "⇧⌘L", onClick: () => { one.locked = !one.locked; S.commit("Lock"); App.render(); P.renderLayers(); } },
        { label: one.visible === false ? "Show" : "Hide", icon: "eye", shortcut: "⇧⌘H", onClick: () => { one.visible = one.visible === false; S.commit("Visibility"); App.render(); P.renderLayers(); } },
      ] : []),
      { label: "Copy as SVG", icon: "code", onClick: () => App.copySvg() },
      { label: "Copy as CSS", icon: "code", onClick: () => App.copyCss() },
      { separator: true },
      { label: "Add auto layout", icon: "autolayoutV", shortcut: "⇧A", onClick: () => App.autoLayout() },
      { label: "Export…", icon: "exportIcon", onClick: () => App.exportSelection("png", 1) },
    ];
  };

  App.deleteSelection = function () {
    const ids = S.state.selection.slice();
    if (!ids.length) return;
    S.remove(ids);
    S.commit("Delete");
    App.render();
    P.renderDesign();
  };
  App.group = function () {
    const g = S.group(S.state.selection.slice());
    if (!g) { P.toast("Select layers with the same parent to group"); return; }
    S.state.expanded[g.id] = true;
    S.commit("Group");
    App.render();
    P.renderDesign();
  };
  App.ungroup = function () {
    S.ungroup(S.state.selection.slice());
    S.commit("Ungroup");
    App.render();
    P.renderDesign();
  };
  App.frameSelection = function () {
    const ids = S.state.selection.slice();
    if (!ids.length) return;
    const b = S.selectionBounds();
    const parentE = S.parentOf(ids[0]);
    const parent = parentE ? parentE.parent : null;
    const pAbs = parent ? S.abs(parent) : { x: 0, y: 0 };
    const f = S.createNode("frame");
    f.x = b.x - pAbs.x - 8; f.y = b.y - pAbs.y - 8;
    f.w = b.w + 16; f.h = b.h + 16;
    f.fill = { color: "#FFFFFF", opacity: 1 };
    S.insert(f, parent ? parent.id : null);
    S.stale(); S.buildIndex();
    ids.forEach((id) => {
      const e = S.parentOf(id);
      if (!e) return;
      const n = e.node;
      const a = S.abs(n);
      e.list.splice(e.list.indexOf(n), 1);
      S.stale();
      n.x = a.x - b.x + 8; n.y = a.y - b.y + 8;
      f.children.push(n);
    });
    S.state.selection = [f.id];
    S.state.expanded[f.id] = true;
    S.commit("Frame selection");
    App.render();
    P.renderDesign();
  };
  App.autoLayout = function () {
    S.selected().forEach((n) => { n.layout = { mode: "vertical", gap: 8, pad: 12, align: "start" }; });
    S.commit("Add auto layout");
    App.render();
    P.renderDesign();
  };
  App.copy = function () {
    const ids = S.state.selection;
    if (!ids.length) return;
    const payload = ids.map((id) => {
      const n = S.find(id);
      const c = JSON.parse(JSON.stringify(n));
      c._abs = S.abs(n);
      return c;
    });
    S.state.clipboard = payload;
    if (navigator.clipboard) { try { navigator.clipboard.writeText(JSON.stringify(payload)).catch(() => {}); } catch (e) {} }
    P.toast("Copied " + ids.length + " layer" + (ids.length > 1 ? "s" : ""));
  };
  App.paste = function (payload) {
    const data = payload || S.state.clipboard;
    if (!data || !data.length) return;
    const ids = [];
    data.forEach((d) => {
      const n = JSON.parse(JSON.stringify(d));
      const reid = (x) => { x.id = U.uid("n"); (x.children || []).forEach(reid); };
      reid(n);
      const abs = n._abs || { x: n.x, y: n.y };
      delete n._abs;
      const parent = S.frameAt(abs.x + 2, abs.y + 2);
      const pAbs = parent ? S.abs(parent) : { x: 0, y: 0 };
      n.x = abs.x + 16 - pAbs.x;
      n.y = abs.y + 16 - pAbs.y;
      S.insert(n, parent ? parent.id : null);
      ids.push(n.id);
    });
    S.stale(); S.buildIndex();
    S.state.selection = ids;
    S.commit("Paste");
    App.render();
    P.renderDesign();
  };
  App.addNodeAtCenter = function (type) {
    const ca = canvasArea();
    const w = S.screenToWorld(ca.clientWidth / 2, ca.clientHeight / 2);
    const n = S.createNode(type);
    n.x = w.x - 50; n.y = w.y - 50;
    if (type === "text") { n.w = 100; n.h = 24; n.text = "Text"; }
    if (type === "line") { n.h = 0; }
    const parent = S.frameAt(w.x, w.y);
    if (parent) { const p = S.abs(parent); n.x = w.x - p.x - 50; n.y = w.y - p.y - 50; }
    S.insert(n, parent ? parent.id : null);
    S.stale(); S.buildIndex();
    S.select([n.id]);
    S.commit("Add " + type);
    App.render();
    P.renderDesign();
  };
  App.createPresetFrame = function (w, h, name) {
    const nodes = S.page().nodes;
    let x = 0;
    if (nodes.length) {
      const maxX = Math.max(...nodes.map((n) => S.absBounds(n).x + S.absBounds(n).w));
      x = maxX + 80;
    }
    const f = S.createNode("frame", { name: S.uniqueName(name) });
    f.x = x; f.y = 0; f.w = w; f.h = h;
    S.insert(f, null);
    S.select([f.id]);
    S.commit("Add frame");
    App.render();
    P.renderDesign();
    App.zoomToSelection();
  };

  /* ------------------------------------------------------------------
     KEYBOARD
     ------------------------------------------------------------------ */
  window.addEventListener("keydown", (e) => {
    const tag = (e.target.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || e.target.isContentEditable;
    const mod = e.metaKey || e.ctrlKey;

    if (e.code === "Space" && !typing && !spaceDown) {
      spaceDown = true;
      canvasArea().classList.add("hand");
      e.preventDefault();
      return;
    }
    if (typing) return;
    if (S.state.editingId) return;

    const k = e.key.toLowerCase();

    if (mod && k === "z") { e.preventDefault(); e.shiftKey ? App.redo() : App.undo(); return; }
    if (mod && k === "y") { e.preventDefault(); App.redo(); return; }
    if (mod && k === "d") { e.preventDefault(); S.duplicate(S.state.selection); S.commit("Duplicate"); App.render(); P.renderDesign(); return; }
    if (mod && k === "g") { e.preventDefault(); e.shiftKey ? App.ungroup() : App.group(); return; }
    if (mod && e.altKey && k === "g") { e.preventDefault(); App.frameSelection(); return; }
    if (mod && k === "a") { e.preventDefault(); S.select(S.page().nodes.map((n) => n.id)); App.render(); P.renderDesign(); return; }
    if (mod && k === "c") { App.copy(); return; }
    if (mod && k === "x") { App.copy(); App.deleteSelection(); return; }
    if (mod && k === "v") { App.paste(); return; }
    if (mod && k === "]") { e.preventDefault(); S.reorder(S.state.selection, e.shiftKey ? "front" : "forward"); S.commit("Reorder"); App.render(); return; }
    if (mod && k === "[") { e.preventDefault(); S.reorder(S.state.selection, e.shiftKey ? "back" : "backward"); S.commit("Reorder"); App.render(); return; }
    if (mod && k === "0") { e.preventDefault(); App.setZoom(1); return; }
    if (mod && k === "\\") { e.preventDefault(); document.getElementById("left-panel").classList.toggle("hidden"); document.getElementById("right-panel").classList.toggle("hidden"); setTimeout(() => { R.renderOverlay(); App.zoomToFit(); }, 30); return; }
    if (mod && k === "s") { e.preventDefault(); App.saveLocal(true); return; }
    if (mod && k === "k") { e.preventDefault(); P.toast("Quick actions — try ⌘/ for all shortcuts"); return; }
    if (mod && k === "/") { e.preventDefault(); App.showShortcuts(); return; }
    if (mod && k === "n") { e.preventDefault(); App.newFile(); return; }

    if (e.key === "Shift") return;
    if (e.shiftKey && e.code === "Digit0") { App.setZoom(1); return; }
    if (e.shiftKey && e.code === "Digit1") { App.zoomToFit(); return; }
    if (e.shiftKey && e.code === "Digit2") { App.zoomToSelection(); return; }
    if (e.shiftKey && k === "h") { App.flip("h"); return; }
    if (e.shiftKey && k === "v") { App.flip("v"); return; }
    if (e.shiftKey && k === "a") { App.autoLayout(); return; }
    if (k === "=" || k === "+") { App.zoomBy(1.25); return; }
    if (k === "-" || k === "_") { App.zoomBy(0.8); return; }
    if (k === "delete" || k === "backspace") { e.preventDefault(); App.deleteSelection(); return; }
    if (k === "escape") {
      if (pen) { App.cancelPen(); return; }
      const selOne = S.state.selection.length === 1 ? S.find(S.state.selection[0]) : null;
      const pe = selOne ? S.parentOf(selOne.id) : null;
      if (pe && pe.parent) {
        S.select([pe.parent.id]);
        App.render();
        P.renderDesign();
        return;
      }
      S.clearSelection();
      App.render();
      P.renderDesign();
      P.setTool("move");
      return;
    }
    if (k === "enter" && pen) { finishPen(); return; }
    if (k === "enter" && S.state.selection.length === 1) {
      const n = S.find(S.state.selection[0]);
      if (n && n.type === "text") { App.startTextEdit(n.id); return; }
    }

    const nudges = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
    if (nudges[k]) {
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      S.selected().forEach((n) => { n.x += nudges[k][0] * step; n.y += nudges[k][1] * step; });
      App.renderCanvas();
      R.renderOverlay();
      S.commit("Nudge");
      return;
    }

    if (!mod && !e.altKey) {
      const tools = { v: "move", f: "frame", r: "rect", o: "ellipse", l: "line", t: "text", p: "pen", h: "hand", c: "comment" };
      if (tools[k]) { P.setTool(tools[k]); return; }
      if (k === "a") { P.setTool("frame"); return; }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") {
      spaceDown = false;
      canvasArea().classList.remove("hand");
    }
  });

  /* ------------------------------------------------------------------
     CANVAS EVENTS: wheel, dblclick, contextmenu, hover
     ------------------------------------------------------------------ */
  canvasArea().addEventListener("wheel", (e) => {
    e.preventDefault();
    const v = S.state.view;
    if (e.ctrlKey || e.metaKey) {
      const p = localPoint(e);
      const factor = Math.exp(-e.deltaY * 0.0018);
      App.setZoom(v.zoom * factor, p);
    } else {
      v.x -= e.deltaX;
      v.y -= e.deltaY;
      R.renderView();
      R.renderOverlay();
    }
  }, { passive: false });

  canvasArea().addEventListener("dblclick", (e) => {
    const node = nodeFromEvent(e);
    if (!node) return;
    if (node.type === "text") {
      App.startTextEdit(node.id);
      return;
    }
    S.select([node.id], e.shiftKey);
    App.render();
    P.renderDesign();
  });

  canvasArea().addEventListener("pointermove", (e) => {
    if (drag) return;
    const node = nodeFromEvent(e);
    const id = node ? node.id : null;
    if (id !== S.state.hoverId) {
      S.state.hoverId = id;
      R.renderOverlay();
      canvasArea().style.cursor = "";
    }
  });
  canvasArea().addEventListener("pointerleave", () => {
    if (S.state.hoverId) { S.state.hoverId = null; R.renderOverlay(); }
  });

  canvasArea().addEventListener("contextmenu", (e) => {
    e.preventDefault();
    const node = nodeFromEvent(e);
    if (node) {
      if (!S.isSelected(node.id)) {
        S.select([selectTarget(node, false).id]);
        App.render();
        P.renderLayers();
        P.renderDesign();
      }
      P.openMenu(App.layerMenuItems(), e.clientX, e.clientY);
    } else {
      P.openMenu([
        { label: "Paste", shortcut: "⌘V", icon: "copy", onClick: () => App.paste() },
        { label: "Select all", shortcut: "⌘A", onClick: () => { S.select(S.page().nodes.map((n) => n.id)); App.render(); P.renderDesign(); } },
        { separator: true },
        { label: "Frame", icon: "frame", shortcut: "F", onClick: () => P.setTool("frame") },
        { label: "Rectangle", icon: "square", shortcut: "R", onClick: () => P.setTool("rect") },
        { label: "Text", icon: "text", shortcut: "T", onClick: () => P.setTool("text") },
        { separator: true },
        { label: "Zoom to fit", shortcut: "⇧1", onClick: () => App.zoomToFit() },
        { label: "Add page", onClick: () => { S.state.doc.pages.push({ id: U.uid("p"), name: "Page " + (S.state.doc.pages.length + 1), nodes: [] }); App.fullRender(); } },
      ], e.clientX, e.clientY);
    }
  });

  /* ------------------------------------------------------------------
     UNDO / REDO + persistence hooks
     ------------------------------------------------------------------ */
  App.undo = function () {
    if (S.undo()) { App.fullRender(); R.renderOverlay(); }
  };
  App.redo = function () {
    if (S.redo()) { App.fullRender(); R.renderOverlay(); }
  };

  window.App = App;
})();
