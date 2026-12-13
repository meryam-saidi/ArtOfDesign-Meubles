// src/components/details/format.ts
// Small text helpers shared by the details pages.

// "Cuisine Forme de L | 400 x 200 cm | modèle 1" → "400 × 200 cm · modèle 1"
// (the first part repeats the shape, which we already show in gold)
export const shortName = (nom: string) => {
  const parts = String(nom ?? '').split('|').map((p) => p.trim()).filter(Boolean);
  const kept = parts.length > 1 ? parts.slice(1) : parts;
  return kept.join(' · ').replace(/\s+x\s+/gi, ' × ');
};

// a space every 3 digits: 12500 → "12 500"
export const fmt = (n: number) =>
  Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/ | /g, ' ');

// price + discount → what we display
export const prices = (prix: number, promo = 0) => {
  const p = Number(promo) || 0;
  return { promo: p, old: fmt(prix), now: fmt(p > 0 ? prix * (1 - p / 100) : prix) };
};

// a dimension: 72 → "72 cm" ; "72cm" stays "72 cm" ; nothing → "—"
export const cm = (v: unknown) => {
  const n = parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? `${n} cm` : '—';
};

// the composition comes as one text ("1 caisson bas 60 cm, 1 élément haut…"):
// we cut it into a list (on commas, semicolons or new lines)
export const compositionList = (text: unknown): string[] => {
  if (Array.isArray(text)) return text.map(String).filter(Boolean);
  return String(text ?? '')
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
};
