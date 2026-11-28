/* ============================================================
   presence.js — simulated multiplayer cursors (Figma-style)
   ============================================================ */
(function () {
  const peers = [
    { name: "Ava", color: "#FF24BD", x: 760, y: 470 },
    { name: "Marcus", color: "#0ACF83", x: 1180, y: 690 },
  ];
  let built = false;

  function build() {
    const host = document.getElementById("presence");
    if (!host || built) return;
    built = true;
    peers.forEach((p) => {
      const el = document.createElement("div");
      el.className = "peer";
      el.innerHTML =
        `<svg width="18" height="18" viewBox="0 0 16 16"><path d="M2.5 1.4a.5.5 0 0 1 .79-.42l10.1 7.4c.46.34.27 1.08-.3 1.17l-4.1.66-2.1 3.6c-.3.5-1.07.36-1.18-.22L2.5 1.4z" fill="${p.color}"/></svg>` +
        `<div class="peer-tag" style="background:${p.color}">${p.name}</div>`;
      host.appendChild(el);
      p.el = el;
    });
    layout();
  }

  function layout() {
    peers.forEach((p) => {
      if (!p.el) return;
      const s = S.worldToScreen(p.x, p.y);
      p.el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px)`;
    });
  }

  function drift() {
    if (document.hidden) return;
    peers.forEach((p) => {
      p.x += (Math.random() - 0.5) * 420;
      p.y += (Math.random() - 0.5) * 300;
      p.x = U.clamp(p.x, -40, 2100);
      p.y = U.clamp(p.y, -40, 1500);
    });
    layout();
  }

  window.Presence = { build, layout };
  setTimeout(() => {
    build();
    setInterval(drift, 4200);
  }, 1200);
})();
