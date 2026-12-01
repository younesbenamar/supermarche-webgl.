import { CONFIG } from '../config.js';

// Les prix sont stockés en CENTIMES (entiers) pour éviter les erreurs
// d'arrondi des nombres à virgule flottante (ex : 0.1 + 0.2 = 0.30000000000000004)
const numberFormat = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPrice(cents) {
  return `${numberFormat.format(cents / 100)} ${CONFIG.currency}`;
}

export function plural(n, word) {
  return `${n} ${word}${n > 1 ? 's' : ''}`;
}
