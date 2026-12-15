// 3D-Welt in Ego-Perspektive (three.js). Simulation bleibt 2D: Spiel-x -> 3D-x, Spiel-y -> 3D-z.
import * as THREE from "../vendor/three.min.js";
import { C, TEAM_COLORS, WEAPONS, WEAPON_IDS } from "./sim.js";
import { buildWeapon, buildArms } from "./weapons3d.js";
import { buildSoldier } from "./characters3d.js";
import { buildMapLayer } from "./render.js";

export const EYE = 108;
const PLAYER_H = 128;

const THEMES = {
  innenhof: { sky: 0xaeb8bc, fog: [0xaeb8bc, 900, 3600], hemi: [0xd8e2e6, 0x4a5a3c, 1.1], sun: 0.9, edge: 0x6f7a6a, edgeH: 120 },
  lagerhalle: { sky: 0x24262c, fog: [0x24262c, 600, 2600], hemi: [0xbfc6d6, 0x3a3c40, 1.0], sun: 0.7, edge: 0x4a4d55, edgeH: 520 },
  insel: { sky: 0x8fd0ff, fog: [0x8fd0ff, 1400, 5000], hemi: [0xffffff, 0xd6c28a, 1.1], sun: 1.4, edge: 0x2d7fa8, edgeH: 6 },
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
    const th = THEMES[map.id] || THEMES.innenhof;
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
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(map.w * 6, map.h * 6), new THREE.MeshLambertMaterial({ color: th.edge === 0x2d7fa8 ? 0x2d7fa8 : 0x3a4532 }));
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(map.w / 2, -2, map.h / 2);
    scene.add(outer);

    this.buildWalls(map, th);
    this.buildRocks(map);
    this.buildSlow(map);
    this.buildRoofs(map);
    this.buildLights(map);
    this.buildPlate(map);
    this.buildPools();
    this.players = new Map();
    this.viewGun = this.makeViewGun();
    this.nadePool = [];
    this.boomLight = new THREE.PointLight(0xff9a40, 0, 700, 1.5);
    this.scene.add(this.boomLight);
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
        case "neon": this.addBox(cx, 90, cz, w.w, 180, w.h, mats.neon); break;
        case "wood": this.addBox(cx, 60, cz, w.w, 120, w.h, mats.wood); break;
        default: this.addBox(cx, 150, cz, w.w, 300, w.h, mats.wall);
      }
    }
    // Rand der Karte
    if (th.edgeH > 10) {
      const em = new THREE.MeshLambertMaterial({ color: th.edge, transparent: map.id === "innenhof", opacity: map.id === "innenhof" ? 0.85 : 1 });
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
      } else if (o.kind === "pillar") {
        add(new THREE.CylinderGeometry(o.r, o.r, 220, 16), pillar, o.x, 110, o.y);
      } else {
        add(new THREE.CylinderGeometry(o.r, o.r, 150, 10), metal, o.x, 75, o.y);
      }
    }
  }

  buildSlow(map) {
    for (const s of map.slow) {
      if (s.kind === "water") {
        const m = new THREE.Mesh(new THREE.CircleGeometry(s.r, 40), new THREE.MeshLambertMaterial({ color: 0x2f8fc0, transparent: true, opacity: 0.85 }));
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

  buildPlate(map) {
    const pl = map.plate;
    const g = new THREE.Group();
    g.position.set(pl.x, 0, pl.y);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(pl.r, pl.r + 6, 10, 48), new THREE.MeshStandardMaterial({ color: 0xa7abb2, metalness: 0.7, roughness: 0.35 }));
    base.position.y = 5;
    base.receiveShadow = true;
    g.add(base);
    this.plateGlowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
    const glow = new THREE.Mesh(new THREE.CircleGeometry(pl.r * 0.45, 40), this.plateGlowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 10.5;
    g.add(glow);
    // Lichtsäule, damit man die Platte von überall sieht
    this.beamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(pl.r * 0.9, pl.r, 700, 32, 1, true), this.beamMat);
    beam.position.y = 350;
    g.add(beam);
    this.progMeshes = [null, null];
    this.progMats = [0, 1].map((t) => new THREE.MeshBasicMaterial({ color: TEAM_COLORS[t], side: THREE.DoubleSide }));
    this.plateGroup = g;
    this.lastProg = [-1, -1];
    this.scene.add(g);
  }

  updatePlate(holder, pr, time) {
    const pl = this.map.plate;
    for (let t = 0; t < 2; t++) {
      const q = Math.round(pr[t] * 2) / 2;
      if (q === this.lastProg[t]) continue;
      this.lastProg[t] = q;
      if (this.progMeshes[t]) { this.plateGroup.remove(this.progMeshes[t]); this.progMeshes[t].geometry.dispose(); }
      const frac = q / C.CAPTURE_TIME;
      if (frac <= 0) { this.progMeshes[t] = null; continue; }
      const len = frac * Math.PI;
      // Rot läuft rechts herum, Blau links herum
      const start = t === 0 ? Math.PI / 2 - len : Math.PI / 2;
      const m = new THREE.Mesh(new THREE.RingGeometry(pl.r - 14, pl.r - 2, 48, 1, start, len), this.progMats[t]);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 11;
      this.plateGroup.add(m);
      this.progMeshes[t] = m;
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    const col = holder === 0 || holder === 1 ? TEAM_COLORS[holder] : holder === 2 ? "#ffcc33" : "#ffffff";
    this.plateGlowMat.color.set(col);
    this.plateGlowMat.opacity = 0.4 + pulse * 0.4;
    this.beamMat.color.set(col);
    this.beamMat.opacity = holder === -1 ? 0.08 : 0.12 + pulse * 0.1;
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
    return { g, sol, cv, tex, sprite, shield, gunHolder: sol.gunHolder, gunId: null, lastHp: -1, lastName: "", team: p.team, skin: p.skin, camo: p.camo, phase: 0, lx: p.x, ly: p.y };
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
    for (const id of WEAPON_IDS) {
      const wm = buildWeapon(id, this.opts.camo);
      wm.group.visible = false;
      holder.add(wm.group);
      this.viewModels[id] = wm;
    }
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

  shoot(wid) {
    const w = WEAPONS[wid] || {};
    if (w.melee || w.util) { this.swing = 1; return; }
    this.recoil = wid === "sniper" || wid === "shotgun" ? 1.6 : wid === "revolver" ? 1.3 : 1;
    this.flashT = 0.045;
    const vm = this.viewModels[wid];
    if (vm) this.flash.position.copy(vm.muzzle).multiplyScalar(0.36).add(vm.group.position);
  }

  // view: { players[], bullets[], meId, cam:{x,y,yaw,pitch,dead}, holder, pr, time, dt, reloading }
  render(view) {
    const { dt } = view;
    // Kamera
    const cam = this.camera;
    if (view.cam.dead) {
      cam.position.set(view.cam.x, 520, view.cam.y + 320);
      cam.rotation.set(-0.95, 0, 0);
      this.viewGun.visible = false;
    } else {
      const bob = view.cam.moving ? Math.sin(view.time * 11) * 2.2 : 0;
      cam.position.set(view.cam.x, EYE + bob, view.cam.y);
      cam.rotation.set(view.cam.pitch, -view.cam.yaw - Math.PI / 2, 0);
      cam.rotation.x += view.recoilKick || 0;
      if (view.shake) cam.rotation.z = (Math.random() - 0.5) * view.shake * 0.01;
      this.viewGun.visible = true;
    }
    // Waffe animieren
    const wid = view.weapon;
    if (wid !== this.curWeapon) {
      for (const id in this.viewModels) this.viewModels[id].group.visible = id === wid;
      this.curWeapon = wid;
      this.switchAnim = 1;
    }
    const vm = this.viewModels[wid];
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
      if (wid === "sniper") ads.z = -6;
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
      vm.group.visible = !(wid === "sniper" && this.adsT > 0.85);
      this.arms.visible = vm.group.visible && !w.util;
      this.arms.position.copy(vm.group.position);
      this.arms.rotation.copy(vm.group.rotation);
    }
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

    this.updatePlate(view.holder, view.pr, view.time);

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
      e.g.visible = p.alive;
      if (!p.alive) continue;
      e.g.position.set(p.x, 0, p.y);
      e.g.rotation.y = -p.a;
      this.animateSoldier(e, p, dt);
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
