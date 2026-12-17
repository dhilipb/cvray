// Static TTF URLs (resolved once from google-fonts-complete) instead of bundling the whole
// multi-MB font database into the client just to look up nine URLs.
const GS = "https://fonts.gstatic.com/s";
const FONT_URLS: Record<string, { regular: string; bold: string; italic: string }> = {
  Inter: {
    regular: `${GS}/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZFhjQ.ttf`,
    bold: `${GS}/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuFuYAZFhjQ.ttf`,
    // Inter ships no static italic TTF; regular is the same fallback the library lookup used
    italic: `${GS}/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZFhjQ.ttf`,
  },
  "Playfair Display": {
    regular: `${GS}/playfairdisplay/v36/nuFvD-vYSZviVYUb_rj3ij__anPXJzDwcbmjWBN2PKdFvXDZbtY.ttf`,
    bold: `${GS}/playfairdisplay/v36/nuFvD-vYSZviVYUb_rj3ij__anPXJzDwcbmjWBN2PKeiunDZbtY.ttf`,
    italic: `${GS}/playfairdisplay/v36/nuFRD-vYSZviVYUb_rj3ij__anPXDTnCjmHKM4nYO7KN_qiTXt_A_A.ttf`,
  },
  Lora: {
    regular: `${GS}/lora/v32/0QI6MX1D_JOuGQbT0gvTJPa787weuxJPkqg.ttf`,
    bold: `${GS}/lora/v32/0QI6MX1D_JOuGQbT0gvTJPa787z5vBJPkqg.ttf`,
    italic: `${GS}/lora/v32/0QI8MX1D_JOuMw_hLdO6T2wV9KnW-MoFoqF2mQ.ttf`,
  },
};

export function getGoogleFontUrl(family: string, weight = 400, italic = false): string {
  const font = FONT_URLS[family];
  if (!font) throw new Error(`Font ${family} is not registered in FONT_URLS`);
  if (italic) return font.italic;
  return weight >= 700 ? font.bold : font.regular;
}
