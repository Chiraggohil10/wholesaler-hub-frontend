export const defaultPresentation = {
  primary: "#183C48",
  accent: "#B56C46",
  surface: "#F6F5F1",
  showHero: true,
  showAnnouncement: true,
  showBranchBar: true,
  showAbout: true,
  showPriceList: true,
  showWishlist: true,
  showBillPdf: true,
  orderMode: "whatsapp",
  defaultLanguage: "gu",
  minimumOrderValue: 0,
  showQuickOrder: true,
  showStockQuantity: true,
  showPrices: true,
  showPricesOnlyAfterLogin: false,
  showStockStatus: true,
  enableCartAndCheckout: true,
  enableMeeshoFlipkartLinks: true,
  secondary: "#294952",
  background: "#FFFFFF",
  defaultWhatsAppNumber: "",
};
export const presentation = (s) => ({
  ...defaultPresentation,
  ...s?.presentation,
});
function contrast(hex) {
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  return lum > 0.179 ? "#101820" : "#FFFFFF";
}
export function applyTheme(s) {
  const p = presentation(s),
    root = document.documentElement;
  const primary = p.primary,
    accent = p.accent,
    surface = p.surface;
  for (const [k, v] of Object.entries({
    "--color-primary": primary,
    "--color-accent": accent,
    "--color-secondary": p.secondary,
    "--color-bg": p.background,
    "--color-surface": surface,
    "--plum": primary,
    "--teal": primary,
    "--berry": primary,
    "--brand-primary": primary,
    "--brand-accent": accent,
    "--brand-surface": surface,
    "--on-primary": contrast(primary),
    "--on-accent": contrast(accent),
    "--rose": surface,
  }))
    root.style.setProperty(k, v);
}
export const minQty = (p) => p.minimumQuantity || 1;
export const stepQty = (p) => p.quantityStep || 1;
export const validQty = (p, q) =>
  Number.isInteger(q) &&
  q <= 10000 &&
  q >= minQty(p) &&
  (q - minQty(p)) % stepQty(p) === 0;
