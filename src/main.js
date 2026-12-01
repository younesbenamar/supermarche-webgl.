import * as THREE from 'three';
import './style.css';

import { buildStore } from './world/store.js';
import { PlayerController } from './player/PlayerController.js';
import { Picker } from './interaction/Picker.js';
import { Cart } from './cart/Cart.js';
import { CartView3D } from './cart/CartView3D.js';
import { Hud } from './ui/Hud.js';
import { Tweener, easeInBack, easeOutBack } from './utils/tween.js';
import { formatPrice } from './utils/format.js';

/* =====================================================================
 * 1. RENDERER : l'objet qui pilote WebGL et dessine dans le <canvas>
 * ===================================================================== */
const canvas = document.querySelector('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // limite pour les écrans haute densité
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // ombres adoucies
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.autoClear = false; // on efface nous-mêmes (2 passes de rendu, voir la boucle)

/* =====================================================================
 * 2. SCÈNE et CAMÉRA
 * ===================================================================== */
const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9edf0');
scene.fog = new THREE.Fog('#e9edf0', 18, 40); // brouillard : profondeur visuelle

// PerspectiveCamera(champ de vision vertical, ratio, plan proche, plan lointain)
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 100);

/* =====================================================================
 * 3. MONDE, JOUEUR, INTERACTION, CADDIE, INTERFACE
 * ===================================================================== */
const store = buildStore(scene);
const player = new PlayerController(camera, document.body, store.colliders);
const picker = new Picker(scene, camera, store.pickables, store.occluders);
const cart = new Cart();
const cartView = new CartView3D(renderer);
const tweener = new Tweener();

const hud = new Hud({
  onStart: () => player.lock(),
  onRemoveOne: (id) => putBack(cart.removeOne(id)),
  onRemoveAll: (id) => putBack(cart.removeAll(id)),
  onClear: () => putBack(cart.clear()),
  onPay: pay,
  onCloseReceipt: () => {
    hud.closeReceipt();
    player.lock();
  },
});

/* ---------- Verrouillage de la souris (Pointer Lock API) ---------- */
player.controls.addEventListener('lock', () => hud.hideOverlay());
player.controls.addEventListener('unlock', () => {
  if (!hud.receiptOpen) hud.showOverlay(true);
});
document.addEventListener('pointerlockerror', () => hud.showLockError());

/* ---------- Le caddie a changé : on met à jour l'interface ---------- */
cart.addEventListener('change', (e) => {
  hud.renderCart(cart);
  cartView.setItems(cart.lines);
  const { type, product } = e.detail;
  if (type === 'add') {
    cartView.pulse();
    hud.toast(`+1 ${product.name} (${formatPrice(product.price)})`, 'add');
  } else if (type === 'remove') {
    hud.toast(`−1 ${product.name} reposé en rayon`, 'remove');
  }
});
hud.renderCart(cart);

/* =====================================================================
 * 4. ACTIONS
 * ===================================================================== */

// Prendre un produit : animation de disparition puis ajout au caddie
function takeProduct(mesh) {
  const { product, baseScale } = mesh.userData;
  mesh.userData.taken = true; // n'est plus visable pendant l'animation
  cart.add(product, mesh);
  tweener.add({
    duration: 0.25,
    ease: easeInBack,
    onUpdate: (k) => mesh.scale.setScalar(baseScale * Math.max(1 - k, 0.001)),
    onComplete: () => {
      mesh.visible = false;
      mesh.scale.setScalar(baseScale);
    },
  });
}

// Reposer des produits en rayon : ils réapparaissent à leur place d'origine
function putBack(meshes) {
  for (const mesh of meshes) {
    if (!mesh) continue;
    const { baseScale } = mesh.userData;
    mesh.visible = true;
    mesh.userData.taken = false;
    tweener.add({
      duration: 0.35,
      ease: easeOutBack,
      onUpdate: (k) => mesh.scale.setScalar(baseScale * Math.max(k, 0.001)),
    });
  }
}

function openCheckout() {
  if (cart.isEmpty) {
    hud.toast('Votre caddie est vide !', 'remove');
    return;
  }
  hud.openReceipt(cart);
  player.unlock();
}

function pay() {
  hud.showPaid();
  // Les produits achetés sont "réapprovisionnés" pour la visite suivante
  const bought = cart.clear();
  setTimeout(() => putBack(bought), 300);
}

/* ---------- Souris et clavier ---------- */
window.addEventListener('mousedown', (e) => {
  if (e.button === 0 && player.isLocked && picker.hovered) takeProduct(picker.hovered);
});

window.addEventListener('keydown', (e) => {
  if (!player.isLocked) return;
  if (e.code === 'KeyR' || e.code === 'Backspace') putBack(cart.removeLast());
  if (e.code === 'KeyC') cartView.toggle();
  if (e.code === 'KeyE' && player.isInside(store.checkoutZone)) openCheckout();
});

/* ---------- Redimensionnement de la fenêtre ---------- */
window.addEventListener('resize', () => {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;
  camera.updateProjectionMatrix(); // à appeler après chaque changement de la caméra
  cartView.resize(aspect);
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* =====================================================================
 * 5. BOUCLE DE RENDU (~60 images par seconde)
 * ===================================================================== */
const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  // dt = temps écoulé depuis l'image précédente (s), plafonné pour éviter les sauts
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Mise à jour de la logique
  player.update(dt);
  const hovered = picker.update(player.isLocked);
  hud.setHovered(hovered?.userData.product ?? null);
  hud.setCheckoutPrompt(player.isLocked && player.isInside(store.checkoutZone));
  tweener.update(dt);
  store.update(elapsed);
  cartView.update(dt, player.speed);

  // Rendu en 2 passes : 1) le magasin, 2) le caddie par-dessus
  renderer.clear();
  renderer.render(scene, camera);
  renderer.clearDepth(); // le caddie ne sera jamais caché par le décor
  cartView.render();
});

// Exposé pour le débogage dans la console du navigateur (facultatif)
window.__app = { scene, camera, player, cart, store };
