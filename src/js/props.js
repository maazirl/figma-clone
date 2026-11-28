/* ============================================================
   props.js — right sidebar: Design / Prototype / Inspect
   ============================================================ */
(function () {
  const P = window.P;

  /* ---------- small builders ---------- */
  function section(title, actions) {
    const el = U.el("div", { class: "property" });
    const head = U.el("div", { class: "prop-head" });
    head.appendChild(U.el("span", { class: "prop-title", text: title }));
    const acts = U.el("div", { class: "prop-actions" });
    (actions || []).forEach((a) => acts.appendChild(a));
    head.appendChild(acts);
    el.appendChild(head);
    const body = U.el("div", {});
    el.appendChild(body);
    return { el, body, head, acts };
  }
  function row(...kids) {
    const r = U.el("div", { class: "prop-row" });
    kids.forEach((k) => k && r.appendChild(k));
    return r;
  }
  function half(a, b) {
    const r = U.el("div", { class: "prop-row" });
    if (a) { a.classList.add("half"); r.appendChild(a); }
    if (b) { b.classList.add("half"); r.appendChild(b); }
    return r;
  }
  const sep = () => U.el("div", { style: { height: "1px", background: "var(--border)", margin: "8px 0" } });

  /* ---------- applying property changes ---------- */
  function apply(fn, opts = {}) {
    fn();
    App.render();
    P.syncFields();
    if (opts.panel) P.renderDesign();
  }
  function applyToSelection(fn) {
    const nodes = S.selected();
    nodes.forEach((n) => fn(n));
    App.render();
    P.syncFields();
  }

  /* ============================================================
     ALIGNMENT
     ============================================================ */
  function alignRow() {
    const wrap = U.el("div", { class: "align-row" });
    const defs = [
      ["alignLeft", "Align left", () => App.align("left")],
      ["alignHCenter", "Align horizontal centers", () => App.align("hcenter")],
      ["alignRight", "Align right", () => App.align("right")],
      ["alignTop", "Align top", () => App.align("top")],
      ["alignVCenter", "Align vertical centers", () => App.align("vcenter")],
      ["alignBottom", "Align bottom", () => App.align("bottom")],
      ["distribH", "Distribute horizontal spacing", () => App.distribute("h")],
      ["distribV", "Distribute vertical spacing", () => App.distribute("v")],
    ];
    defs.forEach(([icon, title, fn]) => {
      const b = U.el("button", { class: "icon-field", title });
      b.innerHTML = window.icon(icon);
      b.addEventListener("click", fn);
      wrap.appendChild(b);
    });
    return wrap;
  }

  /* ============================================================
     COLOR ROW
     ============================================================ */
  function colorRow(node, kind, label) {
    const color = node[kind];
    const rowEl = U.el("div", { class: "color-row" });
    const sw = U.el("button", { class: "swatch-btn", title: label });
    const fillEl = U.el("div", { class: "fill" });
    fillEl.style.background = color ? U.rgba(color.color, color.opacity) : "transparent";
    if (!color) {
      fillEl.style.background = "none";
      sw.style.borderStyle = "dashed";
      sw.style.borderColor = "#555";
      sw.innerHTML = `<div class="fill" style="display:flex;align-items:center;justify-content:center;color:#888">${window.icon("plus")}</div>`;
      sw.querySelector("svg").style.width = "11px";
      sw.querySelector("svg").style.height = "11px";
    } else {
      sw.appendChild(fillEl);
    }
    sw.addEventListener("click", () => {
      const ensure = () => {
        if (!S.find(node.id)[kind]) {
          S.find(node.id)[kind] = { color: "#D9D9D9", opacity: 1 };
        }
        return S.find(node.id)[kind];
      };
      ensure();
      P.openPicker(sw, { color: color ? color.color : "#D9D9D9", opacity: color ? color.opacity : 1 }, (c) => {
        const t = S.selected();
        t.forEach((n) => {
          n[kind] = n[kind] || { color: c.color, opacity: c.opacity };
          n[kind].color = c.color;
          n[kind].opacity = c.opacity;
          if (kind === "stroke" && n.stroke.width == null) n.stroke.width = 1;
        });
        if (!S.isSelected(node.id)) { node[kind] = c; }
        App.render();
        P.renderDesign();
      }, {
        label,
        onRemove: color ? () => {
          applyToSelection((n) => { n[kind] = null; });
          S.commit("Remove " + kind);
          P.renderDesign();
        } : null,
      });
    });

    const hexWrap = U.el("div", { class: "field half hex-input" });
    const hexInput = U.el("input", { value: color ? color.color.replace("#", "").toUpperCase() : "None" });
    hexWrap.appendChild(hexInput);
    hexInput.addEventListener("change", () => {
      let v = hexInput.value.replace(/[^0-9a-f]/gi, "");
      if (v.length === 3) v = v.split("").map((c) => c + c).join("");
      if (v.length !== 6) return P.renderDesign();
      applyToSelection((n) => {
        if (!n[kind]) n[kind] = { color: "#" + v, opacity: 1 };
        n[kind].color = "#" + v;
      });
      S.commit("Change " + kind);
      P.renderDesign();
    });
    hexInput.addEventListener("keydown", (e) => e.stopPropagation());
    hexInput.disabled = !color;

    const opWrap = U.el("div", { class: "field opacity-field" });
    const opIn = U.el("input", { value: color ? Math.round(color.opacity * 100) : "0" });
    opWrap.appendChild(opIn);
    opWrap.appendChild(U.el("span", { class: "unit", text: "%" }));
    opIn.disabled = !color;
    opIn.addEventListener("change", () => {
      const v = U.clamp(parseFloat(opIn.value) || 0, 0, 100) / 100;
      applyToSelection((n) => { if (n[kind]) n[kind].opacity = v; });
      S.commit("Change opacity");
    });
    opIn.addEventListener("keydown", (e) => e.stopPropagation());

    const rm = U.el("button", { class: "icon-field row-remove", title: "Remove " + kind });
    rm.innerHTML = window.icon("minus");
    rm.addEventListener("click", () => {
      applyToSelection((n) => { n[kind] = null; });
      S.commit("Remove " + kind);
      P.renderDesign();
    });

    rowEl.appendChild(sw);
    rowEl.appendChild(hexWrap);
    if (color) rowEl.appendChild(opWrap);
    rowEl.appendChild(rm);
    return rowEl;
  }

  /* ============================================================
     SECTION BUILDERS
     ============================================================ */
  function positionSection(nodes) {
    const n = nodes[0];
    const multi = nodes.length > 1;
    const s = section(multi ? "Position" : n.type === "frame" ? "Frame" : "Position", [
      (() => {
        const b = P.iconBtn("more", "More options", (e) => {
          const r = e.currentTarget.getBoundingClientRect();
          P.openMenu([
            { label: "Set as flow starting point", icon: "target", onClick: () => { nodes.forEach((x) => x.flowStart = true); App.render(); } },
            { label: "Copy as CSS", icon: "code", onClick: () => App.copyCss() },
            { label: "Copy as SVG", icon: "code", onClick: () => App.copySvg() },
            { separator: true },
            { label: "Flip horizontal", icon: "flipH", onClick: () => App.flip("h") },
            { label: "Flip vertical", icon: "flipV", onClick: () => App.flip("v") },
          ], r.left - 170, r.bottom + 4);
        });
        return b;
      })(),
    ]);

    const b = S.selectionBounds();
    const abs = multi ? b : S.abs(n);
    s.body.appendChild(row(
      P.numField({ icon: null, label: "X", value: abs.x, fieldKey: "x", onChange: (v) => {
        const d = v - S.abs(n).x;
        S.selected().forEach((x) => { x.x += d; });
        App.render(); P.syncFields();
      } }),
      P.numField({ label: "Y", value: abs.y, fieldKey: "y", onChange: (v) => {
        const d = v - S.abs(n).y;
        S.selected().forEach((x) => { x.y += d; });
        App.render(); P.syncFields();
      } })
    ));
    s.body.appendChild(row(
      P.numField({ label: "W", value: multi ? b.w : n.w, fieldKey: "w", min: 1, onChange: (v) => {
        if (multi) return;
        n.w = Math.max(1, v);
        if (n.type === "text") { n.autoWidth = false; }
        App.render(); P.syncFields();
      } }),
      P.numField({ label: "H", value: multi ? b.h : n.h, fieldKey: "h", min: 1, onChange: (v) => {
        if (multi) return;
        n.h = Math.max(1, v);
        App.render(); P.syncFields();
      } }),
      (() => {
        const btn = U.el("button", { class: "icon-field", title: n.aspectLock ? "Unlock aspect ratio" : "Lock aspect ratio" });
        btn.innerHTML = window.icon(n.aspectLock ? "lock" : "unlock");
        btn.addEventListener("click", () => {
          const on = !n.aspectLock;
          S.selected().forEach((x) => { x.aspectLock = on; });
          P.renderDesign();
        });
        return btn;
      })()
    ));
    s.body.appendChild(row(
      P.numField({ icon: "rotate", value: n.rotation || 0, fieldKey: "rotation", unit: "°", onChange: (v) => {
        applyToSelection((x) => { x.rotation = v; });
      } }),
      P.numField({ icon: "corner", value: n.radius || 0, fieldKey: "radius", onChange: (v) => {
        applyToSelection((x) => { x.radius = Math.max(0, v); });
      } })
    ));
    // constraints-ish quick buttons
    const quick = U.el("div", { class: "prop-row" });
    const qb = [
      ["flipH", "Flip horizontal", () => App.flip("h")],
      ["flipV", "Flip vertical", () => App.flip("v")],
      ["rotate", "Rotate 90°", () => applyToSelection((x) => { x.rotation = ((x.rotation || 0) + 90) % 360; })],
      ["swap", "Swap width and height", () => applyToSelection((x) => { const t = x.w; x.w = x.h; x.h = t; })],
    ];
    qb.forEach(([ic, t, fn]) => {
      const b2 = U.el("button", { class: "icon-field", title: t });
      b2.innerHTML = window.icon(ic);
      b2.addEventListener("click", fn);
      quick.appendChild(b2);
    });
    s.body.appendChild(quick);
    return s.el;
  }

  function layoutSection(nodes) {
    const n = nodes[0];
    const s = section("Auto layout", [
      P.iconBtn("plus", "Add auto layout", () => {
        applyToSelection((x) => { x.layout = { mode: "vertical", gap: 8, pad: 12, align: "start" }; });
        S.commit("Add auto layout");
        P.renderDesign();
      }),
    ]);
    if (n.layout && n.layout.mode) {
      const L = n.layout;
      s.body.appendChild(row(
        (() => {
          const w = U.el("div", { style: { display: "flex", gap: "4px", flex: 1 } });
          [["vertical", "autolayoutV"], ["horizontal", "autolayoutH"], ["none", "close"]].forEach(([mode, ic]) => {
            const b = U.el("button", { class: "icon-field" + (L.mode === mode ? " on" : ""), title: mode, style: { flex: 1 } });
            b.innerHTML = window.icon(ic);
            b.addEventListener("click", () => {
              if (mode === "none") { nodes.forEach((x) => delete x.layout); }
              else { L.mode = mode; }
              App.render(); S.commit("Change layout"); P.renderDesign();
            });
            w.appendChild(b);
          });
          return w;
        })()
      ));
      s.body.appendChild(row(
        P.numField({ label: "↔", value: L.gap, fieldKey: "gap", onChange: (v) => { L.gap = v; App.render(); P.syncFields(); } }),
        P.numField({ label: "▣", value: L.pad, fieldKey: "pad", onChange: (v) => { L.pad = v; App.render(); P.syncFields(); } })
      ));
    } else {
      s.body.appendChild(U.el("div", { class: "prop-row" }));
    }
    return s.el;
  }

  function appearanceSection(nodes) {
    const n = nodes[0];
    const s = section("Appearance");
    s.body.appendChild(row(
      U.el("div", { class: "field half", style: { flex: 1 } }, [
        (() => { const sp = U.el("span", { class: "k" }); sp.innerHTML = window.icon("opacity"); sp.style.display = "flex"; sp.querySelector("svg").style.width = "11px"; return sp; })(),
        (() => {
          const inp = U.el("input", { value: Math.round((n.opacity == null ? 1 : n.opacity) * 100) });
          inp.addEventListener("keydown", (e) => e.stopPropagation());
          inp.addEventListener("change", () => {
            const v = U.clamp(parseFloat(inp.value) || 0, 0, 100) / 100;
            applyToSelection((x) => { x.opacity = v; });
            S.commit("Change opacity");
          });
          P.fields.opacity = inp;
          return inp;
        })(),
        U.el("span", { class: "unit", text: "%" }),
      ]),
      P.selectField(n.blendMode || "normal", [
        { value: "normal", label: "Normal" }, { value: "multiply", label: "Multiply" },
        { value: "screen", label: "Screen" }, { value: "overlay", label: "Overlay" },
        { value: "darken", label: "Darken" }, { value: "lighten", label: "Lighten" },
        { value: "color-dodge", label: "Color dodge" }, { value: "difference", label: "Difference" },
      ], (v) => { applyToSelection((x) => { x.blendMode = v; }); S.commit("Blend mode"); })
    ));
    if (n.type === "frame") {
      const clip = U.el("div", { class: "prop-row" });
      const cb = U.el("input", { type: "checkbox" });
      cb.checked = n.clipsContent !== false;
      cb.addEventListener("change", () => { applyToSelection((x) => { x.clipsContent = cb.checked; }); S.commit("Clip content"); });
      clip.appendChild(cb);
      clip.appendChild(U.el("span", { style: { marginLeft: "6px", color: "var(--text-dim)" }, text: "Clip content" }));
      s.body.appendChild(clip);
    }
    return s.el;
  }

  function textSection(nodes) {
    const n = nodes[0];
    const s = section("Text");
    s.body.appendChild(row(
      P.selectField(n.fontFamily || "Inter", [
        { value: "Inter", label: "Inter" }, { value: "Arial", label: "Arial" },
        { value: "Helvetica", label: "Helvetica" }, { value: "Georgia", label: "Georgia" },
        { value: "Times New Roman", label: "Times New Roman" }, { value: "Courier New", label: "Courier New" },
        { value: "Menlo", label: "Menlo" }, { value: "system-ui", label: "System UI" },
      ], (v) => { applyToSelection((x) => { x.fontFamily = v; }); S.commit("Font family"); })
    ));
    s.body.appendChild(row(
      P.selectField(String(n.fontWeight || 400), [
        { value: "100", label: "Thin" }, { value: "200", label: "Extra light" }, { value: "300", label: "Light" },
        { value: "400", label: "Regular" }, { value: "500", label: "Medium" }, { value: "600", label: "Semi bold" },
        { value: "700", label: "Bold" }, { value: "800", label: "Extra bold" }, { value: "900", label: "Black" },
      ], (v) => { applyToSelection((x) => { x.fontWeight = parseInt(v, 10); }); S.commit("Font weight"); }),
      P.numField({ icon: "text", value: n.fontSize, fieldKey: "fontSize", min: 1, onChange: (v) => {
        applyToSelection((x) => { x.fontSize = Math.max(1, v); });
      } })
    ));
    s.body.appendChild(row(
      P.numField({ label: "↕", value: n.lineHeight, fieldKey: "lineHeight", step: 0.05, onChange: (v) => {
        applyToSelection((x) => { x.lineHeight = Math.max(0.5, v); });
      } }),
      P.numField({ label: "↔", value: n.letterSpacing || 0, fieldKey: "letterSpacing", step: 0.1, onChange: (v) => {
        applyToSelection((x) => { x.letterSpacing = v; });
      } })
    ));
    // alignment
    const al = U.el("div", { class: "align-row", style: { padding: "2px 12px" } });
    [["alignLeft", "left"], ["alignHCenter", "center"], ["alignRight", "right"], ["distribH", "justify"]].forEach(([ic, val]) => {
      const b = U.el("button", { class: "icon-field" + (n.textAlign === val ? " on" : ""), title: val });
      b.innerHTML = window.icon(ic);
      b.addEventListener("click", () => { applyToSelection((x) => { x.textAlign = val; }); S.commit("Text align"); P.renderDesign(); });
      al.appendChild(b);
    });
    [["alignTop", "top"], ["alignVCenter", "center"], ["alignBottom", "bottom"]].forEach(([ic, val]) => {
      const b = U.el("button", { class: "icon-field" + ((n.textAlignVertical || "top") === val ? " on" : ""), title: "vertical " + val });
      b.innerHTML = window.icon(ic);
      b.addEventListener("click", () => { applyToSelection((x) => { x.textAlignVertical = val; }); S.commit("Text align"); P.renderDesign(); });
      al.appendChild(b);
    });
    s.body.appendChild(al);
    // decorations + auto width
    const deco = U.el("div", { class: "prop-row" });
    const db = (label, key, val) => {
      const b = U.el("button", { class: "icon-field" + (n[key] === val ? " on" : ""), title: label, style: { fontWeight: 700, fontSize: "11px" } });
      b.textContent = label;
      b.addEventListener("click", () => { applyToSelection((x) => { x[key] = x[key] === val ? "none" : val; }); S.commit("Text style"); P.renderDesign(); });
      deco.appendChild(b);
    };
    db("U", "textDecoration", "underline");
    db("S", "textDecoration", "strikethrough");
    const aw = U.el("button", { class: "icon-field" + (n.autoWidth ? " on" : ""), title: "Auto width" });
    aw.innerHTML = window.icon("swap");
    aw.addEventListener("click", () => {
      applyToSelection((x) => { x.autoWidth = !x.autoWidth; });
      App.render(); S.commit("Auto width"); P.renderDesign();
    });
    deco.appendChild(aw);
    s.body.appendChild(deco);
    return s.el;
  }

  function effectsSection(nodes) {
    const n = nodes[0];
    const s = section("Effects", [
      P.iconBtn("plus", "Add effect", () => {
        applyToSelection((x) => {
          x.effects = x.effects || [];
          x.effects.push({ type: "shadow", x: 0, y: 4, blur: 12, spread: 0, color: "#000000", opacity: 0.18, visible: true });
        });
        S.commit("Add effect");
        P.renderDesign();
      }),
    ]);
    (n.effects || []).forEach((fx, i) => {
      const r = U.el("div", { class: "color-row" });
      const t = U.el("button", { class: "icon-field", title: fx.visible === false ? "Show" : "Hide" });
      t.innerHTML = window.icon(fx.visible === false ? "eyeOff" : "eye");
      t.addEventListener("click", () => {
        applyToSelection((x) => { if (x.effects && x.effects[i]) x.effects[i].visible = x.effects[i].visible === false; });
        P.renderDesign(); S.commit("Toggle effect");
      });
      const label = U.el("div", { class: "field half", style: { border: 0, paddingLeft: 0 } });
      label.appendChild(U.el("span", { style: { color: "#fff", fontSize: "11px" }, text: "Drop shadow" }));
      const x = P.numField({ label: "X", value: fx.x, step: 1, onChange: (v) => { applyToSelection((o) => { o.effects[i].x = v; }); } });
      const y = P.numField({ label: "Y", value: fx.y, step: 1, onChange: (v) => { applyToSelection((o) => { o.effects[i].y = v; }); } });
      const bl = P.numField({ label: "B", value: fx.blur, min: 0, onChange: (v) => { applyToSelection((o) => { o.effects[i].blur = v; }); } });
      const rm = U.el("button", { class: "icon-field row-remove" });
      rm.innerHTML = window.icon("minus");
      rm.addEventListener("click", () => {
        applyToSelection((o) => { o.effects.splice(i, 1); });
        S.commit("Remove effect"); P.renderDesign();
      });
      r.appendChild(t);
      r.style.marginTop = "4px";
      s.body.appendChild(r);
      s.body.appendChild(row(x, y, bl, rm));
      const col = U.el("div", { class: "color-row" });
      const sw = U.el("button", { class: "swatch-btn" });
      const fe = U.el("div", { class: "fill" });
      fe.style.background = U.rgba(fx.color, fx.opacity);
      sw.appendChild(fe);
      sw.addEventListener("click", () => P.openPicker(sw, { color: fx.color, opacity: fx.opacity }, (c) => {
        applyToSelection((o) => {
          o.effects[i].color = c.color;
          o.effects[i].opacity = c.opacity;
        });
      }, { label: "shadow" }));
      col.appendChild(sw);
      col.appendChild(U.el("div", { class: "field half" }, [U.el("span", { class: "unit", text: "Color" })]));
      s.body.appendChild(col);
    });
    if (!(n.effects || []).length) {
      s.body.appendChild(U.el("div", { style: { padding: "0 16px", color: "var(--text-faint)" }, text: "None" }));
    }
    return s.el;
  }

  function exportSection(nodes) {
    const s = section("Export", [
      P.iconBtn("plus", "Add export size", () => P.toast("Added 1× PNG export size")),
    ]);
    const r = U.el("div", { class: "prop-row" });
    r.appendChild(P.selectField("PNG", [
      { value: "PNG", label: "PNG" }, { value: "SVG", label: "SVG" }, { value: "JPG", label: "JPG" },
      { value: "JSON", label: "JSON" },
    ], (v) => { P._exportFormat = v; }));
    const sf = P.numField({ label: "1", value: 1, step: 0.5, min: 0.5, onChange: (v) => { P._exportScale = v; }, class: "half" });
    sf.querySelector("input").value = "1×";
    r.appendChild(sf);
    s.body.appendChild(r);
    const btn = U.el("div", { class: "prop-row" });
    const b = U.el("button", { class: "btn btn-ghost", style: { width: "100%", border: "1px solid var(--border-strong)", justifyContent: "center" }, text: "Export selection" });
    b.addEventListener("click", () => {
      const fmt = (P._exportFormat || "PNG").toLowerCase();
      const scale = P._exportScale || 1;
      App.exportSelection(fmt, scale);
    });
    btn.appendChild(b);
    s.body.appendChild(btn);
    return s.el;
  }

  /* ============================================================
     DESIGN PANEL
     ============================================================ */
  P.renderDesign = function () {
    const host = document.getElementById("designPanel");
    if (!host) return;
    U.clear(host);
    P.fields = {};
    const nodes = S.selected();

    if (!nodes.length) {
      host.appendChild(emptyDesign());
      return;
    }
    const n = nodes[0];
    host.appendChild(alignRow());
    if (n.type === "text") host.appendChild(textSection(nodes));
    host.appendChild(positionSection(nodes));
    host.appendChild(layoutSection(nodes));
    host.appendChild(appearanceSection(nodes));

    // fills
    const fs = section("Fill", [
      P.iconBtn("plus", "Add fill", () => {
        applyToSelection((x) => { if (!x.fill) x.fill = { color: "#D9D9D9", opacity: 1 }; });
        S.commit("Add fill"); P.renderDesign();
      }),
    ]);
    if (n.fill) fs.body.appendChild(colorRow(n, "fill", "fill"));
    else fs.body.appendChild(U.el("div", { style: { padding: "0 16px 4px", color: "var(--text-faint)" }, text: "None" }));
    host.appendChild(fs.el);

    // strokes
    const ss = section("Stroke", [
      P.iconBtn("plus", "Add stroke", () => {
        applyToSelection((x) => { if (!x.stroke) x.stroke = { color: "#000000", opacity: 1, width: 1 }; });
        S.commit("Add stroke"); P.renderDesign();
      }),
      P.iconBtn("settings", "Stroke settings", () => P.toast("Stroke align: Center")),
    ]);
    if (n.stroke) {
      ss.body.appendChild(colorRow(n, "stroke", "stroke"));
      ss.body.appendChild(row(
        P.numField({ label: "W", value: n.stroke.width, fieldKey: "strokeWidth", min: 0, step: 0.5, onChange: (v) => {
          applyToSelection((x) => { if (x.stroke) x.stroke.width = Math.max(0, v); });
        } }),
        P.selectField("center", [
          { value: "center", label: "Center" }, { value: "inside", label: "Inside" }, { value: "outside", label: "Outside" },
        ], () => {})
      ));
    } else {
      ss.body.appendChild(U.el("div", { style: { padding: "0 16px 4px", color: "var(--text-faint)" }, text: "None" }));
    }
    host.appendChild(ss.el);

    host.appendChild(effectsSection(nodes));
    host.appendChild(exportSection(nodes));
  };

  function emptyDesign() {
    const wrap = U.el("div", {});
    const s = section("Page", []);
    const col = U.el("div", { class: "color-row" });
    const sw = U.el("button", { class: "swatch-btn" });
    const fe = U.el("div", { class: "fill" });
    const pageBg = S.page().background || "#1e1e1e";
    fe.style.background = pageBg;
    sw.appendChild(fe);
    sw.addEventListener("click", () => P.openPicker(sw, { color: S.page().background || "#1e1e1e", opacity: 1 }, (c) => {
      S.page().background = c.color;
      document.getElementById("canvas-area").style.background = c.color;
    }, { label: "background" }));
    col.appendChild(sw);
    const nm = U.el("div", { class: "field half" });
    const nin = U.el("input", { value: S.page().name });
    nin.addEventListener("keydown", (e) => e.stopPropagation());
    nin.addEventListener("change", () => { S.page().name = nin.value; P.renderPages(); });
    nm.appendChild(nin);
    col.appendChild(nm);
    s.body.appendChild(col);
    s.body.appendChild(U.el("div", { style: { padding: "6px 16px", color: "var(--text-faint)", lineHeight: "1.6" }, text: "Select a layer to edit its properties, or press F to draw a frame." }));
    wrap.appendChild(s.el);

    // frame presets
    const fp = section("Frame presets");
    const list = U.el("div", { style: { padding: "0 8px" } });
    [["Desktop", 1440, 1024], ["Tablet", 768, 1024], ["Phone", 390, 844], ["Presentation", 1920, 1080], ["Social media", 1080, 1080]].forEach(([name, w, h]) => {
      const r = U.el("div", { class: "layer-row" });
      r.style.padding = "0 8px";
      r.innerHTML = `<span class="layer-icon">${window.icon("layerFrame")}</span><span class="layer-name">${name}</span><span style="color:#7a7a7a;font-size:10px">${w}×${h}</span>`;
      r.addEventListener("click", () => App.createPresetFrame(w, h, name));
      list.appendChild(r);
    });
    fp.body.appendChild(list);
    wrap.appendChild(fp.el);

    const tips = section("Tips");
    tips.body.appendChild(U.el("div", {
      style: { padding: "4px 16px 10px", color: "var(--text-faint)", lineHeight: "1.7" },
      html: "Hold <b>Space</b> to pan · <b>⌘</b>+scroll to zoom · <b>R</b> rectangle · <b>F</b> frame · <b>T</b> text · <b>⌘G</b> group · <b>⌘D</b> duplicate",
    }));
    wrap.appendChild(tips.el);
    return wrap;
  }

  /* ============================================================
     PROTOTYPE
     ============================================================ */
  P.renderPrototype = function () {
    const host = document.getElementById("prototypePanel");
    U.clear(host);
    const nodes = S.selected();
    if (!nodes.length) {
      host.appendChild(U.el("div", { class: "empty-state", html: "<div class='big'>Prototype</div>Select a frame or layer to add an interaction, then hit <b>Present</b> to try it." }));
      return;
    }
    const n = nodes[0];
    const s = section("Interactions", [
      P.iconBtn("plus", "Add interaction", () => {
        const frames = [];
        S.walk((x) => { if (x.type === "frame") frames.push(x); });
        P.openMenu(frames.map((f) => ({
          label: "Navigate to " + f.name,
          onClick: () => {
            n.interactions = n.interactions || [];
            n.interactions.push({ trigger: "click", action: "navigate", target: f.id });
            S.commit("Add interaction");
            P.renderPrototype();
            P.toast("Interaction added");
          },
        })).concat([{ separator: true }, { label: "Back", onClick: () => { n.interactions = n.interactions || []; n.interactions.push({ trigger: "click", action: "back" }); P.renderPrototype(); } }]), undefined, document.body.lastElementChild.getBoundingClientRect());
      }),
    ]);
    (n.interactions || []).forEach((it, i) => {
      const r = U.el("div", { class: "proto-row" });
      r.innerHTML = `<span>On ${it.trigger}</span><span class="value">${it.action === "navigate" ? "Navigate → " + ((S.find(it.target) || {}).name || "?") : "Back"}</span>`;
      const rm = P.iconBtn("minus", "Remove", () => { n.interactions.splice(i, 1); P.renderPrototype(); });
      r.appendChild(rm);
      s.body.appendChild(r);
    });
    if (!(n.interactions || []).length) {
      s.body.appendChild(U.el("div", { style: { padding: "0 16px 6px", color: "var(--text-faint)" }, text: "No interactions yet" }));
    }
    host.appendChild(s.el);

    const fl = section("Flow");
    const r2 = U.el("div", { class: "proto-row" });
    r2.appendChild(U.el("span", { text: "Flow starting point" }));
    const cb = U.el("input", { type: "checkbox" });
    cb.checked = !!n.flowStart;
    cb.addEventListener("change", () => { n.flowStart = cb.checked; S.commit("Flow start"); });
    r2.appendChild(cb);
    fl.body.appendChild(r2);
    host.appendChild(fl.el);

    const pv = U.el("div", { class: "prop-row" });
    const b = U.el("button", { class: "btn btn-primary", style: { width: "100%", justifyContent: "center" }, text: "Present" });
    b.addEventListener("click", () => App.present());
    pv.appendChild(b);
    host.appendChild(pv);
  };

  /* ============================================================
     INSPECT
     ============================================================ */
  P.renderInspect = function () {
    const host = document.getElementById("inspectPanel");
    U.clear(host);
    const nodes = S.selected();
    if (!nodes.length) {
      host.appendChild(U.el("div", { class: "empty-state", html: "<div class='big'>Inspect</div>Select a layer to see its measurements, styles and code." }));
      return;
    }
    const n = nodes[0];
    const b = S.selectionBounds();
    const s = section(n.name);
    const rows = [
      ["Width", U.round(n.w) + " px"],
      ["Height", U.round(n.h) + " px"],
      ["X", U.round(S.abs(n).x)],
      ["Y", U.round(S.abs(n).y)],
      ["Rotation", (n.rotation || 0) + "°"],
      ["Opacity", Math.round((n.opacity == null ? 1 : n.opacity) * 100) + "%"],
    ];
    if (n.fill) rows.push(["Fill", n.fill.color.toUpperCase() + (n.fill.opacity < 1 ? " · " + Math.round(n.fill.opacity * 100) + "%" : "")]);
    if (n.stroke) rows.push(["Stroke", n.stroke.width + " px " + n.stroke.color.toUpperCase()]);
    if (n.type === "text") {
      rows.push(["Font", n.fontFamily + " " + n.fontWeight]);
      rows.push(["Size", n.fontSize + " / " + n.lineHeight]);
      rows.push(["Letter spacing", (n.letterSpacing || 0) + " px"]);
    }
    rows.forEach(([k, v]) => {
      const r = U.el("div", { class: "inspect-row" });
      r.appendChild(U.el("span", { text: k }));
      r.appendChild(U.el("span", { class: "v", text: String(v) }));
      s.body.appendChild(r);
    });
    host.appendChild(s.el);

    const cs = section("CSS", [
      P.iconBtn("copy", "Copy CSS", () => App.copyCss()),
    ]);
    let css = `/* ${n.name} */\n`;
    if (n.type === "frame") css += `width: ${U.round(n.w)}px;\nheight: ${U.round(n.h)}px;\n`;
    if (n.fill) css += `background: ${n.fill.color.toUpperCase()};\n`;
    if (n.radius) css += `border-radius: ${n.radius}px;\n`;
    if (n.stroke) css += `box-shadow: inset 0 0 0 ${n.stroke.width}px ${n.stroke.color.toUpperCase()};\n`;
    if (n.type === "text") css += `font-family: ${n.fontFamily};\nfont-size: ${n.fontSize}px;\nfont-weight: ${n.fontWeight};\nline-height: ${n.lineHeight};\ncolor: ${n.fill.color.toUpperCase()};\n`;
    if (n.opacity != null && n.opacity !== 1) css += `opacity: ${n.opacity};\n`;
    const ta = U.el("textarea", { class: "code", rows: 8 });
    ta.value = css;
    ta.addEventListener("keydown", (e) => e.stopPropagation());
    cs.body.appendChild(U.el("div", { style: { padding: "0 16px" } }, [ta]));
    host.appendChild(cs.el);

    const an = section("Measurements");
    const anRows = [
      ["Layer count", (() => { let c = 0; S.walk(() => c++); return c; })()],
      ["Page", S.page().name],
      ["Selection", nodes.length + (nodes.length === 1 ? " layer" : " layers")],
      ["Bounds", `${U.round(b.x)}, ${U.round(b.y)} · ${U.round(b.w)} × ${U.round(b.h)}`],
    ];
    anRows.forEach(([k, v]) => {
      const r = U.el("div", { class: "inspect-row" });
      r.appendChild(U.el("span", { text: k }));
      r.appendChild(U.el("span", { class: "v", text: String(v) }));
      an.body.appendChild(r);
    });
    host.appendChild(an.el);
  };
})();
