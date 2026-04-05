const COGS_TABLES = {
  "Augen-Patches InstaLift mit PDRN & Kollagen": {
    DE: { 1: 6.80, 2: 10.20, 3: 13.60, 4: 17.00 },
    AT: { 1: 7.40, 2: 11.00, 3: 14.60, 4: 18.20 },
    CH: { 1: 7.40, 2: 11.00, 3: 14.60, 4: 18.20 },
  },
  "3D Straffende Leggings – Anti-Cellulite": {
    DE: { 1: 8.50, 2: 13.60, 3: 18.70 },
    AT: { 1: 9.10, 2: 14.90, 3: 20.50 },
    CH: { 1: 9.10, 2: 14.90, 3: 20.50 },
  },
  "Kollagen-Kalzium Dichte-Balsam": {
    DE: { 1: 4.90, 2: 6.30, 3: 7.80, 4: 9.20, 5: 10.60 },
    AT: { 1: 5.20, 2: 6.70, 3: 8.50, 4: 10.00, 5: 11.50 },
    CH: { 1: 5.30, 2: 6.60, 3: 8.40, 4: 10.00, 5: 11.30 },
  },
  "Bio-Kollagen Tiefenwirksame Glow-Maske": {
    DE: { 1: 6.70, 2: 9.60, 3: 12.40, 4: 15.30, 6: 20.90 },
    AT: { 1: 7.00, 2: 10.30, 3: 13.50, 4: 16.70, 6: 23.10 },
    CH: { 1: 7.00, 2: 10.30, 3: 13.50, 4: 16.70, 6: 23.10 },
  },
  "4x ILLORYA Bio-Kollagen Tiefenwirksame Glow-Maske": {
    DE: { 1: 6.70, 2: 9.60, 3: 12.40, 4: 15.30, 6: 20.90 },
    AT: { 1: 7.00, 2: 10.30, 3: 13.50, 4: 16.70, 6: 23.10 },
    CH: { 1: 7.00, 2: 10.30, 3: 13.50, 4: 16.70, 6: 23.10 },
  },
  "Rovio™ – Der 3-in-1 Rückentherapie-Massager": {
    DE: { 1: 24.20 },
    AT: { 1: 26.40 },
    CH: { 1: 26.40 },
  },
};

export const PRODUCT_DISPLAY = {
  "Augen-Patches InstaLift mit PDRN & Kollagen": "Eye Patches",
  "3D Straffende Leggings – Anti-Cellulite": "Anti-Cellulite Legging",
  "Kollagen-Kalzium Dichte-Balsam": "Calcium Balm",
  "Bio-Kollagen Tiefenwirksame Glow-Maske": "Collagen Mask",
  "4x ILLORYA Bio-Kollagen Tiefenwirksame Glow-Maske": "Collagen Mask",
  "Rovio™ – Der 3-in-1 Rückentherapie-Massager": "Rovio Massager",
};

export function getCogs(productTitle, qty, country) {
  const table = COGS_TABLES[productTitle];
  if (!table) return 0;
  const countryTable = table[country] || table["DE"];
  if (!countryTable) return 0;
  const tiers = Object.keys(countryTable).map(Number).sort((a, b) => a - b);
  let tier = tiers[0];
  for (const t of tiers) { if (qty >= t) tier = t; }
  return countryTable[tier] || 0;
}
