import * as THREE from 'three';
import { CATEGORIES } from '../data/catalogue.js';
import { formatPrice } from '../utils/format.js';

// Toutes les textures sont générées dynamiquement avec l'API Canvas 2D,
// puis envoyées au GPU via THREE.CanvasTexture : pas besoin d'images externes.

const FONT = '"Segoe UI", Roboto, Arial, sans-serif';

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d')];
}

function toTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; // couleurs du canvas = sRGB
  texture.anisotropy = 4; // texture plus nette vue de biais
  return texture;
}

// Réduit la taille de police jusqu'à ce que le texte tienne dans maxWidth
function setFittedFont(ctx, text, maxWidth, size, weight = 'bold') {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${FONT}`;
    s -= 2;
  } while (ctx.measureText(text).width > maxWidth && s > 10);
}

// Couleur claire ou foncée ? (pour choisir un texte lisible)
function isLightColor(hex) {
  const c = new THREE.Color(hex);
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b > 0.6;
}

/* ---------- Sol carrelé (texture répétée) ---------- */
export function createFloorTexture(repeatX, repeatY) {
  const [canvas, ctx] = makeCanvas(256, 256);
  const tile = 128;
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 === 0 ? '#e4e0d8' : '#d6d1c7';
      ctx.fillRect(i * tile, j * tile, tile, tile);
    }
  }
  // Petites taches pour un aspect moins "plat"
  for (let k = 0; k < 600; k++) {
    ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  // Joints de carrelage
  ctx.strokeStyle = '#a9a294';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.beginPath();
  ctx.moveTo(128, 0); ctx.lineTo(128, 256);
  ctx.moveTo(0, 128); ctx.lineTo(256, 128);
  ctx.stroke();

  const texture = toTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping; // la texture se répète
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  return texture;
}

/* ---------- Étiquette d'emballage d'un produit ---------- */
const labelCache = new Map();
export function getLabelTexture(product) {
  if (labelCache.has(product.id)) return labelCache.get(product.id);

  const [canvas, ctx] = makeCanvas(256, 256);
  const catColor = CATEGORIES[product.category].color;

  ctx.fillStyle = product.color;
  ctx.fillRect(0, 0, 256, 256);

  // Bande blanche centrale avec le nom
  ctx.fillStyle = 'rgba(255,255,255,0.93)';
  ctx.fillRect(0, 86, 256, 84);
  ctx.fillStyle = catColor;
  ctx.fillRect(0, 86, 256, 7);
  ctx.fillRect(0, 163, 256, 7);

  ctx.fillStyle = '#212121';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  setFittedFont(ctx, product.name, 236, 34);
  ctx.fillText(product.name, 128, 118);
  ctx.font = `20px ${FONT}`;
  ctx.fillText(product.unit, 128, 147);

  // Petit logo rond en haut
  ctx.fillStyle = isLightColor(product.color) ? '#37474f' : '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 45, 18, 0, Math.PI * 2);
  ctx.fill();

  const texture = toTexture(canvas);
  labelCache.set(product.id, texture);
  return texture;
}

/* ---------- Étiquette de prix (bord d'étagère) ---------- */
const priceTagCache = new Map();
export function getPriceTagTexture(product) {
  if (priceTagCache.has(product.id)) return priceTagCache.get(product.id);

  const [canvas, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#ffeb3b';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = CATEGORIES[product.category].color;
  ctx.fillRect(0, 0, 10, 96);

  ctx.fillStyle = '#212121';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  setFittedFont(ctx, product.name, 220, 24);
  ctx.fillText(product.name, 20, 26);
  ctx.font = `16px ${FONT}`;
  ctx.fillText(product.unit, 20, 52);

  ctx.textAlign = 'right';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(formatPrice(product.price), 246, 72);

  const texture = toTexture(canvas);
  priceTagCache.set(product.id, texture);
  return texture;
}

/* ---------- Panneau de rayon ---------- */
export function createSignTexture(text, color) {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  setFittedFont(ctx, text, 470, 54);
  ctx.fillText(text, 256, 66);
  return toTexture(canvas);
}

/* ---------- Texte transparent pour la bannière (shader) ---------- */
export function createBannerTextTexture(text) {
  const [canvas, ctx] = makeCanvas(1024, 128);
  ctx.clearRect(0, 0, 1024, 128); // fond transparent (alpha = 0)
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  setFittedFont(ctx, text, 980, 72);
  ctx.fillText(text, 512, 68);
  return toTexture(canvas);
}

/* ---------- Grille métallique du caddie (utilisée avec alphaTest) ---------- */
export function createGridTexture() {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  const texture = toTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
