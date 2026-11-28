/* ============================================================
   icons.js — inline SVG icon registry (no network needed)
   ============================================================ */
(function () {
  const S = (body, vb = "0 0 16 16") =>
    `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const F = (body, vb = "0 0 16 16") =>
    `<svg viewBox="${vb}" fill="currentColor" stroke="none">${body}</svg>`;

  const I = {
    /* ---- tools ---- */
    cursor: F('<path d="M3.6 2.1a.55.55 0 0 1 .86-.46l7.6 6.06c.5.4.29 1.2-.35 1.3l-3.1.5-1.72 2.9c-.33.55-1.18.4-1.3-.24L3.6 2.1z"/>'),
    frame: S('<path d="M5.4 2v12M10.6 2v12M2 5.4h12M2 10.6h12"/>'),
    square: S('<rect x="2.4" y="2.4" width="11.2" height="11.2" rx="1"/>'),
    ellipse: S('<circle cx="8" cy="8" r="5.7"/>'),
    line: S('<path d="M2.6 13.4 13.4 2.6"/>'),
    polygon: S('<path d="M8 2.2l6 4.35-2.29 7H4.29L2 6.55z"/>'),
    star: S('<path d="M8 2.2l1.86 3.77 4.16.6-3.01 2.94.71 4.14L8 11.7l-3.72 1.95.71-4.14L1.98 6.57l4.16-.6z"/>'),
    image: S('<rect x="2.2" y="3" width="11.6" height="10" rx="1"/><circle cx="5.9" cy="6.6" r="1.1"/><path d="M3 12.2 6.8 8.4l2 2L11.3 8l2.1 2.1"/>'),
    pen: S('<path d="M3 13l.85-3.3L11.3 2.25a1.3 1.3 0 0 1 1.84 0l.6.6a1.3 1.3 0 0 1 0 1.84L6.3 12.15 3 13z"/><path d="M10.2 3.35 12.65 5.8"/>'),
    pencil: S('<path d="M2.6 13.4h2.2l8-8-2.2-2.2-8 8v2.2z"/><path d="M9.6 4.4l2.2 2.2"/>'),
    text: S('<path d="M3.6 3.9V2.6h8.8v1.3M8 2.8v10.4M5.9 13.4h4.2"/>'),
    hand: S('<path d="M5.4 7.6V4.2a.95.95 0 0 1 1.9 0v3M7.3 7.2V3.2a.95.95 0 0 1 1.9 0v4M9.2 7.2V4.4a.95.95 0 0 1 1.9 0v4.2M11.1 8V6.6a.95.95 0 0 1 1.9 0v3.1c0 2.2-1.6 3.9-3.9 3.9H8.3c-1.6 0-2.4-.8-3.2-2L3.3 8.9c-.35-.6.2-1.35.9-1.2.5.1.85.4 1.15.9l.05.1"/>'),
    comment: S('<path d="M2.4 3.6h11.2v7.1H8.2L4.8 13.3v-2.6H2.4z"/>'),
    scale: S('<path d="M2.6 9.4v4h4M13.4 6.6v-4h-4"/><path d="M2.9 13.1 6.4 9.6M13.1 2.9 9.6 6.4"/>'),

    /* ---- ui ---- */
    plus: S('<path d="M8 3v10M3 8h10"/>'),
    minus: S('<path d="M3 8h10"/>'),
    chevronDown: S('<path d="M4.5 6.2 8 9.8l3.5-3.6"/>'),
    chevronRight: S('<path d="M6.2 4.5 9.8 8l-3.6 3.5"/>'),
    chevronUp: S('<path d="M4.5 9.8 8 6.2l3.5 3.6"/>'),
    check: S('<path d="M3 8.4 6.3 11.7 13 5"/>'),
    close: S('<path d="M4 4l8 8M12 4l-8 8"/>'),
    eye: S('<path d="M1.6 8s2.4-4.1 6.4-4.1S14.4 8 14.4 8s-2.4 4.1-6.4 4.1S1.6 8 1.6 8z"/><circle cx="8" cy="8" r="1.8"/>'),
    eyeOff: S('<path d="M2.6 3.4 13.4 12.6"/><path d="M6 4.3A6.6 6.6 0 0 1 8 4c4 0 6.4 4 6.4 4a12 12 0 0 1-2.1 2.5M9.9 11.6c-.6.15-1.25.22-1.9.22-4 0-6.4-4-6.4-4a12 12 0 0 1 2.6-2.8"/>'),
    lock: S('<rect x="3.8" y="6.8" width="8.4" height="6.8" rx="1.2"/><path d="M5.6 6.8V5a2.4 2.4 0 0 1 4.8 0v1.8"/>'),
    unlock: S('<rect x="3.8" y="6.8" width="8.4" height="6.8" rx="1.2"/><path d="M5.6 6.8V5a2.4 2.4 0 0 1 4.6-.8"/>'),
    trash: S('<path d="M2.8 4.4h10.4M6.2 4.4V3h3.6v1.4M4.2 4.4l.7 8.4h6.2l.7-8.4"/>'),
    copy: S('<rect x="5.4" y="5.4" width="8" height="8" rx="1"/><path d="M10.6 5.4V3.6a1 1 0 0 0-1-1H3.6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h1.8"/>'),
    more: F('<circle cx="3.4" cy="8" r="1.2"/><circle cx="8" cy="8" r="1.2"/><circle cx="12.6" cy="8" r="1.2"/>'),
    dots: F('<circle cx="8" cy="3.4" r="1.1"/><circle cx="8" cy="8" r="1.1"/><circle cx="8" cy="12.6" r="1.1"/>'),
    play: F('<path d="M4.4 3.1 12.7 8l-8.3 4.9z"/>'),
    share: S('<path d="M7 2.6h6.4V9"/><path d="M13.4 2.6 7.6 8.4"/><path d="M11.4 9.6v3.2a.8.8 0 0 1-.8.8H3a.8.8 0 0 1-.8-.8V5.6a.8.8 0 0 1 .8-.8h3.2"/>'),
    download: S('<path d="M8 2.4v7.2M5.2 6.9 8 9.7l2.8-2.8M2.6 11.4v1.4a.8.8 0 0 0 .8.8h9.2a.8.8 0 0 0 .8-.8v-1.4"/>'),
    search: S('<circle cx="7.2" cy="7.2" r="4.2"/><path d="M10.4 10.4 13.6 13.6"/>'),
    link: S('<path d="M6.4 9.6 9.6 6.4"/><path d="M7.4 5.2 8.8 3.8a2.3 2.3 0 0 1 3.3 3.3L10.7 8.5M8.6 10.8 7.2 12.2a2.3 2.3 0 0 1-3.3-3.3L5.3 7.5"/>'),
    swap: S('<path d="M2.6 5.6h10.8l-2.6-2.6M13.4 10.4H2.6l2.6 2.6"/>'),

    /* ---- layer type icons ---- */
    layerFrame: S('<path d="M5.6 2.4v11.2M10.4 2.4v11.2M2.4 5.6h11.2M2.4 10.4h11.2"/>'),
    layerGroup: S('<rect x="2.4" y="2.4" width="11.2" height="11.2" rx="1" stroke-dasharray="2.4 2"/>'),
    layerRect: S('<rect x="2.4" y="2.4" width="11.2" height="11.2" rx="1.2"/>'),
    layerEllipse: S('<circle cx="8" cy="8" r="5.6"/>'),
    layerText: S('<path d="M3.4 3.4V2.4h9.2v1M8 2.6v10.6M5.8 13.4h4.4"/>'),
    layerLine: S('<path d="M2.6 13.4 13.4 2.6"/>'),
    layerPath: S('<path d="M2.4 12.6 6.2 5l3.4 4.4L13.6 3.4"/>'),
    layerImage: S('<rect x="2.2" y="3" width="11.6" height="10" rx="1"/><path d="M3.2 11.6 6.6 8.2l2 2L11.2 7.6l2.4 2.4"/>'),
    layerComponent: F('<path d="M8 1.6 10.4 4 8 6.4 5.6 4zM12 5.6 14.4 8 12 10.4 9.6 8zM4 5.6 6.4 8 4 10.4 1.6 8zM8 9.6 10.4 12 8 14.4 5.6 12z"/>'),
    layerLine2: S('<path d="M2.6 8h10.8"/>'),

    /* ---- align ---- */
    alignLeft: S('<path d="M2.2 2.4v11.2"/><rect x="4.2" y="4" width="9.2" height="3" rx=".6" fill="currentColor" stroke="none"/><rect x="4.2" y="9" width="5.6" height="3" rx=".6" fill="currentColor" stroke="none"/>'),
    alignHCenter: S('<path d="M8 2.4v11.2"/><rect x="2.6" y="4" width="10.8" height="3" rx=".6" fill="currentColor" stroke="none"/><rect x="4.6" y="9" width="6.8" height="3" rx=".6" fill="currentColor" stroke="none"/>'),
    alignRight: S('<path d="M13.8 2.4v11.2"/><rect x="2.6" y="4" width="9.2" height="3" rx=".6" fill="currentColor" stroke="none"/><rect x="6.2" y="9" width="5.6" height="3" rx=".6" fill="currentColor" stroke="none"/>'),
    alignTop: S('<path d="M2.4 2.2h11.2"/><rect x="4" y="4.2" width="3" height="9.2" rx=".6" fill="currentColor" stroke="none"/><rect x="9" y="4.2" width="3" height="5.6" rx=".6" fill="currentColor" stroke="none"/>'),
    alignVCenter: S('<path d="M2.4 8h11.2"/><rect x="4" y="2.6" width="3" height="10.8" rx=".6" fill="currentColor" stroke="none"/><rect x="9" y="4.6" width="3" height="6.8" rx=".6" fill="currentColor" stroke="none"/>'),
    alignBottom: S('<path d="M2.4 13.8h11.2"/><rect x="4" y="2.6" width="3" height="9.2" rx=".6" fill="currentColor" stroke="none"/><rect x="9" y="6.2" width="3" height="5.6" rx=".6" fill="currentColor" stroke="none"/>'),
    distribH: S('<path d="M2 2.6v10.8M14 2.6v10.8"/><rect x="5.6" y="4.4" width="4.8" height="7.2" rx=".6" fill="currentColor" stroke="none"/>'),
    distribV: S('<path d="M2.6 2h10.8M2.6 14h10.8"/><rect x="4.4" y="5.6" width="7.2" height="4.8" rx=".6" fill="currentColor" stroke="none"/>'),
    flipH: S('<path d="M8 1.8v12.4" stroke-dasharray="2 2"/><path d="M6.6 4 2.4 8l4.2 4zM9.4 4l4.2 4-4.2 4z"/>'),
    flipV: S('<path d="M1.8 8h12.4" stroke-dasharray="2 2"/><path d="M4 6.6 8 2.4l4 4.2zM4 9.4l4 4.2 4-4.2z"/>'),
    rotate: S('<path d="M13.4 8a5.4 5.4 0 1 1-1.9-4.1"/><path d="M13.6 2.2v4h-4"/>'),
    corner: S('<path d="M2.4 13.6V6.4a4 4 0 0 1 4-4h7.2"/><path d="M2.4 2.4h2M11.6 13.6h2"/>'),
    opacity: S('<circle cx="8" cy="8" r="5.6"/><path d="M8 2.4v11.2A5.6 5.6 0 0 0 8 2.4z" fill="currentColor" stroke="none"/>'),
    effects: S('<path d="M4.6 2.4v2.2M3.5 3.5h2.2M11.4 9.6v2.2M10.3 10.7h2.2M8.6 2.6l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z"/>'),
    mask: S('<circle cx="8" cy="8" r="5.6" stroke-dasharray="2.2 1.8"/><circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none"/>'),
    layout: S('<rect x="2.2" y="2.2" width="11.6" height="11.6" rx="1.2"/><path d="M2.2 6.4h11.6M6.6 6.4v7.4"/>'),
    autolayoutV: S('<rect x="2.2" y="2.2" width="11.6" height="11.6" rx="1.2"/><path d="M4.6 5.6h6.8M4.6 8h6.8M4.6 10.4h6.8"/>'),
    autolayoutH: S('<rect x="2.2" y="2.2" width="11.6" height="11.6" rx="1.2"/><path d="M5.6 4.6v6.8M8 4.6v6.8M10.4 4.6v6.8"/>'),
    component: F('<path d="M8 1.6 10.4 4 8 6.4 5.6 4zM12 5.6 14.4 8 12 10.4 9.6 8zM4 5.6 6.4 8 4 10.4 1.6 8zM8 9.6 10.4 12 8 14.4 5.6 12z"/>'),
    union: S('<path d="M2.4 2.4h7v4.2h4.2v7h-7v-4.2h-4.2z" fill="currentColor" fill-opacity=".35"/>'),
    subtract: S('<path d="M2.4 2.4h7v4.2h4.2v7h-7v-4.2h-4.2z"/><path d="M6.6 6.6h4.2" stroke-dasharray="1.6 1.6"/>'),
    intersect: S('<rect x="2.4" y="2.4" width="7" height="7" stroke-dasharray="1.8 1.6"/><rect x="6.6" y="6.6" width="7" height="7" stroke-dasharray="1.8 1.6"/><rect x="6.6" y="6.6" width="2.8" height="2.8" fill="currentColor"/>'),
    exclude: S('<rect x="2.4" y="2.4" width="7" height="7" fill="currentColor" fill-opacity=".3"/><rect x="6.6" y="6.6" width="7" height="7" fill="currentColor" fill-opacity=".3"/>'),
    groupIcon: S('<rect x="2.4" y="2.4" width="11.2" height="11.2" rx="1" stroke-dasharray="2.4 2"/>'),
    maskIcon: S('<rect x="2.4" y="2.4" width="11.2" height="11.2" rx="1" stroke-dasharray="2.4 2"/><circle cx="8" cy="8" r="3" fill="currentColor" stroke="none"/>'),
    exportIcon: S('<path d="M8 10.4V2.6M5.4 5.2 8 2.6l2.6 2.6"/><path d="M2.6 9.6v3.2a.8.8 0 0 0 .8.8h9.2a.8.8 0 0 0 .8-.8V9.6"/>'),
    grid: S('<rect x="2.4" y="2.4" width="11.2" height="11.2" rx="1"/><path d="M2.4 6h11.2M2.4 10h11.2M6 2.4v11.2M10 2.4v11.2"/>'),
    history: S('<path d="M2.6 8a5.4 5.4 0 1 0 1.9-4.1"/><path d="M2.4 2.2v4h4"/><path d="M8 5.4V8l2 1.4"/>'),
    settings: S('<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1"/>'),
    board: S('<rect x="1.8" y="3.2" width="12.4" height="9.6" rx="1"/><path d="M1.8 6.2h12.4"/>'),
    fileIcon: S('<path d="M3.6 1.8h5.6l3.2 3.2v9.2H3.6z"/><path d="M9 1.8v3.4h3.4"/>'),
    code: S('<path d="M5.4 5.4 2.2 8l3.2 2.6M10.6 5.4 13.8 8l-3.2 2.6"/>'),
    zoomInSm: S('<circle cx="7" cy="7" r="4.4"/><path d="M10.2 10.2 13.8 13.8M5.2 7h3.6M7 5.2v3.6"/>'),
    zoomOutSm: S('<circle cx="7" cy="7" r="4.4"/><path d="M10.2 10.2 13.8 13.8M5.2 7h3.6"/>'),
    fitSm: S('<path d="M2.4 5.6V2.4h3.2M13.6 5.6V2.4h-3.2M2.4 10.4v3.2h3.2M13.6 10.4v3.2h-3.2"/>'),
    arrowRight: S('<path d="M2.6 8h10.8M9.6 4.2 13.4 8l-3.8 3.8"/>'),
    target: S('<circle cx="8" cy="8" r="5.4"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/>'),
    bell: S('<path d="M4.2 6.6a3.8 3.8 0 0 1 7.6 0v3.2l1.2 1.6H3l1.2-1.6z"/><path d="M6.6 13.2a1.6 1.6 0 0 0 2.8 0"/>'),
    help: S('<circle cx="8" cy="8" r="5.8"/><path d="M6.4 6.2a1.7 1.7 0 1 1 2.3 1.6c-.5.2 -.7.6-.7 1.1v.3"/><circle cx="8" cy="11.5" r=".7" fill="currentColor"/>'),
    realign: S('<path d="M2.4 4.6h11.2M2.4 11.4h11.2"/><path d="M5.6 2.4 3.4 4.6l2.2 2.2M10.4 9.2l2.2 2.2-2.2 2.2"/>'),
    booleanGroup: S('<rect x="2.4" y="2.4" width="7" height="7" rx=".6"/><rect x="6.6" y="6.6" width="7" height="7" rx=".6"/>'),
    instance: S('<rect x="2.4" y="2.4" width="11.2" height="11.2" rx="2.4" fill="currentColor" fill-opacity=".25"/><rect x="2.4" y="2.4" width="11.2" height="11.2" rx="2.4"/>'),
    vector: S('<path d="M2.4 13.6 6 6l4 3.4 3.6-6.4" /><circle cx="2.4" cy="13.6" r="1.2" fill="currentColor"/><circle cx="13.6" cy="3" r="1.2" fill="currentColor"/>'),
  };

  window.icon = (name, cls = "") => {
    const body = I[name] || I.square;
    return body.replace("<svg", `<svg class="${cls}"`);
  };
  window.iconEl = (name, size = 16) => {
    const d = document.createElement("span");
    d.style.display = "contents";
    d.innerHTML = window.icon(name);
    const svg = d.firstChild;
    if (size) { svg.setAttribute("width", size); svg.setAttribute("height", size); }
    return svg;
  };
  window.ICONS = I;
})();
