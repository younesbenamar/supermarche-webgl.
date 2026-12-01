import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { CONFIG } from '../config.js';

// Contrôleur à la première personne :
//  - PointerLockControls gère la rotation de la caméra avec la souris
//  - ce fichier gère le déplacement clavier, la vitesse et les collisions
export class PlayerController {
  constructor(camera, domElement, colliders) {
    this.camera = camera;
    this.colliders = colliders;
    this.controls = new PointerLockControls(camera, domElement);

    this.velocity = new THREE.Vector3();
    this.keys = new Set();
    this.bobPhase = 0;
    this.speed = 0; // vitesse actuelle (utilisée pour animer le caddie)

    const { eyeHeight, start } = CONFIG.player;
    camera.position.set(start.x, eyeHeight, start.z);

    // Vecteurs réutilisés à chaque image (évite de créer des objets en boucle)
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._wish = new THREE.Vector3();

    window.addEventListener('keydown', (e) => this.keys.add(e.code));
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
  }

  get isLocked() {
    return this.controls.isLocked;
  }

  lock() {
    this.controls.lock();
  }

  unlock() {
    this.controls.unlock();
  }

  // On utilise e.code (position physique de la touche) : ZQSD sur AZERTY = WASD sur QWERTY
  #axis() {
    const k = this.keys;
    const forward = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const right = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    return { forward, right };
  }

  update(dt) {
    const { walkSpeed, runSpeed, eyeHeight } = CONFIG.player;

    if (!this.controls.isLocked) {
      this.velocity.set(0, 0, 0);
      this.speed = 0;
      return;
    }

    // 1) Direction "avant" de la caméra, projetée sur le sol (y = 0)
    this.camera.getWorldDirection(this._forward);
    this._forward.y = 0;
    this._forward.normalize();
    // 2) Direction "droite" = produit vectoriel avant × haut
    this._right.crossVectors(this._forward, this.camera.up).normalize();

    // 3) Vitesse souhaitée selon les touches
    const { forward, right } = this.#axis();
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this._wish
      .set(0, 0, 0)
      .addScaledVector(this._forward, forward)
      .addScaledVector(this._right, right);
    if (this._wish.lengthSq() > 0) this._wish.normalize().multiplyScalar(running ? runSpeed : walkSpeed);

    // 4) Lissage (accélération / freinage progressifs), indépendant du framerate
    const smoothing = 1 - Math.exp(-10 * dt);
    this.velocity.lerp(this._wish, smoothing);

    // 5) Déplacement avec collisions, un axe après l'autre (permet de "glisser" le long des murs)
    const pos = this.camera.position;
    const dx = this.velocity.x * dt;
    const dz = this.velocity.z * dt;
    if (!this.#collides(pos.x + dx, pos.z)) pos.x += dx;
    else this.velocity.x = 0;
    if (!this.#collides(pos.x, pos.z + dz)) pos.z += dz;
    else this.velocity.z = 0;

    // 6) Balancement de la tête (head bob) proportionnel à la vitesse
    this.speed = Math.hypot(this.velocity.x, this.velocity.z);
    this.bobPhase += this.speed * dt * 2.2;
    pos.y = eyeHeight + Math.sin(this.bobPhase * 2) * 0.025 * Math.min(this.speed / walkSpeed, 1.5);
  }

  // Collision cercle (joueur) / rectangle (meuble) dans le plan XZ
  #collides(x, z) {
    const r = CONFIG.player.radius;
    for (const box of this.colliders) {
      const closestX = THREE.MathUtils.clamp(x, box.min.x, box.max.x);
      const closestZ = THREE.MathUtils.clamp(z, box.min.z, box.max.z);
      const dx = x - closestX;
      const dz = z - closestZ;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  isInside(box3) {
    const p = this.camera.position;
    return p.x >= box3.min.x && p.x <= box3.max.x && p.z >= box3.min.z && p.z <= box3.max.z;
  }
}
