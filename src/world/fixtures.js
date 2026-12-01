import * as THREE from 'three';
import { getPriceTagTexture, createSignTexture, createBannerTextTexture } from './textures.js';

// "Fixtures" = mobilier du magasin : gondoles, réfrigérateur, étal, caisse, panneaux.
// Chaque fonction renvoie un THREE.Group (un conteneur d'objets que l'on
// positionne / tourne d'un seul bloc) + des informations utiles au remplissage.

/* ---------- Matériaux partagés ---------- */
const MAT = {
  metal: new THREE.MeshStandardMaterial({ color: '#9aa4ad', metalness: 0.6, roughness: 0.4 }),
  board: new THREE.MeshStandardMaterial({ color: '#eceff1', roughness: 0.7 }),
  panel: new THREE.MeshStandardMaterial({ color: '#cfd8dc', roughness: 0.8 }),
  plinth: new THREE.MeshStandardMaterial({ color: '#455a64', roughness: 0.6 }),
  wood: new THREE.MeshStandardMaterial({ color: '#a1887f', roughness: 0.9 }),
  woodDark: new THREE.MeshStandardMaterial({ color: '#6d4c41', roughness: 0.9 }),
  fridgeBody: new THREE.MeshStandardMaterial({ color: '#f5f7fa', roughness: 0.5 }),
  fridgeInside: new THREE.MeshStandardMaterial({ color: '#dbe9f5', roughness: 0.6 }),
  fridgeLight: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e3f2fd', emissiveIntensity: 2 }),
  glass: new THREE.MeshPhysicalMaterial({
    color: '#cfe8ff', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0, depthWrite: false,
  }),
  counter: new THREE.MeshStandardMaterial({ color: '#2e7d32', roughness: 0.5 }),
  belt: new THREE.MeshStandardMaterial({ color: '#212121', roughness: 0.9 }),
  register: new THREE.MeshStandardMaterial({ color: '#37474f', roughness: 0.4, metalness: 0.3 }),
};

// Raccourci : crée une boîte, la positionne et l'ajoute au parent
function addBox(parent, w, h, d, x, y, z, material, { castShadow = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/* ---------- Étiquette de prix ---------- */
const tagGeometry = new THREE.PlaneGeometry(0.2, 0.075);
export function addPriceTag(parent, product, x, y, z, rotationY = 0) {
  const material = new THREE.MeshStandardMaterial({ map: getPriceTagTexture(product), roughness: 0.6 });
  const tag = new THREE.Mesh(tagGeometry, material);
  tag.position.set(x, y, z);
  tag.rotation.y = rotationY;
  parent.add(tag);
  return tag;
}

/* ---------- Gondole double face (étagère centrale) ---------- */
export function createShelf({ length = 10, height = 2, depth = 1, levels = 4 } = {}) {
  const group = new THREE.Group();
  const plinthH = 0.12;
  const step = (height - plinthH) / levels;

  addBox(group, length, plinthH, depth, 0, plinthH / 2, 0, MAT.plinth);
  addBox(group, length, height, 0.04, 0, height / 2, 0, MAT.panel); // panneau central
  addBox(group, 0.05, height, depth, -length / 2, height / 2, 0, MAT.metal); // montants
  addBox(group, 0.05, height, depth, length / 2, height / 2, 0, MAT.metal);

  // levelTops = hauteur des surfaces où l'on pose les produits
  const levelTops = [plinthH];
  for (let i = 1; i < levels; i++) {
    const top = plinthH + i * step;
    addBox(group, length - 0.05, 0.03, depth, 0, top - 0.015, 0, MAT.board);
    levelTops.push(top);
  }

  return { group, length, depth, levelTops };
}

/* ---------- Réfrigérateur mural (une seule face, vitré) ---------- */
export function createFridge({ length = 12, height = 2.2, depth = 0.8, levels = 4 } = {}) {
  const group = new THREE.Group();
  const halfD = depth / 2;

  addBox(group, length, 0.15, depth, 0, 0.075, 0, MAT.fridgeBody);
  addBox(group, length, 0.3, depth, 0, height - 0.15, 0, MAT.fridgeBody);
  addBox(group, length, height, 0.05, 0, height / 2, -halfD + 0.025, MAT.fridgeInside);
  addBox(group, 0.06, height, depth, -length / 2, height / 2, 0, MAT.fridgeBody);
  addBox(group, 0.06, height, depth, length / 2, height / 2, 0, MAT.fridgeBody);
  // bande lumineuse (matériau émissif : il "émet" sa propre couleur)
  addBox(group, length - 0.1, 0.03, 0.05, 0, height - 0.32, halfD - 0.1, MAT.fridgeLight, { castShadow: false });

  const levelTops = [0.15];
  const step = (height - 0.45) / levels;
  for (let i = 1; i < levels; i++) {
    const top = 0.15 + i * step;
    addBox(group, length - 0.1, 0.025, depth - 0.1, 0, top - 0.0125, 0, MAT.board);
    levelTops.push(top);
  }

  // Façade vitrée + montants des portes
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(length, height - 0.45), MAT.glass);
  glass.position.set(0, 0.15 + (height - 0.45) / 2, halfD);
  glass.userData.ignoreRaycast = true; // on peut viser les produits à travers la vitre
  group.add(glass);
  const doors = Math.round(length / 1.5);
  for (let i = 0; i <= doors; i++) {
    const x = -length / 2 + (i * length) / doors;
    addBox(group, 0.04, height - 0.45, 0.04, x, 0.15 + (height - 0.45) / 2, halfD, MAT.metal);
  }

  return { group, length, depth, levelTops };
}

/* ---------- Étal de fruits avec cagettes ---------- */
export function createFruitStand({ crates = 5, crateW = 0.85, crateD = 0.75 } = {}) {
  const group = new THREE.Group();
  const tableH = 0.8;
  const totalD = crates * (crateD + 0.15);

  addBox(group, crateW + 0.3, 0.06, totalD, 0, tableH, 0, MAT.woodDark);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(group, 0.06, tableH, 0.06, sx * (crateW / 2 + 0.05), tableH / 2, sz * (totalD / 2 - 0.1), MAT.metal);
    }
  }

  // Positions (centres) des cagettes : on les remplira de fruits ensuite
  const crateCenters = [];
  const wallH = 0.14;
  const baseY = tableH + 0.03;
  for (let i = 0; i < crates; i++) {
    const z = -totalD / 2 + (crateD + 0.15) * (i + 0.5);
    const crate = new THREE.Group();
    crate.position.set(0, baseY, z);
    addBox(crate, crateW, 0.02, crateD, 0, 0.01, 0, MAT.wood);
    addBox(crate, crateW, wallH, 0.02, 0, wallH / 2, -crateD / 2, MAT.wood);
    addBox(crate, crateW, wallH, 0.02, 0, wallH / 2, crateD / 2, MAT.wood);
    addBox(crate, 0.02, wallH, crateD, -crateW / 2, wallH / 2, 0, MAT.wood);
    addBox(crate, 0.02, wallH, crateD, crateW / 2, wallH / 2, 0, MAT.wood);
    group.add(crate);
    crateCenters.push({ x: 0, y: baseY + 0.02, z, w: crateW - 0.06, d: crateD - 0.06 });
  }

  return { group, crateCenters, frontX: crateW / 2 + 0.012 };
}

/* ---------- Caisse ---------- */
export function createCheckout() {
  const group = new THREE.Group();
  addBox(group, 0.9, 0.9, 3.2, 0, 0.45, 0, MAT.counter);
  addBox(group, 0.6, 0.02, 2.2, -0.05, 0.91, -0.4, MAT.belt);
  addBox(group, 0.4, 0.3, 0.35, 0, 1.05, 1.15, MAT.register);
  // Écran de la caisse
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.18),
    new THREE.MeshStandardMaterial({ color: '#000', emissive: '#00e676', emissiveIntensity: 0.6 })
  );
  screen.position.set(-0.21, 1.12, 1.15);
  screen.rotation.y = -Math.PI / 2;
  group.add(screen);
  return { group };
}

/* ---------- Panneau suspendu (double face) ---------- */
export function createHangingSign(text, color, { width = 2.4, height = 0.6, ceiling = 4.5, y = 3.0 } = {}) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({ map: createSignTexture(text, color), roughness: 0.7 });
  const geometry = new THREE.PlaneGeometry(width, height);

  const front = new THREE.Mesh(geometry, material);
  const back = new THREE.Mesh(geometry, material);
  back.rotation.y = Math.PI; // la face arrière regarde dans l'autre sens
  group.add(front, back);

  // Câbles de suspension
  const cableLength = ceiling - (y + height / 2);
  const cableGeo = new THREE.CylinderGeometry(0.008, 0.008, cableLength, 6);
  for (const x of [-width / 2 + 0.15, width / 2 - 0.15]) {
    const cable = new THREE.Mesh(cableGeo, MAT.metal);
    cable.position.set(x, height / 2 + cableLength / 2, 0);
    group.add(cable);
  }

  group.position.y = y;
  return group;
}

/* ---------- Bannière animée : SHADER personnalisé (GLSL) ---------- */
const bannerVertexShader = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;
    // Ondulation : on déplace chaque sommet selon un sinus
    p.z += sin(p.x * 1.5 + uTime * 2.0) * 0.04;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const bannerFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform sampler2D uText;
  varying vec2 vUv;

  void main() {
    // Dégradé animé entre deux couleurs
    float wave = 0.5 + 0.5 * sin(vUv.x * 8.0 - uTime * 2.5);
    vec3 background = mix(uColorA, uColorB, wave);
    // Texte (texture avec transparence) par-dessus
    vec4 text = texture2D(uText, vUv);
    gl_FragColor = vec4(mix(background, text.rgb, text.a), 1.0);
    #include <colorspace_fragment>
  }
`;

export function createBanner(text, { width = 12, height = 1.1 } = {}) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color('#2e7d32') },
      uColorB: { value: new THREE.Color('#66bb6a') },
      uText: { value: createBannerTextTexture(text) },
    },
    vertexShader: bannerVertexShader,
    fragmentShader: bannerFragmentShader,
  });
  // Beaucoup de segments en X pour que l'ondulation soit fluide
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 64, 1), material);
  return {
    mesh,
    update(elapsed) {
      material.uniforms.uTime.value = elapsed;
    },
  };
}
