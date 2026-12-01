import * as THREE from 'three';
import { getLabelTexture } from './textures.js';

// Une géométrie et un matériau par TYPE de produit, partagés par toutes
// les copies (meshes) : économise la mémoire GPU (un seul buffer par type).
const geometryCache = new Map();
const materialCache = new Map();

/* ---------- Géométries ---------- */
export function getProductGeometry(product) {
  if (geometryCache.has(product.id)) return geometryCache.get(product.id);

  const s = product.size;
  let geometry;

  switch (product.shape) {
    case 'box':
      geometry = new THREE.BoxGeometry(s.w, s.h, s.d);
      geometry.translate(0, s.h / 2, 0); // origine à la base (pratique pour poser sur une étagère)
      break;
    case 'can':
      geometry = new THREE.CylinderGeometry(s.r, s.r, s.h, 24);
      geometry.translate(0, s.h / 2, 0);
      break;
    case 'bottle':
      geometry = createBottleGeometry(s.r, s.h);
      break;
    case 'sphere':
      geometry = new THREE.SphereGeometry(s.r, 20, 14);
      geometry.translate(0, s.r, 0);
      break;
    default:
      throw new Error(`Forme inconnue : ${product.shape}`);
  }

  geometryCache.set(product.id, geometry);
  return geometry;
}

// Bouteille : LatheGeometry = un profil 2D que l'on fait tourner autour de l'axe Y
function createBottleGeometry(r, h) {
  const profile = [
    [0, 0], [r * 0.9, 0], [r, 0.03 * h], [r, 0.7 * h],
    [r * 0.75, 0.8 * h], [r * 0.38, 0.88 * h], [r * 0.38, h], [0, h],
  ].map(([x, y]) => new THREE.Vector2(x, y));

  const geometry = new THREE.LatheGeometry(profile, 24);

  // On recalcule les coordonnées UV (v = hauteur relative) pour que
  // l'étiquette soit plaquée au milieu du corps de la bouteille.
  const position = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, position.getY(i) / h);
  }
  uv.needsUpdate = true;
  return geometry;
}

/* ---------- Matériaux ---------- */
export function getProductMaterial(product) {
  if (materialCache.has(product.id)) return materialCache.get(product.id);

  let material;
  if (product.shape === 'sphere') {
    // Fruits : couleur unie, légèrement brillante
    material = new THREE.MeshStandardMaterial({ color: product.color, roughness: 0.45 });
  } else {
    const isCan = product.shape === 'can';
    material = new THREE.MeshStandardMaterial({
      map: getLabelTexture(product),
      roughness: isCan ? 0.35 : 0.6,
      metalness: isCan ? 0.35 : 0.0,
    });
  }

  materialCache.set(product.id, material);
  return material;
}

/* ---------- Mesh (objet 3D affichable) ---------- */
export function createProductMesh(product) {
  const mesh = new THREE.Mesh(getProductGeometry(product), getProductMaterial(product));
  mesh.name = product.id;
  // userData : données libres attachées à l'objet, utilisées lors du raycasting
  mesh.userData = { product, taken: false, baseScale: 1 };
  return mesh;
}

// Encombrement au sol (pour espacer les produits)
export function getFootprint(product) {
  const s = product.size;
  if (product.shape === 'box') return { w: s.w, d: s.d };
  return { w: s.r * 2, d: s.r * 2 };
}
