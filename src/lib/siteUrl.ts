/**
 * Uygulamanın dışarıya görünen adresi. Kendi alan adına geçişte TEK ayar: Vercel'de NEXT_PUBLIC_SITE_URL
 * (örn. https://panel.okuladi.com). Adımlar: docs/ALAN_ADI_GECISI.md
 */
export const DEFAULT_SITE_URL = "https://alltimesports.vercel.app";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, "");
