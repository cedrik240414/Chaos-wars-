// 3D-Welt in Ego-Perspektive (three.js). Simulation bleibt 2D: Spiel-x -> 3D-x, Spiel-y -> 3D-z.
import * as THREE from "../vendor/three.min.js";
import { C, TEAM_COLORS, WEAPONS, WEAPON_IDS } from "./sim.js";
import { buildWeapon, buildArms } from "./weapons3d.js";
import { buildSoldier } from "./characters3d.js";
import { buildMapLayer } from "./render.js";

export const EYE = 108;
const PLAYER_H = 128;

const THEMES = {
  kleinstadt: { sky: 0xa9c4dc, fog: [0xb8cbd9, 1500, 6000], hemi: [0xeaf2f8, 0x4d6b3a, 1.1], sun: 1.5, edge: 0x2f5a2a, edgeH: 150 },
  hochhaus: { sky: 0x8ec3ef, fog: [0xa8cdee, 2500, 14000], hemi: [0xffffff, 0x59606b, 1.0], sun: 1.1, edge: 0x9fd4ff, edgeH: 400, glass: true },
  stadt: { sky: 0x9fb0bd, fog: [0x9fb0bd, 1200, 5200], hemi: [0xdfe6ea, 0x4a4a4a, 1.05], sun: 1.2, edge: 0x7b7f86, edgeH: 260 },
  innenhof: { sky: 0xaeb8bc, fog: [0xaeb8bc, 900, 3600], hemi: [0xd8e2e6, 0x4a5a3c, 1.1], sun: 0.9, edge: 0x6f7a6a, edgeH: 120 },
  lagerhalle: { sky: 0x24262c, fog: [0x24262c, 600, 2600], hemi: [0xbfc6d6, 0x3a3c40, 1.0], sun: 0.7, edge: 0x4a4d55, edgeH: 520 },
  insel: { sky: 0x8fd0ff, fog: [0x8fd0ff, 1400, 5000], hemi: [0xffffff, 0xd6c28a, 1.1], sun: 1.4, edge: 0x2d7fa8, edgeH: 6 },
  duell: { sky: 0xb9d4ea, fog: [0xc8dbe9, 1600, 5200], hemi: [0xffffff, 0xb0b6be, 1.25], sun: 1.3, edge: 0xe6e8ec, edgeH: 260 },
  kreuz: { sky: 0x8fa6bb, fog: [0x8fa6bb, 1400, 4800], hemi: [0xe8eef4, 0x45494f, 1.1], sun: 1.2, edge: 0x5a5e66, edgeH: 300 },
  hafen: { sky: 0x9cb8cc, fog: [0xa9bfcf, 1800, 6500], hemi: [0xeef3f6, 0x5a5d60, 1.1], sun: 1.35, edge: 0x6b6e72, edgeH: 120, water: true },
  bahnhof: { sky: 0xaab9c6, fog: [0xb4c1cc, 1600, 6000], hemi: [0xeef1f4, 0x6a665e, 1.1], sun: 1.25, edge: 0x7a776f, edgeH: 200 },
  tiefgarage: { sky: 0x1a1b1e, fog: [0x1a1b1e, 900, 3200], hemi: [0xe2e6ec, 0x45474c, 1.35], sun: 0.35, edge: 0x55585c, edgeH: 330, ceiling: 330 },
  baustelle: { sky: 0xc4d3df, fog: [0xc9d6e0, 1600, 6000], hemi: [0xfff6e8, 0x7a6448, 1.2], sun: 1.45, edge: 0x8a8f94, edgeH: 160 },
  bauernhof: { sky: 0x9cc8ea, fog: [0xb4d2ea, 1800, 6500], hemi: [0xfff8e8, 0x557a3a, 1.15], sun: 1.5, edge: 0x6b4a2a, edgeH: 90, outer: 0x557a3a },
  bergdorf: { sky: 0xc9d6e2, fog: [0xd6e0ea, 1200, 5200], hemi: [0xffffff, 0xc9d3de, 1.2], sun: 1.15, edge: 0x6b4a2a, edgeH: 90, outer: 0xe4e9ee },
  wuestenstadt: { sky: 0xa9cdea, fog: [0xe8d8b4, 1800, 6500], hemi: [0xfff3dc, 0xc8ae78, 1.2], sun: 1.7, edge: 0xc8a878, edgeH: 200, outer: 0xd8c08a },
  einkauf: { sky: 0x2a2c30, fog: [0x2a2c30, 1400, 4200], hemi: [0xffffff, 0xb0aaa0, 1.45], sun: 0.5, edge: 0xe8e4dc, edgeH: 380, ceiling: 380 },
  burg: { sky: 0x9fb8cc, fog: [0xaebfcd, 1500, 5600], hemi: [0xeef2f4, 0x5a7442, 1.1], sun: 1.3, edge: 0x5a5650, edgeH: 60, outer: 0x4f6a3a },
  labor: { sky: 0x0e1418, fog: [0x0e1418, 900, 3400], hemi: [0xbfe8f0, 0x2c3138, 1.3], sun: 0.35, edge: 0x3a434e, edgeH: 330, ceiling: 330 },
  arena: { sky: 0x0f0c20, fog: [0x0f0c20, 700, 2600], hemi: [0x8a7cff, 0x221d40, 0.9], sun: 0.5, edge: 0x7c5cff, edgeH: 220 },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Fassade: weiße Wand mit Fenstern (wie die Häuser auf dem Foto)
let facadeTex = null;
function getFacade() {
  if (facadeTex) return facadeTex;
  facadeTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#e6e6e0"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`; g.fillRect(Math.random() * w, Math.random() * h, 6, 6); }
    for (const [x, y] of [[48, 40], [160, 40], [48, 150], [160, 150]]) {
      g.fillStyle = "#f8f8f5"; g.fillRect(x - 6, y - 6, 60, 76);
      g.fillStyle = "#3b4146"; g.fillRect(x, y, 48, 64);
      g.fillStyle = "rgba(255,220,150,.35)"; g.fillRect(x, y, 48, 64 * Math.random());
      g.fillStyle = "#f8f8f5"; g.fillRect(x + 22, y, 4, 64);
    }
    g.fillStyle = "#9a9a96"; g.fillRect(0, h - 10, w, 10);
  });
  return facadeTex;
}

export class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.lowEnd = matchMedia("(pointer: coarse)").matches;
    this.renderer.shadowMap.enabled = !this.lowEnd;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.camera = new THREE.PerspectiveCamera(75, 1, 0.5, 8000);
    this.camera.rotation.order = "YXZ";
    this.resize();
  }

  resize() {
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.fov = innerWidth < innerHeight ? 85 : 75;
    this.camera.updateProjectionMatrix();
  }

  load(map, opts = {}) {
    this.opts = opts;
    if (this.scene) this.dispose();
    this.map = map;
    const th = THEMES[map.id] || THEMES.kleinstadt;
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(th.sky);
    scene.fog = new THREE.Fog(...th.fog);
    scene.add(new THREE.HemisphereLight(...th.hemi));
    const sun = new THREE.DirectionalLight(0xffffff, th.sun);
    sun.position.set(map.w * 0.3, 1800, map.h * 0.1);
    sun.target.position.set(map.w / 2, 0, map.h / 2);
    if (!this.lowEnd) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      const s = sun.shadow.camera;
      s.left = -map.w * 0.75; s.right = map.w * 0.75; s.top = map.h * 0.9; s.bottom = -map.h * 0.9; s.near = 10; s.far = 5000;
      sun.position.set(map.w / 2 + 600, 2000, map.h / 2 - 900);
    }
    scene.add(sun, sun.target);
    this.camera.removeFromParent();
    this.camera.clear();
    scene.add(this.camera);

    // Boden mit 2D-Bodentextur (Klinkerring, Gras, Spawnzonen …)
    const floor = buildMapLayer(map, Math.min(1, 4096 / Math.max(map.w, map.h)), true);
    const ftex = new THREE.CanvasTexture(floor);
    ftex.colorSpace = THREE.SRGBColorSpace;
    ftex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(map.w, map.h), new THREE.MeshLambertMaterial({ map: ftex }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(map.w / 2, 0, map.h / 2);
    ground.receiveShadow = true;
    scene.add(ground);
    // Umgebung außerhalb
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(map.w * 6, map.h * 6), new THREE.MeshLambertMaterial({ color: th.outer || (th.edge === 0x2d7fa8 ? 0x2d7fa8 : 0x3a4532) }));
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(map.w / 2, th.glass ? -4200 : -2, map.h / 2);
    scene.add(outer);
    if (th.glass) this.buildSkyline(map);
    if (map.id === "kleinstadt") this.buildTownBackdrop(map);
    if (th.ceiling) this.buildCeiling(map, th.ceiling);

    this.buildWalls(map, th);
    this.buildRocks(map);
    this.buildSlow(map);
    this.buildRoofs(map);
    this.buildLights(map);
    this.mergeStatic();
    this.buildPools();
    this.players = new Map();
    this.viewGun = this.makeViewGun();
    this.nadePool = [];
    this.boomLight = new THREE.PointLight(0xff9a40, 0, 700, 1.5);
    this.scene.add(this.boomLight);
  }

  // Statische Kartenteile pro Material (und Bereich) zu wenigen Meshes zusammenfassen
  // → viel weniger Draw-Calls, wichtig für iPad/iPhone
  mergeStatic() {
    const scene = this.scene;
    scene.updateMatrixWorld(true);
    const buckets = new Map();
    const victims = [];
    const CELL = 1400;
    const v = new THREE.Vector3();
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material)) return;
      const g = o.geometry;
      if (!g || !g.attributes.position || !g.attributes.normal || g.morphAttributes.position) return;
      if (o === this.camera || o.parent === this.camera) return;
      o.getWorldPosition(v);
 const mt = o.material;
      const sig = [mt.type, mt.color && mt.color.getHex(), mt.map ? mt.map.source.uuid + ":" + mt.map.wrapS + ":" + mt.map.wrapT : "", mt.emissive && mt.emissive.getHex(), mt.emissiveIntensity, mt.roughness, mt.metalness, mt.transparent, mt.opacity, mt.side, mt.depthWrite, mt.flatShading].join(",");
      const key = sig + "|" + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + "|" + Math.floor(v.x / CELL) + "," + Math.floor(v.z / CELL);
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] }));
      b.list.push(o);
    });
    for (const b of buckets.values()) {
      if (b.list.length < 2) continue;
      let count = 0;
      const geos = b.list.map((o) => {
        let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        g.applyMatrix4(o.matrixWorld);
        const tm = o.material.map;
        if (tm && g.attributes.uv) {
          // Textur-Wiederholung direkt in die UVs backen
          tm.updateMatrix();
          const e = tm.matrix.elements, a = g.attributes.uv.array;
          for (let i = 0; i < a.length; i += 2) {
            const u = a[i], w = a[i + 1];
            a[i] = e[0] * u + e[3] * w + e[6];
            a[i + 1] = e[1] * u + e[4] * w + e[7];
          }
        }
        count += g.attributes.position.count;
        return g;
      });
      const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2);
      let off = 0;
      for (const g of geos) {
        const n = g.attributes.position.count;
        pos.set(g.attributes.position.array.subarray(0, n * 3), off * 3);
        nor.set(g.attributes.normal.array.subarray(0, n * 3), off * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array.subarray(0, n * 2), off * 2);
        off += n;
        g.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      let mat = b.mat;
      if (mat.map && (mat.map.repeat.x !== 1 || mat.map.repeat.y !== 1 || mat.map.offset.x || mat.map.offset.y || mat.map.rotation)) {
        mat = mat.clone();
        mat.map = mat.map.clone();
        mat.map.repeat.set(1, 1); mat.map.offset.set(0, 0); mat.map.rotation = 0;
        mat.map.needsUpdate = true;
      }
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = b.cast; m.receiveShadow = b.recv;
      m.matrixAutoUpdate = false;
      scene.add(m);
      victims.push(...b.list);
    }
    for (const o of victims) { o.removeFromParent(); o.geometry.dispose(); }
  }

  addBox(x, y, z, w, h, d, mat, shadow = true) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow; m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  buildWalls(map, th) {
    const R = rng(map.w);
    const mats = {
      lowwall: new THREE.MeshLambertMaterial({ color: 0xcfccc2 }),
      crate: new THREE.MeshLambertMaterial({ map: canvasTex(128, 128, (g) => {
        g.fillStyle = "#a8763c"; g.fillRect(0, 0, 128, 128);
        g.strokeStyle = "#5e3d18"; g.lineWidth = 10; g.strokeRect(5, 5, 118, 118);
        g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 128); g.stroke();
      }) }),
      neon: new THREE.MeshLambertMaterial({ color: 0x1c1d33, emissive: 0x3b2a99, emissiveIntensity: 0.6 }),
      wood: new THREE.MeshLambertMaterial({ color: 0x8a5a2b }),
      wall: new THREE.MeshLambertMaterial({ color: 0x5a5e6a }),
      stairs: new THREE.MeshLambertMaterial({ color: 0x6c7176 }),
      roof: new THREE.MeshLambertMaterial({ color: 0x5f6064 }),
      metal: new THREE.MeshLambertMaterial({ color: 0x9aa0a6 }),
    };
    for (const w of map.walls) {
      const cx = w.x + w.w / 2, cz = w.y + w.h / 2;
      switch (w.kind) {
        case "building": {
          const h = 480;
          const tex = getFacade().clone();
          tex.needsUpdate = true;
          tex.repeat.set(Math.max(1, Math.round(Math.max(w.w, w.h) / 260)), 2);
          const fm = new THREE.MeshLambertMaterial({ map: tex });
          this.addBox(cx, h / 2, cz, w.w, h, w.h, fm);
          // flaches Walmdach
          const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.72, 1, 4, 1), mats.roof);
          roof.rotation.y = Math.PI / 4;
          roof.scale.set(w.w * 1.0, 120, w.h * 1.0);
          roof.position.set(cx, h + 60, cz);
          roof.castShadow = true;
          this.scene.add(roof);
          if (R() < 0.5) this.addBox(cx + (R() - 0.5) * w.w * 0.5, h + 110, cz + (R() - 0.5) * w.h * 0.4, 26, 90, 26, mats.metal);
          break;
        }
        case "stairs": {
          // Feuertreppe aus Metall (Stufen + Geländer)
          const along = w.w >= w.h;
          const len = along ? w.w : w.h, n = 8;
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n, hh = 30 + (i / n) * 240;
            const px = along ? w.x + t * w.w : cx, pz = along ? cz : w.y + t * w.h;
            this.addBox(px, hh / 2, pz, along ? len / n : w.w, hh, along ? w.h : len / n, mats.stairs);
          }
          break;
        }
        case "crate": {
          const h = Math.max(w.w, w.h) > 150 ? 170 : 110;
          const m = this.addBox(cx, h / 2, cz, w.w, h, w.h, mats.crate);
          m.rotation.y = 0;
          break;
        }
        case "lowwall": this.addBox(cx, 40, cz, w.w, 80, w.h, mats.lowwall); break;
        case "house": this.buildHouse(w, R); break;
        case "church": {
          const stone = new THREE.MeshStandardMaterial({ map: this.stoneTex(), roughness: 0.9 });
          this.addBox(cx, 260, cz, w.w, 520, w.h, stone);
          const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.001, 0.72, 1, 4, 1), new THREE.MeshStandardMaterial({ color: 0x3d4a52, roughness: 0.7 }));
          roof.rotation.y = Math.PI / 4; roof.scale.set(w.w, 260, w.h); roof.position.set(cx, 650, cz); roof.castShadow = true;
          this.scene.add(roof);
          break;
        }
        case "tower": {
          const stone = new THREE.MeshStandardMaterial({ map: this.stoneTex(), roughness: 0.9 });
          this.addBox(cx, 450, cz, w.w, 900, w.h, stone);
          const spire = new THREE.Mesh(new THREE.ConeGeometry(w.w * 0.62, 420, 4), new THREE.MeshStandardMaterial({ color: 0x2f6b55, metalness: 0.4, roughness: 0.5 }));
          spire.rotation.y = Math.PI / 4; spire.position.set(cx, 1110, cz); spire.castShadow = true;
          this.scene.add(spire);
          const clock = new THREE.Mesh(new THREE.CircleGeometry(38, 24), new THREE.MeshBasicMaterial({ color: 0xf2efe6 }));
          clock.position.set(cx, 760, cz + w.h / 2 + 1); this.scene.add(clock);
          const clock2 = clock.clone(); clock2.position.z = cz - w.h / 2 - 1; clock2.rotation.y = Math.PI; this.scene.add(clock2);
          break;
        }
        case "fence": {
          const wood = new THREE.MeshStandardMaterial({ color: 0x8a6238, roughness: 0.9 });
          const along = w.w >= w.h, len = along ? w.w : w.h;
          this.addBox(cx, 45, cz, along ? len : 6, 8, along ? 6 : len, wood);
          this.addBox(cx, 20, cz, along ? len : 6, 8, along ? 6 : len, wood);
          for (let t = 0; t <= len; t += 18) this.addBox(along ? w.x + t : cx, 32, along ? cz : w.y + t, 6, 64, 6, wood, false);
          break;
        }
        case "hedge": this.addBox(cx, 60, cz, w.w, 120, w.h, new THREE.MeshStandardMaterial({ map: this.leafTex(), roughness: 1 })); break;
        case "stall": {
          const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 });
          this.addBox(cx, 45, cz, w.w, 90, w.h, wood);
          for (const a of [-1, 1]) for (const b of [-1, 1]) this.addBox(cx + a * (w.w / 2 - 4), 130, cz + b * (w.h / 2 - 4), 6, 170, 6, wood, false);
          const canopy = new THREE.MeshStandardMaterial({ map: canvasTex(64, 64, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#f4f1ea" : (R() < 0.5 ? "#c0392b" : "#2e6fb0"); g.fillRect(i * 8, 0, 8, 64); } }) });
          this.addBox(cx, 218, cz, w.w + 30, 8, w.h + 30, canopy);
          break;
        }
        case "concrete": {
          const c = new THREE.MeshStandardMaterial({ map: this.stoneTex("concrete"), roughness: 0.95 });
          this.addBox(cx, 200, cz, w.w, 400, w.h, c);
          // Aufzugstüren
          const door = new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.9, roughness: 0.25 });
          for (const zz of [w.y - 1, w.y + w.h + 1]) for (const dx of [-60, 60]) this.addBox(cx + dx, 110, zz, 90, 220, 3, door, false);
          break;
        }
        case "glasswall": {
          const gm = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.25, metalness: 0.6, roughness: 0.05, depthWrite: false });
          this.addBox(cx, 200, cz, w.w, 400, w.h, gm, false);
          const frame = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.8, roughness: 0.3 });
          this.addBox(cx, 4, cz, w.w + 2, 8, w.h + 2, frame, false);
          this.addBox(cx, 396, cz, w.w + 2, 8, w.h + 2, frame, false);
          break;
        }
        case "desk": {
          const top = new THREE.MeshStandardMaterial({ color: 0xc8b08a, roughness: 0.6 });
          const leg = new THREE.MeshStandardMaterial({ color: 0x555a60, metalness: 0.7, roughness: 0.4 });
          this.addBox(cx, 68, cz, w.w, 6, w.h, top);
          for (const a of [-1, 1]) for (const b of [-1, 1]) this.addBox(cx + a * (w.w / 2 - 6), 33, cz + b * (w.h / 2 - 6), 5, 66, 5, leg, false);
          this.addBox(cx, 35, cz, w.w - 20, 50, w.h * 0.15, leg);
          const along = w.w >= w.h;
          const screen = new THREE.MeshStandardMaterial({ color: 0x111418, emissive: 0x1d3c5a, emissiveIntensity: 0.6 });
          for (let k = -1; k <= 1; k += 2) this.addBox(cx + (along ? k * w.w * 0.25 : 0), 92, cz + (along ? 0 : k * w.h * 0.25), along ? 34 : 4, 22, along ? 4 : 34, screen);
          break;
        }
        case "sofa": {
          const fab = new THREE.MeshStandardMaterial({ color: 0x4a5d7a, roughness: 1 });
          this.addBox(cx, 22, cz, w.w, 44, w.h, fab);
          this.addBox(cx, 55, cz - w.h / 2 + 8, w.w, 40, 16, fab);
          break;
        }
        case "rack": {
          const rk = new THREE.MeshStandardMaterial({ color: 0x1f2226, metalness: 0.5, roughness: 0.5, emissive: 0x0b2a12, emissiveIntensity: 0.4 });
          this.addBox(cx, 110, cz, w.w, 220, w.h, rk);
          break;
        }
        case "car": {
          // Auto: Karosserie, Kabine, Räder
          const along = w.w >= w.h;
          const col = [0xb03030, 0x2f5fa8, 0xd8d8d0, 0x2b2b2b, 0x3f7a45, 0xc8a030][Math.floor(R() * 6)];
          const body = new THREE.MeshStandardMaterial({ color: col, metalness: 0.5, roughness: 0.35 });
          const glass = new THREE.MeshStandardMaterial({ color: 0x1b2630, metalness: 0.6, roughness: 0.1 });
          this.addBox(cx, 34, cz, w.w, 40, w.h, body);
          this.addBox(cx, 70, cz, along ? w.w * 0.55 : w.w * 0.9, 34, along ? w.h * 0.9 : w.h * 0.55, glass);
          const tire = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
          for (const a of [-1, 1]) for (const b of [-1, 1]) {
            const wh = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 10, 14), tire);
            wh.rotation[along ? "x" : "z"] = Math.PI / 2;
            wh.position.set(cx + (along ? a * w.w * 0.32 : b * (w.w / 2)), 15, cz + (along ? b * (w.h / 2) : a * w.h * 0.32));
            this.scene.add(wh);
          }
          break;
        }
        case "neon": this.addBox(cx, 90, cz, w.w, 180, w.h, mats.neon); break;
        case "block": case "blocklow": {
          // saubere Arena-Deckung mit heller Kante
          const h = w.kind === "block" ? 170 : 70;
          const side = cx < map.w * 0.45 ? 0xb76b72 : cx > map.w * 0.55 ? 0x6b8cb7 : 0x8b9097;
          this.addBox(cx, h / 2, cz, w.w, h, w.h, this.flatMat(map.id === "duell" ? side : 0x7a7f87));
          this.addBox(cx, h + 3, cz, w.w + 4, 6, w.h + 4, this.flatMat(0xf2f3f5));
          break;
        }
        case "container": this.buildContainer(w, R); break;
        case "train": this.buildTrain(w, R); break;
        case "water": {
          const wm = new THREE.MeshStandardMaterial({ color: 0x2b6f92, roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.9 });
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w.w + 4000, w.h + 3000), wm);
          m.rotation.x = -Math.PI / 2;
          m.position.set(cx, 1, w.y + w.h - (w.h + 3000) / 2);
          this.scene.add(m);
          // Kaimauer mit Pollern
          this.addBox(cx, -10, w.y + w.h - 10, w.w, 40, 20, this.flatMat(0x8a8d90));
          for (let x = w.x + 120; x < w.x + w.w; x += 400) this.addBox(x, 22, w.y + w.h - 10, 18, 26, 18, this.flatMat(0x303236));
          break;
        }
        case "wood": this.addBox(cx, 60, cz, w.w, 120, w.h, mats.wood); break;
        case "barn": this.buildBarn(w, R); break;
        case "cabin": this.buildCabin(w, R); break;
        case "adobe": this.buildAdobe(w, R); break;
        case "shop": this.buildShop(w, R); break;
        case "ruin": this.buildRuin(w, R); break;
        case "hay": {
          const hay = new THREE.MeshStandardMaterial({ map: this.hayTex(), roughness: 1 });
          const along = w.w >= w.h, n = Math.max(1, Math.round((along ? w.w : w.h) / 60));
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n;
            const b = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, along ? w.h : w.w, 16), hay);
            b.rotation[along ? "x" : "z"] = Math.PI / 2;
            b.position.set(along ? w.x + t * w.w : cx, 34, along ? cz : w.y + t * w.h);
            b.castShadow = b.receiveShadow = true;
            this.scene.add(b);
          }
          break;
        }
        case "snowwall": {
          const sm = this.flatMat(0xf1f4f7);
          this.addBox(cx, 34, cz, w.w, 68, w.h, sm);
          this.addBox(cx, 72, cz, w.w * 0.85, 10, w.h * 0.85, sm);
          break;
        }
        case "planter": {
          this.addBox(cx, 30, cz, w.w, 60, w.h, this.flatMat(0x8a8478));
          this.addBox(cx, 62, cz, w.w - 10, 6, w.h - 10, this.flatMat(0x3a2c20));
          const leaf = this.flatMat(0x3f7a38);
          const along = w.w >= w.h, len = along ? w.w : w.h;
          for (let t = 30; t < len; t += 45) {
            const b = new THREE.Mesh(new THREE.IcosahedronGeometry(22, 1), leaf);
            b.position.set(along ? w.x + t : cx, 82, along ? cz : w.y + t);
            b.castShadow = true;
            this.scene.add(b);
          }
          break;
        }
        default: this.addBox(cx, 150, cz, w.w, 300, w.h, mats.wall);
      }
    }
    // Rand der Karte
    if (th.edgeH > 10) {
      const em = th.glass
        ? new THREE.MeshStandardMaterial({ color: th.edge, transparent: true, opacity: 0.18, metalness: 0.9, roughness: 0.05, depthWrite: false })
        : new THREE.MeshLambertMaterial({ color: th.edge });
      const t = 16, H = th.edgeH;
      this.addBox(map.w / 2, H / 2, -t / 2, map.w + 2 * t, H, t, em, false);
      this.addBox(map.w / 2, H / 2, map.h + t / 2, map.w + 2 * t, H, t, em, false);
      this.addBox(-t / 2, H / 2, map.h / 2, t, H, map.h, em, false);
      this.addBox(map.w + t / 2, H / 2, map.h / 2, t, H, map.h, em, false);
    }
  }

  buildRocks(map) {
    const bark = new THREE.MeshLambertMaterial({ color: 0x3f3026 });
    const metal = new THREE.MeshLambertMaterial({ color: 0x3a4646 });
    const leaf = new THREE.MeshLambertMaterial({ color: 0x2f6b2c });
    const palmLeaf = new THREE.MeshLambertMaterial({ color: 0x3f8a3a, side: THREE.DoubleSide });
    const barrel = new THREE.MeshLambertMaterial({ color: 0xb23a2a });
    const rock = new THREE.MeshLambertMaterial({ color: 0x8a857a, flatShading: true });
    const pillar = new THREE.MeshLambertMaterial({ color: 0x2a2550, emissive: 0x5b44d6, emissiveIntensity: 0.5 });
    for (const o of map.rocks) {
      const R = rng(o.x * 31 + o.y * 17);
      const add = (geo, mat, x, y, z) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        m.castShadow = true; m.receiveShadow = true;
        this.scene.add(m);
        return m;
      };
      if (o.kind === "tree") {
        // kahler Winterbaum wie auf dem Foto
        add(new THREE.CylinderGeometry(o.r * 0.55, o.r, 330, 8), bark, o.x, 165, o.y);
        const branch = (x, y, z, dir, len, rad, depth) => {
          if (depth === 0) return;
          const end = new THREE.Vector3(x, y, z).addScaledVector(dir, len);
          const geo = new THREE.CylinderGeometry(rad * 0.6, rad, len, 5);
          const m = add(geo, bark, (x + end.x) / 2, (y + end.y) / 2, (z + end.z) / 2);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          m.castShadow = depth > 1;
          for (let i = 0; i < 2; i++) {
            const nd = dir.clone().add(new THREE.Vector3((R() - 0.5) * 1.4, 0.3 + R() * 0.5, (R() - 0.5) * 1.4)).normalize();
            branch(end.x, end.y, end.z, nd, len * 0.72, rad * 0.6, depth - 1);
          }
        };
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + R();
          branch(o.x, 220 + R() * 90, o.y, new THREE.Vector3(Math.cos(a), 0.9, Math.sin(a)).normalize(), 130, o.r * 0.45, 3);
        }
      } else if (o.kind === "palm") {
        add(new THREE.CylinderGeometry(o.r * 0.6, o.r, 380, 8), bark, o.x, 190, o.y);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const m = add(new THREE.PlaneGeometry(170, 40), palmLeaf, o.x + Math.cos(a) * 80, 370, o.y + Math.sin(a) * 80);
          m.rotation.set(-Math.PI / 2 + 0.35, 0, 0);
          m.rotation.order = "YXZ";
          m.rotation.y = -a;
          m.rotation.x = -0.4;
          m.rotation.z = 0;
        }
      } else if (o.kind === "post") {
        add(new THREE.CylinderGeometry(o.r * 0.7, o.r * 0.8, 270, 8), metal, o.x, 135, o.y);
      } else if (o.kind === "shrub") {
        for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(o.r * (0.6 + R() * 0.4), 8, 6), leaf, o.x + (R() - 0.5) * o.r, 30 + R() * 30, o.y + (R() - 0.5) * o.r);
      } else if (o.kind === "barrel") {
        add(new THREE.CylinderGeometry(o.r, o.r, 110, 16), barrel, o.x, 55, o.y);
      } else if (o.kind === "rock") {
        const m = add(new THREE.DodecahedronGeometry(o.r * 1.15, 0), rock, o.x, o.r * 0.6, o.y);
        m.rotation.set(R() * 3, R() * 3, R() * 3);
      } else if (o.kind === "fountain") {
        const stone = new THREE.MeshStandardMaterial({ map: this.stoneTex(), roughness: 0.9 });
        add(new THREE.CylinderGeometry(o.r + 30, o.r + 34, 50, 32), stone, o.x, 25, o.y);
        const water = new THREE.Mesh(new THREE.CircleGeometry(o.r + 24, 32), new THREE.MeshStandardMaterial({ color: 0x3f8fbf, metalness: 0.3, roughness: 0.1 }));
        water.rotation.x = -Math.PI / 2; water.position.set(o.x, 46, o.y); this.scene.add(water);
        add(new THREE.CylinderGeometry(10, 16, 140, 12), stone, o.x, 110, o.y);
        add(new THREE.CylinderGeometry(40, 30, 14, 20), stone, o.x, 170, o.y);
      } else if (o.kind === "column") {
        add(new THREE.CylinderGeometry(o.r, o.r, 400, 20), new THREE.MeshStandardMaterial({ map: this.stoneTex("concrete"), roughness: 0.9 }), o.x, 200, o.y);
      } else if (o.kind === "pillar") {
        add(new THREE.CylinderGeometry(o.r, o.r, 220, 16), pillar, o.x, 110, o.y);
      } else if (o.kind === "oak") {
        add(new THREE.CylinderGeometry(o.r * 0.5, o.r * 0.75, 220, 8), bark, o.x, 110, o.y);
        for (let i = 0; i < 6; i++) {
          const a = R() * Math.PI * 2, d = R() * o.r * 1.6;
          add(new THREE.IcosahedronGeometry(o.r * (1.6 + R() * 0.9), 1), leaf, o.x + Math.cos(a) * d, 250 + R() * 90, o.y + Math.sin(a) * d);
        }
      } else if (o.kind === "pine") {
        const needle = this.flatMat(0x2a4a32), snow = this.flatMat(0xf4f7fa);
        add(new THREE.CylinderGeometry(o.r * 0.25, o.r * 0.35, 90, 6), bark, o.x, 45, o.y);
        for (let i = 0; i < 4; i++) {
          const rr = o.r * (2.3 - i * 0.45), y = 110 + i * 75;
          add(new THREE.ConeGeometry(rr, 130, 9), needle, o.x, y, o.y);
          add(new THREE.ConeGeometry(rr * 0.55, 50, 9), snow, o.x, y + 42, o.y);
        }
      } else if (o.kind === "silo") {
        const sm = new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.6, roughness: 0.4 });
        add(new THREE.CylinderGeometry(o.r, o.r, 520, 24), sm, o.x, 260, o.y);
        add(new THREE.SphereGeometry(o.r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), sm, o.x, 520, o.y);
        for (let y = 80; y < 520; y += 110) add(new THREE.TorusGeometry(o.r + 1, 2.5, 6, 24), this.flatMat(0x7a7f86), o.x, y, o.y).rotation.x = Math.PI / 2;
      } else if (o.kind === "turret") {
        const stone = new THREE.MeshStandardMaterial({ map: this.stoneTex(), roughness: 0.95 });
        const h = 380 + R() * 160;
        add(new THREE.CylinderGeometry(o.r, o.r * 1.08, h, 18), stone, o.x, h / 2, o.y);
        for (let i = 0; i < 8; i++) {
          if (R() < 0.3) continue; // zerfallene Zinnen
          const a = (i / 8) * Math.PI * 2;
          add(new THREE.BoxGeometry(o.r * 0.45, 46, o.r * 0.3), stone, o.x + Math.cos(a) * o.r * 0.9, h + 23, o.y + Math.sin(a) * o.r * 0.9).rotation.y = -a;
        }
      } else if (o.kind === "tank") {
        const frame = new THREE.MeshStandardMaterial({ color: 0x8a949e, metalness: 0.8, roughness: 0.3 });
        add(new THREE.CylinderGeometry(o.r + 8, o.r + 10, 30, 20), frame, o.x, 15, o.y);
        add(new THREE.CylinderGeometry(o.r + 8, o.r + 8, 24, 20), frame, o.x, 288, o.y);
        add(new THREE.CylinderGeometry(o.r * 0.92, o.r * 0.92, 240, 20), new THREE.MeshStandardMaterial({ color: 0x2fe0c0, emissive: 0x18a890, emissiveIntensity: 0.9, transparent: true, opacity: 0.7 }), o.x, 150, o.y);
        const glass = add(new THREE.CylinderGeometry(o.r, o.r, 250, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.2, metalness: 0.5, roughness: 0.05, depthWrite: false }), o.x, 155, o.y);
        glass.castShadow = false;
      } else {
        add(new THREE.CylinderGeometry(o.r, o.r, 150, 10), metal, o.x, 75, o.y);
      }
    }
  }

  stoneTex(kind = "stone") {
    this._tex = this._tex || {};
    if (this._tex[kind]) return this._tex[kind];
    const t = canvasTex(256, 256, (g) => {
      g.fillStyle = kind === "concrete" ? "#a3a6aa" : "#9b958a";
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${Math.random() * 0.07})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3); }
      if (kind !== "concrete") {
        g.strokeStyle = "rgba(60,55,50,.45)"; g.lineWidth = 2;
        for (let y = 0, r = 0; y < 256; y += 32, r++) {
          g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
          for (let x = (r % 2) * 32; x < 256; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
        }
      }
    });
    t.repeat.set(2, 2);
    return (this._tex[kind] = t);
  }

  leafTex() {
    this._tex = this._tex || {};
    if (this._tex.leaf) return this._tex.leaf;
    const t = canvasTex(128, 128, (g) => {
      g.fillStyle = "#2c5426"; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 500; i++) { g.fillStyle = ["#24481f", "#3a6d31", "#1d3a19", "#4b7d3d"][i % 4]; g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 128, 4, 2.5, Math.random() * 3, 0, 7); g.fill(); }
    });
    t.repeat.set(2, 1);
    return (this._tex.leaf = t);
  }

  // Satteldach über einem Rechteck
  gableRoof(w, y, mat, pitch = 0.55, over = 20) {
    const cx = w.x + w.w / 2, cz = w.y + w.h / 2;
    const along = w.w >= w.h;
    const span = along ? w.h : w.w, len = (along ? w.w : w.h) + over * 1.5;
    const shape = new THREE.Shape();
    shape.moveTo(-span / 2 - over, 0); shape.lineTo(span / 2 + over, 0); shape.lineTo(0, span * pitch); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
    geo.translate(0, 0, -len / 2);
    const roof = new THREE.Mesh(geo, mat);
    roof.position.set(cx, y, cz);
    if (along) roof.rotation.y = Math.PI / 2;
    roof.castShadow = true; roof.receiveShadow = true;
    this.scene.add(roof);
    return { along, span };
  }
  planksTex(base, line, key) {
    this._tex = this._tex || {};
    if (this._tex[key]) return this._tex[key];
    return (this._tex[key] = canvasTex(128, 128, (g) => {
      g.fillStyle = base; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = line; g.lineWidth = 2;
      for (let x = 0; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); }
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 6); }
    }));
  }
  hayTex() {
    this._tex = this._tex || {};
    if (this._tex.hay) return this._tex.hay;
    return (this._tex.hay = canvasTex(128, 128, (g) => {
      g.fillStyle = "#cfae5a"; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 900; i++) { g.strokeStyle = ["#b8923e", "#e2c674", "#a8853a"][i % 3]; g.lineWidth = 1; const x = Math.random() * 128, y = Math.random() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 10, y + 6); g.stroke(); }
    }));
  }
  // rote Holzscheune mit weißen Kanten und großem Tor
  buildBarn(w, R) {
    const cx = w.x + w.w / 2, cz = w.y + w.h / 2, h = 230;
    const tex = this.planksTex("#9a2e24", "rgba(0,0,0,.25)", "barn").clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(w.w, w.h) / 120, 2);
    this.addBox(cx, h / 2, cz, w.w, h, w.h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    const white = this.flatMat(0xf2efe6);
    const along = w.w >= w.h;
    // Tore auf beiden Längsseiten mit weißem X
    for (const s of [-1, 1]) {
      const at = (off) => [along ? cx : cx + s * (w.w / 2 + off), along ? cz + s * (w.h / 2 + off) : cz];
      const dw = 110, dh = 160;
      const box = (off, ww, hh, mat) => { const [px, pz] = at(off); return this.addBox(px, dh / 2, pz, along ? ww : 3, hh, along ? 3 : ww, mat, false); };
      box(1.5, dw + 14, dh + 10, white);
      box(3, dw, dh, this.flatMat(0x7a241c));
      for (const k of [-1, 1]) {
        const bar = box(4.5, 8, Math.hypot(dw, dh) * 0.95, white);
        bar.rotation[along ? "z" : "x"] = k * Math.atan2(dw, dh);
      }
    }
    this.gableRoof(w, h, new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.7 }), 0.6, 25);
  }
  // Blockhütte mit Schneedach
  buildCabin(w, R) {
    const cx = w.x + w.w / 2, cz = w.y + w.h / 2, h = 190;
    const logs = this._tex && this._tex.logs || ((this._tex = this._tex || {}).logs = canvasTex(128, 128, (g) => {
      g.fillStyle = "#6b4426"; g.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        const gr = g.createLinearGradient(0, y, 0, y + 16);
        gr.addColorStop(0, "#4a2d18"); gr.addColorStop(0.4, "#7d5430"); gr.addColorStop(1, "#3d2414");
        g.fillStyle = gr; g.fillRect(0, y, 128, 16);
      }
    }));
    const t = logs.clone(); t.needsUpdate = true; t.repeat.set(Math.max(w.w, w.h) / 160, 3);
    this.addBox(cx, h / 2, cz, w.w, h, w.h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
    // Fenster und Tür
    const win = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb84a, emissiveIntensity: 0.55 });
    const along = w.w >= w.h;
    for (const s of [-1, 1]) for (const k of [-0.28, 0.28]) {
      if (along) this.addBox(cx + k * w.w, 110, cz + s * (w.h / 2 + 1), 44, 40, 3, win, false);
      else this.addBox(cx + s * (w.w / 2 + 1), 110, cz + k * w.h, 3, 40, 44, win, false);
    }
    this.addBox(along ? cx : cx + w.w / 2 + 1, 55, along ? cz + w.h / 2 + 1 : cz, along ? 50 : 3, 110, along ? 3 : 50, this.flatMat(0x3a2414), false);
    const { span } = this.gableRoof(w, h, this.flatMat(0x4a3324), 0.65, 28);
    // Schnee auf dem Dach
    this.gableRoof(w, h + 8, this.flatMat(0xf4f7fa), 0.65, 24);
    this.addBox(cx + (R() - 0.5) * w.w * 0.3, h + span * 0.5, cz + (R() - 0.5) * w.h * 0.3, 28, 90, 28, this.flatMat(0x6f6a64));
  }
  // Lehmhaus mit Flachdach, Brüstung und (manchmal) Kuppel
  buildAdobe(w, R) {
    const cx = w.x + w.w / 2, cz = w.y + w.h / 2;
    const cols = [0xd8b98a, 0xcfa978, 0xe2c79c, 0xc89e6c];
    const wall = this.flatMat(cols[Math.floor(R() * cols.length)]);
    const h = 200 + Math.floor(R() * 2) * 90;
    this.addBox(cx, h / 2, cz, w.w, h, w.h, wall);
    // Brüstung
    for (const [x, z, ww, dd] of [[cx, w.y + 4, w.w, 8], [cx, w.y + w.h - 4, w.w, 8], [w.x + 4, cz, 8, w.h], [w.x + w.w - 4, cz, 8, w.h]]) this.addBox(x, h + 18, z, ww, 36, dd, wall);
    // Fenster (dunkle Öffnungen) und Tür mit Bogen-Anmutung
    const dark = this.flatMat(0x2a2018), wood = this.flatMat(0x6b4a2a);
    for (const s of [-1, 1]) {
      this.addBox(cx - w.w * 0.25, h - 70, cz + s * (w.h / 2 + 1), 34, 44, 3, dark, false);
      this.addBox(cx + w.w * 0.25, h - 70, cz + s * (w.h / 2 + 1), 34, 44, 3, dark, false);
      this.addBox(cx + s * (w.w / 2 + 1), 60, cz, 3, 120, 56, wood, false);
    }
    // Holzbalken, die aus der Wand ragen
    for (let x = w.x + 30; x < w.x + w.w - 20; x += 50) for (const s of [-1, 1]) this.addBox(x, h - 20, cz + s * (w.h / 2 + 10), 8, 8, 20, wood, false);
    if (R() < 0.45 || Math.abs(w.w - w.h) < 10 && w.w >= 280) {
      const r = Math.min(w.w, w.h) * 0.32;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.flatMat(R() < 0.5 ? 0x3f8fa0 : 0xf0e6d6));
      dome.position.set(cx, h, cz); dome.castShadow = true;
      this.scene.add(dome);
      this.addBox(cx, h + r + 14, cz, 4, 30, 4, this.flatMat(0xc9a13b), false);
    }
    // Sonnensegel
    if (R() < 0.5) this.addBox(cx, h - 30, cz + (w.h / 2 + 40) * (R() < 0.5 ? 1 : -1), w.w * 0.5, 4, 80, this.flatMat([0xb03a2e, 0x2e6fb0, 0xe0c060][Math.floor(R() * 3)]), true);
  }
  // Ladengeschäft: Wände, Schaufenster nach innen, leuchtendes Schild
  buildShop(w, R) {
    const cx = w.x + w.w / 2, cz = w.y + w.h / 2, h = 300;
    const front = w.y + w.h / 2 < this.map.h / 2 ? 1 : -1; // Schaufenster zeigt zur Kartenmitte
    this.addBox(cx, h / 2, cz, w.w, h, w.h, this.flatMat(0xece8e0));
    const fz = cz + front * (w.h / 2 + 2);
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fd0ee, metalness: 0.5, roughness: 0.05, emissive: 0x2a4a5a, emissiveIntensity: 0.4 });
    this.addBox(cx, 110, fz, w.w - 40, 190, 3, glass, false);
    // Waren im Schaufenster
    const goods = [0xd13a3a, 0x2e6fb0, 0xe8c12a, 0x3ab05a, 0x8a4ad0, 0xf08a2a];
    for (let i = 0; i < 5; i++) this.addBox(w.x + 50 + i * (w.w - 100) / 4, 60 + R() * 40, fz - front * 3, 30, 40 + R() * 50, 3, this.flatMat(goods[Math.floor(R() * goods.length)]), false);
    const signCol = goods[Math.floor(R() * goods.length)];
    this.addBox(cx, 245, fz + front * 3, w.w * 0.7, 46, 6, new THREE.MeshStandardMaterial({ color: signCol, emissive: signCol, emissiveIntensity: 0.7 }), false);
    this.addBox(cx, 8, fz, w.w - 30, 16, 6, this.flatMat(0x6a6e74), false);
  }
  // zerfallene Burgmauer: unregelmäßige Höhe, Zinnen, Steinbrocken
  buildRuin(w, R) {
    const stone = new THREE.MeshStandardMaterial({ map: this.stoneTex(), roughness: 0.95 });
    const along = w.w >= w.h, len = along ? w.w : w.h, n = Math.max(2, Math.round(len / 60));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, seg = len / n;
      const h = 170 + R() * 140;
      const px = along ? w.x + (t0 + 0.5 / n) * w.w : w.x + w.w / 2, pz = along ? w.y + w.h / 2 : w.y + (t0 + 0.5 / n) * w.h;
      this.addBox(px, h / 2, pz, along ? seg + 1 : w.w, h, along ? w.h : seg + 1, stone);
      if (R() < 0.5) this.addBox(px, h + 20, pz, along ? seg * 0.5 : w.w * 0.8, 40, along ? w.h * 0.8 : seg * 0.5, stone);
    }
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(12 + R() * 14, 0), this.flatMat(0x8a857a));
      const t = R();
      b.position.set(along ? w.x + t * w.w : w.x + w.w / 2 + (R() < 0.5 ? -1 : 1) * (w.w / 2 + 20), 10, along ? w.y + w.h / 2 + (R() < 0.5 ? -1 : 1) * (w.h / 2 + 20) : w.y + t * w.h);
      b.rotation.set(R() * 3, R() * 3, 0); b.castShadow = true;
      this.scene.add(b);
    }
  }

  // Fahnen-Modus: Fahnenstangen mit wehendem Tuch + Basis-Markierung
  renderFlags(flags, time) {
    if (!flags) { if (this.flagObjs) for (const f of this.flagObjs) { f.g.visible = false; f.base.visible = false; } return; }
    if (!this.flagObjs || this.flagObjs.scene !== this.scene) {
      this.flagObjs = [0, 1].map((team) => {
        const col = new THREE.Color(team === 0 ? 0xff4d5e : 0x3ea0ff);
        const g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 200, 8), new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.8, roughness: 0.3 }));
        pole.position.y = 100; g.add(pole);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(5, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: 0.9, roughness: 0.25 }));
        knob.position.y = 202; g.add(knob);
        const clothGeo = new THREE.PlaneGeometry(70, 44, 10, 4);
        clothGeo.translate(35, 0, 0);
        const cloth = new THREE.Mesh(clothGeo, new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, side: THREE.DoubleSide, roughness: 0.8 }));
        cloth.position.y = 172; g.add(cloth);
        // Basis: leuchtender Ring am Boden
        const base = new THREE.Group();
        const ring = new THREE.Mesh(new THREE.RingGeometry(52, 62, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.y = 1.5; base.add(ring);
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(50, 56, 6, 32), new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.6 }));
        pad.position.y = 3; base.add(pad);
        this.scene.add(g, base);
        return { g, cloth, base, pos: clothGeo.attributes.position, orig: clothGeo.attributes.position.array.slice() };
      });
      this.flagObjs.scene = this.scene;
    }
    for (const f of flags) {
      const o = this.flagObjs[f.team];
      o.base.visible = true;
      o.base.position.set(f.home.x, 0, f.home.y);
      o.g.visible = !f.mineCarry; // eigene getragene Fahne nicht vor die Kamera stellen
      if (f.state === 1) {
        // auf dem Rücken des Trägers
        o.g.position.set(f.x - 14, 40, f.y - 14);
        o.g.scale.setScalar(0.75);
      } else {
        o.g.position.set(f.x, f.state === 2 ? -30 : 6, f.y);
        o.g.scale.setScalar(1);
        o.g.rotation.z = f.state === 2 ? 0.5 : 0;
      }
      // Tuch wehen lassen
      const a = o.pos.array, b = o.orig;
      for (let i = 0; i < a.length; i += 3) {
        const u = b[i] / 70;
        a[i + 2] = Math.sin(time * 6 + b[i] * 0.12 + f.team) * 6 * u;
        a[i + 1] = b[i + 1] - u * u * 4;
      }
      o.pos.needsUpdate = true;
    }
  }

  // Wohnhaus: farbige Fassade mit Fenstern, Tür, rotes Satteldach
  buildHouse(w, R) {
    const cx = w.x + w.w / 2, cz = w.y + w.h / 2;
    const colors = ["#e8dcc2", "#d9c3a0", "#f0e6d6", "#c9d4c0", "#e3cfc4", "#d6d9de", "#efe3b8"];
    const col = colors[Math.floor(R() * colors.length)];
    const floors = 2 + (R() < 0.4 ? 1 : 0);
    const h = floors * 150;
    this._tex = this._tex || {};
    const tex = (this._tex["f" + col] = this._tex["f" + col] || canvasTex(256, 256, (g) => {
      g.fillStyle = col; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.04})`; g.fillRect(Math.random() * 256, Math.random() * 256, 4, 4); }
      for (const [x, y] of [[40, 50], [150, 50], [40, 170], [150, 170]]) {
        g.fillStyle = "#5b3b25"; g.fillRect(x - 12, y - 4, 10, 64); g.fillRect(x + 58, y - 4, 10, 64); // Fensterläden
        g.fillStyle = "#fafafa"; g.fillRect(x - 3, y - 3, 62, 62);
        g.fillStyle = "#33414d"; g.fillRect(x, y, 56, 56);
        g.fillStyle = "#fafafa"; g.fillRect(x + 26, y, 4, 56); g.fillRect(x, y + 26, 56, 4);
      }
      g.fillStyle = "#8a7d70"; g.fillRect(0, 244, 256, 12);
    })).clone();
    tex.repeat.set(Math.max(1, Math.round(Math.max(w.w, w.h) / 170)), floors / 2);
    this.addBox(cx, h / 2, cz, w.w, h, w.h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    // Tür
    const door = new THREE.MeshStandardMaterial({ color: 0x5a3520, roughness: 0.7 });
    this.addBox(cx, 55, w.y + w.h + 2, 50, 110, 4, door, false);
    this.addBox(cx, 55, w.y - 2, 50, 110, 4, door, false);
    // Satteldach mit Ziegeln
    const rc = R() < 0.7 ? "#9e3b2a" : "#4a4f55";
    const roofTex = (this._tex["r" + rc] = this._tex["r" + rc] || canvasTex(128, 128, (g) => {
      g.fillStyle = rc; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = "rgba(0,0,0,.3)"; g.lineWidth = 2;
      for (let y = 0; y < 128; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); }
      for (let y = 0, r = 0; y < 128; y += 12, r++) for (let x = (r % 2) * 8; x < 128; x += 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 12); g.stroke(); }
    }));
    roofTex.repeat.set(3, 3);
    const along = w.w >= w.h;
    const span = along ? w.h : w.w, len = (along ? w.w : w.h) + 30;
    const shape = new THREE.Shape();
    shape.moveTo(-span / 2 - 20, 0); shape.lineTo(span / 2 + 20, 0); shape.lineTo(0, span * 0.55); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
    geo.translate(0, 0, -len / 2);
    const roof = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.8 }));
    roof.position.set(cx, h, cz);
    if (along) roof.rotation.y = Math.PI / 2;
    roof.castShadow = true;
    this.scene.add(roof);
    // Schornstein
    this.addBox(cx + (R() - 0.5) * w.w * 0.4, h + span * 0.45, cz + (R() - 0.5) * w.h * 0.3, 26, 80, 26, new THREE.MeshStandardMaterial({ color: 0x7a3a2c }));
  }

  // Skyline rund ums Hochhaus (weit unten und daneben)
  buildSkyline(map) {
    const R = rng(77);
    const mats = [0x6f8aa3, 0x8fa5b8, 0x5d6f80, 0xa3b3c0].map((c) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.6, roughness: 0.25 }));
    for (let i = 0; i < 70; i++) {
      const a = R() * Math.PI * 2, d = 4000 + R() * 9000;
      const w = 500 + R() * 900, h = 3000 + R() * 6000;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * (0.7 + R() * 0.6)), mats[i % 4]);
      m.position.set(map.w / 2 + Math.cos(a) * d, -4200 + h / 2, map.h / 2 + Math.sin(a) * d);
      this.scene.add(m);
    }
    // Decke mit Lichtern (drinnen)
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(map.w, map.h), new THREE.MeshStandardMaterial({ color: 0xe6e8ea, roughness: 1, side: THREE.DoubleSide }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(map.w / 2, 400, map.h / 2);
    this.scene.add(ceil);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let x = 250; x < map.w; x += 500) for (let y = 250; y < map.h; y += 500) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(160, 3, 40), lampMat);
      l.position.set(x, 398, y);
      this.scene.add(l);
    }
    // Fensterrahmen der Fassade
    const frame = new THREE.MeshStandardMaterial({ color: 0x3a3f46, metalness: 0.8, roughness: 0.3 });
    for (let x = 0; x <= map.w; x += 250) { this.addBox(x, 200, -8, 10, 400, 16, frame, false); this.addBox(x, 200, map.h + 8, 10, 400, 16, frame, false); }
    for (let y = 0; y <= map.h; y += 250) { this.addBox(-8, 200, y, 16, 400, 10, frame, false); this.addBox(map.w + 8, 200, y, 16, 400, 10, frame, false); }
  }

  // Häuser hinter der Hecke, damit die Kleinstadt weitergeht
  buildTownBackdrop(map) {
    const R = rng(99);
    for (let i = 0; i < 40; i++) {
      const side = i % 4;
      const t = R();
      const off = 450 + R() * 700;
      const x = side < 2 ? t * map.w : side === 2 ? -off : map.w + off;
      const y = side < 2 ? (side === 0 ? -off : map.h + off) : t * map.h;
      const w = 260 + R() * 160, h = 240 + R() * 140;
      this.buildHouse({ x: x - w / 2, y: y - h / 2, w, h }, R);
    }
  }

  buildSlow(map) {
    for (const s of map.slow) {
      if (s.kind === "water" || s.kind === "ice") {
        const m = new THREE.Mesh(new THREE.CircleGeometry(s.r, 40), s.kind === "ice"
          ? new THREE.MeshStandardMaterial({ color: 0xbfe0f0, metalness: 0.2, roughness: 0.08 })
          : new THREE.MeshLambertMaterial({ color: 0x2f8fc0, transparent: true, opacity: 0.85 }));
        m.rotation.x = -Math.PI / 2;
        m.position.set(s.x, 3, s.y);
        this.scene.add(m);
        continue;
      }
      // Buschinsel: viele Blätterkugeln (Instanced)
      const R = rng(s.x * 13 + s.y);
      const inner = s.inner || 0;
      const n = Math.floor((s.r * s.r - inner * inner) / 900);
      const geo = new THREE.IcosahedronGeometry(1, 1);
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const inst = new THREE.InstancedMesh(geo, mat, n);
      const m4 = new THREE.Matrix4(), col = new THREE.Color();
      const greens = [0x24502a, 0x2f6a31, 0x3c7c38, 0x1d4123, 0x4a8a3e];
      for (let i = 0; i < n; i++) {
        const a = R() * Math.PI * 2;
        const d = inner + 20 + Math.sqrt(R()) * (s.r - inner - 30);
        const sc = 18 + R() * 22;
        m4.makeScale(sc * 1.3, sc * (0.9 + R() * 0.6), sc * 1.3);
        m4.setPosition(s.x + Math.cos(a) * d, sc * 0.7, s.y + Math.sin(a) * d);
        inst.setMatrixAt(i, m4);
        inst.setColorAt(i, col.setHex(greens[(R() * greens.length) | 0]));
      }
      inst.castShadow = true; inst.receiveShadow = true;
      this.scene.add(inst);
    }
  }

  buildRoofs(map) {
    for (const r of map.roofs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w + 30, 8, r.h + 30),
        new THREE.MeshLambertMaterial({ color: 0x6e8f84, transparent: true, opacity: 0.75 }));
      m.position.set(r.x + r.w / 2, 272, r.y + r.h / 2);
      m.castShadow = true;
      this.scene.add(m);
    }
  }

  // Betondecke mit Leuchtstoffröhren (Tiefgarage)
  flatMat(color) {
    this._flat = this._flat || {};
    return this._flat[color] || (this._flat[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.75 }));
  }

  // Schiffscontainer mit Wellblech
  buildContainer(w, R) {
    const cx = w.x + w.w / 2, cz = w.y + w.h / 2;
    const colors = ["#a33a2c", "#2f5f8a", "#2f7a4a", "#c27a24", "#6b6f74", "#7a3a6b"];
    const col = colors[Math.floor(R() * colors.length)];
    this._tex = this._tex || {};
    const tex = (this._tex["ct" + col] = this._tex["ct" + col] || canvasTex(128, 128, (g) => {
      g.fillStyle = col; g.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 8) { g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(x, 0, 3, 128); g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(x + 4, 0, 2, 128); }
      g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(0, 0, 128, 6); g.fillRect(0, 122, 128, 6);
    })).clone();
    tex.repeat.set(Math.max(1, Math.round(Math.max(w.w, w.h) / 60)), 1);
    const h = 150 + (R() < 0.35 ? 150 : 0); // manchmal zwei übereinander
    this.addBox(cx, h / 2, cz, w.w, h, w.h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.3 }));
  }

  // Zugwaggon mit Fenstern
  buildTrain(w, R) {
    const cx = w.x + w.w / 2, cz = w.y + w.h / 2;
    this._tex = this._tex || {};
    const tex = (this._tex.train = this._tex.train || canvasTex(256, 128, (g) => {
      g.fillStyle = "#d9dde2"; g.fillRect(0, 0, 256, 128);
      g.fillStyle = "#c0392b"; g.fillRect(0, 92, 256, 14);
      g.fillStyle = "#2b3440"; for (let x = 12; x < 256; x += 62) g.fillRect(x, 26, 46, 44);
      g.fillStyle = "#555"; g.fillRect(0, 118, 256, 10);
    })).clone();
    tex.repeat.set(Math.max(1, Math.round(Math.max(w.w, w.h) / 200)), 1);
    const along = w.w >= w.h;
    const m = this.addBox(cx, 125, cz, w.w, 210, w.h, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.2 }));
    m.material.map.rotation = along ? 0 : Math.PI / 2;
    this.addBox(cx, 236, cz, along ? w.w - 10 : w.w - 20, 12, along ? w.h - 20 : w.h - 10, this.flatMat(0x8d9399));
    this.addBox(cx, 10, cz, along ? w.w - 40 : w.w - 30, 20, along ? w.h - 30 : w.h - 40, this.flatMat(0x222326)); // Fahrwerk
  }

  buildCeiling(map, h) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(map.w, map.h), new THREE.MeshLambertMaterial({ color: 0x55575b }));
    c.rotation.x = Math.PI / 2;
    c.position.set(map.w / 2, h, map.h / 2);
    this.scene.add(c);
    const lamp = new THREE.MeshBasicMaterial({ color: 0xf2f6ff });
    for (let x = 250; x < map.w; x += 500) for (let z = 250; z < map.h; z += 450) this.addBox(x, h - 4, z, 160, 6, 18, lamp, false);
    for (let x = 500; x < map.w; x += 1000) for (let z = 450; z < map.h; z += 900) {
      const pl = new THREE.PointLight(0xe8f0ff, 1.6, 1100, 1.2);
      pl.position.set(x, h - 30, z);
      this.scene.add(pl);
    }
  }

  buildLights(map) {
    for (const l of map.lights) {
      // grünes Notausgangsschild
      const tex = canvasTex(128, 64, (g) => {
        g.fillStyle = "#16c95a"; g.fillRect(0, 0, 128, 64);
        g.fillStyle = "#fff"; g.font = "bold 44px sans-serif"; g.textAlign = "center"; g.fillText("🏃➜", 64, 48);
      });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(70, 35), new THREE.MeshBasicMaterial({ map: tex }));
      sign.position.set(l.x - 2, 300, l.y);
      sign.rotation.y = -Math.PI / 2;
      this.scene.add(sign);
      const pl = new THREE.PointLight(0x2bff7a, 2.5, 500, 1.2);
      pl.position.set(l.x - 40, 280, l.y);
      this.scene.add(pl);
    }
  }

  buildPools() {
    // Kugeln
    this.bulletGeo = new THREE.BoxGeometry(46, 3, 3);
    this.bulletMats = [new THREE.MeshBasicMaterial({ color: 0xffb3ba }), new THREE.MeshBasicMaterial({ color: 0xb8dcff })];
    this.bulletPool = [];
    // Partikel
    const N = 400;
    this.parts = [];
    this.partMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
    this.partMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.partMesh.count = 0;
    this.partMesh.frustumCulled = false;
    this.partMesh.setColorAt(0, new THREE.Color());
    this.scene.add(this.partMesh);
    this.partMax = N;
  }

  explode(x, y) {
    this.boomLight.position.set(x, 80, y);
    this.boomT = 0.35;
    this.burst(x, y, 30, 0xff8a2a, 40, 600, 0.8, 12);
    this.burst(x, y, 30, 0x555555, 25, 300, 1.4, 18);
  }

  burst(x, y, h, color, n, speed, life, size = 5) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      if (this.parts.length >= this.partMax) this.parts.shift();
      const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
      this.parts.push({ x, y: h, z: y, vx: Math.cos(a) * v, vy: (Math.random() * 0.8 + 0.2) * speed, vz: Math.sin(a) * v, life, max: life, c, s: size });
    }
  }

  makePlayer(p) {
    const sol = buildSoldier(p.skin || "wald", TEAM_COLORS[p.team]);
    const g = sol.group;
    sol.gunHolder.rotation.y = -Math.PI / 2;
    sol.gunHolder.scale.setScalar(1.1);
    // Namensschild + Lebensbalken
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 64;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true, transparent: true }));
    sprite.scale.set(110, 27.5, 1);
    sprite.position.y = 160;
    g.add(sprite);
    const shield = new THREE.Mesh(new THREE.SphereGeometry(50, 16, 12), new THREE.MeshBasicMaterial({ color: 0x96e6ff, transparent: true, opacity: 0.1, depthWrite: false }));
    shield.position.y = 65;
    g.add(shield);
    this.scene.add(g);
    return { wasAlive: true, g, sol, cv, tex, sprite, shield, gunHolder: sol.gunHolder, gunId: null, lastHp: -1, lastName: "", team: p.team, skin: p.skin, camo: p.camo, phase: 0, lx: p.x, ly: p.y };
  }

  animateSoldier(e, p, dt) {
    const d = Math.hypot(p.x - e.lx, p.y - e.ly);
    e.lx = p.x; e.ly = p.y;
    const speed = dt > 0 ? Math.min(400, d / dt) : 0;
    e.spd = (e.spd || 0) + (speed - (e.spd || 0)) * Math.min(1, dt * 10);
    e.phase += e.spd * dt * 0.055;
    const amp = Math.min(1, e.spd / 200) * 0.7;
    const [l, r] = e.sol.legs;
    l.rotation.z = Math.sin(e.phase) * amp;
    r.rotation.z = -Math.sin(e.phase) * amp;
    l.userData.knee.rotation.z = -Math.max(0, Math.sin(e.phase + 1)) * amp * 1.1;
    r.userData.knee.rotation.z = -Math.max(0, -Math.sin(e.phase + 1)) * amp * 1.1;
    e.g.position.y = Math.abs(Math.sin(e.phase)) * 2.5 * amp;
    // Sprung: Beine anziehen
    if ((p.z || 0) > 2) {
      const t = Math.min(1, p.z / 40);
      l.rotation.z = 0.5 * t; r.rotation.z = 0.2 * t;
      l.userData.knee.rotation.z = -1.1 * t; r.userData.knee.rotation.z = -0.9 * t;
    }
    // Oberkörper leicht in Laufrichtung neigen
    e.sol.head.rotation.z = -0.05 * amp;
  }

  drawTag(e, p) {
    if (e.lastHp === p.hp && e.lastName === p.name) return;
    e.lastHp = p.hp; e.lastName = p.name;
    const g = e.cv.getContext("2d");
    g.clearRect(0, 0, 256, 64);
    g.font = "bold 28px system-ui, sans-serif";
    g.textAlign = "center";
    g.lineWidth = 6;
    g.strokeStyle = "rgba(0,0,0,.85)";
    g.strokeText(p.name, 128, 30);
    g.fillStyle = TEAM_COLORS[p.team];
    g.fillText(p.name, 128, 30);
    g.fillStyle = "rgba(0,0,0,.6)";
    g.fillRect(48, 42, 160, 12);
    g.fillStyle = p.hp > 50 ? "#5fe08a" : p.hp > 25 ? "#ffcc33" : "#ff5555";
    g.fillRect(48, 42, 160 * Math.max(0, p.hp) / C.HP, 12);
    e.tex.needsUpdate = true;
  }

  makeViewGun() {
    // Halter an der Kamera: enthält Arme + aktuelle Waffe
    const holder = new THREE.Group();
    this.camera.add(holder);
    this.viewModels = {};
    this.viewHolder = holder;
    this.arms = buildArms(this.opts.skin);
    holder.add(this.arms);
    // Mündungsfeuer
    const fm = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, depthWrite: false });
    this.flash = new THREE.Group();
    const f1 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 6), fm);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(1, 4, 8), fm);
    f2.rotation.x = -Math.PI / 2;
    f2.position.z = -2;
    this.flash.add(f1, f2);
    this.flash.visible = false;
    holder.add(this.flash);
    this.flashLight = new THREE.PointLight(0xffc070, 0, 260, 2);
    this.camera.add(this.flashLight);
    this.flashLight.position.set(0, 0, -40);
    this.recoil = 0;
    this.reloadAnim = 0;
    this.swing = 0;
    this.switchAnim = 0;
    this.adsT = 0;
    this.curWeapon = null;
    this.camera.add(new THREE.PointLight(0xffffff, 1.2, 60, 1)); // leichtes Licht für die Waffe
    return holder;
  }

  // Waffenmodell für die Ego-Ansicht erst bauen, wenn es gebraucht wird
  viewModel(id) {
    if (!id || !WEAPONS[id]) return null;
    if (!this.viewModels[id]) {
      const wm = buildWeapon(id, this.opts.camo);
      wm.group.visible = false;
      this.viewHolder.add(wm.group);
      this.viewModels[id] = wm;
    }
    return this.viewModels[id];
  }

  shoot(wid) {
    const w = WEAPONS[wid] || {};
    if (w.melee || w.util) { this.swing = 1; return; }
    this.recoil = Math.min(1.9, Math.max(1, 0.7 + (w.dmg * (w.pellets || 1)) / 90));
    this.flashT = 0.045;
    const vm = this.viewModel(wid);
    if (vm) this.flash.position.copy(vm.muzzle).multiplyScalar(0.36).add(vm.group.position);
  }

  // view: { players[], bullets[], meId, cam:{x,y,yaw,pitch,dead}, holder, pr, time, dt, reloading }
  render(view) {
    const { dt } = view;
    // Kamera
    const cam = this.camera;
    if (view.cam.dead) {
      // Zuschauen: von hinten oben über dem beobachteten Spieler
      const yaw = view.cam.yaw;
      cam.position.set(view.cam.x - Math.cos(yaw) * 260, 260, view.cam.y - Math.sin(yaw) * 260);
      cam.rotation.set(-0.55, -yaw - Math.PI / 2, 0);
      this.viewGun.visible = false;
    } else {
      const bob = view.cam.moving ? Math.sin(view.time * 11) * 2.2 : 0;
      cam.position.set(view.cam.x, EYE + bob + (view.cam.z || 0), view.cam.y);
      cam.rotation.set(view.cam.pitch, -view.cam.yaw - Math.PI / 2, 0);
      cam.rotation.x += view.recoilKick || 0;
      if (view.shake) cam.rotation.z = (Math.random() - 0.5) * view.shake * 0.01;
      this.viewGun.visible = true;
    }
    // Waffe animieren
    const wid = view.weapon;
    if (wid !== this.curWeapon) {
      this.viewModel(wid);
      for (const id in this.viewModels) this.viewModels[id].group.visible = id === wid;
      this.curWeapon = wid;
      this.switchAnim = 1;
    }
    const vm = this.viewModel(wid);
    const w = WEAPONS[wid] || {};
    this.recoil = Math.max(0, this.recoil - dt * 8);
    this.swing = Math.max(0, this.swing - dt * 3.2);
    this.switchAnim = Math.max(0, this.switchAnim - dt * 3);
    this.reloadAnim += ((view.reloading ? 1 : 0) - this.reloadAnim) * Math.min(1, dt * 10);
    this.adsT += ((view.ads ? 1 : 0) - this.adsT) * Math.min(1, dt * 14);
    const sway = view.cam.moving ? Math.sin(view.time * 11) : 0;
    if (vm) {
      const VS = 0.36; // Größe der Waffe in der Hand
      vm.group.scale.setScalar(VS);
      this.arms.scale.setScalar(VS);
      const hip = new THREE.Vector3(6.5, -6.8, -15), ads = new THREE.Vector3(0, -vm.sightY * VS, -13);
      if ((w.zoom || 1) >= 3) ads.z = -6;
      const pos = hip.lerp(ads, this.adsT);
      pos.x += sway * 0.6 * (1 - this.adsT);
      pos.y += Math.abs(sway) * 0.5 * (1 - this.adsT) - this.reloadAnim * 9 - this.switchAnim * 14;
      pos.z += this.recoil * 1.6;
      vm.group.position.copy(pos);
      vm.group.rotation.set(this.recoil * 0.12 + this.reloadAnim * 0.6 - this.switchAnim * 0.5, this.reloadAnim * 0.3, this.reloadAnim * 0.4);
      if (w.melee) {
        const k = Math.sin(this.swing * Math.PI);
        vm.group.rotation.set(-0.5 + k * 1.6, 0.4 - k * 1.2, -0.3 + k * 0.4);
        vm.group.position.x += k * -4;
      }
      if (w.util) vm.group.position.z -= Math.sin(this.swing * Math.PI) * 8;
      // Scharfschützen-Zielfernrohr: Waffe beim vollen Zielen ausblenden
      vm.group.visible = !((w.zoom || 1) >= 3 && this.adsT > 0.85);
      this.arms.visible = vm.group.visible && !w.util;
      this.arms.position.copy(vm.group.position);
      this.arms.rotation.copy(vm.group.rotation);
    }
    this.renderFlags(view.flags, view.time);
    this.flashT = (this.flashT || 0) - dt;
    this.flash.visible = this.flashT > 0 && vm && vm.group.visible;
    this.flashLight.intensity = this.flashT > 0 ? 3 : 0;
    const zoom = 1 + ((w.zoom || 1) - 1) * this.adsT;
    const baseFov = innerWidth < innerHeight ? 85 : 75;
    const fov = baseFov / zoom;
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov = fov; this.camera.updateProjectionMatrix(); }

    // Granaten
    const gs = view.grenades || [];
    while (this.nadePool.length < gs.length) {
      const m = buildWeapon("grenade").group;
      m.scale.setScalar(1.6);
      this.scene.add(m);
      this.nadePool.push(m);
    }
    this.nadePool.forEach((m, k) => {
      const q = gs[k];
      m.visible = !!q;
      if (q) { m.position.set(q.x, 8, q.y); m.rotation.y += dt * 6; }
    });
    this.boomT = Math.max(0, (this.boomT || 0) - dt);
    this.boomLight.intensity = this.boomT * 30;


    // Spieler
    const seen = new Set();
    for (const p of view.players) {
      if (p.id === view.meId) continue;
      seen.add(p.id);
      let e = this.players.get(p.id);
      if (!e || e.team !== p.team || e.skin !== p.skin) {
        if (e) this.scene.remove(e.g);
        e = this.makePlayer(p);
        this.players.set(p.id, e);
      }
      if (!p.alive) {
        // Todesanimation: nach hinten umfallen, dann verschwinden
        if (e.wasAlive) { e.deathT = 0; e.wasAlive = false; }
        e.deathT = (e.deathT || 0) + dt;
        e.g.visible = e.deathT < 2.5;
        e.g.rotation.z = Math.min(1, e.deathT * 2.5) * (Math.PI / 2) * 0.95;
        e.sprite.visible = false;
        e.shield.visible = false;
        continue;
      }
      if (!e.wasAlive) { e.g.rotation.z = 0; e.sprite.visible = true; }
      e.wasAlive = true;
      e.g.visible = true;
      e.g.position.set(p.x, 0, p.y);
      e.g.rotation.y = -p.a;
      this.animateSoldier(e, p, dt);
      e.g.position.y += p.z || 0;
      e.sprite.material.rotation = 0;
      e.shield.visible = !!p.shield;
      if (e.gunId !== p.weapon) {
        e.gunHolder.clear();
        if (p.weapon) e.gunHolder.add(buildWeapon(p.weapon, p.camo).group);
        e.gunId = p.weapon;
      }
      this.drawTag(e, p);
    }
    for (const [id, e] of this.players) if (!seen.has(id)) { this.scene.remove(e.g); this.players.delete(id); }

    // Kugeln
    let i = 0;
    for (const b of view.bullets) {
      let m = this.bulletPool[i];
      if (!m) { m = new THREE.Mesh(this.bulletGeo, this.bulletMats[0]); this.scene.add(m); this.bulletPool.push(m); }
      m.material = this.bulletMats[b.team];
      m.visible = true;
      m.position.set(b.x, 78, b.y);
      m.rotation.y = -Math.atan2(b.vy, b.vx);
      i++;
    }
    for (; i < this.bulletPool.length; i++) this.bulletPool[i].visible = false;

    // Partikel
    const m4 = new THREE.Matrix4();
    let n = 0;
    this.parts = this.parts.filter((q) => (q.life -= dt) > 0);
    for (const q of this.parts) {
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      q.vy -= 600 * dt;
      if (q.y < 2) { q.y = 2; q.vy *= -0.3; q.vx *= 0.7; q.vz *= 0.7; }
      const s = q.s * (q.life / q.max);
      m4.makeScale(s, s, s);
      m4.setPosition(q.x, q.y, q.z);
      this.partMesh.setMatrixAt(n, m4);
      this.partMesh.setColorAt(n, q.c);
      n++;
    }
    this.partMesh.count = n;
    this.partMesh.instanceMatrix.needsUpdate = true;
    if (this.partMesh.instanceColor) this.partMesh.instanceColor.needsUpdate = true;

    this.renderer.render(this.scene, cam);
  }

  dispose() {
    if (!this.scene) return;
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        const ms = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of ms) { if (m.map && m.map !== facadeTex) m.map.dispose(); m.dispose(); }
      }
    });
    this.scene = null;
  }
}
