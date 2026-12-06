// Règles par défaut selon les tags de catégories Open Food Facts
const CATEGORY_RULES: { keywords: string[]; days: number }[] = [
  { keywords: ['meat', 'fish', 'seafood', 'delicatessen', 'poultry', 'ham', 'lardons'], days: 3 },
  { keywords: ['cream', 'yogurt', 'fresh-cheese', 'cottage-cheese', 'mozzarella'], days: 4 },
  { keywords: ['milk', 'plant-milk', 'juice', 'smoothie', 'soup'], days: 5 },
  { keywords: ['sauce', 'pesto', 'cooked-meal', 'hummus', 'guacamole', 'tofu'], days: 6 },
  { keywords: ['hard-cheese', 'butter', 'margarine'], days: 14 },
  { keywords: ['condiment', 'mustard', 'jam', 'pickle', 'ketchup', 'mayonnaise'], days: 30 },
];

/**
 * Détermine la durée de vie par défaut après ouverture à partir des tags Open Food Facts
 */
export function getDefaultOpenedDays(categoriesTags: string[] = []): number {
  const joinedTags = categoriesTags.join(' ').toLowerCase();

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => joinedTags.includes(kw))) {
      return rule.days;
    }
  }

  return 4; // Valeur par défaut sécuritaire si la catégorie n'est pas reconnue
}

/**
 * Calcule la vraie date limite de consommation (format YYYY-MM-DD)
 */
export function calculateEffectiveExpiry(params: {
  status: 'opened' | 'closed';
  openedAt?: string | null;       // YYYY-MM-DD
  openedDurationDays?: number;
  dlcDate?: string | null;        // YYYY-MM-DD
}): string {
  const { status, openedAt, openedDurationDays = 4, dlcDate } = params;

  // Cas 1 : Produit encore fermé -> on se fie uniquement à la DLC
  if (status === 'closed') {
    if (!dlcDate) throw new Error('Une DLC est requise pour un produit fermé.');
    return dlcDate;
  }

  // Cas 2 : Produit ouvert -> Date d'ouverture + durée après ouverture
  const baseDate = openedAt ? new Date(openedAt) : new Date();
  baseDate.setDate(baseDate.getDate() + openedDurationDays);
  const openedLimitStr = baseDate.toISOString().split('T')[0];

  // Si l'utilisateur a aussi saisi la DLC emballage, on garde la date la plus proche
  if (dlcDate && dlcDate < openedLimitStr) {
    return dlcDate;
  }

  return openedLimitStr;
}

/**
 * Calcule le nombre de jours restants par rapport à aujourd'hui
 */
export function getDaysRemaining(effectiveExpiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const expiry = new Date(effectiveExpiryDate);
  expiry.setHours(0, 0, 0, 0);

  const diffTime = expiry.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}