/* ============================================================
   main.js — boot, seed document, wiring
   ============================================================ */
(function () {
  const S = window.S, App = window.App, P = window.P, R = window.R;

  /* ---------------- seed helpers ---------------- */
  function mk(type, props) {
    const n = S.createNode(type, props && props.name ? { name: props.name } : undefined);
    Object.assign(n, props || {});
    return n;
  }
  function add(parent, node) {
    if (!parent) { S.page().nodes.push(node); return node; }
    parent.children = parent.children || [];
    parent.children.push(node);
    return node;
  }
  function frame(name, x, y, w, h, fill) {
    const f = mk("frame", { name, x, y, w, h, fill: { color: fill || "#FFFFFF", opacity: 1 }, clipsContent: true });
    return f;
  }
  function rect(name, x, y, w, h, fill, radius, extra) {
    return mk("rect", Object.assign({ name, x, y, w, h, radius: radius || 0, fill: fill ? { color: fill, opacity: 1 } : null }, extra || {}));
  }
  function text(name, x, y, w, str, size, weight, color, opts) {
    return mk("text", Object.assign({
      name, x, y, w, h: Math.round(size * 1.4), text: str, fontSize: size, fontWeight: weight || 400,
      fill: { color: color || "#111111", opacity: 1 }, lineHeight: 1.35, autoWidth: false, textAlign: "left",
    }, opts || {}));
  }
  function ellipse(name, x, y, w, h, fill) {
    return mk("ellipse", { name, x, y, w, h, fill: fill ? { color: fill, opacity: 1 } : null });
  }

  function seed() {
    const doc = S.newDoc();
    doc.name = "Untitled";
    S.setDoc(doc);
    const page = S.page();
    page.name = "Page 1";

    /* =============== LANDING PAGE =============== */
    const hero = frame("Landing page — Desktop", 0, 0, 1440, 1024, "#0B0B10");
    add(null, hero);

    // nav
    add(hero, rect("Nav / bg", 0, 0, 1440, 76, "#0B0B10"));
    add(hero, rect("Logo mark", 64, 27, 22, 22, "#0D99FF", 6));
    add(hero, text("Logo text", 96, 28, 200, "Acme", 17, 600, "#FFFFFF"));
    ["Product", "Solutions", "Customers", "Pricing"].forEach((label, i) => {
      add(hero, text("Nav / " + label, 560 + i * 104, 30, 100, label, 13, 400, "#A9A9B4"));
    });
    add(hero, text("Nav / Sign in", 1180, 30, 70, "Sign in", 13, 500, "#FFFFFF"));
    const navBtn = add(hero, rect("Nav / CTA", 1264, 18, 112, 40, "#FFFFFF", 20));
    add(hero, text("Nav / CTA label", 1284, 29, 90, "Get started", 13, 500, "#0B0B10", { textAlign: "center" }));

    // hero copy
    add(hero, rect("Badge", 64, 148, 196, 30, "#15151E", 15, { stroke: { color: "#2A2A38", opacity: 1, width: 1 } }));
    add(hero, ellipse("Badge dot", 76, 159, 8, 8, "#0ACF83"));
    add(hero, text("Badge label", 92, 155, 160, "New · Variables 2.0", 11, 500, "#B9B9C6"));
    add(hero, text("Hero / Headline", 64, 202, 720, "Design at the\nspeed of thought.", 68, 700, "#FFFFFF", { lineHeight: 1.05, letterSpacing: -2 }));
    add(hero, text("Hero / Subhead", 64, 372, 540,
      "Acme is the collaborative canvas where product teams design, prototype and ship — together, in real time.",
      17, 400, "#9A9AAB", { lineHeight: 1.65 }));
    add(hero, rect("CTA / primary", 64, 470, 178, 52, "#0D99FF", 10));
    add(hero, text("CTA / primary label", 64, 487, 178, "Start designing", 14, 600, "#FFFFFF", { textAlign: "center" }));
    add(hero, rect("CTA / secondary", 254, 470, 148, 52, "#15151E", 10, { stroke: { color: "#2A2A38", opacity: 1, width: 1 } }));
    add(hero, text("CTA / secondary label", 254, 487, 148, "Watch demo", 14, 500, "#E6E6EC", { textAlign: "center" }));
    add(hero, text("Hero / note", 64, 548, 420, "Free for teams up to 3 editors · No credit card", 11, 400, "#6C6C7A"));

    // hero visual
    const vis = add(hero, rect("Hero / Visual", 800, 148, 576, 452, "#111118", 18, { stroke: { color: "#23232E", opacity: 1, width: 1 } }));
    add(hero, rect("Visual / toolbar", 800, 148, 576, 44, "#16161F", 18));
    ["#FF5F57", "#FEBC2E", "#28C840"].forEach((c, i) => add(hero, ellipse("Dot " + i, 824 + i * 18, 165, 10, 10, c)));
    add(hero, rect("Visual / panel", 816, 208, 148, 376, "#0E0E14", 10, { stroke: { color: "#20202A", opacity: 1, width: 1 } }));
    ["Frame", "Rectangle", "Text", "Group", "Image"].forEach((l, i) => {
      add(hero, rect("Layer row " + i, 826, 222 + i * 34, 128, 26, i === 0 ? "#1B1B26" : null, 6));
      add(hero, ellipse("Layer icon " + i, 836, 231 + i * 34, 8, 8, i === 0 ? "#0D99FF" : "#3D3D4D"));
      add(hero, text("Layer label " + i, 852, 226 + i * 34, 100, l, 10, 400, i === 0 ? "#FFFFFF" : "#8B8B99"));
    });
    add(hero, rect("Visual / canvas", 976, 208, 384, 376, "#0A0A0F", 10, { stroke: { color: "#20202A", opacity: 1, width: 1 } }));
    add(hero, rect("Visual / artboard", 1016, 244, 208, 300, "#FFFFFF", 8));
    add(hero, rect("Artboard / hero", 1032, 260, 176, 84, "#0D99FF", 6));
    add(hero, rect("Artboard / line 1", 1032, 356, 140, 8, "#E3E3E8", 4));
    add(hero, rect("Artboard / line 2", 1032, 372, 176, 8, "#EDEDF1", 4));
    add(hero, rect("Artboard / line 3", 1032, 388, 120, 8, "#EDEDF1", 4));
    add(hero, rect("Artboard / btn", 1032, 412, 72, 24, "#0D99FF", 5));
    add(hero, text("Visual / cursor", 1176, 470, 90, "Ava", 9, 600, "#FFFFFF", { fill: { color: "#FFFFFF", opacity: 1 } }));
    add(hero, rect("Visual / cursor dot", 1164, 462, 14, 14, "#FF24BD", 7));
    add(hero, rect("Visual / props", 1288, 208, 72, 376, "#0E0E14", 10, { stroke: { color: "#20202A", opacity: 1, width: 1 } }));
    add(hero, text("Visual / props label", 1298, 222, 60, "Design", 9, 600, "#8B8B99"));
    add(hero, rect("Props / swatch", 1298, 244, 52, 26, "#0D99FF", 4));
    add(hero, rect("Props / row", 1298, 278, 52, 12, "#22222C", 3));
    add(hero, rect("Props / row 2", 1298, 296, 40, 12, "#22222C", 3));

    // logos
    add(hero, text("Logos / label", 64, 668, 260, "TRUSTED BY PRODUCT TEAMS AT", 10, 600, "#5E5E6C", { letterSpacing: 1.6 }));
    ["Northwind", "Lumen", "Orbital", "Fathom", "Keystone"].forEach((l, i) => {
      add(hero, text("Logo " + l, 64 + i * 156, 692, 140, l, 15, 600, "#3F3F4E"));
    });

    // feature cards
    const feats = [
      ["Real-time collaboration", "Multiplayer cursors, comments and shared libraries keep everyone in sync."],
      ["Design systems", "Publish components, styles and variables that stay current across files."],
      ["Prototype & ship", "Build interactive flows then hand off production-ready specs."],
    ];
    feats.forEach(([title, body], i) => {
      const x = 64 + i * 432;
      add(hero, rect("Feature card " + (i + 1), x, 776, 400, 172, "#111119", 14, { stroke: { color: "#1F1F29", opacity: 1, width: 1 } }));
      add(hero, rect("Feature icon " + (i + 1), x + 28, 804, 34, 34, "#16161F", 8, { stroke: { color: "#2A2A38", opacity: 1, width: 1 } }));
      add(hero, text("Feature title " + (i + 1), x + 28, 856, 340, title, 17, 600, "#FFFFFF"));
      add(hero, text("Feature body " + (i + 1), x + 28, 886, 344, body, 12, 400, "#8B8B99", { lineHeight: 1.6 }));
    });
    add(hero, rect("Divider", 0, 1006, 1440, 1, "#1B1B24"));

    /* =============== MOBILE APP =============== */
    const phone = frame("Mobile app — Home", 1520, 0, 390, 844, "#FFFFFF");
    add(null, phone);
    add(phone, text("Status / time", 26, 16, 60, "9:41", 12, 600, "#0B0B10"));
    add(phone, rect("Status / signal", 320, 20, 16, 9, "#0B0B10", 2));
    add(phone, rect("Status / wifi", 342, 20, 13, 9, "#0B0B10", 2));
    add(phone, rect("Status / battery", 360, 19, 22, 11, "#0B0B10", 3));
    add(phone, text("Greeting", 26, 62, 260, "Good morning, Ava", 13, 400, "#8A8A93"));
    add(phone, text("Screen title", 26, 84, 260, "Discover", 30, 700, "#0B0B10", { letterSpacing: -0.6 }));
    add(phone, ellipse("Avatar", 326, 60, 40, 40, "#0D99FF"));
    add(phone, rect("Search field", 26, 134, 338, 46, "#F4F4F7", 12));
    add(phone, ellipse("Search icon", 42, 149, 14, 14, "#B4B4BE"));
    add(phone, text("Search placeholder", 66, 148, 200, "Search designs", 13, 400, "#9A9AA5"));
    const chips = ["All", "Mobile", "Web", "Systems"];
    chips.forEach((c, i) => {
      add(phone, rect("Chip " + c, 26 + i * 86, 198, 78, 32, i === 0 ? "#0B0B10" : "#F4F4F7", 16));
      add(phone, text("Chip label " + c, 26 + i * 86, 206, 78, c, 12, 500, i === 0 ? "#FFFFFF" : "#5C5C68", { textAlign: "center" }));
    });
    add(phone, rect("Card / featured", 26, 250, 338, 196, "#0D99FF", 16));
    add(phone, rect("Card / featured glow", 26, 250, 338, 196, "#7CD0FF", 16, { opacity: 0.35 }));
    add(phone, text("Card / featured tag", 46, 272, 160, "Featured", 10, 600, "#FFFFFF", { letterSpacing: 1.2 }));
    add(phone, text("Card / featured title", 46, 348, 260, "Design systems that scale", 22, 700, "#FFFFFF", { lineHeight: 1.2 }));
    add(phone, text("Card / featured meta", 46, 408, 240, "12 min read · Product", 11, 400, "#E6F4FF"));
    add(phone, text("Section title 1", 26, 474, 200, "Recent", 17, 600, "#0B0B10"));
    add(phone, text("Section link 1", 280, 478, 84, "See all", 12, 500, "#0D99FF", { textAlign: "right" }));
    const recents = [["Dashboard", "#9747FF"], ["Onboarding", "#0ACF83"], ["Pricing page", "#FFCD29"]];
    recents.forEach(([label, col], i) => {
      const y = 508 + i * 76;
      add(phone, rect("Recent card " + label, 26, y, 338, 64, "#F7F7FA", 12));
      add(phone, rect("Recent thumb " + label, 38, y + 10, 44, 44, col, 8));
      add(phone, text("Recent title " + label, 96, y + 14, 200, label, 13, 600, "#0B0B10"));
      add(phone, text("Recent meta " + label, 96, y + 34, 200, "Edited " + (i + 1) + "h ago", 11, 400, "#8A8A93"));
    });
    add(phone, rect("Tab bar", 0, 756, 390, 88, "#FFFFFF"));
    add(phone, rect("Tab bar border", 0, 756, 390, 1, "#EDEDF1"));
    ["Home", "Search", "Files", "You"].forEach((label, i) => {
      const x = 34 + i * 88;
      add(phone, ellipse("Tab icon " + i, x + 12, 776, 20, 20, i === 0 ? "#0B0B10" : "#C9C9D2"));
      add(phone, text("Tab label " + i, x - 8, 804, 56, label, 9, i === 0 ? 600 : 400, i === 0 ? "#0B0B10" : "#9A9AA5", { textAlign: "center" }));
    });

    /* =============== STYLE GUIDE =============== */
    const sg = frame("Style guide", 0, 1074, 1440, 420, "#121218");
    add(null, sg);
    add(sg, text("SG title", 48, 36, 400, "Design system", 26, 700, "#FFFFFF"));
    add(sg, text("SG subtitle", 48, 72, 500, "Colors, type scale and spacing used across this file.", 12, 400, "#7C7C8C"));
    const colors = [
      ["Primary", "#0D99FF"], ["Success", "#0ACF83"], ["Warning", "#FFCD29"],
      ["Danger", "#F24822"], ["Purple", "#9747FF"], ["Pink", "#FF24BD"],
      ["Ink", "#0B0B10"], ["Surface", "#1B1B26"], ["Muted", "#8A8A93"],
    ];
    colors.forEach(([label, col], i) => {
      const x = 48 + i * 148;
      add(sg, rect("Swatch " + label, x, 122, 128, 88, col, 10));
      add(sg, text("Swatch name " + label, x, 218, 128, label, 11, 600, "#FFFFFF"));
      add(sg, text("Swatch hex " + label, x, 234, 128, col.toUpperCase(), 10, 400, "#6C6C7C"));
    });
    add(sg, rect("SG divider", 48, 274, 1344, 1, "#22222C"));
    [["Display / 68", 34, 700], ["Heading / 30", 22, 600], ["Body / 14", 13, 400]].forEach(([label, size, weight], i) => {
      add(sg, text("Type sample " + i, 48 + i * 460, 300, 420, label, size, weight, "#FFFFFF"));
      add(sg, text("Type meta " + i, 48 + i * 460, 300 + size * 1.4 + 12, 420, `Inter ${weight} · ${size}px`, 10, 400, "#6C6C7C"));
    });

    /* expand frames in the layer panel */
    [hero, phone, sg].forEach((f) => { S.state.expanded[f.id] = false; });

    S.commit("New file");
  }

  /* ---------------- boot ---------------- */
  P.buildToolbar();
  P.initTabs();

  const loaded = App.loadLocal();
  if (!loaded) seed();

  App.fullRender();
  P.setTool("move");
  setTimeout(() => App.zoomToFit(), 30);
  document.getElementById("fileName").textContent = S.state.doc.name;

  /* autosave */
  const origCommit = S.commit;
  S.commit = function (label) {
    origCommit.call(S, label);
    App.saveLocal();
  };

  /* keep chrome in sync */
  window.addEventListener("resize", () => R.renderOverlay());

  /* prevent browser page zoom on ctrl+wheel over UI panels */
  document.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  }, { passive: false });

  /* drop images onto canvas */
  document.addEventListener("dragover", (e) => { e.preventDefault(); });
  document.addEventListener("drop", (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ca = document.getElementById("canvas-area").getBoundingClientRect();
      const p = S.screenToWorld(e.clientX - ca.left, e.clientY - ca.top);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 480 / Math.max(img.width, img.height));
        const n = S.createNode("image", { name: file.name.replace(/\.[^.]+$/, "") });
        n.src = reader.result;
        n.w = Math.round(img.width * scale);
        n.h = Math.round(img.height * scale);
        n.fill = null;
        n.radius = 8;
        n.x = p.x; n.y = p.y;
        S.insert(n, null);
        S.commit("Place image");
        App.render();
        P.renderDesign();
        P.toast("Image placed");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  P.toast("Welcome to Figma clone — press ⌘/ for shortcuts");
})();
