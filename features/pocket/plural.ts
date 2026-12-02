// Picks the Russian plural form (one, few, many) of a translation key; the other languages carry
// their own wording in each of the three rows.
export const plural = (count: number, forms: [string, string, string]) => {
  const tens = count % 10;
  const hundreds = count % 100;
  if (tens === 1 && hundreds !== 11) return forms[0];
  if (tens >= 2 && tens <= 4 && (hundreds < 12 || hundreds > 14)) return forms[1];
  return forms[2];
};
