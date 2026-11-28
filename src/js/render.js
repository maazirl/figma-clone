/* ============================================================
   render.js — draws the document into the DOM + overlay chrome
   ============================================================ */
(function () {
  const R = {};
  R.els = new Map();     // id -> element
  R.overlayEls = new Map();

  const world = () => document.getElementById("world");
  const overlay = () => document.getElementById("overlay");
  const guidesEl = () => document.getElementById("guides");
  const canvasArea = () => document.getElementById("canvas-area");

  const TYPE_CLASS = {
    frame: "node-frame", group: "node-group", rect: "node-shape node-rect",
    ellipse: "node-shape node-ellipse", line: "node-shape node-line",
    path: "node-shape node-path", text: "node-text", image: "node-shape",
  };

  function fillCss(fill) {
    if (!fill || fill.visible === false) return "transparent";
    if (fill.type === "gradient") {
      return `linear-gradient(${fill.angle || 180}deg, ${U.rgba(fill.from, fill.opacity)}, ${U.rgba(fill.to, fill.opacity)})`;
    }
    return U.rgba(fill.color, fill.opacity);
  }
  R.fillCss = fillCss;

  function strokeCss(stroke) {
    if (!stroke || stroke.opacity === 0) return "";
    return `inset 0 0 0 ${Math.max(0.3, stroke.width)}px ${U.rgba(stroke.color, stroke.opacity)}`;
  }

  function effectsCss(node) {
    const sh = [];
    (node.effects || []).forEach((e) => {
      if (e.visible === false) return;
      if (e.type === "shadow" || e.type === "inner-shadow") {
        sh.push(`${e.inset ? "inset " : ""}${e.x}px ${e.y}px ${e.blur}px ${e.spread || 0}px ${U.rgba(e.color, e.opacity)}`);
      }
    });
    return sh.join(", ");
  }

  /* ---------------- node element ---------------- */
  function makeNode(node) {
    const div = document.createElement("div");
    div.className = "node " + (TYPE_CLASS[node.type] || "");
    div.dataset.id = node.id;
    div.dataset.type = node.type;
    if (node.visible === false) div.classList.add("hidden");

    const st = div.style;
    const off = R._offsets && R._offsets[node.id];
    st.left = (off ? off.x : node.x) + "px";
    st.top = (off ? off.y : node.y) + "px";
    st.width = Math.max(0, node.w) + "px";
    st.height = Math.max(0, node.h) + "px";
    if (node.rotation) st.transform = `rotate(${node.rotation}deg)`;
    if (node.opacity != null && node.opacity !== 1) st.opacity = node.opacity;
    if (node.blendMode && node.blendMode !== "normal") st.mixBlendMode = node.blendMode;
    if (node.locked) { st.pointerEvents = "none"; }

    if (node.type === "frame") {
      const label = document.createElement("div");
      label.className = "frame-label";
      label.textContent = node.name;
      div.appendChild(label);

      const content = document.createElement("div");
      content.className = "frame-content";
      content.style.cssText = "position:absolute;inset:0;";
      content.style.overflow = node.clipsContent === false ? "visible" : "hidden";
      if (node.radius) content.style.borderRadius = node.radius + "px";
      content.style.background = node.fill ? fillCss(node.fill) : "transparent";
      const stroke = strokeCss(node.stroke);
      if (stroke) content.style.boxShadow = stroke;
      const fx = effectsCss(node);
      if (fx) content.style.boxShadow = (content.style.boxShadow ? content.style.boxShadow + ", " : "") + fx;
      (node.children || []).forEach((c) => content.appendChild(makeNode(c)));
      div.appendChild(content);
    } else if (node.type === "group") {
      (node.children || []).forEach((c) => div.appendChild(makeNode(c)));
    } else if (node.type === "rect" || node.type === "ellipse") {
      if (node.type === "ellipse") st.borderRadius = "50%";
      else if (node.radius) st.borderRadius = node.radius + "px";
      st.background = fillCss(node.fill);
      const stroke = strokeCss(node.stroke);
      if (stroke) st.boxShadow = stroke;
      const fx = effectsCss(node);
      if (fx) st.boxShadow = (st.boxShadow ? st.boxShadow + ", " : "") + fx;
    } else if (node.type === "text") {
      st.color = fillCss(node.fill);
      st.fontFamily = node.fontFamily + ', Inter, -apple-system, "Segoe UI", Roboto, sans-serif';
      st.fontSize = node.fontSize + "px";
      st.fontWeight = node.fontWeight;
      st.lineHeight = node.lineHeight;
      st.letterSpacing = (node.letterSpacing || 0) + "px";
      st.textAlign = node.textAlign || "left";
      st.whiteSpace = "pre-wrap";
      st.wordBreak = "break-word";
      st.display = "flex";
      st.flexDirection = "column";
      st.justifyContent = node.textAlignVertical === "center" ? "center" : node.textAlignVertical === "bottom" ? "flex-end" : "flex-start";
      const span = document.createElement("span");
      span.textContent = node.text || "";
      if (node.textDecoration === "underline") span.style.textDecoration = "underline";
      if (node.textDecoration === "strikethrough") span.style.textDecoration = "line-through";
      div.appendChild(span);
      if (node.autoWidth) {
        st.width = "max-content";
        st.whiteSpace = "pre";
      }
      if (node.effects && node.effects.length) {
        const fx = effectsCss(node);
        if (fx) st.textShadow = fx.replace(/^inset /, "");
      }
    } else if (node.type === "line") {
      const x1 = 0;
      div.innerHTML =
        `<svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 ${Math.max(0.01, node.w)} ${Math.max(0.01, node.h)}">` +
        `<line x1="${x1}" y1="${node.lineDir === "trbl" ? node.h : 0}" x2="${node.w}" y2="${node.lineDir === "trbl" ? 0 : node.h}" ` +
        `stroke="${U.rgba(node.stroke ? node.stroke.color : "#000", node.stroke ? node.stroke.opacity : 1)}" stroke-width="${node.stroke ? node.stroke.width : 1}" />` +
        `</svg>`;
      const svg = div.firstChild;
      svg.style.overflow = "visible";
    } else if (node.type === "path") {
      const pts = (node.points || []).map((p) => `${p.x},${p.y}`).join(" ");
      const fc = node.closed ? U.rgba(node.fill ? node.fill.color : "#000", node.fill ? node.fill.opacity : 1) : "none";
      div.innerHTML =
        `<svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 ${Math.max(0.01, node.w)} ${Math.max(0.01, node.h)}" style="overflow:visible">` +
        `<polyline points="${pts}" fill="${fc}" stroke="${U.rgba(node.stroke ? node.stroke.color : "#000", node.stroke ? node.stroke.opacity : 1)}" ` +
        `stroke-width="${node.stroke ? node.stroke.width : 1}" stroke-linejoin="round" stroke-linecap="round" />` +
        `</svg>`;
    } else if (node.type === "image") {
      st.background = `url(${node.src || ""}) center/cover no-repeat, repeating-conic-gradient(#eee 0% 25%, #ccc 0% 50%) 50%/12px 12px`;
      if (node.radius) st.borderRadius = node.radius + "px";
    }
    return div;
  }

  /* ---------------- main render ---------------- */
  R.renderView = function () {
    const v = S.state.view;
    world().style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.zoom})`;
    world().style.setProperty("--inv", String(1 / v.zoom));
    document.getElementById("zoomPillValue").textContent = Math.round(v.zoom * 100) + "%";
    document.getElementById("zoomValue").textContent = Math.round(v.zoom * 100) + "%";
    if (window.Presence) window.Presence.layout();
  };

  /* auto-layout — computes render-only offsets (model coords stay untouched) */
  R._offsets = {};
  R.computeLayouts = function (nodes) {
    (nodes || S.page().nodes).forEach((n) => {
      if (n.children) R.computeLayouts(n.children);
      if (n.layout && n.layout.mode && n.children && n.children.length) {
        const L = n.layout;
        const pad = L.pad == null ? 0 : L.pad;
        const gap = L.gap == null ? 0 : L.gap;
        const align = L.align || "start";
        let cursor = pad;
        n.children.forEach((c) => {
          if (c.visible === false) return;
          if (L.mode === "vertical") {
            const x = align === "center" ? (n.w - c.w) / 2 : align === "end" ? n.w - pad - c.w : pad;
            R._offsets[c.id] = { x, y: cursor };
            cursor += c.h + gap;
          } else {
            const y = align === "center" ? (n.h - c.h) / 2 : align === "end" ? n.h - pad - c.h : pad;
            R._offsets[c.id] = { x: cursor, y };
            cursor += c.w + gap;
          }
        });
      }
    });
  };

  R.renderNodes = function () {
    R._offsets = {};
    R.computeLayouts();
    const w = world();
    U.clear(w);
    R.els.clear();
    const frag = document.createDocumentFragment();
    S.page().nodes.forEach((n) => {
      const el = makeNode(n);
      R.els.set(n.id, el);
      frag.appendChild(el);
    });
    w.appendChild(frag);
    R.indexEls(S.page().nodes);
    requestAnimationFrame(() => R.measureText());
  };

  R.indexEls = function (nodes) {
    nodes.forEach((n) => {
      const el = R.els.get(n.id) || world().querySelector(`[data-id="${n.id}"]`);
      if (el) R.els.set(n.id, el);
      if (n.children) R.indexEls(n.children);
    });
  };

  R.el = function (id) {
    return R.els.get(id) || world().querySelector(`[data-id="${id}"]`);
  };

  /* text auto sizing — measures and writes back to the model (no re-render) */
  R.measureText = function () {
    let changed = false;
    S.walk((n) => {
      if (n.type !== "text") return;
      const el = R.el(n.id);
      if (!el) return;
      if (n.autoWidth) {
        const w = Math.ceil(el.scrollWidth || el.getBoundingClientRect().width);
        if (w && Math.abs(w - n.w) > 0.5) { n.w = w; el.style.width = "max-content"; changed = true; }
      }
      const h = Math.ceil(el.scrollHeight);
      if (h && Math.abs(h - n.h) > 0.5) { n.h = h; el.style.height = h + "px"; changed = true; }
    });
    if (changed) { S.stale(); R.renderOverlay(); }
  };

  R.render = function () {
    R.renderView();
    R.renderNodes();
    R.renderOverlay();
  };

  /* ---------------- screen geometry ---------------- */
  R.screenRect = function (id) {
    const el = R.el(id);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const c = canvasArea().getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
  };

  R.unionRects = function (rects) {
    if (!rects.length) return null;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    rects.forEach((r) => {
      x1 = Math.min(x1, r.x); y1 = Math.min(y1, r.y);
      x2 = Math.max(x2, r.x + r.w); y2 = Math.max(y2, r.y + r.h);
    });
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  };

  /* ---------------- overlay (selection chrome) ---------------- */
  R.renderOverlay = function () {
    const ov = overlay();
    U.clear(ov);
    R.overlayEls.clear();
    if (S.state.editingId) return;

    const ids = S.state.selection.filter((id) => S.find(id));
    U.$$(".node-frame.selected").forEach((e) => e.classList.remove("selected"));
    ids.forEach((id) => { const n = S.find(id); const el = n && n.type === "frame" && R.el(id); if (el) el.classList.add("selected"); });

    // hover outline (not for selected nodes)
    if (S.state.hoverId && !ids.includes(S.state.hoverId) && S.state.tool === "move") {
      const r = R.screenRect(S.state.hoverId);
      const hn = S.find(S.state.hoverId);
      if (r && hn && r.w > 0.3) {
        const box = U.el("div", { class: "sel-box" });
        const o = U.el("div", { class: "outline" });
        o.style.borderColor = "rgba(13,153,255,.9)";
        box.appendChild(o);
        box.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;`;
        ov.appendChild(box);
        if (hn.type === "frame") {
          const lab = U.el("div", { text: hn.name });
          lab.style.cssText = "position:absolute;left:0;top:-18px;background:#0d99ff;color:#fff;font-size:10px;padding:1px 4px;border-radius:2px;white-space:nowrap;";
          box.appendChild(lab);
        }
      }
    }

    if (!ids.length) return;
    const rects = ids.map((id) => R.screenRect(id)).filter(Boolean);
    const main = R.unionRects(rects);
    if (!main) return;

    const box = U.el("div", { class: "sel-box" });
    box.style.cssText = `left:${main.x}px;top:${main.y}px;width:${main.w}px;height:${main.h}px;`;

    if (ids.length > 1) {
      rects.forEach((r) => {
        const c = U.el("div", { class: "outline-child" });
        c.style.cssText = `left:${r.x - main.x}px;top:${r.y - main.y}px;width:${r.w}px;height:${r.h}px;`;
        box.appendChild(c);
      });
      const mainOutline = U.el("div", { class: "outline" });
      mainOutline.style.borderStyle = "dashed";
      mainOutline.style.borderColor = "rgba(13,153,255,.75)";
      box.appendChild(mainOutline);
    } else {
      box.appendChild(U.el("div", { class: "outline" }));
    }

    const locked = ids.every((id) => {
      const n = S.find(id);
      return n && n.locked;
    });

    if (!locked) {
      const canRotate = ids.length === 1;
      ["nw", "n", "ne", "e", "se", "s", "sw", "w"].forEach((pos) => {
        const h = U.el("div", { class: "handle " + pos });
        h.dataset.handle = pos;
        box.appendChild(h);
      });
      if (canRotate) {
        box.appendChild(U.el("div", { class: "rot-line" }));
        const rot = U.el("div", { class: "rot" });
        rot.dataset.handle = "rot";
        box.appendChild(rot);
      }
    }

    const tag = U.el("div", { class: "size-tag", id: "sizeTag" });
    box.appendChild(tag);
    ov.appendChild(box);
    R.selBox = box;
  };

  R.showSizeTag = function (text) {
    const b = R.selBox;
    if (!b) return;
    b.classList.add("show-size");
    const t = b.querySelector(".size-tag");
    if (t) t.textContent = text;
  };
  R.hideSizeTag = function () {
    if (R.selBox) R.selBox.classList.remove("show-size");
  };

  R.clearGuides = function () {
    U.clear(guidesEl());
  };

  /* guides: [{type:'v'|'h', at: screenPos}] plus spacing segments */
  R.drawGuides = function (items, labels) {
    const g = guidesEl();
    U.clear(g);
    items.forEach((it) => {
      const d = U.el("div", { class: "guide-line " + (it.type === "v" ? "v" : "h") });
      if (it.type === "v") { d.style.left = it.at + "px"; if (it.from != null) { d.style.top = it.from + "px"; d.style.bottom = "auto"; d.style.height = (it.to - it.from) + "px"; } }
      else { d.style.top = it.at + "px"; if (it.from != null) { d.style.left = it.from + "px"; d.style.right = "auto"; d.style.width = (it.to - it.from) + "px"; } }
      g.appendChild(d);
    });
    (labels || []).forEach((l) => {
      const d = U.el("div", { class: "spacing-label", text: l.text });
      d.style.left = l.x + "px";
      d.style.top = l.y + "px";
      g.appendChild(d);
    });
  };

  R.showFrameHighlight = function (id) {
    U.$$(".frame-highlight").forEach((e) => e.remove());
    if (!id) return;
    const r = R.screenRect(id);
    if (!r) return;
    const d = U.el("div", { class: "sel-box frame-highlight" });
    d.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px;`;
    const o = U.el("div", { class: "outline" });
    o.style.borderColor = "rgba(13,153,255,.55)";
    d.appendChild(o);
    overlay().appendChild(d);
  };

  window.R = R;
})();
