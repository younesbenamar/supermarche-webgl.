import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { CATEGORIES, getProductsByCategory } from '../data/catalogue.js';
import { createFloorTexture } from './textures.js';
import { createProductMesh, getFootprint } from './productFactory.js';
import {
  createShelf, createFridge, createFruitStand, createCheckout,
  createHangingSign, createBanner, addPriceTag,
} from './fixtures.js';

// Construit tout le magasin et renvoie :
//  - colliders  : boîtes (Box3) contre lesquelles le joueur se cogne
//  - pickables  : produits que l'on peut viser et prendre
//  - occluders  : meubles qui bloquent le rayon de visée
//  - checkoutZone : zone devant la caisse
//  - update()   : animations du décor (bannière)
export function buildStore(scene) {
  const colliders = [];
  const pickables = [];
  const occluders = [];
  const updatables = [];

  addLights(scene);
  buildRoom(scene, colliders);

  // Mémorise un meuble : boîte de collision + meshes qui bloquent la visée
  const registerFixture = (group) => {
    group.updateMatrixWorld(true);
    colliders.push(new THREE.Box3().setFromObject(group));
    group.traverse((obj) => {
      if (obj.isMesh && !obj.userData.ignoreRaycast) occluders.push(obj);
    });
  };

  /* ---------- 3 gondoles double face ---------- */
  const gondolas = [
    { z: -6, north: 'hygiene', south: 'epicerie' },
    { z: -2, north: 'epicerie', south: 'boissons' },
    { z: 2, north: 'boissons', south: 'snacks' },
  ];
  for (const g of gondolas) {
    const shelf = createShelf({ length: 8 });
    shelf.group.position.set(-1, 0, g.z);
    scene.add(shelf.group);
    registerFixture(shelf.group);
    fillShelfSide(shelf, -1, g.north, pickables, { segments: 4 }); // face nord (regarde -Z)
    fillShelfSide(shelf, +1, g.south, pickables, { segments: 4 }); // face sud (regarde +Z)
  }

  /* ---------- Réfrigérateur des produits laitiers (mur du fond) ---------- */
  const fridge = createFridge({ length: 12 });
  fridge.group.position.set(-1, 0, -10.55);
  scene.add(fridge.group);
  registerFixture(fridge.group);
  fillShelfSide(fridge, +1, 'laitiers', pickables, { segments: 4, zOffset: 0, tagZ: fridge.depth / 2 - 0.06 });

  /* ---------- Étal de fruits ---------- */
  const stand = createFruitStand();
  stand.group.position.set(-12.5, 0, -1);
  scene.add(stand.group);
  registerFixture(stand.group);
  fillFruitStand(stand, pickables);

  /* ---------- Caisse ---------- */
  const checkout = createCheckout();
  checkout.group.position.set(12, 0, 4);
  scene.add(checkout.group);
  registerFixture(checkout.group);
  const checkoutZone = new THREE.Box3(new THREE.Vector3(10.2, 0, 2.2), new THREE.Vector3(11.6, 3, 5.8));

  /* ---------- Panneaux ---------- */
  const signs = [
    { text: 'Hygiène · Produits laitiers', color: CATEGORIES.laitiers.color, x: 4, z: -8.2 },
    { text: 'Allée 1 · Épicerie', color: CATEGORIES.epicerie.color, x: 4, z: -4 },
    { text: 'Allée 2 · Boissons', color: CATEGORIES.boissons.color, x: 4, z: 0 },
    { text: 'Snacks & Confiseries', color: CATEGORIES.snacks.color, x: 4, z: 3.4 },
  ];
  for (const s of signs) {
    const sign = createHangingSign(s.text, s.color);
    sign.position.x = s.x;
    sign.position.z = s.z;
    sign.rotation.y = Math.PI / 2; // face tournée vers +X (l'allée principale)
    scene.add(sign);
  }
  const fruitSign = createHangingSign('Fruits & Légumes', CATEGORIES.fruits.color, { width: 3 });
  fruitSign.position.set(-12.5, 0, -1);
  fruitSign.position.y = 2.8;
  fruitSign.rotation.y = Math.PI / 2;
  scene.add(fruitSign);
  const cashSign = createHangingSign('CAISSE', '#2e7d32', { width: 1.6 });
  cashSign.position.set(12, 2.8, 4);
  cashSign.rotation.y = Math.PI / 2;
  scene.add(cashSign);

  /* ---------- Bannière animée (shader) ---------- */
  const banner = createBanner('SUPERMARCHÉ WEBGL — Bienvenue !');
  banner.mesh.position.set(-1, 3.3, -10.9);
  scene.add(banner.mesh);
  updatables.push(banner.update);

  return {
    colliders,
    pickables,
    occluders,
    checkoutZone,
    update(elapsed) {
      updatables.forEach((fn) => fn(elapsed));
    },
  };
}

/* ======================================================================= */

function addLights(scene) {
  // Lumière d'ambiance "ciel/sol" : éclaire tout, sans ombres
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8b0a0', 1.6));

  // Lumière directionnelle qui projette les ombres (comme des verrières)
  const sun = new THREE.DirectionalLight('#ffffff', 1.4);
  sun.position.set(6, 14, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const cam = sun.shadow.camera; // caméra orthographique de la shadow map
  cam.left = -18; cam.right = 18; cam.top = 14; cam.bottom = -14;
  cam.near = 1; cam.far = 40;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  // Quelques lumières ponctuelles chaudes au plafond
  for (const [x, z] of [[-10, 0], [-1, -4], [-1, 5], [10, 2]]) {
    const light = new THREE.PointLight('#fff1d6', 12, 14, 1.5);
    light.position.set(x, 4, z);
    scene.add(light);
  }
}

function buildRoom(scene, colliders) {
  const { width: W, depth: D, height: H } = CONFIG.store;

  // Sol : plan horizontal avec texture répétée
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ map: createFloorTexture(W / 1.2, D / 1.2), roughness: 0.35 })
  );
  floor.rotation.x = -Math.PI / 2; // le plan est vertical par défaut
  floor.receiveShadow = true;
  scene.add(floor);

  // Plafond
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: 1 })
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = H;
  scene.add(ceiling);

  // Murs (boîtes fines) + bande décorative verte
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: 0.9 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#2e7d32', roughness: 0.6 });
  const t = 0.2;
  const walls = [
    { w: W, d: t, x: 0, z: -D / 2 - t / 2 },
    { w: W, d: t, x: 0, z: D / 2 + t / 2 },
    { w: t, d: D, x: -W / 2 - t / 2, z: 0 },
    { w: t, d: D, x: W / 2 + t / 2, z: 0 },
  ];
  for (const wall of walls) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(wall.w, H, wall.d), wallMat);
    mesh.position.set(wall.x, H / 2, wall.z);
    mesh.receiveShadow = true;
    scene.add(mesh);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(wall.w + 0.02, 0.35, wall.d + 0.02), stripeMat);
    stripe.position.set(wall.x, 0.175, wall.z);
    scene.add(stripe);

    mesh.updateMatrixWorld();
    colliders.push(new THREE.Box3().setFromObject(mesh));
  }

  // Portes vitrées décoratives (mur d'entrée)
  const doorMat = new THREE.MeshPhysicalMaterial({ color: '#90caf9', transparent: true, opacity: 0.35, roughness: 0.1 });
  const door = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.6), doorMat);
  door.position.set(0, 1.3, D / 2 - 0.01);
  door.rotation.y = Math.PI;
  scene.add(door);

  // Plafonniers : InstancedMesh = UN seul appel de dessin pour 35 lampes
  const cols = 7, rows = 5;
  const lamps = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.4, 0.06, 0.35),
    new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 1.2 }),
    cols * rows
  );
  const dummy = new THREE.Object3D();
  let i = 0;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      dummy.position.set(-12 + c * 4, H - 0.04, -8 + r * 4);
      dummy.updateMatrix();
      lamps.setMatrixAt(i++, dummy.matrix);
    }
  }
  scene.add(lamps);
}

/* ---------- Remplissage d'une face d'étagère ---------- */
// side = +1 (produits tournés vers +Z) ou -1 (tournés vers -Z)
function fillShelfSide(fixture, side, categoryId, pickables, { segments = 3, zOffset = 0.27, tagZ } = {}) {
  const products = getProductsByCategory(categoryId);
  const segLen = fixture.length / segments;
  const rotationY = side > 0 ? 0 : Math.PI;
  const tagDepth = tagZ ?? fixture.depth / 2 + 0.003;
  let k = 0;

  fixture.levelTops.forEach((levelY) => {
    for (let s = 0; s < segments; s++) {
      const product = products[k++ % products.length];
      const xCenter = -fixture.length / 2 + segLen * (s + 0.5);
      const { w } = getFootprint(product);
      const spacing = w + 0.03;
      const count = Math.min(10, Math.floor((segLen - 0.2) / spacing));
      const xStart = xCenter - ((count - 1) * spacing) / 2;

      for (let n = 0; n < count; n++) {
        const mesh = createProductMesh(product);
        mesh.position.set(xStart + n * spacing, levelY, side * zOffset);
        mesh.rotation.y = rotationY;
        fixture.group.add(mesh);
        pickables.push(mesh);
      }
      addPriceTag(fixture.group, product, xCenter, Math.max(levelY - 0.02, 0.05), side * tagDepth, rotationY);
    }
  });
}

/* ---------- Remplissage de l'étal de fruits ---------- */
function fillFruitStand(stand, pickables) {
  const fruits = getProductsByCategory('fruits');
  stand.crateCenters.forEach((crate, i) => {
    const product = fruits[i % fruits.length];
    const r = product.size.r;
    const spacing = r * 2 + 0.012;
    const cols = Math.floor(crate.w / spacing);
    const rows = Math.floor(crate.d / spacing);
    const max = r > 0.1 ? 4 : 100; // seulement 4 pastèques, elles sont grosses
    let placed = 0;

    for (let a = 0; a < cols && placed < max; a++) {
      for (let b = 0; b < rows && placed < max; b++) {
        const mesh = createProductMesh(product);
        const scale = 0.9 + Math.random() * 0.2; // variation naturelle de taille
        mesh.userData.baseScale = scale;
        mesh.scale.setScalar(scale);
        mesh.position.set(
          crate.x - crate.w / 2 + spacing * (a + 0.5) + (Math.random() - 0.5) * 0.01,
          crate.y,
          crate.z - crate.d / 2 + spacing * (b + 0.5) + (Math.random() - 0.5) * 0.01
        );
        mesh.rotation.set(Math.random(), Math.random() * Math.PI * 2, 0);
        stand.group.add(mesh);
        pickables.push(mesh);
        placed++;
      }
    }
    // Étiquette de prix sur le côté de la cagette, tournée vers l'allée (+X)
    addPriceTag(stand.group, product, stand.frontX + 0.01, 0.9, crate.z, Math.PI / 2);
  });
}
