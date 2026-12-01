// Mini-moteur d'animation (« tween ») : interpole une valeur de 0 à 1
// pendant une durée donnée, mis à jour à chaque image depuis la boucle de rendu.
export class Tweener {
  #tweens = [];

  add({ duration, onUpdate, onComplete, ease = (k) => k }) {
    this.#tweens.push({ t: 0, duration, onUpdate, onComplete, ease });
  }

  update(dt) {
    // Parcours à l'envers pour pouvoir supprimer pendant la boucle
    for (let i = this.#tweens.length - 1; i >= 0; i--) {
      const tw = this.#tweens[i];
      tw.t += dt;
      const k = Math.min(tw.t / tw.duration, 1);
      tw.onUpdate?.(tw.ease(k));
      if (k >= 1) {
        this.#tweens.splice(i, 1);
        tw.onComplete?.();
      }
    }
  }
}

// Fonctions d'accélération (easing)
export const easeInBack = (k) => k * k * (2.7 * k - 1.7);
export const easeOutBack = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
export const easeOutQuad = (k) => 1 - (1 - k) * (1 - k);
