/* ============================================================
   state.js — document model, selection, history
   ============================================================ */
(function () {
  const S = {};

  S.state = {
    doc: null,
    selection: [],
    tool: "move",
    view: { x: 0, y: 0, zoom: 1 },
    editingId: null,
    hoverId: null,
    hoverFrameId: null,
    clipboard: null,
    undoStack: [],
    redoStack: [],
    expanded: {},
    showGrid: false,
    savedAt: 0,
  };

  S.textDefaults = {
    fontFamily: "Inter",
    fontWeight: 400,
    fontSize: 14,
    lineHeight: 1.4,
    letterSpacing: 0,
    textAlign: "left",
  };

  S.typeNames = {
    frame: "Frame", group: "Group", rect: "Rectangle", ellipse: "Ellipse",
    line: "Line", text: "Text", path: "Vector", image: "Image",
  };

  /* ---------- doc ---------- */
  S.newDoc = function () {
    return {
      id: U.uid("doc"),
      name: "Untitled",
      pages: [{ id: U.uid("p"), name: "Page 1", nodes: [] }],
      currentPage: 0,
      styles: { colors: [], text: [], effects: [] },
    };
  };

  S.page = function () {
    const d = S.state.doc;
    return d.pages[d.currentPage];
  };

  S.setDoc = function (doc) {
    S.state.doc = doc;
    S.state.selection = [];
    S.state.editingId = null;
    S.state.undoStack = [];
    S.state.redoStack = [];
    S.state.expanded = {};
  };

  /* ---------- tree helpers ---------- */
  S.walk = function (fn, nodes, parent) {
    (nodes || S.page().nodes).forEach((n) => {
      fn(n, parent);
      if (n.children) S.walk(fn, n.children, n);
    });
  };

  S.buildIndex = function () {
    const idx = new Map();
    const rec = (list, parent) => {
      list.forEach((n, i) => {
        idx.set(n.id, { node: n, parent, list, index: i });
        if (n.children) rec(n.children, n);
      });
    };
    rec(S.page().nodes, null);
    S._idx = idx;
    S._idxStale = false;
    return idx;
  };

  S.find = function (id) {
    if (!S._idx || S._idxStale) S.buildIndex();
    const e = S._idx.get(id);
    return e ? e.node : null;
  };
  S.parentOf = function (id) {
    if (!S._idx || S._idxStale) S.buildIndex();
    const e = S._idx.get(id);
    return e ? { node: e.node, parent: e.parent, list: e.list, index: e.index } : null;
  };
  S.stale = function () { S._idxStale = true; };

  S.abs = function (node) {
    let x = node.x, y = node.y;
    let p = node;
    for (;;) {
      const e = S.parentOf(p.id);
      if (!e || !e.parent) break;
      x += e.parent.x; y += e.parent.y; p = e.parent;
    }
    return { x, y };
  };

  S.ancestors = function (id) {
    const out = [];
    let cur = id;
    for (;;) {
      const e = S.parentOf(cur);
      if (!e || !e.parent) break;
      out.push(e.parent);
      cur = e.parent.id;
    }
    return out;
  };

  /* ---------- selection ---------- */
  S.selected = function () {
    return S.state.selection.map((id) => S.find(id)).filter(Boolean);
  };
  S.isSelected = function (id) { return S.state.selection.includes(id); };
  S.select = function (ids, additive) {
    let next = Array.isArray(ids) ? ids.slice() : ids ? [ids] : [];
    if (additive) {
      const set = new Set(S.state.selection);
      next.forEach((id) => (set.has(id) ? set.delete(id) : set.add(id)));
      next = Array.from(set);
    }
    S.state.selection = next.filter((id) => !!S.find(id));
    S.state.editingId = null;
  };
  S.clearSelection = function () { S.state.selection = []; S.state.editingId = null; };

  /* ---------- naming ---------- */
  S.uniqueName = function (base) {
    let i = 1;
    const names = new Set();
    S.walk((n) => names.add(n.name));
    while (names.has(base + " " + i)) i++;
    return base + " " + i;
  };

  /* ---------- creation ---------- */
  S.createNode = function (type, opts) {
    const n = {
      id: U.uid("n"),
      type,
      name: opts && opts.name ? opts.name : S.uniqueName(S.typeNames[type] || "Layer"),
      x: 0, y: 0, w: 100, h: 100,
      rotation: 0,
      opacity: 1,
      visible: true,
      locked: false,
      radius: 0,
      fill: { color: "#D9D9D9", opacity: 1 },
      stroke: null,
      effects: [],
      blendMode: "normal",
    };
    if (type === "frame") {
      n.fill = { color: "#FFFFFF", opacity: 1 };
      n.clipsContent = true;
      n.children = [];
    } else if (type === "group") {
      n.fill = null;
      n.children = [];
    } else if (type === "text") {
      n.fill = { color: "#000000", opacity: 1 };
      Object.assign(n, S.textDefaults);
      n.text = opts && opts.text != null ? opts.text : "Text";
      n.w = 120; n.h = 20;
      n.autoWidth = true;
    } else if (type === "line") {
      n.fill = null;
      n.stroke = { color: "#000000", opacity: 1, width: 1 };
      n.lineDir = "tlbr";
      n.h = 0;
    } else if (type === "path") {
      n.fill = null;
      n.stroke = { color: "#000000", opacity: 1, width: 2 };
      n.points = [];
      n.closed = false;
    }
    if (opts) Object.assign(n, opts);
    if (type === "text" && opts && opts.fill) n.fill = opts.fill;
    return n;
  };

  S.insert = function (node, parentId, index) {
    let list, parent = null;
    if (parentId) {
      parent = S.find(parentId);
      if (!parent.children) parent.children = [];
      list = parent.children;
    } else {
      list = S.page().nodes;
    }
    if (index == null || index < 0 || index > list.length) list.push(node);
    else list.splice(index, 0, node);
    S.stale();
    return node;
  };

  S.remove = function (ids) {
    ids.forEach((id) => {
      const e = S.parentOf(id);
      if (e) e.list.splice(e.list.indexOf(e.node), 1);
    });
    S.state.selection = S.state.selection.filter((id) => !ids.includes(id));
    S.stale();
  };

  S.cloneNode = function (node, deep = true) {
    const c = JSON.parse(JSON.stringify(node));
    const reid = (n) => {
      n.id = U.uid("n");
      if (n.children) n.children.forEach(reid);
    };
    reid(c);
    return c;
  };

  S.duplicate = function (ids, offset = 10) {
    const newIds = [];
    ids.forEach((id) => {
      const e = S.parentOf(id);
      if (!e) return;
      const c = S.cloneNode(e.node);
      c.x += offset; c.y += offset;
      c.name = e.node.name.replace(/ \d+$/, "") + " copy";
      e.list.splice(e.index + 1, 0, c);
      newIds.push(c.id);
    });
    S.stale();
    if (newIds.length) S.state.selection = newIds;
    return newIds;
  };

  /* ---------- geometry ---------- */
  S.absBounds = function (node) {
    const p = S.abs(node);
    if (!node.rotation) return { x: p.x, y: p.y, w: node.w, h: node.h };
    const cx = node.w / 2, cy = node.h / 2;
    const pts = [[0, 0], [node.w, 0], [node.w, node.h], [0, node.h]].map(([x, y]) => {
      const r = U.rot(x - cx, y - cy, node.rotation);
      return { x: p.x + cx + r.x, y: p.y + cy + r.y };
    });
    return U.boundsOfPoints(pts);
  };

  S.selectionBounds = function () {
    const nodes = S.selected();
    if (!nodes.length) return null;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    nodes.forEach((n) => {
      const b = S.absBounds(n);
      x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y);
      x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h);
    });
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  };

  S.worldToScreen = function (x, y) {
    const v = S.state.view;
    return { x: x * v.zoom + v.x, y: y * v.zoom + v.y };
  };
  S.screenToWorld = function (x, y) {
    const v = S.state.view;
    return { x: (x - v.x) / v.zoom, y: (y - v.y) / v.zoom };
  };

  /* find if a world point lies inside a frame (deepest) */
  S.frameAt = function (wx, wy, excludeId) {
    let found = null;
    const rec = (list, parentFrame) => {
      list.forEach((n) => {
        if (n.type === "frame" && n.visible && n.id !== excludeId) {
          const p = S.abs(n);
          if (wx >= p.x && wx <= p.x + n.w && wy >= p.y && wy <= p.y + n.h) {
            found = n;
            if (n.children) rec(n.children, n);
          }
        }
      });
    };
    rec(S.page().nodes, null);
    return found;
  };

  /* ---------- ordering ---------- */
  S.reorder = function (ids, dir) {
    ids.forEach((id) => {
      const e = S.parentOf(id);
      if (!e) return;
      const i = e.list.indexOf(e.node);
      let t = i;
      if (dir === "front") t = e.list.length - 1;
      else if (dir === "back") t = 0;
      else if (dir === "forward") t = Math.min(e.list.length - 1, i + 1);
      else if (dir === "backward") t = Math.max(0, i - 1);
      e.list.splice(i, 1);
      e.list.splice(t, 0, e.node);
    });
    S.stale();
  };

  S.group = function (ids) {
    ids = Array.from(new Set(ids)).filter((id) => S.find(id));
    if (!ids.length) return null;
    const firstParent = S.parentOf(ids[0]).parent;
    const sameParent = ids.every((id) => {
      const e = S.parentOf(id);
      return e && (e.parent ? e.parent.id : null) === (firstParent ? firstParent.id : null);
    });
    if (!sameParent) return null;
    const parentAbs = firstParent ? S.abs(firstParent) : { x: 0, y: 0 };
    const nodes = ids.map((id) => S.find(id));
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    nodes.forEach((n) => {
      const b = S.absBounds(n);
      x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y);
      x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h);
    });
    const g = S.createNode("group");
    g.x = x1 - parentAbs.x; g.y = y1 - parentAbs.y;
    g.w = x2 - x1; g.h = y2 - y1;
    const entries = ids.map((id) => ({ id, e: S.parentOf(id) })).filter((o) => o.e);
    const maxIndex = Math.max(...entries.map((o) => o.e.index));
    const list = entries[0].e.list;
    const insertIdx = list.filter((n, i) => i < maxIndex && !ids.includes(n.id)).length;
    entries.sort((a, b) => a.e.index - b.e.index).forEach((o) => {
      const n = o.e.node;
      const a = S.abs(n);
      const i = o.e.list.indexOf(n);
      o.e.list.splice(i, 1);
      S.stale();
      n.x = a.x - x1; n.y = a.y - y1;
      g.children.push(n);
    });
    S.placeInto(g, firstParent, insertIdx);
    S.state.selection = [g.id];
    S.stale();
    return g;
  };

  S.placeInto = function (node, parent, index) {
    const list = parent ? parent.children : S.page().nodes;
    if (index == null || index >= list.length) list.push(node);
    else list.splice(index, 0, node);
    S.stale();
  };

  S.ungroup = function (ids) {
    const out = [];
    ids.forEach((id) => {
      const e = S.parentOf(id);
      if (!e) return;
      const n = e.node;
      if (!n.children) return;
      const idx = e.index;
      e.list.splice(idx, 1);
      n.children.forEach((c, i) => {
        c.x += n.x; c.y += n.y;
        e.list.splice(idx + i, 0, c);
        out.push(c.id);
      });
    });
    S.stale();
    if (out.length) S.state.selection = out;
  };

  /* ---------- history ---------- */
  S.snapshot = function () {
    return JSON.stringify(S.state.doc);
  };
  S.commit = function (label) {
    const snap = S.snapshot();
    const last = S.state.undoStack[S.state.undoStack.length - 1];
    if (last && last.snap === snap) return;
    S.state.undoStack.push({ snap, label: label || "Edit" });
    if (S.state.undoStack.length > 120) S.state.undoStack.shift();
    S.state.redoStack.length = 0;
    S.state.savedAt = Date.now();
  };
  S.undo = function () {
    if (!S.state.undoStack.length) return false;
    const cur = S.state.undoStack.pop();
    S.state.redoStack.push({ snap: S.snapshot(), label: cur.label });
    S.state.doc = JSON.parse(cur.snap);
    S.state.selection = S.state.selection.filter((id) => !!S.find(id));
    S.stale(); S.buildIndex();
    return true;
  };
  S.redo = function () {
    if (!S.state.redoStack.length) return false;
    const cur = S.state.redoStack.pop();
    S.state.undoStack.push({ snap: S.snapshot(), label: cur.label });
    S.state.doc = JSON.parse(cur.snap);
    S.state.selection = S.state.selection.filter((id) => !!S.find(id));
    S.stale(); S.buildIndex();
    return true;
  };

  window.S = S;
})();
