(() => {
  "use strict";

  if (window.__RA_HAD_LOADED__) return;
  window.__RA_HAD_LOADED__ = true;

  const doc = document;
  const host = doc.documentElement || doc.body;
  if (!host) return;

  const state = { busy: false, dragMoves: 0, lastDirection: 0, streak: 0 };
  const root = doc.createElement("div");
  root.id = "ra-had-root";
  root.style.cssText = [
    "position:fixed", "inset:0", "z-index:2147483647",
    "pointer-events:none", "transform:translateZ(0)"
  ].join(";");
  host.appendChild(root);

  const style = doc.createElement("style");
  style.textContent = `
    #ra-had-root * { box-sizing:border-box; }
    .rahad-fixed { position:fixed; pointer-events:auto; transform:translateZ(0); }
    .rahad-orb {
      left:68vw; top:52vh; width:78px; height:78px;
      border-radius:50%; touch-action:none; cursor:grab;
      display:grid; place-items:center;
      filter:drop-shadow(0 0 12px rgba(220,0,255,.6));
      user-select:none; -webkit-user-select:none;
    }
    .rahad-orb:active { cursor:grabbing; }
    .rahad-glow {
      position:absolute; inset:-13px; border-radius:50%;
      background:conic-gradient(#ff00e5,#ffe600,#00ff88,#00e5ff,#8c00ff,#ff00e5);
      filter:blur(13px) saturate(1.8); opacity:.9; pointer-events:none;
      animation:rahad-spin 6s linear infinite, rahad-pulse 2.2s ease-in-out infinite;
    }
    .rahad-logo {
      position:absolute; inset:0; width:100%; height:100%;
      object-fit:cover; border-radius:50%; border:2px solid #f0a5ff;
      pointer-events:none;
    }
    .rahad-ring {
      position:absolute; inset:-4px; border-radius:50%; pointer-events:none;
      border:2px solid transparent;
      background:conic-gradient(#00f5ff,#fff 10%,transparent 20%,#ff2a4b 38%,#ffe600 46%,transparent 56%,#ff00e5 74%,#00ff88 90%) border-box;
      -webkit-mask:linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0);
      -webkit-mask-composite:xor; mask-composite:exclude;
      animation:rahad-spin 4s linear infinite;
    }
    .rahad-name {
      position:absolute; left:50%; bottom:calc(100% + 12px);
      transform:translateX(-50%); padding:5px 10px; border-radius:20px;
      color:#fff; font:900 10px/1.1 Arial,sans-serif; letter-spacing:1.7px;
      white-space:nowrap; background:rgba(12,5,20,.88);
      border:1px solid rgba(235,90,255,.9);
      box-shadow:0 0 14px rgba(220,0,255,.55);
      text-shadow:0 0 8px #ff42f5; pointer-events:none;
    }

    /* Visible only while the RA HAD script is active. */
    .rahad-active-frame {
      position:fixed; inset:5px; z-index:1; pointer-events:none;
      border:4px solid #ff1744; border-radius:5px;
      box-shadow:0 0 12px #ff1744, 0 0 26px rgba(255,23,68,.95),
        0 0 48px rgba(255,23,68,.65), inset 0 0 18px rgba(255,23,68,.35);
      animation:rahad-rgb-border 5s linear infinite, rahad-rgb-glow 2.4s ease-in-out infinite alternate;
    }
    @keyframes rahad-rgb-border {
      0% { border-color:#ff1744; }
      16% { border-color:#ff9100; }
      33% { border-color:#ffee00; }
      50% { border-color:#00e676; }
      66% { border-color:#00b0ff; }
      83% { border-color:#d500f9; }
      100% { border-color:#ff1744; }
    }
    @keyframes rahad-rgb-glow {
      from { filter:brightness(1); box-shadow:0 0 10px currentColor,0 0 22px rgba(255,255,255,.45),inset 0 0 10px rgba(255,255,255,.18); }
      to { filter:brightness(1.45); box-shadow:0 0 20px currentColor,0 0 42px rgba(255,255,255,.7),inset 0 0 22px rgba(255,255,255,.3); }
    }

    .rahad-analysis { position:fixed; inset:0; pointer-events:none; overflow:hidden; z-index:5; }
    .rahad-scan-horizontal {
      position:absolute; left:0; width:100%; height:9px;
      opacity:0; pointer-events:none;
    }
    .rahad-scan-vertical {
      position:absolute; top:0; height:100%; width:9px;
      opacity:0; pointer-events:none;
    }
    .rahad-scan-green {
      background:#00D957;
      box-shadow:0 0 12px #00D957,0 0 30px #00D957,0 0 48px rgba(0,217,87,.8);
    }
    .rahad-scan-red {
      background:#E0002B;
      box-shadow:0 0 12px #E0002B,0 0 30px #E0002B,0 0 48px rgba(224,0,43,.8);
    }
    .rahad-scan-yellow {
      background:#E6B800;
      box-shadow:0 0 14px #E6B800,0 0 35px #E6B800,0 0 52px rgba(230,184,0,.8);
    }

    /* Candle only: transparent surroundings, no card, label or panel. */
    .rahad-signal-candle {
      position:fixed; left:50%; top:56%;
      transform:translate(-50%,-50%);
      width:30px; height:115px;
      display:flex; align-items:center; justify-content:center;
      pointer-events:none; z-index:10;
      animation:rahad-candle-appear .3s ease-out both;
    }
    .rahad-signal-wick {
      position:absolute; width:4px; height:100%;
      border-radius:5px; background:var(--c);
      box-shadow:0 0 12px var(--c),0 0 25px var(--glow);
    }
    .rahad-signal-body {
      position:relative; width:29px; height:65px;
      border-radius:4px; background:var(--c);
      box-shadow:0 0 15px var(--c),0 0 35px var(--glow),
        inset 0 0 7px rgba(255,255,255,.4);
    }
    @keyframes rahad-candle-appear {
      from { opacity:0; transform:translate(-50%,-40%) scale(.7); }
      to { opacity:1; transform:translate(-50%,-50%) scale(1); }
    }
    @keyframes rahad-spin { to { transform:rotate(360deg); } }
    @keyframes rahad-pulse { 50% { opacity:.55; transform:scale(1.13) rotate(180deg); } }
    @media (prefers-reduced-motion:reduce) {
      .rahad-glow,.rahad-ring,.rahad-active-frame { animation:none !important; }
    }
  `;
  host.appendChild(style);

  // The yellow screen frame exists only while this injected bot is active.
  const activeFrame = doc.createElement("div");
  activeFrame.className = "rahad-active-frame";
  root.appendChild(activeFrame);

  const orb = doc.createElement("div");
  orb.className = "rahad-fixed rahad-orb";
  orb.innerHTML = `
    <div class="rahad-glow"></div>
    <div class="rahad-name">RA HAD</div>
    <img class="rahad-logo" alt="RA HAD logo">
    <div class="rahad-ring"></div>
  `;
  const logo = orb.querySelector(".rahad-logo");
  const scriptUrl = document.currentScript?.src || location.href;
  logo.src = new URL("./ra-had-logo.jpg", scriptUrl).href;
  root.appendChild(orb);


  function animate(el, keyframes, duration, delay = 0) {
    return el.animate(keyframes, {
      duration, delay, easing:"ease-in-out", fill:"forwards"
    });
  }

  function runAnalysis() {
    if (state.busy) return;
    state.busy = true;

    const overlay = doc.createElement("div");
    overlay.className = "rahad-analysis";
    root.appendChild(overlay);

    // 1. Thick green line: top to bottom.
    const green = doc.createElement("div");
    green.className = "rahad-scan-horizontal rahad-scan-green";
    overlay.appendChild(green);
    animate(green, [
      {top:"-10px",opacity:0}, {top:"0",opacity:1},
      {top:"100vh",opacity:1}, {top:"100vh",opacity:0}
    ], 1000);

    // 2. Thick red line: bottom to top.
    const red = doc.createElement("div");
    red.className = "rahad-scan-horizontal rahad-scan-red";
    overlay.appendChild(red);
    animate(red, [
      {top:"100vh",opacity:0}, {top:"100vh",opacity:1},
      {top:"0",opacity:1}, {top:"-10px",opacity:0}
    ], 1000, 1000);

    // 3. Yellow wall-like line: left to right.
    const yellowForward = doc.createElement("div");
    yellowForward.className = "rahad-scan-vertical rahad-scan-yellow";
    overlay.appendChild(yellowForward);
    animate(yellowForward, [
      {left:"-10px",opacity:0}, {left:"0",opacity:1},
      {left:"100vw",opacity:1}, {left:"100vw",opacity:0}
    ], 1000, 2000);

    // 4. Yellow wall-like line: right to left.
    const yellowReverse = doc.createElement("div");
    yellowReverse.className = "rahad-scan-vertical rahad-scan-yellow";
    overlay.appendChild(yellowReverse);
    animate(yellowReverse, [
      {left:"100vw",opacity:0}, {left:"100vw",opacity:1},
      {left:"0",opacity:1}, {left:"-10px",opacity:0}
    ], 1000, 3000);

    const total = 4000;
    window.setTimeout(() => {
      overlay.remove();

      // Existing random direction behavior is retained; it is not market analysis.
      let direction = Math.random() < .5 ? 1 : -1;
      if (direction === state.lastDirection && state.streak >= 2) {
        direction = -direction;
      }
      state.streak = direction === state.lastDirection ? state.streak + 1 : 1;
      state.lastDirection = direction;

      const isUp = direction > 0;
      const color = isUp ? "#00ff88" : "#ff1744";
      const glow = isUp ? "rgba(0,255,136,.8)" : "rgba(255,23,68,.8)";

      // Show only the candle, slightly below screen center, for four seconds.
      const candle = doc.createElement("div");
      candle.className = "rahad-signal-candle";
      candle.style.setProperty("--c", color);
      candle.style.setProperty("--glow", glow);
      candle.innerHTML = `
        <div class="rahad-signal-wick"></div>
        <div class="rahad-signal-body"></div>
      `;
      root.appendChild(candle);

      window.setTimeout(() => {
        candle.remove();
        state.busy = false;
      }, 4000);
    }, total);
  }

  let pointerStart = null;
  let dragFrame = 0;
  let pendingX = 0;
  let pendingY = 0;
  const DRAG_THRESHOLD = 5;

  function applyDragFrame() {
    dragFrame = 0;
    if (!pointerStart || !pointerStart.dragging) return;

    const maxX = Math.max(8, window.innerWidth - orb.offsetWidth - 8);
    const maxY = Math.max(8, window.innerHeight - orb.offsetHeight - 8);
    const x = Math.max(8, Math.min(maxX, pendingX));
    const y = Math.max(8, Math.min(maxY, pendingY));

    // Transform-only movement is compositor-friendly and avoids layout work
    // on every pointer event.
    orb.style.transform = `translate3d(${x - pointerStart.left}px,${y - pointerStart.top}px,0)`;
  }

  orb.addEventListener("pointerdown", event => {
    if (event.button !== undefined && event.button !== 0) return;
    const rect = orb.getBoundingClientRect();
    pointerStart = {
      x: event.clientX,
      y: event.clientY,
      left: rect.left,
      top: rect.top,
      id: event.pointerId,
      dragging: false
    };
    pendingX = rect.left;
    pendingY = rect.top;
    state.dragMoves = 0;
    try { orb.setPointerCapture(event.pointerId); } catch (_) {}
  });

  orb.addEventListener("pointermove", event => {
    if (!pointerStart || pointerStart.id !== event.pointerId) return;

    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;

    if (!pointerStart.dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;

    pointerStart.dragging = true;
    state.dragMoves = 1;
    pendingX = pointerStart.left + dx;
    pendingY = pointerStart.top + dy;

    if (!dragFrame) dragFrame = requestAnimationFrame(applyDragFrame);
  });

  function finishPointer(event) {
    if (!pointerStart || (event && pointerStart.id !== event.pointerId)) return;

    const wasDragging = pointerStart.dragging;
    if (dragFrame) {
      cancelAnimationFrame(dragFrame);
      dragFrame = 0;
    }

    if (wasDragging) {
      const maxX = Math.max(8, window.innerWidth - orb.offsetWidth - 8);
      const maxY = Math.max(8, window.innerHeight - orb.offsetHeight - 8);
      const x = Math.max(8, Math.min(maxX, pendingX));
      const y = Math.max(8, Math.min(maxY, pendingY));
      orb.style.left = `${x}px`;
      orb.style.top = `${y}px`;
      orb.style.transform = "translate3d(0,0,0)";
      state.dragMoves = 1;
    }

    pointerStart = null;
  }

  orb.addEventListener("pointerup", finishPointer);
  orb.addEventListener("pointercancel", finishPointer);
  orb.addEventListener("lostpointercapture", finishPointer);
  orb.addEventListener("click", event => {
    if (state.dragMoves > 0) {
      state.dragMoves = 0;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    runAnalysis();
  });
})();
