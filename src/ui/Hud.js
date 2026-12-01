import { CATEGORIES } from '../data/catalogue.js';
import { formatPrice, plural } from '../utils/format.js';

// Interface 2D (DOM) : panneau du caddie, info-bulle, messages, ticket de caisse.
// Le HUD ne connaît pas Three.js : il reçoit des données et des callbacks.
const $ = (selector) => document.querySelector(selector);

export class Hud {
  constructor(callbacks) {
    this.cb = callbacks;
    this.el = {
      overlay: $('#overlay'),
      subtitle: $('#overlay-subtitle'),
      error: $('#overlay-error'),
      startBtn: $('#btn-start'),
      tooltip: $('#tooltip'),
      prompt: $('#prompt'),
      crosshair: $('#crosshair'),
      toasts: $('#toasts'),
      panel: $('#cart-panel'),
      list: $('#cart-list'),
      empty: $('#cart-empty'),
      count: $('#cart-count'),
      total: $('#cart-total'),
      clearBtn: $('#btn-clear'),
      receipt: $('#receipt'),
      ticketMeta: $('#ticket-meta'),
      ticketLines: $('#ticket-lines'),
      ticketTotal: $('#ticket-total'),
      ticketThanks: $('#ticket-thanks'),
      payBtn: $('#btn-pay'),
      cancelBtn: $('#btn-cancel'),
      doneBtn: $('#btn-done'),
    };
    this.hoveredId = null;
    this.receiptOpen = false;

    this.el.startBtn.addEventListener('click', () => this.cb.onStart());
    this.el.clearBtn.addEventListener('click', () => this.cb.onClear());
    this.el.payBtn.addEventListener('click', () => this.cb.onPay());
    this.el.cancelBtn.addEventListener('click', () => this.cb.onCloseReceipt());
    this.el.doneBtn.addEventListener('click', () => this.cb.onCloseReceipt());

    // Délégation d'évènements : un seul écouteur pour tous les boutons de la liste
    this.el.list.addEventListener('click', (e) => {
      const button = e.target.closest('button[data-action]');
      if (!button) return;
      const { action, id } = button.dataset;
      if (action === 'remove-one') this.cb.onRemoveOne(id);
      if (action === 'remove-all') this.cb.onRemoveAll(id);
    });
  }

  /* ---------- Écran d'accueil / pause ---------- */
  showOverlay(paused) {
    this.el.overlay.classList.remove('hidden');
    this.el.startBtn.textContent = paused ? 'Reprendre les courses' : 'Entrer dans le magasin';
    this.el.subtitle.textContent = paused
      ? 'Pause — vous pouvez gérer votre caddie avec la souris (panneau de droite).'
      : 'Promenez-vous dans les rayons, remplissez votre caddie et passez en caisse.';
    document.body.classList.remove('locked');
  }

  hideOverlay() {
    this.el.overlay.classList.add('hidden');
    this.el.error.classList.add('hidden');
    document.body.classList.add('locked');
  }

  showLockError() {
    this.el.error.classList.remove('hidden');
  }

  /* ---------- Produit visé ---------- */
  setHovered(product) {
    const id = product?.id ?? null; // ?. et ?? : accès sûr si product est null
    if (id === this.hoveredId) return;
    this.hoveredId = id;
    this.el.crosshair.classList.toggle('active', !!product);
    if (!product) {
      this.el.tooltip.classList.add('hidden');
      return;
    }
    const cat = CATEGORIES[product.category];
    this.el.tooltip.innerHTML = `
      <span class="tag" style="background:${cat.color}">${cat.label}</span>
      <strong>${product.name}</strong> <small>${product.unit}</small>
      <span class="price">${formatPrice(product.price)}</span>
      <em>Clic gauche : ajouter au caddie</em>`;
    this.el.tooltip.classList.remove('hidden');
  }

  setCheckoutPrompt(visible) {
    this.el.prompt.textContent = 'Appuyez sur E pour passer en caisse';
    this.el.prompt.classList.toggle('hidden', !visible);
  }

  toast(message, type = 'info') {
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.textContent = message;
    this.el.toasts.append(div);
    setTimeout(() => div.classList.add('out'), 1600);
    setTimeout(() => div.remove(), 2000);
  }

  /* ---------- Panneau du caddie ---------- */
  renderCart(cart) {
    const lines = cart.lines;
    this.el.empty.classList.toggle('hidden', lines.length > 0);
    this.el.clearBtn.disabled = lines.length === 0;
    this.el.count.textContent = plural(cart.count, 'article');
    this.el.total.textContent = formatPrice(cart.total);

    // Template literals + map + join : génère le HTML de chaque ligne
    this.el.list.innerHTML = lines
      .map(
        ({ product, quantity, subtotal }) => `
        <li>
          <span class="dot" style="background:${product.color}"></span>
          <div class="info">
            <strong>${product.name}</strong>
            <small>${quantity} × ${formatPrice(product.price)}</small>
          </div>
          <span class="subtotal">${formatPrice(subtotal)}</span>
          <div class="actions">
            <button data-action="remove-one" data-id="${product.id}" title="Retirer un">−</button>
            <button data-action="remove-all" data-id="${product.id}" title="Tout retirer">✕</button>
          </div>
        </li>`
      )
      .join('');

    // Petite animation du total
    this.el.total.classList.remove('flash');
    void this.el.total.offsetWidth; // force le navigateur à relancer l'animation CSS
    this.el.total.classList.add('flash');
  }

  /* ---------- Ticket de caisse ---------- */
  openReceipt(cart) {
    this.receiptOpen = true;
    const now = new Date();
    this.el.ticketMeta.textContent = `${now.toLocaleDateString('fr-FR')} — ${now.toLocaleTimeString('fr-FR')} · Ticket n° ${Math.floor(Math.random() * 90000 + 10000)}`;
    this.el.ticketLines.innerHTML = cart.lines
      .map(
        (l) => `<li><span>${l.quantity} × ${l.product.name}</span><span>${formatPrice(l.subtotal)}</span></li>`
      )
      .join('');
    this.el.ticketTotal.textContent = formatPrice(cart.total);
    this.el.ticketThanks.classList.add('hidden');
    this.el.payBtn.classList.remove('hidden');
    this.el.cancelBtn.classList.remove('hidden');
    this.el.doneBtn.classList.add('hidden');
    this.el.receipt.classList.remove('hidden');
    this.el.overlay.classList.add('hidden');
  }

  showPaid() {
    this.el.ticketThanks.classList.remove('hidden');
    this.el.payBtn.classList.add('hidden');
    this.el.cancelBtn.classList.add('hidden');
    this.el.doneBtn.classList.remove('hidden');
  }

  closeReceipt() {
    this.receiptOpen = false;
    this.el.receipt.classList.add('hidden');
  }
}
