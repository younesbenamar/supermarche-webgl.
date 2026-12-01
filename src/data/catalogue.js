// Catalogue des produits du supermarché.
// price : en centimes (250 = 2,50 DH)
// shape : forme 3D utilisée -> 'box' | 'can' | 'bottle' | 'sphere'
// size  : dimensions en mètres (w = largeur, h = hauteur, d = profondeur, r = rayon)

export const CATEGORIES = {
  fruits: { label: 'Fruits & Légumes', color: '#43a047' },
  boissons: { label: 'Boissons', color: '#1e88e5' },
  epicerie: { label: 'Épicerie', color: '#fb8c00' },
  laitiers: { label: 'Produits laitiers', color: '#5c6bc0' },
  hygiene: { label: 'Hygiène', color: '#8e24aa' },
  snacks: { label: 'Snacks & Confiseries', color: '#e53935' },
};

export const PRODUCTS = [
  // --- Fruits & légumes ---
  { id: 'pomme', name: 'Pomme verte', unit: "l'unité", price: 250, category: 'fruits', shape: 'sphere', size: { r: 0.045 }, color: '#7cb342' },
  { id: 'orange', name: 'Orange', unit: "l'unité", price: 150, category: 'fruits', shape: 'sphere', size: { r: 0.05 }, color: '#fb8c00' },
  { id: 'citron', name: 'Citron', unit: "l'unité", price: 100, category: 'fruits', shape: 'sphere', size: { r: 0.036 }, color: '#fdd835' },
  { id: 'tomate', name: 'Tomate', unit: "l'unité", price: 120, category: 'fruits', shape: 'sphere', size: { r: 0.042 }, color: '#d32f2f' },
  { id: 'pasteque', name: 'Pastèque', unit: 'pièce', price: 2500, category: 'fruits', shape: 'sphere', size: { r: 0.14 }, color: '#2e7d32' },

  // --- Boissons ---
  { id: 'eau', name: 'Eau minérale', unit: '1,5 L', price: 600, category: 'boissons', shape: 'bottle', size: { r: 0.045, h: 0.32 }, color: '#4fc3f7' },
  { id: 'limonade', name: 'Limonade', unit: '1 L', price: 800, category: 'boissons', shape: 'bottle', size: { r: 0.04, h: 0.28 }, color: '#9ccc65' },
  { id: 'cola', name: 'Soda cola', unit: '33 cl', price: 700, category: 'boissons', shape: 'can', size: { r: 0.033, h: 0.12 }, color: '#c62828' },
  { id: 'jus', name: "Jus d'orange", unit: '1 L', price: 1400, category: 'boissons', shape: 'box', size: { w: 0.1, h: 0.2, d: 0.07 }, color: '#ff9800' },

  // --- Épicerie ---
  { id: 'pates', name: 'Pâtes', unit: '500 g', price: 950, category: 'epicerie', shape: 'box', size: { w: 0.18, h: 0.26, d: 0.06 }, color: '#1565c0' },
  { id: 'riz', name: 'Riz', unit: '1 kg', price: 1600, category: 'epicerie', shape: 'box', size: { w: 0.14, h: 0.22, d: 0.08 }, color: '#f9a825' },
  { id: 'cereales', name: 'Céréales', unit: '375 g', price: 3800, category: 'epicerie', shape: 'box', size: { w: 0.2, h: 0.3, d: 0.07 }, color: '#d84315' },
  { id: 'conserve', name: 'Tomates pelées', unit: '400 g', price: 750, category: 'epicerie', shape: 'can', size: { r: 0.04, h: 0.11 }, color: '#8d6e63' },
  { id: 'cafe', name: 'Café moulu', unit: '250 g', price: 4500, category: 'epicerie', shape: 'box', size: { w: 0.1, h: 0.18, d: 0.1 }, color: '#4e342e' },

  // --- Produits laitiers (réfrigérateur) ---
  { id: 'lait', name: 'Lait', unit: '1 L', price: 700, category: 'laitiers', shape: 'box', size: { w: 0.095, h: 0.24, d: 0.095 }, color: '#e3f2fd' },
  { id: 'yaourt', name: 'Yaourts x4', unit: '4 x 110 g', price: 1200, category: 'laitiers', shape: 'box', size: { w: 0.14, h: 0.08, d: 0.1 }, color: '#f8bbd0' },
  { id: 'fromage', name: 'Fromage', unit: '200 g', price: 2800, category: 'laitiers', shape: 'box', size: { w: 0.16, h: 0.06, d: 0.12 }, color: '#fff176' },
  { id: 'beurre', name: 'Beurre', unit: '250 g', price: 1900, category: 'laitiers', shape: 'box', size: { w: 0.1, h: 0.05, d: 0.07 }, color: '#ffe082' },

  // --- Hygiène ---
  { id: 'shampooing', name: 'Shampooing', unit: '250 ml', price: 3200, category: 'hygiene', shape: 'bottle', size: { r: 0.035, h: 0.22 }, color: '#ab47bc' },
  { id: 'savon', name: 'Savon', unit: '100 g', price: 650, category: 'hygiene', shape: 'box', size: { w: 0.09, h: 0.04, d: 0.06 }, color: '#80deea' },
  { id: 'dentifrice', name: 'Dentifrice', unit: '75 ml', price: 1500, category: 'hygiene', shape: 'box', size: { w: 0.18, h: 0.045, d: 0.045 }, color: '#26a69a' },
  { id: 'papier', name: 'Papier toilette', unit: 'x6', price: 2200, category: 'hygiene', shape: 'box', size: { w: 0.22, h: 0.12, d: 0.22 }, color: '#eceff1' },

  // --- Snacks ---
  { id: 'chips', name: 'Chips', unit: '150 g', price: 800, category: 'snacks', shape: 'box', size: { w: 0.2, h: 0.28, d: 0.07 }, color: '#fbc02d' },
  { id: 'biscuits', name: 'Biscuits', unit: '200 g', price: 650, category: 'snacks', shape: 'box', size: { w: 0.2, h: 0.06, d: 0.07 }, color: '#795548' },
  { id: 'chocolat', name: 'Chocolat noir', unit: '100 g', price: 1200, category: 'snacks', shape: 'box', size: { w: 0.16, h: 0.03, d: 0.08 }, color: '#5d4037' },
  { id: 'bonbons', name: 'Bonbons', unit: '120 g', price: 500, category: 'snacks', shape: 'box', size: { w: 0.1, h: 0.15, d: 0.05 }, color: '#ec407a' },
];

// Accès rapide par identifiant : PRODUCT_BY_ID.get('pomme')
export const PRODUCT_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p]));

export function getProductsByCategory(categoryId) {
  return PRODUCTS.filter((p) => p.category === categoryId);
}
