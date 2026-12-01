# Supermarché WebGL (Three.js + Vite)

Simulation 3D d'un supermarché à la première personne : on se promène dans les rayons,
on vise un produit pour voir son prix, on le met dans le caddie (total calculé en temps réel),
on peut le reposer, puis on passe en caisse.

## Lancer le projet

```bash
npm install      # installe three et vite
npm run dev      # serveur de développement -> http://localhost:5173
npm run build    # version de production dans dist/
npm run preview  # teste la version de production
```

## Commandes

| Touche | Action |
|---|---|
| Z Q S D / W A S D / flèches | Se déplacer |
| Souris | Regarder |
| Maj | Courir |
| Clic gauche | Prendre le produit visé |
| R (ou Retour arrière) | Reposer le dernier article |
| E (devant la caisse) | Payer |
| C | Afficher / masquer le caddie 3D |
| Échap | Pause, gérer le caddie à la souris |

## Arborescence

```
index.html                 page + HUD (HTML)
vite.config.js
src/
  main.js                  renderer, scène, caméra, boucle de rendu, actions
  config.js                constantes (dimensions, vitesses, devise)
  style.css                styles du HUD
  data/catalogue.js        catégories et produits (prix en centimes)
  world/store.js           construction du magasin (salle, lumières, rayons)
  world/fixtures.js        mobilier : gondoles, frigo, étal, caisse, panneaux, bannière (shader GLSL)
  world/productFactory.js  géométries / matériaux / meshes des produits
  world/textures.js        textures générées avec Canvas 2D
  player/PlayerController.js  déplacement FPS + collisions
  interaction/Picker.js    sélection par raycasting
  cart/Cart.js             modèle de données du caddie
  cart/CartView3D.js       caddie 3D (2e passe de rendu)
  ui/Hud.js                interface HTML (panneau, ticket, messages)
  utils/format.js          formatage des prix
  utils/tween.js           mini-moteur d'animation
```
