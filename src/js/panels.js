/* ============================================================
   panels.js — toolbar, layer tree, pages, popovers, color picker
   ============================================================ */
(function () {
  const P = {};
  P.fields = {};
  P.popover = null;
  P.menuEl = null;

  /* ------------------------------------------------------------------
     TOASTS
     ------------------------------------------------------------------ */
  P.toast = function (msg, ms = 1800) {
    const wrap = document.getElementById("toasts");
    const t = U.el("div", { class: "toast", text: msg });
    wrap.appendChild(t);
    setTimeout(() => {
      t.style.transition = "opacity .2s";
      t.style.opacity = "0";
      setTimeout(() => t.remove(), 220);
    }, ms);
  };

  /* ------------------------------------------------------------------
     POPOVERS / MENUS
     ------------------------------------------------------------------ */
  P.closePopover = function () {
    if (P.popover) { P.popover.remove(); P.popover = null; }
    if (P.menuEl) { P.menuEl.remove(); P.menuEl = null; }
  };

  P.placePanel = function (panel, anchorRect, opts = {}) {
    const root = document.getElementById("popoverRoot");
    root.appendChild(panel);
    const pr = panel.getBoundingClientRect();
    let x = anchorRect ? anchorRect.left : opts.x || 0;
    let y = anchorRect ? anchorRect.bottom + 6 : opts.y || 0;
    if (opts.alignRight && anchorRect) x = anchorRect.right - pr.width;
    if (opts.above && anchorRect) y = anchorRect.top - pr.height - 6;
    x = U.clamp(x, 8, window.innerWidth - pr.width - 8);
    if (y + pr.height > window.innerHeight - 8) y = Math.max(8, (anchorRect ? anchorRect.top : window.innerHeight) - pr.height - 6);
    panel.style.left = Math.round(x) + "px";
    panel.style.top = Math.round(y) + "px";
    return panel;
  };

  P.openMenu = function (items, x, y, anchorRect) {
    P.closePopover();
    const m = U.el("div", { class: "popover menu" });
    items.forEach((it) => {
      if (it.separator) { m.appendChild(U.el("div", { class: "menu-sep" })); return; }
      if (it.label2) { m.appendChild(U.el("div", { class: "menu-label", text: it.label2 })); return; }
      const row = U.el("div", {
        class: "menu-item" + (it.disabled ? " disabled" : "") + (it.danger ? " danger" : ""),
      });
      if (it.icon) row.innerHTML = `<span class="mi-icon">${window.icon(it.icon)}</span>`;
      else row.innerHTML = `<span class="mi-icon"></span>`;
      const label = U.el("span", { text: it.label });
      row.appendChild(label);
      if (it.shortcut) row.appendChild(U.el("span", { class: "shortcut", text: it.shortcut }));
      if (it.checked) row.appendChild(U.el("span", { class: "shortcut", text: "✓" }));
      if (it.onClick) row.addEventListener("click", (e) => {
        e.stopPropagation();
        P.closePopover();
        it.onClick();
      });
      m.appendChild(row);
    });
    m.addEventListener("pointerdown", (e) => e.stopPropagation());
    P.menuEl = m;
    document.getElementById("menuRoot").appendChild(m);
    const pr = m.getBoundingClientRect();
    const px = U.clamp(x != null ? x : anchorRect.left, 8, window.innerWidth - pr.width - 8);
    const py = U.clamp(y != null ? y : anchorRect.bottom + 4, 8, window.innerHeight - pr.height - 8);
    m.style.left = px + "px";
    m.style.top = py + "px";
    return m;
  };

  document.addEventListener("pointerdown", (e) => {
    if (P.popover && !P.popover.contains(e.target)) P.closePopover();
    else if (P.menuEl && !P.menuEl.contains(e.target)) P.closePopover();
  }, true);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") P.closePopover();
  });

  /* ------------------------------------------------------------------
     COLOR PICKER
     ------------------------------------------------------------------ */
  P.openPicker = function (anchorEl, color, onChange, opts = {}) {
    P.closePopover();
    const state = { h: 0, s: 0, v: 0, a: color.opacity == null ? 1 : color.opacity };
    const rgb = U.hexToRgb(color.color);
    const hsv = U.rgbToHsv(rgb.r, rgb.g, rgb.b);
    state.h = hsv.h; state.s = hsv.s; state.v = hsv.v;

    const panel = U.el("div", { class: "popover picker" });
    const sv = U.el("div", { class: "sv-area" });
    sv.innerHTML = `<div class="sv-white"></div><div class="sv-black"></div><div class="sv-thumb"></div>`;
    const hue = U.el("div", { class: "hue-slider" });
    hue.innerHTML = `<div class="slider-thumb"></div>`;
    const alpha = U.el("div", { class: "alpha-slider" });
    alpha.innerHTML = `<div class="alpha-fill"></div><div class="slider-thumb"></div>`;

    const hexField = U.el("div", { class: "field" });
    const hexInput = U.el("input", { value: color.color.replace("#", "").toUpperCase(), spellcheck: "false" });
    hexField.appendChild(U.el("span", { class: "k", text: "#" }));
    hexField.appendChild(hexInput);
    const opField = U.el("div", { class: "field" });
    const opInput = U.el("input", { value: String(Math.round(state.a * 100)) });
    opField.appendChild(opInput);
    opField.appendChild(U.el("span", { class: "unit", text: "%" }));

    const row = U.el("div", { class: "picker-row" }, [hexField, opField]);
    const swatches = U.el("div", { class: "swatches" });
    const PALETTE = ["#ffffff", "#e6e6e6", "#b3b3b3", "#808080", "#4d4d4d", "#1a1a1a", "#000000", "#ff7262", "#f24822",
      "#ffcd29", "#14ae5c", "#0d99ff", "#9747ff", "#ff24bd", "#0acf83", "#1abcfe", "#a259ff", "#7f4b8b"];
    PALETTE.forEach((c) => {
      const sw = U.el("div", { class: "swatch" });
      sw.style.background = c;
      sw.addEventListener("click", () => {
        const r = U.hexToRgb(c);
        const h2 = U.rgbToHsv(r.r, r.g, r.b);
        state.h = h2.h; state.s = h2.s; state.v = h2.v;
        paint(true);
      });
      swatches.appendChild(sw);
    });

    panel.appendChild(sv);
    panel.appendChild(hue);
    if (opts.showAlpha !== false) panel.appendChild(alpha);
    panel.appendChild(row);
    panel.appendChild(swatches);
    if (opts.onRemove) {
      const rm = U.el("div", { class: "menu-item", style: { marginTop: "6px", color: "#ff8f8f" } });
      rm.innerHTML = `<span class="mi-icon">${window.icon("trash")}</span><span>Remove ${opts.label || "fill"}</span>`;
      rm.addEventListener("click", () => { P.closePopover(); opts.onRemove(); });
      panel.appendChild(rm);
    }

    function paint(fromInput) {
      const { r, g, b } = U.hsvToRgb(state.h, state.s, state.v);
      const hex = U.rgbToHex(r, g, b);
      const thumb = sv.querySelector(".sv-thumb");
      thumb.style.left = state.s * 100 + "%";
      thumb.style.top = (1 - state.v) * 100 + "%";
      thumb.style.background = hex;
      sv.style.background = `hsl(${state.h},100%,50%)`;
      hue.querySelector(".slider-thumb").style.left = (state.h / 360) * 100 + "%";
      alpha.querySelector(".alpha-fill").style.background = `linear-gradient(to right, transparent, ${hex})`;
      alpha.querySelector(".slider-thumb").style.left = state.a * 100 + "%";
      if (document.activeElement !== hexInput) hexInput.value = hex.replace("#", "").toUpperCase();
      if (document.activeElement !== opInput) opInput.value = Math.round(state.a * 100);
      onChange({ color: hex, opacity: Math.round(state.a * 100) / 100 });
    }

    function bindArea(el, onMove) {
      const move = (ev) => {
        const r = el.getBoundingClientRect();
        const px = U.clamp((ev.clientX - r.left) / r.width, 0, 1);
        const py = U.clamp((ev.clientY - r.top) / r.height, 0, 1);
        onMove(px, py);
        paint();
      };
      el.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        el.setPointerCapture(ev.pointerId);
        move(ev);
        const mv = (e2) => move(e2);
        const up = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); };
        el.addEventListener("pointermove", mv);
        el.addEventListener("pointerup", up);
      });
    }
    bindArea(sv, (px, py) => { state.s = px; state.v = 1 - py; });
    bindArea(hue, (px) => { state.h = px * 360; });
    bindArea(alpha, (px) => { state.a = px; });

    hexInput.addEventListener("change", () => {
      const v = hexInput.value.replace(/[^0-9a-f]/gi, "").slice(0, 6);
      if (v.length === 3) hexInput.value = v.split("").map((c) => c + c).join("");
      const rr = U.hexToRgb("#" + (hexInput.value || "000000"));
      const h2 = U.rgbToHsv(rr.r, rr.g, rr.b);
      state.h = h2.h; state.s = h2.s; state.v = h2.v;
      paint();
    });
    opInput.addEventListener("change", () => {
      state.a = U.clamp((parseInt(opInput.value, 10) || 0) / 100, 0, 1);
      paint();
    });
    hexInput.addEventListener("pointerdown", (e) => e.stopPropagation());
    opInput.addEventListener("pointerdown", (e) => e.stopPropagation());

    P.popover = P.placePanel(panel, anchorEl.getBoundingClientRect());
    paint(true);
    return panel;
  };

  /* ------------------------------------------------------------------
     NUMBER / TEXT FIELD
     ------------------------------------------------------------------ */
  P.numField = function (opts) {
    const wrap = U.el("div", { class: "field" + (opts.class ? " " + opts.class : "") });
    if (opts.icon) {
      const k = U.el("span", { class: "k", html: window.icon(opts.icon) });
      k.style.cssText = "display:flex;align-items:center;justify-content:center;cursor:ew-resize";
      k.querySelector("svg").style.width = "10px";
      k.querySelector("svg").style.height = "10px";
      wrap.appendChild(k);
      bindScrub(k, opts);
    } else if (opts.label) {
      const k = U.el("span", { class: "k", text: opts.label });
      wrap.appendChild(k);
      if (opts.scrub !== false) bindScrub(k, opts);
    }
    const input = U.el("input", { value: opts.value == null ? "" : U.fmt(opts.value), spellcheck: "false" });
    if (opts.placeholder) input.placeholder = opts.placeholder;
    wrap.appendChild(input);
    if (opts.unit) wrap.appendChild(U.el("span", { class: "unit", text: opts.unit }));

    const commit = () => {
      let v = parseFloat(input.value);
      if (isNaN(v)) v = opts.defaultValue != null ? opts.defaultValue : 0;
      if (opts.min != null) v = Math.max(opts.min, v);
      if (opts.max != null) v = Math.min(opts.max, v);
      input.value = U.fmt(v);
      opts.onChange(v);
    };
    input.addEventListener("blur", commit);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") { commit(); input.blur(); }
      else if (e.key === "Escape") { input.value = U.fmt(opts.value); input.blur(); }
      else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const step = (e.shiftKey ? 10 : 1) * (opts.step || 1);
        let v = (parseFloat(input.value) || 0) + (e.key === "ArrowUp" ? step : -step);
        input.value = U.fmt(v);
        commit();
      }
    });
    if (opts.fieldKey) P.fields[opts.fieldKey] = input;
    return wrap;
  };

  function bindScrub(el, opts) {
    el.addEventListener("pointerdown", (e) => {
      if (!opts.onChange) return;
      e.preventDefault();
      const startX = e.clientX;
      const input = el.parentElement.querySelector("input");
      const startVal = parseFloat(input.value) || 0;
      const move = (ev) => {
        const d = (ev.clientX - startX) * (ev.shiftKey ? 10 : 1) * (opts.step || 1);
        const v = startVal + d;
        input.value = U.fmt(v);
        opts.onChange(v);
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        S.commit();
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    });
  }

  P.selectField = function (value, options, onChange, cls) {
    const wrap = U.el("div", { class: "select-wrap" + (cls ? " " + cls : "") });
    const sel = U.el("select", { class: "select-field" });
    options.forEach((o) => {
      const opt = U.el("option", { value: o.value, text: o.label });
      if (String(o.value) === String(value)) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", () => onChange(sel.value));
    sel.addEventListener("keydown", (e) => e.stopPropagation());
    wrap.appendChild(sel);
    return wrap;
  };

  P.iconBtn = function (name, title, onClick, cls) {
    const b = U.el("button", { class: "icon-btn " + (cls || ""), title: title || "" });
    b.innerHTML = window.icon(name);
    b.addEventListener("click", onClick);
    return b;
  };

  /* ------------------------------------------------------------------
     TOOLBAR
     ------------------------------------------------------------------ */
  const TOOLS = [
    { id: "move", icon: "cursor", key: "V", title: "Move" },
    { id: "frame", icon: "frame", key: "F", title: "Frame", menu: "frame" },
    { id: "rect", icon: "square", key: "R", title: "Rectangle", menu: "shapes" },
    { id: "pen", icon: "pen", key: "P", title: "Pen" },
    { id: "text", icon: "text", key: "T", title: "Text" },
  ];
  const TOOLS2 = [
    { id: "hand", icon: "hand", key: "H", title: "Hand" },
    { id: "comment", icon: "comment", key: "C", title: "Comment" },
  ];

  P.buildToolbar = function () {
    const t1 = document.getElementById("tools");
    const t2 = document.getElementById("tools2");
    const make = (t, parent) => {
      const b = U.el("button", { class: "tool-btn", title: t.title + " (" + t.key + ")", dataset: { tool: t.id } });
      b.innerHTML = window.icon(t.icon);
      if (t.menu) b.appendChild(U.el("span", { class: "caret" }));
      if (t.id === "rect") { P.shapeBtn = b; P.shapeCaret = true; }
      b.addEventListener("click", (e) => {
        const r = b.getBoundingClientRect();
        if (t.menu && e.clientX > r.right - 12 && e.clientY > r.bottom - 12) {
          P.openToolMenu(t, r);
          return;
        }
        setTool(t.id);
      });
      b.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        if (t.menu) P.openToolMenu(t, b.getBoundingClientRect());
      });
      parent.appendChild(b);
    };
    TOOLS.forEach((t) => make(t, t1));
    TOOLS2.forEach((t) => make(t, t2));
    // zoom pill menu
    document.getElementById("zoomPill").addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      P.openMenu([
        { label: "Zoom in", shortcut: "+", onClick: () => App.zoomBy(1.25) },
        { label: "Zoom out", shortcut: "−", onClick: () => App.zoomBy(0.8) },
        { separator: true },
        { label: "Zoom to 50%", onClick: () => App.setZoom(0.5) },
        { label: "Zoom to 100%", shortcut: "⇧0", onClick: () => App.setZoom(1) },
        { label: "Zoom to 200%", onClick: () => App.setZoom(2) },
        { separator: true },
        { label: "Zoom to fit", shortcut: "⇧1", onClick: () => App.zoomToFit() },
        { label: "Zoom to selection", shortcut: "⇧2", onClick: () => App.zoomToSelection() },
      ], r.left, r.bottom + 6);
    });
    document.getElementById("zoomIn").addEventListener("click", () => App.zoomBy(1.25));
    document.getElementById("zoomOut").addEventListener("click", () => App.zoomBy(0.8));
    document.getElementById("zoomFit").addEventListener("click", () => App.zoomToFit());
    document.getElementById("zoomValue").addEventListener("click", () => App.setZoom(1));

    document.getElementById("fileName").addEventListener("click", renameFile);
    document.getElementById("shareBtn").addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      P.openMenu([
        { label2: "Share this file" },
        { label: "Copy link", icon: "link", onClick: () => { if (navigator.clipboard) navigator.clipboard.writeText(location.href).catch(() => {}); P.toast("Link copied to clipboard"); } },
        { label: "Export file…", icon: "download", onClick: () => App.exportFile() },
        { separator: true },
        { label: "Anyone with the link can view", icon: "eye" },
        { label: "Invite people…", icon: "share" },
      ], r.left - 160, r.bottom + 6);
    });
    document.getElementById("presentBtn").addEventListener("click", () => App.present());
    document.getElementById("logoBtn").addEventListener("click", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      P.openMenu([
        { label2: S.state.doc.name },
        { label: "New file", icon: "fileIcon", shortcut: "⌘N", onClick: () => App.newFile() },
        { label: "Open file…", icon: "download", onClick: () => App.openFileDialog() },
        { label: "Save to browser", icon: "check", onClick: () => App.saveLocal(true) },
        { separator: true },
        { label: "Undo", icon: "history", shortcut: "⌘Z", onClick: () => App.undo() },
        { label: "Redo", shortcut: "⇧⌘Z", onClick: () => App.redo() },
        { separator: true },
        { label: "Present", icon: "play", onClick: () => App.present() },
        { label: "Export file…", icon: "exportIcon", onClick: () => App.exportFile() },
        { separator: true },
        { label: "Help & shortcuts", icon: "help", onClick: () => App.showShortcuts() },
      ], r.left, r.bottom + 6);
    });
  };

  P.openToolMenu = function (tool, rect) {
    const items = tool.menu === "frame"
      ? [
        { label: "Frame", icon: "frame", shortcut: "F", onClick: () => setTool("frame") },
        { separator: true },
        { label2: "Frame presets" },
        { label: "Desktop — 1440 × 1024", onClick: () => App.createPresetFrame(1440, 1024, "Desktop") },
        { label: "Tablet — 768 × 1024", onClick: () => App.createPresetFrame(768, 1024, "Tablet") },
        { label: "Phone — 390 × 844", onClick: () => App.createPresetFrame(390, 844, "iPhone 14 & 15 Pro") },
        { label: "Presentation — 1920 × 1080", onClick: () => App.createPresetFrame(1920, 1080, "Presentation") },
      ]
      : [
        { label: "Rectangle", icon: "square", shortcut: "R", onClick: () => setTool("rect") },
        { label: "Ellipse", icon: "ellipse", shortcut: "O", onClick: () => setTool("ellipse") },
        { label: "Line", icon: "line", shortcut: "L", onClick: () => setTool("line") },
        { label: "Polygon", icon: "polygon", onClick: () => setTool("polygon") },
        { label: "Star", icon: "star", onClick: () => setTool("star") },
        { separator: true },
        { label: "Image / Place…", icon: "image", onClick: () => P.toast("Drop an image file onto the canvas") },
      ];
    P.openMenu(items, rect.left, rect.bottom + 6);
  };

  const SHAPE_ICONS = { rect: "square", ellipse: "ellipse", line: "line", polygon: "polygon", star: "star" };

  function setTool(id) {
    S.state.tool = id;
    const shapeFamily = !!SHAPE_ICONS[id];
    U.$$("#toolbar .tool-btn[data-tool]").forEach((b) => {
      const on = b.dataset.tool === id || (shapeFamily && b.dataset.tool === "rect");
      b.classList.toggle("active", on);
    });
    if (P.shapeBtn && shapeFamily) {
      P.shapeBtn.innerHTML = window.icon(SHAPE_ICONS[id]) + '<span class="caret"></span>';
    } else if (P.shapeBtn) {
      P.shapeBtn.innerHTML = window.icon("square") + '<span class="caret"></span>';
    }
    const ca = document.getElementById("canvas-area");
    ca.className = "tool-" + (["move", "frame", "rect", "ellipse", "line", "polygon", "star", "pen", "text", "hand", "comment"].includes(id) ? id : "move");
    if (["hand"].includes(id)) ca.classList.add("hand");
    if (["rect", "ellipse", "line", "polygon", "star", "frame"].includes(id)) ca.classList.add("draw");
    if (id === "text") ca.classList.add("texttool");
    if (id === "pen") ca.classList.add("pen");
    if (id !== "pen") App.cancelPen && App.cancelPen();
    document.getElementById("overlay").style.display = id === "move" ? "" : "";
    window.App && App.onToolChange && App.onToolChange(id);
  }
  P.setTool = setTool;

  function renameFile() {
    const el = document.getElementById("fileName");
    const input = U.el("input", { class: "file-name-input", value: S.state.doc.name });
    el.replaceWith(input);
    input.focus();
    input.select();
    const done = () => {
      S.state.doc.name = input.value.trim() || "Untitled";
      const d = U.el("div", { class: "file-name", id: "fileName", text: S.state.doc.name });
      d.addEventListener("click", renameFile);
      input.replaceWith(d);
      App.saveLocal();
    };
    input.addEventListener("blur", done);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") done();
      if (e.key === "Escape") { input.value = S.state.doc.name; done(); }
    });
  }

  /* ------------------------------------------------------------------
     TABS
     ------------------------------------------------------------------ */
  P.initTabs = function () {
    const bind = (rootId, panelSel, onSwitch) => {
      U.$$("#" + rootId + " .panel-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          U.$$("#" + rootId + " .panel-tab").forEach((t) => t.classList.remove("active"));
          tab.classList.add("active");
          U.$$(panelSel).forEach((b) => b.classList.toggle("active", b.dataset.body === tab.dataset.tab));
          onSwitch && onSwitch(tab.dataset.tab);
        });
      });
    };
    bind("leftTabs", "#left-panel .panel-body");
    bind("rightTabs", "#right-panel .panel-body", (t) => {
      if (t === "design") P.renderDesign();
      if (t === "prototype") P.renderPrototype();
      if (t === "inspect") P.renderInspect();
    });
    document.getElementById("avatars").innerHTML = `
      <div class="avatar" style="background:#a259ff">A</div>
      <div class="avatar" style="background:#0d99ff">M</div>
      <div class="avatar" style="background:#0acf83">K</div>`;
  };

  /* ------------------------------------------------------------------
     PAGES
     ------------------------------------------------------------------ */
  P.renderPages = function () {
    const host = document.getElementById("pagesSection");
    U.clear(host);
    const head = U.el("div", { class: "section-head" });
    head.appendChild(U.el("span", { class: "label", text: "Pages" }));
    const add = P.iconBtn("plus", "New page", () => {
      const d = S.state.doc;
      d.pages.push({ id: U.uid("p"), name: "Page " + (d.pages.length + 1), nodes: [] });
      d.currentPage = d.pages.length - 1;
      S.state.selection = [];
      App.fullRender();
      S.commit("Add page");
    });
    head.appendChild(add);
    host.appendChild(head);
    S.state.doc.pages.forEach((p, i) => {
      const row = U.el("div", { class: "page-row" + (i === S.state.doc.currentPage ? " active" : "") });
      row.innerHTML = `<span style="display:flex;width:10px">${window.icon("fileIcon")}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.name}</span><span class="check">${window.icon("check")}</span>`;
      row.querySelectorAll("svg").forEach((s) => { s.style.width = "10px"; s.style.height = "10px"; });
      row.addEventListener("click", () => {
        S.state.doc.currentPage = i;
        S.state.selection = [];
        App.fullRender();
      });
      row.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        P.openMenu([
          { label: "Rename", icon: "pencil", onClick: () => {
            const inp = U.el("input", { class: "layer-name-input", value: p.name });
            row.replaceWith(inp); inp.focus(); inp.select();
            const done = () => { p.name = inp.value || p.name; App.fullRender(); };
            inp.addEventListener("blur", done);
            inp.addEventListener("keydown", (ev) => { ev.stopPropagation(); if (ev.key === "Enter") done(); });
          } },
          { label: "Duplicate page", icon: "copy", onClick: () => {
            const copy = JSON.parse(JSON.stringify(p));
            copy.id = U.uid("p"); copy.name = p.name + " copy";
            S.state.doc.pages.splice(i + 1, 0, copy);
            S.state.doc.currentPage = i + 1;
            App.fullRender(); S.commit("Duplicate page");
          } },
          { separator: true },
          { label: "Delete page", icon: "trash", danger: true, disabled: S.state.doc.pages.length < 2, onClick: () => {
            S.state.doc.pages.splice(i, 1);
            S.state.doc.currentPage = Math.max(0, Math.min(S.state.doc.currentPage, S.state.doc.pages.length - 1));
            S.state.selection = [];
            App.fullRender(); S.commit("Delete page");
          } },
        ], e.clientX, e.clientY);
      });
      row.addEventListener("dblclick", () => {
        const input = U.el("input", { class: "layer-name-input", value: p.name });
        row.replaceWith(input);
        input.focus(); input.select();
        const done = () => { p.name = input.value || p.name; App.fullRender(); };
        input.addEventListener("blur", done);
        input.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") done(); });
      });
      host.appendChild(row);
    });
  };

  /* ------------------------------------------------------------------
     LAYER TREE
     ------------------------------------------------------------------ */
  const TYPE_ICON = {
    frame: "layerFrame", group: "layerGroup", rect: "layerRect", ellipse: "layerEllipse",
    text: "layerText", line: "layerLine", path: "layerPath", image: "layerImage",
  };

  P.renderLayers = function () {
    const host = document.getElementById("layersSection");
    U.clear(host);
    const head = U.el("div", { class: "section-head" });
    head.appendChild(U.el("span", { class: "label", text: "Layers" }));
    const acts = U.el("div", { style: { display: "flex", gap: "2px" } });
    acts.appendChild(P.iconBtn("search", "Search layers", () => P.toast("Layer search — type to filter (not implemented)")));
    acts.appendChild(P.iconBtn("plus", "New layer", (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      P.openMenu([
        { label: "Frame", icon: "frame", onClick: () => App.addNodeAtCenter("frame") },
        { label: "Rectangle", icon: "square", onClick: () => App.addNodeAtCenter("rect") },
        { label: "Ellipse", icon: "ellipse", onClick: () => App.addNodeAtCenter("ellipse") },
        { label: "Text", icon: "text", onClick: () => App.addNodeAtCenter("text") },
        { label: "Line", icon: "line", onClick: () => App.addNodeAtCenter("line") },
      ], r.left - 120, r.bottom + 6);
    }));
    head.appendChild(acts);
    host.appendChild(head);

    const tree = U.el("div", { class: "layers" });
    const renderList = (nodes, depth, parentHidden) => {
      nodes.slice().reverse().forEach((n) => {
        const hasKids = n.children && n.children.length;
        const expanded = S.state.expanded[n.id] !== false;
        const row = U.el("div", { class: "layer-row" + (S.isSelected(n.id) ? " selected" : ""), dataset: { id: n.id } });
        row.style.paddingLeft = depth * 12 + 8 + "px";
        row.style.opacity = parentHidden || n.visible === false ? 0.45 : 1;

        const twisty = U.el("div", { class: "layer-twisty" + (hasKids && expanded ? " open" : "") });
        if (hasKids) {
          twisty.innerHTML = window.icon("chevronRight");
          twisty.addEventListener("click", (e) => {
            e.stopPropagation();
            S.state.expanded[n.id] = !expanded;
            P.renderLayers();
          });
        }
        row.appendChild(twisty);

        const icon = U.el("div", { class: "layer-icon" });
        icon.innerHTML = window.icon(TYPE_ICON[n.type] || "layerRect");
        row.appendChild(icon);

        const name = U.el("div", { class: "layer-name", text: n.name });
        row.appendChild(name);

        const actions = U.el("div", { class: "layer-actions" });
        const eye = U.el("button", { class: "layer-eye" + (n.visible === false ? " hidden-eye" : ""), title: "Show/hide" });
        eye.innerHTML = window.icon(n.visible === false ? "eyeOff" : "eye");
        eye.addEventListener("click", (e) => {
          e.stopPropagation();
          n.visible = n.visible === false ? true : false;
          App.render();
          P.renderLayers();
          S.commit("Toggle visibility");
        });
        actions.appendChild(eye);
        if (n.locked) {
          const lock = U.el("button", { class: "layer-eye", title: "Unlock" });
          lock.innerHTML = window.icon("lock");
          lock.addEventListener("click", (e) => { e.stopPropagation(); n.locked = false; App.render(); P.renderLayers(); });
          actions.appendChild(lock);
        }
        row.appendChild(actions);

        row.addEventListener("pointerdown", (e) => {
          if (e.button === 2) return;
          if (e.shiftKey || e.metaKey || e.ctrlKey) S.select([n.id], true);
          else if (!S.isSelected(n.id)) S.select([n.id]);
          App.render();
          P.renderLayers();
          P.renderDesign();
        });
        row.addEventListener("dblclick", (e) => {
          e.stopPropagation();
          const input = U.el("input", { class: "layer-name-input", value: n.name });
          name.replaceWith(input);
          input.focus(); input.select();
          const done = () => {
            n.name = input.value.trim() || n.name;
            S.commit("Rename");
            P.renderLayers();
            App.render();
          };
          input.addEventListener("blur", done);
          input.addEventListener("keydown", (ev) => {
            ev.stopPropagation();
            if (ev.key === "Enter") done();
            if (ev.key === "Escape") { input.value = n.name; done(); }
          });
        });
        row.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          if (!S.isSelected(n.id)) { S.select([n.id]); App.render(); P.renderLayers(); }
          P.openMenu(App.layerMenuItems(), e.clientX, e.clientY);
        });
        row.addEventListener("pointerenter", () => { S.state.hoverId = n.id; R.renderOverlay(); });
        row.addEventListener("pointerleave", () => { S.state.hoverId = null; R.renderOverlay(); });

        tree.appendChild(row);
        if (hasKids && expanded) renderList(n.children, depth + 1, parentHidden || n.visible === false);
      });
    };
    renderList(S.page().nodes, 0, false);

    if (!S.page().nodes.length) {
      tree.appendChild(U.el("div", { class: "empty-state", html: "No layers yet.<br />Press <b>F</b> for a frame or <b>R</b> for a rectangle." }));
    }
    host.appendChild(tree);
  };

  /* ------------------------------------------------------------------
     ASSETS (local styles)
     ------------------------------------------------------------------ */
  P.renderStyles = function () {
    const host = document.getElementById("stylesBody");
    U.clear(host);
    const colors = new Set();
    S.walk((n) => {
      if (n.fill && n.fill.color) colors.add(n.fill.color);
      if (n.stroke && n.stroke.color) colors.add(n.stroke.color);
    });
    const wrap = U.el("div", { class: "layers" });
    wrap.appendChild(U.el("div", { class: "menu-label", text: "Colors" }));
    const grid = U.el("div", { class: "swatches", style: { margin: "4px 4px 12px", gridTemplateColumns: "repeat(7,1fr)" } });
    Array.from(colors).slice(0, 28).forEach((c) => {
      const sw = U.el("div", { class: "swatch" });
      sw.style.background = c;
      sw.title = c;
      sw.addEventListener("click", () => {
        const nodes = S.selected();
        if (!nodes.length) return P.toast("Select a layer to apply this style");
        nodes.forEach((n) => { n.fill = { color: c, opacity: 1 }; });
        App.render(); S.commit("Apply color");
      });
      grid.appendChild(sw);
    });
    wrap.appendChild(grid);
    wrap.appendChild(U.el("div", { class: "menu-label", text: "Text styles" }));
    const texts = [
      { label: "Heading / H1", fontSize: 40, fontWeight: 700 },
      { label: "Heading / H2", fontSize: 28, fontWeight: 600 },
      { label: "Body / Regular", fontSize: 14, fontWeight: 400 },
      { label: "Caption", fontSize: 11, fontWeight: 400 },
    ];
    texts.forEach((t) => {
      const row = U.el("div", { class: "layer-row" });
      row.style.padding = "0 8px";
      row.innerHTML = `<span class="layer-icon">${window.icon("layerText")}</span><span class="layer-name">${t.label}</span><span style="color:#7a7a7a;font-size:10px">${t.fontSize}</span>`;
      row.addEventListener("click", () => {
        const nodes = S.selected().filter((n) => n.type === "text");
        if (!nodes.length) return P.toast("Select text to apply a style");
        nodes.forEach((n) => { n.fontSize = t.fontSize; n.fontWeight = t.fontWeight; });
        App.render(); S.commit("Apply text style");
      });
      wrap.appendChild(row);
    });
    host.appendChild(wrap);
  };

  /* ------------------------------------------------------------------
     SYNC (lightweight value refresh without rebuilding DOM)
     ------------------------------------------------------------------ */
  P.syncFields = function () {
    const nodes = S.selected();
    if (!nodes.length) return;
    const n = nodes[0];
    const set = (k, v) => {
      const inp = P.fields[k];
      if (inp && document.activeElement !== inp) inp.value = U.fmt(v);
    };
    const abs = S.abs(n);
    const b = nodes.length > 1 ? S.selectionBounds() : null;
    set("x", b ? b.x : abs.x);
    set("y", b ? b.y : abs.y);
    set("w", n.w);
    set("h", n.h);
    set("rotation", n.rotation || 0);
    set("radius", n.radius || 0);
    set("opacity", Math.round((n.opacity == null ? 1 : n.opacity) * 100));
    set("strokeWidth", n.stroke ? n.stroke.width : 0);
    set("fontSize", n.fontSize);
    set("lineHeight", n.lineHeight);
    set("letterSpacing", n.letterSpacing);
  };

  window.P = P;
})();
