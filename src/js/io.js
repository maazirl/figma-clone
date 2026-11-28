/* ============================================================
   io.js — SVG/PNG export, file IO, present mode, shortcuts
   ============================================================ */
(function () {
  const App = window.App;
  const S = window.S;
  let bbox = { x: 0, y: 0 };

  const measureCanvas = document.createElement("canvas");
  const mctx = measureCanvas.getContext("2d");

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function hexA(c, a) {
    return U.rgba(c || "#000000", a == null ? 1 : a);
  }

  function wrapText(node, maxW) {
    const lines = [];
    const font = `${node.fontWeight} ${node.fontSize}px ${node.fontFamily}`;
    mctx.font = font;
    String(node.text || "").split("\n").forEach((para) => {
      if (node.autoWidth) { lines.push(para); return; }
      const words = para.split(" ");
      let line = "";
      words.forEach((w) => {
        const test = line ? line + " " + w : w;
        if (mctx.measureText(test).width > maxW && line) { lines.push(line); line = w; }
        else line = test;
      });
      lines.push(line);
    });
    return lines;
  }

  function nodeSvg(n, ax, ay, defs) {
    if (n.visible === false) return "";
    const x = ax - bbox.x, y = ay - bbox.y;
    const rot = n.rotation ? ` transform="rotate(${n.rotation} ${x + n.w / 2} ${y + n.h / 2})"` : "";
    const op = n.opacity != null && n.opacity !== 1 ? ` opacity="${n.opacity}"` : "";
    let out = `<g${rot}${op}>`;
    if (n.type === "frame" || n.type === "group") {
      if (n.type === "frame" && n.fill) {
        out += `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.radius || 0}" fill="${hexA(n.fill.color, n.fill.opacity)}"/>`;
      }
      const clipId = "clip" + n.id;
      const clip = n.type === "frame" && n.clipsContent !== false;
      if (clip) {
        defs.push(`<clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.radius || 0}"/></clipPath>`);
        out += `<g clip-path="url(#${clipId})">`;
      }
      (n.children || []).forEach((c) => { out += nodeSvg(c, ax + c.x, ay + c.y, defs); });
      if (clip) out += "</g>";
    } else if (n.type === "rect" || n.type === "ellipse") {
      const fill = n.fill ? hexA(n.fill.color, n.fill.opacity) : "none";
      const stroke = n.stroke ? ` stroke="${hexA(n.stroke.color, n.stroke.opacity)}" stroke-width="${n.stroke.width}"` : "";
      if (n.type === "ellipse") {
        out += `<ellipse cx="${x + n.w / 2}" cy="${y + n.h / 2}" rx="${n.w / 2}" ry="${n.h / 2}" fill="${fill}"${stroke}/>`;
      } else {
        out += `<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="${n.radius || 0}" fill="${fill}"${stroke}/>`;
      }
    } else if (n.type === "text") {
      const lines = wrapText(n, n.w);
      const lh = n.lineHeight * n.fontSize;
      const totalH = lines.length * lh;
      let startY = y + n.fontSize * 0.82;
      if (n.textAlignVertical === "center") startY = y + (n.h - totalH) / 2 + n.fontSize * 0.82;
      if (n.textAlignVertical === "bottom") startY = y + n.h - totalH + n.fontSize * 0.82;
      const anchor = n.textAlign === "center" ? "middle" : n.textAlign === "right" ? "end" : "start";
      const tx = n.textAlign === "center" ? x + n.w / 2 : n.textAlign === "right" ? x + n.w : x;
      out += `<text x="${tx}" y="${startY}" fill="${hexA(n.fill && n.fill.color, n.fill && n.fill.opacity)}" font-family="${esc(n.fontFamily)}, Inter, Arial, sans-serif" font-size="${n.fontSize}" font-weight="${n.fontWeight}" letter-spacing="${n.letterSpacing || 0}" text-anchor="${anchor}">`;
      lines.forEach((ln, i) => {
        out += `<tspan x="${tx}" dy="${i === 0 ? 0 : lh}">${esc(ln) || " "}</tspan>`;
      });
      out += "</text>";
    } else if (n.type === "line") {
      const y1 = n.lineDir === "trbl" ? y + n.h : y;
      const y2 = n.lineDir === "trbl" ? y : y + n.h;
      out += `<line x1="${x}" y1="${y1}" x2="${x + n.w}" y2="${y2}" stroke="${hexA(n.stroke && n.stroke.color, n.stroke && n.stroke.opacity)}" stroke-width="${n.stroke ? n.stroke.width : 1}"/>`;
    } else if (n.type === "path") {
      const pts = (n.points || []).map((p) => `${x + p.x},${y + p.y}`).join(" ");
      const fc = n.closed && n.fill ? hexA(n.fill.color, n.fill.opacity) : "none";
      out += `<polygon points="${pts}" fill="${fc}" stroke="${hexA(n.stroke && n.stroke.color, n.stroke && n.stroke.opacity)}" stroke-width="${n.stroke ? n.stroke.width : 1}" stroke-linejoin="round"/>`;
    }
    out += "</g>";
    return out;
  }

  function buildSvg(nodes) {
    if (!nodes.length) return null;
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    nodes.forEach((n) => {
      const b = S.absBounds(n);
      x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y);
      x2 = Math.max(x2, b.x + b.w); y2 = Math.max(y2, b.y + b.h);
    });
    bbox = { x: x1, y: y1 };
    const w = Math.max(1, x2 - x1), h = Math.max(1, y2 - y1);
    const defs = [];
    let body = "";
    nodes.forEach((n) => {
      const a = S.abs(n);
      body += nodeSvg(n, a.x, a.y, defs);
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}"><defs>${defs.join("")}</defs>${body}</svg>`;
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  App.exportSelection = function (fmt, scale) {
    const nodes = S.selected().length ? S.selected() : S.page().nodes;
    if (!nodes.length) return P.toast("Nothing to export");
    scale = scale || 1;
    if (fmt === "json") {
      const data = JSON.stringify(nodes.length === 1 ? nodes[0] : nodes, null, 2);
      download(new Blob([data], { type: "application/json" }), (nodes[0].name || "export") + ".json");
      return P.toast("Exported JSON");
    }
    const svg = buildSvg(nodes);
    if (!svg) return;
    if (fmt === "svg") {
      download(new Blob([svg], { type: "image/svg+xml" }), (nodes[0].name || "export") + ".svg");
      return P.toast("Exported SVG");
    }
    const m = svg.match(/width="(\d+)" height="(\d+)"/);
    const w = Math.round(parseInt(m[1], 10) * scale), h = Math.round(parseInt(m[2], 10) * scale);
    const img = new Image();
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const ctx = c.getContext("2d");
      if (fmt === "jpg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
      ctx.drawImage(img, 0, 0, w, h);
      c.toBlob((b) => {
        download(b, (nodes[0].name || "export") + "." + fmt);
        P.toast("Exported " + fmt.toUpperCase() + " · " + w + "×" + h);
        URL.revokeObjectURL(url);
      }, fmt === "jpg" ? "image/jpeg" : "image/png", 0.95);
    };
    img.onerror = () => P.toast("Export failed");
    img.src = url;
  };

  App.copySvg = function () {
    const nodes = S.selected();
    if (!nodes.length) return P.toast("Select a layer first");
    const svg = buildSvg(nodes);
    if (navigator.clipboard) navigator.clipboard.writeText(svg).catch(() => {});
    P.toast("SVG copied to clipboard");
  };

  App.copyCss = function () {
    const n = S.selected()[0];
    if (!n) return P.toast("Select a layer first");
    let css = `/* ${n.name} */\nwidth: ${U.round(n.w)}px;\nheight: ${U.round(n.h)}px;\n`;
    if (n.fill) css += `background: ${n.fill.color.toUpperCase()};\n`;
    if (n.radius) css += `border-radius: ${n.radius}px;\n`;
    if (n.stroke) css += `box-shadow: inset 0 0 0 ${n.stroke.width}px ${n.stroke.color.toUpperCase()};\n`;
    if (n.type === "text") css += `font-family: ${n.fontFamily};\nfont-size: ${n.fontSize}px;\nfont-weight: ${n.fontWeight};\nline-height: ${n.lineHeight};\ncolor: ${n.fill.color.toUpperCase()};\n`;
    if (navigator.clipboard) navigator.clipboard.writeText(css).catch(() => {});
    P.toast("CSS copied to clipboard");
  };

  /* ---------------- file IO ---------------- */
  App.exportFile = function () {
    download(new Blob([JSON.stringify(S.state.doc, null, 2)], { type: "application/json" }), (S.state.doc.name || "file") + ".fig.json");
    P.toast("File exported");
  };
  App.openFileDialog = function () {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = () => {
      const f = input.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        try {
          const doc = JSON.parse(r.result);
          if (!doc.pages) throw new Error("bad file");
          S.setDoc(doc);
          App.fullRender();
          App.zoomToFit();
          P.toast("Opened " + f.name);
        } catch (err) { P.toast("Could not open that file"); }
      };
      r.readAsText(f);
    };
    input.click();
  };
  App.newFile = function () {
    if (!confirm("Create a new file? Unsaved changes to this one will be lost.")) return;
    S.setDoc(S.newDoc());
    App.fullRender();
    App.zoomToFit();
    localStorage.removeItem("figma-clone-doc");
    P.toast("New file created");
  };

  const KEY = "figma-clone-doc-v1";
  App.saveLocal = U.debounce(function (announce) {
    try {
      localStorage.setItem(KEY, JSON.stringify(S.state.doc));
      if (announce) P.toast("Saved to browser storage");
    } catch (e) { /* quota */ }
  }, 600);
  App.loadLocal = function () {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return false;
      const doc = JSON.parse(raw);
      if (!doc || !doc.pages) return false;
      S.setDoc(doc);
      return true;
    } catch (e) { return false; }
  };

  /* ---------------- present mode ---------------- */
  let presentState = { frames: [], index: 0, history: [] };
  App.present = function () {
    const frames = S.page().nodes.filter((n) => n.type === "frame");
    if (!frames.length) return P.toast("Add a frame to present your design");
    presentState = { frames, index: Math.max(0, frames.findIndex((f) => f.flowStart)), history: [] };
    document.getElementById("present").classList.add("on");
    renderPresent();
  };
  function closePresent() {
    document.getElementById("present").classList.remove("on");
  }
  document.getElementById("presentClose").addEventListener("click", closePresent);

  function renderPresent() {
    const host = document.getElementById("presentCanvas");
    U.clear(host);
    const frame = presentState.frames[presentState.index];
    if (!frame) return;
    const el = R.el(frame.id);
    if (!el) return;
    const vw = window.innerWidth - 120, vh = window.innerHeight - 120;
    const scale = Math.min(vw / frame.w, vh / frame.h, 1.5);
    const wrap = U.el("div", { class: "present-frame" });
    wrap.style.width = frame.w + "px";
    wrap.style.height = frame.h + "px";
    wrap.style.transform = `scale(${scale})`;
    wrap.style.transformOrigin = "center center";
    const clone = el.cloneNode(true);
    clone.style.left = "0px";
    clone.style.top = "0px";
    clone.style.transform = "";
    clone.querySelectorAll(".frame-label").forEach((l) => l.remove());
    wrap.appendChild(clone);
    host.appendChild(wrap);
    document.getElementById("presentLabel").textContent = frame.name + " · " + (presentState.index + 1) + "/" + presentState.frames.length;

    wrap.addEventListener("click", (e) => {
      const target = e.target.closest("[data-id]");
      if (!target) return;
      let cur = target;
      let node = null;
      while (cur && !node) {
        node = S.find(cur.dataset.id);
        if (!node) cur = cur.parentElement;
      }
      if (!node) return;
      const it = (node.interactions || [])[0];
      if (!it) return;
      if (it.action === "navigate") {
        const i = presentState.frames.findIndex((f) => f.id === it.target);
        if (i >= 0) { presentState.history.push(presentState.index); presentState.index = i; renderPresent(); }
      } else if (it.action === "back") {
        if (presentState.history.length) { presentState.index = presentState.history.pop(); renderPresent(); }
      }
    });
  }

  window.addEventListener("keydown", (e) => {
    if (!document.getElementById("present").classList.contains("on")) return;
    if (e.key === "Escape") closePresent();
    if (e.key === "ArrowRight" || e.key === " ") {
      presentState.index = (presentState.index + 1) % presentState.frames.length;
      renderPresent();
    }
    if (e.key === "ArrowLeft") {
      presentState.index = (presentState.index - 1 + presentState.frames.length) % presentState.frames.length;
      renderPresent();
    }
  });

  /* ---------------- shortcuts sheet ---------------- */
  App.showShortcuts = function () {
    P.closePopover();
    const panel = U.el("div", { class: "popover", style: { width: "520px", padding: "16px" } });
    panel.innerHTML = `<div style="font-size:13px;font-weight:600;margin-bottom:12px">Keyboard shortcuts</div>`;
    const groups = [
      ["Tools", [["Move", "V"], ["Frame", "F"], ["Rectangle", "R"], ["Ellipse", "O"], ["Line", "L"], ["Pen", "P"], ["Text", "T"], ["Hand", "H"]]],
      ["Edit", [["Undo", "⌘Z"], ["Redo", "⇧⌘Z"], ["Duplicate", "⌘D"], ["Copy", "⌘C"], ["Paste", "⌘V"], ["Delete", "⌫"], ["Select all", "⌘A"]]],
      ["Arrange", [["Group", "⌘G"], ["Ungroup", "⇧⌘G"], ["Frame selection", "⌥⌘G"], ["Bring forward", "⌘]"], ["Send backward", "⌘["], ["Auto layout", "⇧A"]]],
      ["View", [["Zoom in", "+"], ["Zoom out", "−"], ["Zoom 100%", "⇧0"], ["Zoom to fit", "⇧1"], ["Zoom to selection", "⇧2"], ["Pan", "Space"], ["Toggle panels", "⌘\\"]]],
    ];
    const grid = U.el("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "18px" } });
    groups.forEach(([title, items]) => {
      const col = U.el("div", {});
      col.appendChild(U.el("div", { style: { color: "#7a7a7a", fontSize: "10px", textTransform: "uppercase", letterSpacing: ".6px", marginBottom: "6px" }, text: title }));
      items.forEach(([label, key]) => {
        const r = U.el("div", { style: { display: "flex", justifyContent: "space-between", padding: "3px 0", fontSize: "11px", color: "#d9d9d9" } });
        r.appendChild(U.el("span", { text: label }));
        r.appendChild(U.el("span", { class: "kbd", text: key }));
        col.appendChild(r);
      });
      grid.appendChild(col);
    });
    panel.appendChild(grid);
    P.popover = panel;
    document.getElementById("popoverRoot").appendChild(panel);
    const r = panel.getBoundingClientRect();
    panel.style.left = Math.round((window.innerWidth - r.width) / 2) + "px";
    panel.style.top = Math.round((window.innerHeight - r.height) / 2) + "px";
  };
})();
