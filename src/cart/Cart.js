// Modèle de données du caddie (aucune dépendance à Three.js).
// Il hérite d'EventTarget : il émet un évènement "change" à chaque modification,
// et l'interface (HUD, caddie 3D) se met à jour en l'écoutant.
export class Cart extends EventTarget {
  #lines = new Map(); // productId -> { product, refs: [] }
  #history = []; // ordre d'ajout (pour "retirer le dernier")

  // ref = référence libre (ici : le mesh pris dans le rayon, pour pouvoir le reposer)
  add(product, ref) {
    if (!this.#lines.has(product.id)) {
      this.#lines.set(product.id, { product, refs: [] });
    }
    this.#lines.get(product.id).refs.push(ref);
    this.#history.push(product.id);
    this.#emit('add', product);
  }

  removeOne(productId) {
    const line = this.#lines.get(productId);
    if (!line) return [];
    const ref = line.refs.pop();
    if (line.refs.length === 0) this.#lines.delete(productId);
    const idx = this.#history.lastIndexOf(productId);
    if (idx !== -1) this.#history.splice(idx, 1);
    this.#emit('remove', line.product);
    return [ref];
  }

  removeAll(productId) {
    const line = this.#lines.get(productId);
    if (!line) return [];
    this.#lines.delete(productId);
    this.#history = this.#history.filter((id) => id !== productId);
    this.#emit('remove', line.product);
    return line.refs;
  }

  removeLast() {
    const lastId = this.#history.at(-1);
    return lastId ? this.removeOne(lastId) : [];
  }

  clear() {
    const refs = [...this.#lines.values()].flatMap((line) => line.refs);
    this.#lines.clear();
    this.#history = [];
    this.#emit('clear', null);
    return refs;
  }

  // Lignes prêtes pour l'affichage
  get lines() {
    return [...this.#lines.values()].map(({ product, refs }) => ({
      product,
      quantity: refs.length,
      subtotal: product.price * refs.length, // en centimes
    }));
  }

  // reduce : accumule une valeur en parcourant le tableau
  get total() {
    return this.lines.reduce((sum, line) => sum + line.subtotal, 0);
  }

  get count() {
    return this.lines.reduce((sum, line) => sum + line.quantity, 0);
  }

  get isEmpty() {
    return this.#lines.size === 0;
  }

  #emit(type, product) {
    this.dispatchEvent(new CustomEvent('change', { detail: { type, product } }));
  }
}
