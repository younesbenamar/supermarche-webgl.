import * as THREE from 'three';
import { createGridTexture } from '../world/textures.js';
import { getProductGeometry, getProductMaterial } from '../world/productFactory.js';

// Caddie 3D affiché en bas de l'écran, comme l'arme dans un jeu FPS.
// Il vit dans une SCÈNE SÉPARÉE avec sa propre caméra : il est dessiné
// dans une 2e passe de rendu, après avoir effacé le depth buffer,
// donc il ne traverse jamais les étagères.
export class CartView3D {
  constructor(renderer) {
    this.renderer = renderer;
    this.visible = true;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.01, 10);

    this.scene.add(new THREE.HemisphereLight('#ffffff', '#888888', 1.8));
    const light = new THREE.DirectionalLight('#ffffff', 1.5);
    light.position.set(1, 2, 1);
    this.scene.add(light);

    this.model = this.#buildModel();
    this.basePosition = new THREE.Vector3(-0.5, -0.72, -1.45);
    this.model.position.copy(this.basePosition);
    this.model.rotation.set(0.42, 0.28, 0);
    this.scene.add(this.model);

    this.phase = 0;
    this.bump = 0;
  }

  #buildModel() {
    const group = new THREE.Group();
    const W = 0.52, H = 0.3, D = 0.72;

    // Parois en grillage : texture + alphaTest (les pixels transparents sont ignorés)
    const grid = createGridTexture();
    const wireMat = new THREE.MeshStandardMaterial({
      map: grid, alphaTest: 0.5, side: THREE.DoubleSide, color: '#b0bec5', metalness: 0.7, roughness: 0.35,
    });
    const panel = (w, h, x, y, z, ry = 0, rx = 0) => {
      const tex = grid.clone();
      tex.repeat.set(w * 6, h * 6);
      const mat = wireMat.clone();
      mat.map = tex;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, 0);
      group.add(m);
    };
    panel(W, D, 0, 0, 0, 0, -Math.PI / 2); // fond
    panel(W, H, 0, H / 2, -D / 2); // avant
    panel(W, H, 0, H / 2, D / 2); // arrière
    panel(D, H, -W / 2, H / 2, 0, Math.PI / 2); // côtés
    panel(D, H, W / 2, H / 2, 0, Math.PI / 2);

    // Armature (rebords) et poignée rouge
    const frameMat = new THREE.MeshStandardMaterial({ color: '#90a4ae', metalness: 0.8, roughness: 0.3 });
    const rimGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 8);
    const rim = (len, x, y, z, rotZ, rotX) => {
      const m = new THREE.Mesh(rimGeo, frameMat);
      m.scale.y = len;
      m.position.set(x, y, z);
      m.rotation.set(rotX, 0, rotZ);
      group.add(m);
    };
    rim(W, 0, H, -D / 2, Math.PI / 2, 0);
    rim(W, 0, H, D / 2, Math.PI / 2, 0);
    rim(D, -W / 2, H, 0, 0, Math.PI / 2);
    rim(D, W / 2, H, 0, 0, Math.PI / 2);

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, W + 0.06, 12),
      new THREE.MeshStandardMaterial({ color: '#d32f2f', roughness: 0.5 })
    );
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, H + 0.06, D / 2 + 0.08);
    group.add(handle);

    // Groupe qui contiendra les mini-produits
    this.itemsGroup = new THREE.Group();
    this.itemsGroup.position.y = 0.005;
    group.add(this.itemsGroup);
    this.basket = { W, D };
    return group;
  }

  // Reconstruit le contenu du panier à partir des lignes du caddie
  setItems(lines) {
    this.itemsGroup.clear();
    const units = lines.flatMap((l) => Array(l.quantity).fill(l.product)).slice(0, 36);
    const cols = 3, rows = 4;
    const cellW = this.basket.W / cols;
    const cellD = this.basket.D / rows;

    units.forEach((product, i) => {
      const layer = Math.floor(i / (cols * rows));
      const cell = i % (cols * rows);
      const mesh = new THREE.Mesh(getProductGeometry(product), getProductMaterial(product));
      // Mise à l'échelle pour que chaque article tienne dans sa case
      const box = new THREE.Box3().setFromObject(mesh);
      const size = box.getSize(new THREE.Vector3());
      mesh.scale.setScalar(Math.min(1, (cellW * 0.9) / Math.max(size.x, size.z), 0.12 / size.y));
      mesh.position.set(
        -this.basket.W / 2 + cellW * ((cell % cols) + 0.5),
        layer * 0.1,
        -this.basket.D / 2 + cellD * (Math.floor(cell / cols) + 0.5)
      );
      mesh.rotation.y = (i * 1.7) % Math.PI;
      this.itemsGroup.add(mesh);
    });
  }

  pulse() {
    this.bump = 1;
  }

  toggle() {
    this.visible = !this.visible;
  }

  resize(aspect) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(dt, speed) {
    // Petit balancement quand on marche + "rebond" quand on ajoute un article
    this.phase += dt * (2 + speed * 2.5);
    const sway = Math.min(speed / 3, 1.5);
    this.bump = Math.max(0, this.bump - dt * 4);
    this.model.position.set(
      this.basePosition.x + Math.sin(this.phase) * 0.008 * sway,
      this.basePosition.y + Math.abs(Math.cos(this.phase)) * 0.01 * sway - this.bump * 0.03,
      this.basePosition.z
    );
  }

  render() {
    if (this.visible) this.renderer.render(this.scene, this.camera);
  }
}
