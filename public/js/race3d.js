// 3D-Darstellung für Autorennen: Strecke, Landschaft, Autos, Verfolgerkamera.
import * as THREE from "../vendor/three.min.js";
import { RC, TRACKS, trackGeo } from "./racesim.js";

export const CAR_MODELS = {
  sport: { name: "Sportwagen" },
  muscle: { name: "Muscle-Car" },
  rally: { name: "Rallye" },
  formel: { name: "Formel-Renner" },
};
export const CAR_COLORS = [0xd8262c, 0x1f6fd6, 0xf2c014, 0x1fa64a, 0xf2f2f2, 0x1c1c1f, 0xf07a1a, 0x8a3bd6, 0x2ec4c4, 0xe0457b];

const THEMES = {
  stadt: { sky: 0xa9c4dc, fog: [0xb8cbd9, 140, 900], ground: 0x4f6b3e, hemi: [0xeaf2f8, 0x555555, 1.1], decor: "city" },
  wald: { sky: 0x9cc8ea, fog: [0xa8c9dc, 120, 800], ground: 0x3f6b35, hemi: [0xf2f8ea, 0x3f6b35, 1.1], decor: "forest" },
  wueste: { sky: 0xa9cdea, fog: [0xe8d8b4, 160, 1000], ground: 0xd8c08a, hemi: [0xfff3dc, 0xc8ae78, 1.15], decor: "desert" },
  schnee: { sky: 0xc9d6e2, fog: [0xd6e0ea, 110, 750], ground: 0xeef2f5, hemi: [0xffffff, 0xc9d3de, 1.15], decor: "snow" },
};

function canvasTex(w, h, draw, rep = true) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });

// ---------- Autos ----------
export function buildCar(model, colorIdx) {
  const col = CAR_COLORS[((colorIdx | 0) % CAR_COLORS.length + CAR_COLORS.length) % CAR_COLORS.length];
  const paint = std(col, { metalness: 0.55, roughness: 0.3 });
  const dark = std(0x1a1b1e, { roughness: 0.6 });
  const glass = std(0x1d2a36, { metalness: 0.7, roughness: 0.08 });
  const chrome = std(0xd0d4d8, { metalness: 0.95, roughness: 0.2 });
  const tire = std(0x111111, { roughness: 0.9 });
  const rim = std(0xbfc4c9, { metalness: 0.9, roughness: 0.3 });
  const light = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff2c0, emissiveIntensity: 0.9 });
  const tail = new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0xff1010, emissiveIntensity: 0.8 });
  const g = new THREE.Group();
  const body = new THREE.Group(); // federt/neigt sich
  g.add(body);
  const box = (w, h, d, m, x, y, z, parent = body) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  // Auto zeigt nach +Z (vorne), x = Breite
  const wheels = [];
  let wr = 0.34, track = 0.82, base = 1.35, wy = 0.34;
  if (model === "formel") {
    box(0.55, 0.36, 3.6, paint, 0, 0.42, 0.1); // Monocoque
    box(0.9, 0.42, 1.3, paint, 0, 0.48, -0.9); // Seitenkästen
    box(0.6, 0.5, 0.8, paint, 0, 0.72, -0.9); // Airbox
    box(0.5, 0.2, 0.7, dark, 0, 0.66, -0.15); // Cockpit
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), std(0xffd400, { roughness: 0.3 }));
    helm.position.set(0, 0.82, -0.2); body.add(helm);
    box(1.9, 0.06, 0.45, paint, 0, 0.28, 2.05); // Frontflügel
    box(1.2, 0.08, 0.38, paint, 0, 1.0, -1.85); // Heckflügel
    box(0.06, 0.45, 0.38, dark, -0.55, 0.78, -1.85); box(0.06, 0.45, 0.38, dark, 0.55, 0.78, -1.85);
    wr = 0.33; track = 0.92; base = 1.45;
  } else if (model === "muscle") {
    box(1.9, 0.55, 4.6, paint, 0, 0.6, 0);
    box(1.6, 0.45, 2.0, paint, 0, 1.08, -0.35);
    box(1.56, 0.36, 0.08, glass, 0, 1.08, 0.66).rotation.x = -0.55;
    box(1.5, 0.34, 0.06, glass, 0, 1.08, -1.36).rotation.x = 0.5;
    box(1.62, 0.32, 1.7, glass, 0, 1.06, -0.35).scale.set(1.01, 0.7, 1);
    box(0.5, 0.12, 1.6, std(0x111111), 0, 0.92, 1.4); // Lufthutze
    box(1.92, 0.1, 0.6, dark, 0, 0.42, 2.32); // Stoßstange
    box(0.22, 0.03, 4.62, std(0xf2f2f2, { roughness: 0.4 }), -0.25, 0.88, 0); // Rennstreifen
    box(0.22, 0.03, 4.62, std(0xf2f2f2, { roughness: 0.4 }), 0.25, 0.88, 0);
    box(1.7, 0.08, 0.3, paint, 0, 1.0, -2.2); // Spoiler
    wr = 0.38; track = 0.86; base = 1.5; wy = 0.38;
  } else if (model === "rally") {
    box(1.8, 0.6, 4.1, paint, 0, 0.72, 0);
    box(1.6, 0.55, 2.2, paint, 0, 1.28, -0.3);
    box(1.62, 0.42, 2.1, glass, 0, 1.3, -0.3).scale.set(1.01, 1, 1);
    box(1.4, 0.06, 1.6, dark, 0, 1.6, -0.3); // Dachträger
    for (const x of [-0.45, -0.15, 0.15, 0.45]) { const l = box(0.22, 0.22, 0.1, light, x, 1.72, 0.45); l.castShadow = false; }
    box(1.8, 0.08, 0.5, paint, 0, 1.55, -1.95); // Heckflügel
    box(1.84, 0.25, 0.3, dark, 0, 0.45, 2.05);
    // Startnummer
    const num = canvasTex(64, 64, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill(); c.fillStyle = "#111"; c.font = "bold 36px sans-serif"; c.textAlign = "center"; c.fillText(String(1 + (colorIdx % 9)), 32, 45); }, false);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshStandardMaterial({ map: num, transparent: true })); m.position.set(s * 0.91, 0.78, 0.2); m.rotation.y = s * Math.PI / 2; body.add(m); }
    wr = 0.4; track = 0.86; base = 1.35; wy = 0.42;
  } else {
    // Sportwagen: flach mit Kabine weiter hinten
    box(1.9, 0.48, 4.3, paint, 0, 0.52, 0);
    box(1.88, 0.22, 1.3, paint, 0, 0.82, 1.2).rotation.x = 0.12; // Motorhaube
    box(1.55, 0.42, 1.8, glass, 0, 0.98, -0.3);
    box(1.5, 0.08, 1.2, paint, 0, 1.2, -0.45);
    box(1.9, 0.08, 0.36, dark, 0, 0.95, -2.05); // Heckspoiler
    box(0.08, 0.2, 0.2, dark, -0.6, 0.85, -2.05); box(0.08, 0.2, 0.2, dark, 0.6, 0.85, -2.05);
    box(1.4, 0.12, 0.1, dark, 0, 0.42, 2.16); // Lufteinlass
  }
  // Lichter
  if (model !== "formel") {
    for (const s of [-1, 1]) {
      box(0.36, 0.12, 0.06, light, s * 0.62, 0.66, model === "muscle" ? 2.31 : 2.16).castShadow = false;
      box(0.4, 0.12, 0.06, tail, s * 0.6, 0.7, model === "muscle" ? -2.31 : -2.16).castShadow = false;
    }
    box(0.5, 0.1, 0.1, chrome, -0.5, 0.35, -2.1).castShadow = false; // Auspuff
  }
  // Räder
  for (const zs of [1, -1]) for (const xs of [-1, 1]) {
    const hub = new THREE.Group();
    hub.position.set(xs * track, wy, zs * base);
    const wheel = new THREE.Group();
    const t = new THREE.Mesh(new THREE.CylinderGeometry(wr, wr, model === "formel" ? 0.38 : 0.3, 16), tire);
    t.rotation.z = Math.PI / 2; t.castShadow = true;
    const r = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.6, wr * 0.6, 0.32, 8), rim);
    r.rotation.z = Math.PI / 2;
    wheel.add(t, r);
    hub.add(wheel);
    g.add(hub);
    wheels.push({ hub, wheel, front: zs > 0 });
  }
  // Nitro-Flamme
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.3, 10), new THREE.MeshBasicMaterial({ color: 0x5ab8ff, transparent: true, opacity: 0.85 }));
  flame.rotation.x = -Math.PI / 2;
  flame.position.set(model === "formel" ? 0 : -0.5, model === "formel" ? 0.5 : 0.35, model === "muscle" ? -3 : -2.85);
  flame.visible = false;
  body.add(flame);
  return { group: g, body, wheels, flame, wr };
}

function nameSprite(text, color) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 64;
  const g = c.getContext("2d");
  g.font = "bold 30px system-ui, sans-serif";
  const w = Math.min(250, g.measureText(text).width + 24);
  g.fillStyle = "rgba(10,12,16,.65)";
  g.beginPath(); g.roundRect((256 - w) / 2, 10, w, 44, 12); g.fill();
  g.fillStyle = color; g.textAlign = "center"; g.fillText(text, 128, 43);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(4, 1, 1);
  s.renderOrder = 10;
  return s;
}

export class RaceView {
  constructor(canvas) {
    const lowEnd = matchMedia("(pointer: coarse)").matches;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, lowEnd ? 1.5 : 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera = new THREE.PerspectiveCamera(68, 1, 0.3, 2500);
    this.canvas = canvas;
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  dispose() {
    if (!this.scene) return;
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); }
    });
    this.scene = null;
  }
  load(trackId, racers, meId) {
    this.dispose();
    const T = TRACKS[trackId];
    const G = (this.G = trackGeo(trackId));
    const th = (this.th = THEMES[T.theme] || THEMES.stadt);
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(th.sky);
    scene.fog = new THREE.Fog(...th.fog);
    scene.add(new THREE.HemisphereLight(...th.hemi));
    const sun = (this.sun = new THREE.DirectionalLight(0xffffff, 1.6));
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 });
    scene.add(sun, sun.target);
    const b = G.box, cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
    const span = Math.max(b.maxX - b.minX, b.maxY - b.minY) + 900;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(span, span), new THREE.MeshLambertMaterial({ map: this.groundTex(th), color: 0xffffff }));
    ground.material.map.repeat.set(span / 40, span / 40);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(cx, 0, cy);
    ground.receiveShadow = true;
    scene.add(ground);
    this.buildTrack(G, th);
    this.buildStart(G);
    this.buildDecor(G, th, T.theme);
    // Autos
    this.cars = new Map();
    racers.forEach((p, k) => {
      const c = buildCar(p.car || "sport", p.color ?? k);
      if (p.id !== meId) {
        const s = nameSprite(p.name, "#ffffff");
        s.position.y = 2.6;
        c.group.add(s);
      }
      scene.add(c.group);
      this.cars.set(p.id, { ...c, spin: 0 });
    });
    this.camPos = null;
    this.camYaw = undefined;
  }
  groundTex(th) {
    const base = "#" + new THREE.Color(th.ground).getHexString();
    return canvasTex(128, 128, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${Math.random() * 0.07})`;
        g.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 4, 2 + Math.random() * 4);
      }
    });
  }
  // Band entlang der Strecke zwischen seitlichen Abständen o1..o2 (Höhe y), v läuft mit der Strecke
  ribbon(G, o1, o2, y, mat, vScale, h = 0) {
    const N = G.N, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const k = i % N, nx = -G.ty[k], ny = G.tx[k];
      const v = (i * G.STEP) / vScale;
      if (!h) {
        pos.push(G.x[k] + nx * o1, y, G.y[k] + ny * o1, G.x[k] + nx * o2, y, G.y[k] + ny * o2);
        uv.push(0, v, 1, v);
      } else {
        pos.push(G.x[k] + nx * o1, y, G.y[k] + ny * o1, G.x[k] + nx * o1, y + h, G.y[k] + ny * o1);
        uv.push(v, 0, v, 1);
      }
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    if (!h) {
      // Fläche muss nach oben zeigen
      const ny = geo.attributes.normal.array[1];
      if (ny < 0) { geo.index.array.reverse(); geo.index.needsUpdate = true; geo.computeVertexNormals(); }
    }
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }
  buildTrack(G, th) {
    const half = RC.WIDTH / 2;
    const asphalt = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#3b3d41"; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      g.fillStyle = "#e9e9e2"; g.fillRect(6, 0, 6, h); g.fillRect(w - 12, 0, 6, h);
      g.fillRect(w / 2 - 3, 0, 6, h * 0.45);
    });
    this.ribbon(G, -half, half, 0.04, new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.92 }), 12);
    // Randsteine rot/weiß
    const curb = canvasTex(32, 64, (g) => { g.fillStyle = "#d8262c"; g.fillRect(0, 0, 32, 32); g.fillStyle = "#f2f2f2"; g.fillRect(0, 32, 32, 32); });
    const cm = new THREE.MeshStandardMaterial({ map: curb, roughness: 0.6 });
    this.ribbon(G, -half - 1.6, -half, 0.06, cm, 4);
    this.ribbon(G, half, half + 1.6, 0.06, cm, 4);
    // Auslaufzone (Kies/Schnee/Sand) etwas heller
    const run = new THREE.MeshLambertMaterial({ color: new THREE.Color(th.ground).lerp(new THREE.Color(0x9a9286), 0.35) });
    this.ribbon(G, -half - RC.WALL, -half - 1.6, 0.02, run, 10);
    this.ribbon(G, half + 1.6, half + RC.WALL, 0.02, run, 10);
    // Leitplanken / Reifenstapel
    const rail = canvasTex(64, 32, (g) => {
      g.fillStyle = "#c4c8cc"; g.fillRect(0, 0, 64, 32);
      g.fillStyle = "#9aa0a6"; g.fillRect(0, 12, 64, 8);
      g.fillStyle = "#d8262c"; g.fillRect(0, 0, 32, 5); g.fillStyle = "#f2f2f2"; g.fillRect(32, 0, 32, 5);
    });
    const rm = new THREE.MeshStandardMaterial({ map: rail, metalness: 0.5, roughness: 0.45, side: THREE.DoubleSide });
    const w1 = this.ribbon(G, -half - RC.WALL - 0.3, 0, 0, rm, 6, 1.0);
    const w2 = this.ribbon(G, half + RC.WALL + 0.3, 0, 0, rm, 6, 1.0);
    w1.castShadow = w2.castShadow = true;
  }
  buildStart(G) {
    const i = 0, nx = -G.ty[i], ny = G.tx[i];
    const ang = Math.atan2(G.ty[i], G.tx[i]);
    const chk = canvasTex(64, 16, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? "#111" : "#fff"; g.fillRect(x * 4, y * 4, 4, 4); } }, false);
    chk.magFilter = THREE.NearestFilter;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(RC.WIDTH, 2.2), new THREE.MeshStandardMaterial({ map: chk }));
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = -ang - Math.PI / 2;
    line.position.set(G.x[i], 0.07, G.y[i]);
    this.scene.add(line);
    // Startbogen
    const grey = std(0x2a2d33, { metalness: 0.5 });
    const W = RC.WIDTH / 2 + 3;
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7.5, 0.8), grey);
      p.position.set(G.x[i] + nx * W * s, 3.75, G.y[i] + ny * W * s);
      p.castShadow = true;
      this.scene.add(p);
    }
    const ban = canvasTex(512, 64, (g) => {
      g.fillStyle = "#14161a"; g.fillRect(0, 0, 512, 64);
      for (let x = 0; x < 512; x += 16) for (let y = 0; y < 64; y += 16) if (((x + y) / 16) % 2 && (x < 96 || x > 400)) { g.fillStyle = "#fff"; g.fillRect(x, y, 16, 16); }
      g.fillStyle = "#ffcc33"; g.font = "bold 40px system-ui, sans-serif"; g.textAlign = "center"; g.fillText("START · ZIEL", 256, 46);
    }, false);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(W * 2 + 0.8, 1.6, 0.4), [grey, grey, grey, grey, new THREE.MeshStandardMaterial({ map: ban }), new THREE.MeshStandardMaterial({ map: ban })]);
    banner.position.set(G.x[i], 7, G.y[i]);
    banner.rotation.y = -Math.atan2(ny, nx);
    banner.castShadow = true;
    this.scene.add(banner);
    // Tribüne neben der Startgeraden
    const crowd = canvasTex(256, 64, (g) => {
      g.fillStyle = "#3a3d44"; g.fillRect(0, 0, 256, 64);
      const cols = ["#d8262c", "#1f6fd6", "#f2c014", "#f2f2f2", "#1fa64a", "#f07a1a", "#e0457b"];
      for (let k = 0; k < 500; k++) { g.fillStyle = cols[k % cols.length]; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 64, 2.2, 0, 7); g.fill(); }
    });
    const j = Math.round(30 / G.STEP);
    const sx = G.x[j] + nx * (RC.WIDTH / 2 + RC.WALL + 10), sy = G.y[j] + ny * (RC.WIDTH / 2 + RC.WALL + 10);
    const crowdM = new THREE.MeshStandardMaterial({ map: crowd });
    const stand = new THREE.Group();
    for (let r = 0; r < 5; r++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(60, 1.2, 2.4), [grey, grey, crowdM, grey, grey, crowdM]);
      step.position.set(0, 0.6 + r * 1.2, r * 2.2);
      step.castShadow = step.receiveShadow = true;
      stand.add(step);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(62, 0.4, 13), std(0xd8262c));
    roof.position.set(0, 10, 4.5);
    roof.castShadow = true;
    stand.add(roof);
    stand.position.set(sx, 0, sy);
    stand.rotation.y = -Math.atan2(G.ty[j], G.tx[j]);
    this.scene.add(stand);
  }
  buildDecor(G, th, theme) {
    const b = G.box;
    const half = RC.WIDTH / 2 + RC.WALL + 6;
    const free = (x, y, r) => {
      for (let i = 0; i < G.N; i += 3) if ((G.x[i] - x) ** 2 + (G.y[i] - y) ** 2 < (half + r) ** 2) return false;
      return true;
    };
    let seed = 1234;
    const R = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const pts = [];
    const want = theme === "stadt" ? 140 : 420;
    for (let k = 0; k < want * 4 && pts.length < want; k++) {
      const x = b.minX - 220 + R() * (b.maxX - b.minX + 440), y = b.minY - 220 + R() * (b.maxY - b.minY + 440);
      const r = theme === "stadt" ? 14 + R() * 10 : 3 + R() * 2;
      if (free(x, y, r)) pts.push([x, y, r, R()]);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
    const inst = (geo, mat, list, f) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((p, k) => { f(p, pv, q, sc); m4.compose(pv, q, sc); im.setMatrixAt(k, m4); });
      im.castShadow = true; im.receiveShadow = true;
      this.scene.add(im);
      return im;
    };
    const up = new THREE.Vector3(0, 1, 0);
    if (theme === "stadt") {
      const facade = canvasTex(128, 256, (g) => {
        g.fillStyle = "#8d949c"; g.fillRect(0, 0, 128, 256);
        for (let y = 8; y < 256; y += 20) for (let x = 8; x < 128; x += 20) { g.fillStyle = Math.random() < 0.3 ? "#e8d9a0" : "#2a3440"; g.fillRect(x, y, 12, 13); }
      });
      const cols = [0xffffff, 0xd8c9b0, 0xb8c4d0, 0xc9b8a8];
      cols.forEach((c, ci) => {
        const list = pts.filter((p, k) => k % cols.length === ci);
        inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: facade, color: c, roughness: 0.8 }), list, (p, v, qq, s) => {
          const h = 18 + p[3] * 60;
          v.set(p[0], h / 2, p[1]); qq.setFromAxisAngle(up, p[3] * 3); s.set(p[2] * 1.6, h, p[2] * 1.4);
        });
      });
      return;
    }
    if (theme === "wueste") {
      const cactus = new THREE.MeshLambertMaterial({ color: 0x4f7a3a });
      const rock = new THREE.MeshLambertMaterial({ color: 0xb08a5a, flatShading: true });
      const half1 = pts.filter((p, k) => k % 3 === 0), rest = pts.filter((p, k) => k % 3);
      inst(new THREE.CylinderGeometry(0.5, 0.6, 5, 8), cactus, half1, (p, v, qq, s) => { v.set(p[0], 2.5, p[1]); qq.identity(); s.set(1, 0.7 + p[3], 1); });
      inst(new THREE.CylinderGeometry(0.35, 0.35, 2.2, 8), cactus, half1, (p, v, qq, s) => { v.set(p[0] + 0.9, 3, p[1]); qq.identity(); s.set(1, 1, 1); });
      inst(new THREE.DodecahedronGeometry(1, 0), rock, rest, (p, v, qq, s) => { v.set(p[0], 0.5, p[1]); qq.setFromAxisAngle(up, p[3] * 6); s.set(2 + p[3] * 4, 1 + p[3] * 2.5, 2 + p[3] * 3); });
      return;
    }
    // Wald / Schnee: Tannen
    const trunk = new THREE.MeshLambertMaterial({ color: 0x4a3324 });
    const needle = new THREE.MeshLambertMaterial({ color: theme === "schnee" ? 0x2f4f3a : 0x2a5a32 });
    inst(new THREE.CylinderGeometry(0.35, 0.5, 3, 6), trunk, pts, (p, v, qq, s) => { const k = 0.8 + p[3] * 0.8; v.set(p[0], 1.5 * k, p[1]); qq.identity(); s.set(k, k, k); });
    for (let L = 0; L < 3; L++)
      inst(new THREE.ConeGeometry(3.2 - L * 0.8, 4.5, 8), needle, pts, (p, v, qq, s) => { const k = 0.8 + p[3] * 0.8; v.set(p[0], (4 + L * 2.6) * k, p[1]); qq.identity(); s.set(k, k, k); });
    if (theme === "schnee") {
      const snow = new THREE.MeshLambertMaterial({ color: 0xf6f9fb });
      inst(new THREE.ConeGeometry(1.4, 1.8, 8), snow, pts, (p, v, qq, s) => { const k = 0.8 + p[3] * 0.8; v.set(p[0], 10.6 * k, p[1]); qq.identity(); s.set(k, k, k); });
    }
  }

  // view: { cars:[{id,x,y,a,v,steer,nb}], me:{...}, dt, time, speed }
  render(view) {
    const { dt } = view;
    for (const c of view.cars) {
      const o = this.cars.get(c.id);
      if (!o) continue;
      o.group.position.set(c.x, 0, c.y);
      o.group.rotation.y = Math.PI / 2 - c.a; // Auto zeigt nach +Z, Fahrtrichtung a in x/y
      o.spin += (c.v / o.wr) * dt;
      for (const w of o.wheels) {
        w.wheel.rotation.x = o.spin;
        if (w.front) w.hub.rotation.y = -(c.steer || 0) * 0.45;
      }
      // leichtes Neigen in Kurven
      o.body.rotation.z += (((c.steer || 0) * Math.min(1, Math.abs(c.v) / 40)) * 0.05 - o.body.rotation.z) * Math.min(1, dt * 6);
      o.flame.visible = !!c.nb;
      if (c.nb) o.flame.scale.set(1, 0.8 + Math.random() * 0.5, 1);
    }
    // Verfolgerkamera
    const me = view.me;
    if (me) {
      // Kamera hängt fest hinter dem Auto, nur die Blickrichtung wird geglättet (Drift sieht man trotzdem)
      if (this.camYaw === undefined || !this.camPos) this.camYaw = me.a;
      let d = me.a - this.camYaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.camYaw += d * Math.min(1, dt * 5);
      const back = 7.5 + Math.min(2.5, Math.abs(me.v) / 25), hgt = 3.1;
      const tx = me.x - Math.cos(this.camYaw) * back, ty = me.y - Math.sin(this.camYaw) * back;
      this.camPos = this.camPos || new THREE.Vector3();
      this.camPos.set(tx, hgt, ty);
      this.camera.position.copy(this.camPos);
      if (view.shake) this.camera.position.y += (Math.random() - 0.5) * view.shake;
      this.camera.lookAt(me.x + Math.cos(this.camYaw) * 6, 1.2, me.y + Math.sin(this.camYaw) * 6);
      const fov = 66 + Math.min(18, Math.max(0, me.v - 20) * 0.35) + (me.nb ? 6 : 0);
      if (Math.abs(this.camera.fov - fov) > 0.1) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 4); this.camera.updateProjectionMatrix(); }
      this.sun.position.set(me.x + 60, 120, me.y + 40);
      this.sun.target.position.set(me.x, 0, me.y);
    }
    this.renderer.render(this.scene, this.camera);
  }
}

// Mini-Vorschau einer Strecke (für Auswahl und Minimap)
export function drawTrack(ctx, trackId, w, h, pad = 10, lineW = 6) {
  const G = trackGeo(trackId), b = G.box;
  const s = Math.min((w - pad * 2) / (b.maxX - b.minX), (h - pad * 2) / (b.maxY - b.minY));
  const ox = (w - (b.maxX - b.minX) * s) / 2 - b.minX * s, oy = (h - (b.maxY - b.minY) * s) / 2 - b.minY * s;
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= G.N; i += 2) { const k = i % G.N; i ? ctx.lineTo(ox + G.x[k] * s, oy + G.y[k] * s) : ctx.moveTo(ox + G.x[k] * s, oy + G.y[k] * s); }
  ctx.closePath();
  ctx.strokeStyle = "#0e1013"; ctx.lineWidth = lineW + 3; ctx.stroke();
  ctx.strokeStyle = "#8b9099"; ctx.lineWidth = lineW; ctx.stroke();
  // Start
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(ox + G.x[0] * s, oy + G.y[0] * s, lineW * 0.7, 0, 7); ctx.fill();
  return { s, ox, oy };
}

// kleine 3D-Vorschau eines Autos (für die Auswahl)
let thumbR = null, thumbScene = null, thumbCam = null;
const thumbCache = {};
export function carThumb(model, color) {
  const key = model + ":" + color;
  if (thumbCache[key]) return thumbCache[key];
  try {
    if (!thumbR) {
      thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      thumbR.setSize(220, 130);
      thumbR.outputColorSpace = THREE.SRGBColorSpace;
      thumbScene = new THREE.Scene();
      thumbScene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.5));
      const d = new THREE.DirectionalLight(0xffffff, 2.2);
      d.position.set(4, 6, 5);
      thumbScene.add(d);
      thumbCam = new THREE.PerspectiveCamera(30, 220 / 130, 0.1, 100);
      thumbCam.position.set(4.6, 2.4, 5);
      thumbCam.lookAt(0, 0.55, 0);
    }
    const c = buildCar(model, color);
    c.group.rotation.y = -0.25;
    thumbScene.add(c.group);
    thumbR.render(thumbScene, thumbCam);
    thumbCache[key] = thumbR.domElement.toDataURL();
    thumbScene.remove(c.group);
    c.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  } catch { thumbCache[key] = ""; }
  return thumbCache[key];
}
