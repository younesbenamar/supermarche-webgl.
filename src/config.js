// Paramètres globaux du projet, regroupés à un seul endroit
export const CONFIG = {
  currency: 'DH',

  store: {
    width: 32, // axe X : de -16 à +16 m
    depth: 22, // axe Z : de -11 à +11 m
    height: 4.5,
  },

  player: {
    eyeHeight: 1.65, // hauteur des yeux (m)
    radius: 0.35, // rayon du "corps" pour les collisions
    walkSpeed: 3.0, // m/s
    runSpeed: 5.5, // m/s (touche Maj)
    start: { x: 0, z: 8.5 },
  },

  pickDistance: 3.0, // distance max pour attraper un produit (m)
};
