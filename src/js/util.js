/* ============================================================
   util.js — small helpers shared across the app
   ============================================================ */
(function () {
  const U = {};

  U.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  U.uid = (p = "n") => p + Math.random().toString(36).slice(2, 9);
  U.round = (v, p = 2) => {
    const f = Math.pow(10, p);
    return Math.round(v * f) / f;
  };
  U.num = (v, d = 0) => (isFinite(v) ? v : d);

  /* ---------- DOM ---------- */
  U.el = (tag, attrs = {}, children = []) => {
    const e = document.createElement(tag);
    for (const k in attrs) {
      const v = attrs[k];
      if (v == null) continue;
      if (k === "class") e.className = v;
      else if (k === "html") e.innerHTML = v;
      else if (k === "text") e.textContent = v;
      else if (k === "style" && typeof v === "object") Object.assign(e.style, v);
      else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
      else if (k === "dataset") Object.assign(e.dataset, v);
      else e.setAttribute(k, v);
    }
    (Array.isArray(children) ? children : [children]).forEach((c) => {
      if (c == null) return;
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return e;
  };
  U.$ = (sel, root = document) => root.querySelector(sel);
  U.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  U.clear = (node) => { while (node && node.firstChild) node.removeChild(node.firstChild); return node; };

  /* ---------- Color ---------- */
  U.hexToRgb = (hex) => {
    let h = String(hex || "#000000").replace("#", "").trim();
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length !== 6) h = "000000";
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  };
  U.rgbToHex = (r, g, b) =>
    "#" + [r, g, b].map((v) => U.clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
  U.hsvToRgb = (h, s, v) => {
    h = ((h % 360) + 360) % 360;
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) [r, g, b] = [c, x, 0];
    else if (h < 120) [r, g, b] = [x, c, 0];
    else if (h < 180) [r, g, b] = [0, c, x];
    else if (h < 240) [r, g, b] = [0, x, c];
    else if (h < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
  };
  U.rgbToHsv = (r, g, b) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return { h, s: max ? d / max : 0, v: max };
  };
  U.rgba = (color, alpha) => {
    const { r, g, b } = U.hexToRgb(color);
    return `rgba(${r},${g},${b},${alpha == null ? 1 : alpha})`;
  };
  U.lighten = (hex, amt) => {
    const { r, g, b } = U.hexToRgb(hex);
    return U.rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  };
  U.contrastText = (hex) => {
    const { r, g, b } = U.hexToRgb(hex);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 150 ? "#000" : "#fff";
  };

  /* ---------- Geometry ---------- */
  U.rot = (x, y, deg) => {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return { x: x * c - y * s, y: x * s + y * c };
  };
  U.boundsOfPoints = (pts) => {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    pts.forEach((p) => { x1 = Math.min(x1, p.x); y1 = Math.min(y1, p.y); x2 = Math.max(x2, p.x); y2 = Math.max(y2, p.y); });
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  };
  U.rectsIntersect = (a, b) => !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y);
  U.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* ---------- number formatting for UI ---------- */
  U.fmt = (v) => {
    if (v == null || isNaN(v)) return "";
    const r = Math.round(v * 100) / 100;
    return String(r);
  };

  U.debounce = (fn, ms = 300) => {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), ms);
    };
  };

  window.U = U;
})();
