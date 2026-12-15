// Lobby-Bühne: alle Spieler stehen als 3D-Figuren nebeneinander (Skin, Waffe, Name darüber)
import * as THREE from "../vendor/three.min.js";
import { buildSoldier } from "./characters3d.js";
import { buildWeapon } from "./weapons3d.js";
import { TEAM_COLORS } from "./sim.js";

const SPACING = 62;

export class LobbyStage {
  constructor(canvas, tagLayer) {
    this.canvas = canvas;
    this.tags = tagLayer;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0x15171c);
    scene.fog = new THREE.Fog(0x15171c, 500, 1100);
    this.camera = new THREE.PerspectiveCamera(32, 2, 5, 3000);
    scene.add(new THREE.HemisphereLight(0xdfe6f0, 0x23262c, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(160, 380, 320);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -420, right: 420, top: 260, bottom: -60, near: 50, far: 1200 });
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9fb4d0, 0.7);
    rim.position.set(-200, 200, -300);
    scene.add(rim);
    // Boden
    const floor = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    // Rückwand mit dezentem Licht
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(2400, 900), new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 1 }));
    wall.position.set(0, 300, -420);
    scene.add(wall);
    this.slots = new Map(); // id -> {g, sol, key, tag, x}
    this.running = false;
    this.t = 0;
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(canvas);
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fit();
  }

  // Kamera so weit zurück, dass alle Figuren ins Bild passen
  fit() {
    const n = Math.max(1, this.slots.size);
    const width = (n - 1) * SPACING + (this.gap || 0) + 120;
    const vfov = (this.camera.fov * Math.PI) / 180;
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    const dist = Math.max(330, width / 2 / Math.tan(hfov / 2) + 40);
    this.camera.position.set(0, 120 + dist * 0.08, dist);
    this.camera.lookAt(0, 70, 0);
    this.camera.updateProjectionMatrix();
  }

  setPlayers(players, meId, hostId) {
    // Reihenfolge wie bei Fortnite: Team Rot links, Team Blau rechts, du in deinem Team in der Mitte
    const t0 = players.filter((p) => p.team === 0), t1 = players.filter((p) => p.team === 1);
    const order = [];
    for (const [list, side] of [[t0, -1], [t1, 1]]) {
      const me = list.find((p) => p.id === meId);
      const rest = list.filter((p) => p !== me);
      const arr = side < 0 ? [...rest, ...(me ? [me] : [])] : [...(me ? [me] : []), ...rest];
      order.push(...arr.map((p) => ({ p, team: p.team })));
    }
    this.gap = t0.length && t1.length ? 50 : 0;
    const seen = new Set();
    const n = order.length;
    let x = -((n - 1) * SPACING + this.gap) / 2;
    order.forEach(({ p }, i) => {
      if (i > 0 && order[i - 1].p.team !== p.team) x += this.gap;
      seen.add(p.id);
      const key = [p.skin, p.camo, p.team, p.w].join("|");
      let s = this.slots.get(p.id);
      if (!s || s.key !== key) {
        if (s) this.removeSlot(p.id);
        s = this.makeSlot(p, key);
        this.slots.set(p.id, s);
      }
      s.tx = x;
      s.tag.querySelector("b").textContent = (p.id === hostId ? "👑 " : "") + p.name;
      s.tag.classList.toggle("me", p.id === meId);
      s.tag.querySelector("small").textContent = p.id === meId ? "Du" : p.bot ? "Bot" : "";
      x += SPACING;
    });
    for (const id of [...this.slots.keys()]) if (!seen.has(id)) this.removeSlot(id);
    this.fit();
  }

  makeSlot(p, key) {
    const color = TEAM_COLORS[p.team];
    const sol = buildSoldier(p.skin || "wald", color);
    const g = new THREE.Group();
    sol.group.rotation.y = -Math.PI / 2; // zur Kamera schauen
    sol.group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.add(sol.group);
    sol.gunHolder.rotation.y = -Math.PI / 2;
    sol.gunHolder.scale.setScalar(1.25);
    const gun = buildWeapon(p.w || "ar", p.camo || "standard").group;
    gun.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    sol.gunHolder.add(gun);
    // leuchtender Ring in Teamfarbe
    const ring = new THREE.Mesh(new THREE.RingGeometry(24, 29, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.5;
    g.add(ring);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(27, 29, 3, 40), new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.8 }));
    pad.position.y = -1;
    pad.receiveShadow = true;
    g.add(pad);
    g.position.y = 160; // fällt beim Erscheinen herunter
    this.scene.add(g);
    const tag = document.createElement("div");
    tag.className = "stage-tag";
    tag.innerHTML = "<b></b><small></small>";
    this.tags.appendChild(tag);
    return { g, sol, key, tag, tx: 0, phase: Math.random() * 6, vy: 0 };
  }

  removeSlot(id) {
    const s = this.slots.get(id);
    if (!s) return;
    this.scene.remove(s.g);
    s.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } });
    s.tag.remove();
    this.slots.delete(id);
  }

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.frame(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  stop() { this.running = false; }

  frame(dt) {
    this.t += dt;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const v = new THREE.Vector3();
    for (const s of this.slots.values()) {
      const g = s.g;
      // zur Position gleiten, beim Erscheinen herunterfallen
      g.position.x += (s.tx - g.position.x) * Math.min(1, dt * 6);
      if (g.position.y > 0) { s.vy -= 900 * dt; g.position.y = Math.max(0, g.position.y + s.vy * dt); if (!g.position.y) s.vy = 0; }
      // Leerlauf: atmen, leicht drehen, Kopf bewegen
      const ph = this.t * 1.6 + s.phase;
      s.sol.group.rotation.y = -Math.PI / 2 + 0.55 + Math.sin(ph * 0.35) * 0.1 - g.position.x * 0.0005;
      s.sol.group.position.y = Math.sin(ph) * 0.6;
      s.sol.head.rotation.y = Math.sin(ph * 0.5) * 0.25;
      // Namensschild über dem Kopf
      v.set(g.position.x, g.position.y + 138, 0).project(this.camera);
      s.tag.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -100%)`;
    }
    this.renderer.render(this.scene, this.camera);
  }
}
