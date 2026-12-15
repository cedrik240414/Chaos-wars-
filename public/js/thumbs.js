// Kleine 3D-Vorschaubilder der Waffen für das Inventar-Menü
import * as THREE from "../vendor/three.min.js";
import { buildWeapon } from "./weapons3d.js";
import { buildSoldier } from "./characters3d.js";

let r = null, scene, cam;
const cache = {};
export function weaponThumb(id, camo = "standard", soldier = null) {
  const key = id + "|" + camo + "|" + (soldier || "");
  try {
    if (!cache[key]) {
      if (!r) {
        r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
        r.setSize(320, 140);
        r.outputColorSpace = THREE.SRGBColorSpace;
        scene = new THREE.Scene();
        scene.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.6));
        const d = new THREE.DirectionalLight(0xffffff, 2);
        d.position.set(40, 60, 30);
        scene.add(d);
        cam = new THREE.PerspectiveCamera(30, 320 / 140, 1, 1000);
      }
      const holder = new THREE.Group();
      if (soldier) {
        const sol = buildSoldier(soldier, "#ff4d5e");
        sol.gunHolder.rotation.y = -Math.PI / 2;
        sol.gunHolder.scale.setScalar(1.1);
        sol.gunHolder.add(buildWeapon("ar", camo).group);
        holder.add(sol.group);
        holder.rotation.y = -0.6;
      } else {
        holder.add(buildWeapon(id, camo).group);
        holder.rotation.y = Math.PI / 2; // Lauf nach rechts
      }
      scene.add(holder);
      if (soldier) {
        r.setSize(160, 200);
        cam.aspect = 0.8;
        holder.position.set(0, -70, 0);
        cam.position.set(0, 0, 330);
      } else {
        r.setSize(320, 140);
        cam.aspect = 320 / 140;
        const bb = new THREE.Box3().setFromObject(holder);
        const c = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
        holder.position.sub(c);
        const dist = Math.max(size.x / 2 / Math.tan((30 * Math.PI) / 360) / (320 / 140), size.y / 2 / Math.tan((30 * Math.PI) / 360)) * 1.25;
        cam.position.set(0, 0, dist + size.z);
      }
      cam.updateProjectionMatrix();
      cam.lookAt(0, 0, 0);
      r.render(scene, cam);
      cache[key] = r.domElement.toDataURL();
      scene.remove(holder);
      holder.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    }
    const img = new Image();
    img.src = cache[key];
    img.style.cssText = "width:100%;height:100%;object-fit:contain;display:block";
    return img;
  } catch {
    return null;
  }
}
