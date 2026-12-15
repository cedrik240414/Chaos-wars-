// Zeichnen der Karten, Spieler und Effekte
import { C, TEAM_COLORS } from "./sim.js";

// deterministischer Zufall, damit Büsche/Texturen immer gleich aussehen
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function patternFill(ctx, f, R) {
  ctx.save();
  ctx.beginPath();
  if (f.type === "rect") ctx.rect(f.x, f.y, f.w, f.h);
  else if (f.type === "circle") ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
  else if (f.type === "ring") {
    ctx.arc(f.x, f.y, f.r2, 0, Math.PI * 2);
    ctx.arc(f.x, f.y, f.r1, 0, Math.PI * 2, true);
  }
  ctx.fillStyle = f.color;
  ctx.fill("evenodd");
  ctx.clip("evenodd");
  const bx = f.type === "rect" ? f.x : f.x - (f.r2 || f.r);
  const by = f.type === "rect" ? f.y : f.y - (f.r2 || f.r);
  const bw = f.type === "rect" ? f.w : (f.r2 || f.r) * 2;
  const bh = f.type === "rect" ? f.h : (f.r2 || f.r) * 2;

  if (f.pattern === "brick") {
    if (f.type === "ring") {
      // Klinker im Kreis verlegt wie auf dem Foto
      ctx.strokeStyle = "rgba(60,20,15,.55)";
      ctx.lineWidth = 2;
      for (let r = f.r1; r <= f.r2; r += 22) {
        ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.stroke();
      }
      let row = 0;
      for (let r = f.r1; r < f.r2; r += 22, row++) {
        const n = Math.floor((2 * Math.PI * r) / 46);
        for (let i = 0; i < n; i++) {
          const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r);
          ctx.lineTo(f.x + Math.cos(a) * (r + 22), f.y + Math.sin(a) * (r + 22));
          ctx.stroke();
        }
      }
    } else {
      ctx.strokeStyle = "rgba(60,20,15,.55)";
      ctx.lineWidth = 2;
      for (let y = by, row = 0; y < by + bh; y += 22, row++) {
        ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke();
        for (let x = bx + (row % 2) * 23; x < bx + bw; x += 46) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 22); ctx.stroke();
        }
      }
    }
    // nasse Glanzflecken (Regenstimmung vom Foto)
    for (let i = 0; i < (bw * bh) / 9000; i++) {
      const x = bx + R() * bw, y = by + R() * bh;
      ctx.fillStyle = `rgba(${R() < 0.5 ? "255,190,180" : "40,10,10"},${0.05 + R() * 0.08})`;
      ctx.fillRect(x, y, 22 + R() * 30, 10 + R() * 12);
    }
  } else if (f.pattern === "grass" || f.pattern === "soil" || f.pattern === "sand") {
    const cols = {
      grass: ["#3f5233", "#55683f", "#4b5e36", "#36472c", "#5f6e45"],
      soil: ["#2f261f", "#43352a", "#3a2d23", "#4c3a2a"],
      sand: ["#cdb77c", "#e2cf98", "#c8ae70", "#ddc690"],
    }[f.pattern];
    for (let i = 0; i < (bw * bh) / 260; i++) {
      ctx.fillStyle = cols[(R() * cols.length) | 0];
      const x = bx + R() * bw, y = by + R() * bh, s = 3 + R() * 7;
      ctx.fillRect(x, y, s, s * (f.pattern === "grass" ? 0.5 : 1));
    }
  } else if (f.pattern === "tiles") {
    ctx.strokeStyle = "rgba(255,255,255,.06)";
    ctx.lineWidth = 2;
    for (let x = bx; x < bx + bw; x += 80) { ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x, by + bh); ctx.stroke(); }
    for (let y = by; y < by + bh; y += 80) { ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke(); }
    for (let i = 0; i < (bw * bh) / 4000; i++) {
      ctx.fillStyle = `rgba(0,0,0,${R() * 0.12})`;
      ctx.fillRect(bx + R() * bw, by + R() * bh, 20 + R() * 60, 20 + R() * 60);
    }
  } else if (f.pattern === "cobble") {
    ctx.strokeStyle = "rgba(0,0,0,.18)";
    ctx.lineWidth = 2;
    for (let y = by, row = 0; y < by + bh; y += 18, row++) {
      ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke();
      for (let x = bx + (row % 2) * 9; x < bx + bw; x += 18) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 18); ctx.stroke(); }
    }
  } else if (f.pattern === "road") {
    ctx.fillStyle = "rgba(255,255,255,.04)";
    for (let i = 0; i < (bw * bh) / 900; i++) ctx.fillRect(bx + R() * bw, by + R() * bh, 3, 3);
    ctx.strokeStyle = "rgba(240,240,230,.85)";
    ctx.lineWidth = 6;
    ctx.setLineDash([60, 50]);
    const horiz = bw >= bh;
    ctx.beginPath();
    if (horiz) { ctx.moveTo(bx, by + bh / 2); ctx.lineTo(bx + bw, by + bh / 2); }
    else { ctx.moveTo(bx + bw / 2, by); ctx.lineTo(bx + bw / 2, by + bh); }
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (f.pattern === "carpet") {
    for (let x = bx; x < bx + bw; x += 60) for (let y = by; y < by + bh; y += 60) {
      ctx.fillStyle = ((x + y) / 60) % 2 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.05)";
      ctx.fillRect(x, y, 60, 60);
    }
  } else if (f.pattern === "snow") {
    for (let i = 0; i < (bw * bh) / 500; i++) {
      ctx.fillStyle = R() < 0.5 ? "rgba(255,255,255,.5)" : "rgba(150,170,190,.12)";
      ctx.beginPath(); ctx.arc(bx + R() * bw, by + R() * bh, 2 + R() * 6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (f.pattern === "field") {
    ctx.strokeStyle = "rgba(0,0,0,.18)";
    ctx.lineWidth = 6;
    for (let y = by + 10; y < by + bh; y += 26) { ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke(); }
    ctx.fillStyle = "rgba(120,160,60,.35)";
    for (let i = 0; i < (bw * bh) / 400; i++) ctx.fillRect(bx + R() * bw, by + Math.floor(R() * bh / 26) * 26 + 4, 4, 6);
  } else if (f.pattern === "hazard") {
    ctx.fillStyle = "#2b2b2b";
    ctx.fillRect(bx, by + 14, bw, bh - 28);
    ctx.strokeStyle = "rgba(255,255,255,.5)";
    ctx.setLineDash([40, 30]);
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx, by + bh / 2); ctx.lineTo(bx + bw, by + bh / 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawWall(ctx, w, R) {
  ctx.save();
  // Schatten
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.fillRect(w.x + 10, w.y + 12, w.w, w.h);
  switch (w.kind) {
    case "building": {
      // weißes Haus: Dach von oben, graue Ziegel
      ctx.fillStyle = "#e9e9e4";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = "#6e6f72";
      ctx.fillRect(w.x + 8, w.y + 8, w.w - 16, w.h - 16);
      ctx.strokeStyle = "rgba(0,0,0,.25)";
      ctx.lineWidth = 2;
      for (let y = w.y + 18; y < w.y + w.h - 8; y += 14) {
        ctx.beginPath(); ctx.moveTo(w.x + 8, y); ctx.lineTo(w.x + w.w - 8, y); ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.fillRect(w.x + 8, w.y + 8, w.w - 16, (w.h - 16) / 2);
      // Schornstein
      if (w.w > 150 && R() < 0.6) {
        ctx.fillStyle = "#8d8f93";
        const cx = w.x + 30 + R() * (w.w - 60), cy = w.y + 20 + R() * (w.h - 40);
        ctx.fillRect(cx, cy, 14, 14);
        ctx.fillStyle = "#333";
        ctx.fillRect(cx + 4, cy + 4, 6, 6);
      }
      break;
    }
    case "house": case "church": case "tower": case "concrete": case "rack":
      ctx.fillStyle = { house: "#b5523b", church: "#6f6a64", tower: "#5d5852", concrete: "#7c7f84", rack: "#26282c" }[w.kind];
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 4;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
      if (w.kind !== "rack") { ctx.beginPath(); if (w.w > w.h) { ctx.moveTo(w.x, w.y + w.h / 2); ctx.lineTo(w.x + w.w, w.y + w.h / 2); } else { ctx.moveTo(w.x + w.w / 2, w.y); ctx.lineTo(w.x + w.w / 2, w.y + w.h); } ctx.stroke(); }
      break;
    case "glasswall":
      ctx.fillStyle = "rgba(150,210,255,.7)"; ctx.fillRect(w.x, w.y, w.w, w.h); break;
    case "desk": case "stall": case "fence":
      ctx.fillStyle = { desk: "#a07848", stall: "#8a5a2b", fence: "#7a5530" }[w.kind]; ctx.fillRect(w.x, w.y, w.w, w.h); break;
    case "sofa":
      ctx.fillStyle = "#4a5d7a"; ctx.fillRect(w.x, w.y, w.w, w.h); break;
    case "hedge":
      ctx.fillStyle = "#2f5a2a"; ctx.fillRect(w.x, w.y, w.w, w.h); break;
    case "car":
      ctx.fillStyle = "#3b6fb0"; ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = "#1b2630"; ctx.fillRect(w.x + w.w * 0.25, w.y + 6, w.w * 0.5, w.h - 12); break;
    case "stairs": {
      ctx.fillStyle = "#5c6166";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#9aa0a6";
      ctx.lineWidth = 2;
      const horiz = w.w > w.h;
      for (let i = 6; i < (horiz ? w.w : w.h); i += 12) {
        ctx.beginPath();
        if (horiz) { ctx.moveTo(w.x + i, w.y); ctx.lineTo(w.x + i, w.y + w.h); }
        else { ctx.moveTo(w.x, w.y + i); ctx.lineTo(w.x + w.w, w.y + i); }
        ctx.stroke();
      }
      ctx.strokeStyle = "#c9ced3";
      ctx.lineWidth = 3;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
      break;
    }
    case "lowwall":
      ctx.fillStyle = "#b9b6ad";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = "#d5d2c9";
      ctx.fillRect(w.x + 3, w.y + 3, w.w - 6, w.h - 6);
      break;
    case "crate": {
      ctx.fillStyle = "#9b6b35";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#5e3d18";
      ctx.lineWidth = 5;
      ctx.strokeRect(w.x + 3, w.y + 3, w.w - 6, w.h - 6);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x + w.w, w.y + w.h); ctx.moveTo(w.x + w.w, w.y); ctx.lineTo(w.x, w.y + w.h); ctx.stroke();
      break;
    }
    case "block": case "blocklow":
      ctx.fillStyle = w.kind === "block" ? "#7a7f87" : "#a3a8b0";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#f2f3f5"; ctx.lineWidth = 3; ctx.strokeRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
      break;
    case "container": {
      const cols = ["#a33a2c", "#2f5f8a", "#2f7a4a", "#c27a24", "#6b6f74"];
      ctx.fillStyle = cols[Math.floor(R() * cols.length)];
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = 2;
      const along = w.w >= w.h;
      for (let i = 8; i < (along ? w.w : w.h); i += 12) { ctx.beginPath(); if (along) { ctx.moveTo(w.x + i, w.y); ctx.lineTo(w.x + i, w.y + w.h); } else { ctx.moveTo(w.x, w.y + i); ctx.lineTo(w.x + w.w, w.y + i); } ctx.stroke(); }
      break;
    }
    case "train":
      ctx.fillStyle = "#c9cdd2"; ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = "#c0392b"; ctx.fillRect(w.x, w.y + w.h / 2 - 5, w.w, 10);
      break;
    case "water":
      ctx.fillStyle = "#2d6f8f"; ctx.fillRect(w.x, w.y, w.w, w.h); break;
    case "neon":
      ctx.fillStyle = "#151726";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.shadowColor = "#7c5cff";
      ctx.shadowBlur = 18;
      ctx.strokeStyle = "#a48bff";
      ctx.lineWidth = 3;
      ctx.strokeRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
      break;
    case "barn": case "cabin": case "adobe": case "shop": case "ruin":
      ctx.fillStyle = { barn: "#9a2e24", cabin: "#5a3a22", adobe: "#d2b07e", shop: "#d8d4cc", ruin: "#8a857a" }[w.kind];
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 4;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
      if (w.kind === "barn" || w.kind === "cabin") { ctx.beginPath(); if (w.w > w.h) { ctx.moveTo(w.x, w.y + w.h / 2); ctx.lineTo(w.x + w.w, w.y + w.h / 2); } else { ctx.moveTo(w.x + w.w / 2, w.y); ctx.lineTo(w.x + w.w / 2, w.y + w.h); } ctx.stroke(); }
      break;
    case "hay": case "snowwall": case "planter":
      ctx.fillStyle = { hay: "#cfae5a", snowwall: "#f1f4f7", planter: "#4a7a3a" }[w.kind];
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "rgba(0,0,0,.2)"; ctx.lineWidth = 2; ctx.strokeRect(w.x + 2, w.y + 2, w.w - 4, w.h - 4);
      break;
    case "wood":
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#5a3818";
      ctx.lineWidth = 2;
      for (let i = 0; i < Math.max(w.w, w.h); i += 25) {
        ctx.beginPath();
        if (w.w > w.h) { ctx.moveTo(w.x + i, w.y); ctx.lineTo(w.x + i, w.y + w.h); }
        else { ctx.moveTo(w.x, w.y + i); ctx.lineTo(w.x + w.w, w.y + i); }
        ctx.stroke();
      }
      break;
    default:
      ctx.fillStyle = "#3a3d48";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#555a6a";
      ctx.lineWidth = 3;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
  }
  ctx.restore();
}

function drawRockBase(ctx, o) {
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,.3)";
  ctx.beginPath(); ctx.arc(o.x + 6, o.y + 8, o.r, 0, Math.PI * 2); ctx.fill();
  const col = { fountain: "#8d9096", column: "#9a9da2", tree: "#4a3524", palm: "#7a5a32", post: "#2f3a3a", shrub: "#2e5a2a", barrel: "#b23a2a", rock: "#7d7a72", pillar: "#3a3560", oak: "#2f6b2c", pine: "#24452c", silo: "#b9bec4", turret: "#8a857a", tank: "#2fe0c0" }[o.kind] || "#555";
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
  if (o.kind === "barrel") {
    ctx.strokeStyle = "#e0c040"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.65, 0, Math.PI * 2); ctx.stroke();
  } else if (o.kind === "rock") {
    ctx.fillStyle = "rgba(255,255,255,.15)";
    ctx.beginPath(); ctx.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (o.kind === "shrub") {
    const R = rng(o.x * 7 + o.y);
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = ["#2f6b2c", "#3d7d33", "#28562a"][i % 3];
      ctx.beginPath(); ctx.arc(o.x + (R() - 0.5) * o.r, o.y + (R() - 0.5) * o.r, o.r * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (o.kind === "pillar") {
    ctx.strokeStyle = "#a48bff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(o.x, o.y, o.r - 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawSlow(ctx, s) {
  const R = rng(s.x * 13 + s.y * 3);
  ctx.save();
  if (s.kind === "ice") {
    ctx.fillStyle = "#bfe0f0";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const a = R() * 6.28; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(a) * s.r * 0.8, s.y + Math.sin(a) * s.r * 0.8); ctx.stroke(); }
  } else if (s.kind === "water") {
    ctx.fillStyle = "#2d7fa8";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.25)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const a = R() * Math.PI * 2, d = R() * s.r * 0.8;
      ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 8 + R() * 14, 0, Math.PI); ctx.stroke();
    }
    ctx.strokeStyle = "#e9dcae"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
  } else {
    // Buschinsel wie auf dem Foto: viele dunkelgrüne Blätterhaufen
    const inner = s.inner || 0;
    const n = Math.floor((s.r * s.r) / 260);
    const greens = ["#24502a", "#2f6a31", "#3c7c38", "#1d4123", "#4a8a3e", "#2a5d2c"];
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2;
      const d = inner + 8 + Math.sqrt(R()) * (s.r - inner - 14);
      const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d;
      ctx.fillStyle = greens[(R() * greens.length) | 0];
      ctx.beginPath(); ctx.ellipse(x, y, 9 + R() * 12, 6 + R() * 8, R() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(160,230,140,.12)";
    for (let i = 0; i < n / 3; i++) {
      const a = R() * Math.PI * 2, d = inner + 10 + R() * (s.r - inner - 20);
      ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// Kronen von Bäumen etc. – werden ÜBER den Spielern gezeichnet
function drawCanopy(ctx, map, focus) {
  for (const o of map.rocks) {
    if (o.kind !== "tree" && o.kind !== "palm") continue;
    const R = rng(o.x * 31 + o.y * 17);
    const near = focus && Math.hypot(focus.x - o.x, focus.y - o.y) < 130;
    ctx.save();
    ctx.globalAlpha = near ? 0.35 : 0.85;
    if (o.kind === "palm") {
      ctx.fillStyle = "#3f8a3a";
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + R();
        ctx.beginPath();
        ctx.ellipse(o.x + Math.cos(a) * 40, o.y + Math.sin(a) * 40, 46, 12, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // kahler Winterbaum: Äste
      ctx.strokeStyle = "#3a2c22";
      ctx.lineCap = "round";
      const branch = (x, y, a, len, wdt, depth) => {
        if (depth === 0 || len < 8) return;
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        ctx.lineWidth = wdt;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
        branch(x2, y2, a - 0.4 - R() * 0.3, len * 0.7, wdt * 0.65, depth - 1);
        branch(x2, y2, a + 0.4 + R() * 0.3, len * 0.7, wdt * 0.65, depth - 1);
      };
      for (let i = 0; i < 5; i++) branch(o.x, o.y, (i / 5) * Math.PI * 2 + R(), 34 + R() * 20, 7, 4);
      ctx.fillStyle = "rgba(80,110,60,.25)";
      ctx.beginPath(); ctx.arc(o.x, o.y, 80, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const r of map.roofs) {
    const under = focus && focus.x > r.x && focus.x < r.x + r.w && focus.y > r.y && focus.y < r.y + r.h;
    ctx.save();
    ctx.globalAlpha = under ? 0.22 : 0.7;
    ctx.fillStyle = "#5d7a72";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "#a9c2b8";
    ctx.lineWidth = 3;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "rgba(255,255,255,.25)";
    ctx.lineWidth = 2;
    for (let y = r.y + 30; y < r.y + r.h; y += 30) {
      ctx.beginPath(); ctx.moveTo(r.x, y); ctx.lineTo(r.x + r.w, y); ctx.stroke();
    }
    ctx.restore();
  }
}

export function buildMapLayer(map, scale = 1, floorOnly = false) {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(map.w * scale);
  cv.height = Math.ceil(map.h * scale);
  const ctx = cv.getContext("2d");
  ctx.scale(scale, scale);
  const R = rng(map.w * 3 + map.h);
  ctx.fillStyle = map.ground;
  ctx.fillRect(0, 0, map.w, map.h);
  for (const f of map.floor) patternFill(ctx, f, R);
  // Spawnzonen
  map.spawns.forEach((s, t) => {
    ctx.fillStyle = t === 0 ? "rgba(255,77,94,.16)" : "rgba(62,160,255,.16)";
    ctx.strokeStyle = t === 0 ? "rgba(255,77,94,.6)" : "rgba(62,160,255,.6)";
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 12]);
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeRect(s.x, s.y, s.w, s.h);
    ctx.setLineDash([]);
  });
  for (const s of map.slow) drawSlow(ctx, s);
  if (floorOnly) {
    // dunkle Flecken unter Hindernissen (Bodenschatten für die 3D-Ansicht)
    ctx.fillStyle = "rgba(0,0,0,.28)";
    for (const w of map.walls) ctx.fillRect(w.x - 6, w.y - 6, w.w + 12, w.h + 12);
    return cv;
  }
  for (const w of map.walls) drawWall(ctx, w, R);
  for (const o of map.rocks) drawRockBase(ctx, o);
  for (const l of map.lights) {
    const g = ctx.createRadialGradient(l.x, l.y, 4, l.x, l.y, 90);
    g.addColorStop(0, "rgba(43,255,122,.55)");
    g.addColorStop(1, "rgba(43,255,122,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(l.x, l.y, 90, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = l.color;
    ctx.fillRect(l.x - 16, l.y - 8, 32, 16);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("➜", l.x, l.y + 4);
  }
  // Rand
  ctx.strokeStyle = "rgba(0,0,0,.6)";
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, map.w, map.h);
  return cv;
}

export function drawMapPreview(canvas, map) {
  const w = (canvas.width = 320), h = (canvas.height = 200);
  const ctx = canvas.getContext("2d");
  const s = Math.min(w / map.w, h / map.h);
  const layer = buildMapLayer(map, s);
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, w, h);
  const ox = (w - map.w * s) / 2, oy = (h - map.h * s) / 2;
  ctx.drawImage(layer, ox, oy);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(s, s);
  drawCanopy(ctx, map, null);
  ctx.restore();
}

export function drawPlate(ctx, pl, holder, progress, time) {
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.fillStyle = "#8d9096";
  ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#b9bcc2";
  ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r - 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.25)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(pl.x + Math.cos(a) * (pl.r - 10), pl.y + Math.sin(a) * (pl.r - 10)); ctx.stroke();
  }
  // Fortschrittsringe
  for (let t = 0; t < 2; t++) {
    const frac = progress[t] / C.CAPTURE_TIME;
    if (frac <= 0) continue;
    ctx.strokeStyle = TEAM_COLORS[t];
    ctx.lineWidth = 9;
    const rr = pl.r - 4 - t * 0;
    ctx.beginPath();
    if (t === 0) ctx.arc(pl.x, pl.y, rr, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI, false);
    else ctx.arc(pl.x, pl.y, rr, -Math.PI / 2, -Math.PI / 2 - frac * Math.PI, true);
    ctx.stroke();
  }
  let glow = "rgba(255,255,255,.35)";
  if (holder === 0) glow = `rgba(255,77,94,${0.35 + pulse * 0.35})`;
  else if (holder === 1) glow = `rgba(62,160,255,${0.35 + pulse * 0.35})`;
  else if (holder === 2) glow = `rgba(255,204,51,${0.4 + pulse * 0.4})`;
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r * 0.45, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,.45)";
  ctx.font = `900 ${Math.round(pl.r * 0.38)}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("★", pl.x, pl.y + 2);
  ctx.restore();
}

export function drawPlayer(ctx, p, isMe, time) {
  if (!p.alive) return;
  const col = TEAM_COLORS[p.team];
  ctx.save();
  ctx.translate(p.x, p.y);
  // Schatten
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.arc(4, 6, C.RADIUS, 0, Math.PI * 2); ctx.fill();
  if (isMe) {
    ctx.strokeStyle = "rgba(255,204,51,.8)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, C.RADIUS + 7, 0, Math.PI * 2); ctx.stroke();
  }
  // Waffe
  ctx.save();
  ctx.rotate(p.a);
  ctx.fillStyle = "#222";
  ctx.fillRect(C.RADIUS - 6, -5, 22, 10);
  ctx.fillStyle = "#555";
  ctx.fillRect(C.RADIUS + 10, -3, 8, 6);
  ctx.restore();
  // Körper
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, 0, C.RADIUS, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,255,255,.85)";
  ctx.stroke();
  // Augen in Blickrichtung
  ctx.fillStyle = "#fff";
  for (const s of [-1, 1]) {
    const ex = Math.cos(p.a) * 8 + Math.cos(p.a + Math.PI / 2) * 6 * s;
    const ey = Math.sin(p.a) * 8 + Math.sin(p.a + Math.PI / 2) * 6 * s;
    ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#111";
    ctx.beginPath(); ctx.arc(ex + Math.cos(p.a) * 1.5, ey + Math.sin(p.a) * 1.5, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff";
  }
  if (p.shield) {
    ctx.strokeStyle = `rgba(150,230,255,${0.5 + 0.3 * Math.sin(time * 10)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, C.RADIUS + 10, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawPlayerLabel(ctx, p, isMe) {
  if (!p.alive) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  const w = 44;
  ctx.fillStyle = "rgba(0,0,0,.55)";
  ctx.fillRect(-w / 2, -C.RADIUS - 16, w, 6);
  ctx.fillStyle = p.hp > 50 ? "#5fe08a" : p.hp > 25 ? "#ffcc33" : "#ff5555";
  ctx.fillRect(-w / 2, -C.RADIUS - 16, (w * Math.max(0, p.hp)) / C.HP, 6);
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(0,0,0,.8)";
  ctx.strokeText(p.name, 0, -C.RADIUS - 21);
  ctx.fillStyle = isMe ? "#ffcc33" : "#fff";
  ctx.fillText(p.name, 0, -C.RADIUS - 21);
  ctx.restore();
}

export { drawCanopy };
