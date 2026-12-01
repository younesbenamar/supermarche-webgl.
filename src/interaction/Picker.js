import * as THREE from 'three';
import { CONFIG } from '../config.js';

// Sélection d'objets par RAYCASTING :
// on lance un rayon depuis la caméra, au centre de l'écran (le viseur),
// et on cherche le premier objet touché.
export class Picker {
  constructor(scene, camera, pickables, occluders) {
    this.camera = camera;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = CONFIG.pickDistance;
    this.center = new THREE.Vector2(0, 0); // coordonnées normalisées (NDC) du centre
    // On teste produits ET meubles : un meuble devant un produit bloque la visée
    this.targets = [...pickables, ...occluders];
    this.hovered = null;

    // Boîte jaune affichée autour du produit visé
    this.helper = new THREE.BoxHelper(undefined, 0xffd600);
    this.helper.visible = false;
    scene.add(this.helper);
  }

  update(enabled) {
    let found = null;

    if (enabled) {
      this.raycaster.setFromCamera(this.center, this.camera);
      const hits = this.raycaster.intersectObjects(this.targets, false); // triés du plus proche au plus loin
      const first = hits.find((h) => h.object.visible && !h.object.userData.taken);
      if (first && first.object.userData.product) found = first.object;
    }

    if (found !== this.hovered) {
      this.hovered = found;
      this.helper.visible = !!found;
    }
    if (found) this.helper.setFromObject(found);

    return this.hovered;
  }
}
