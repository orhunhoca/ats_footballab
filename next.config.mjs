// Kendi alan adına geçince (NEXT_PUBLIC_SITE_URL) eski vercel.app adresi yeni adrese yönlenir.
// Adımlar: docs/ALAN_ADI_GECISI.md
const OLD_HOST = "alltimesports.vercel.app";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/\/+$/, "");
if (siteUrl && !/^https:\/\/[^/]+$/.test(siteUrl)) {
  throw new Error(`NEXT_PUBLIC_SITE_URL "https://alanadi.com" biçiminde olmalı (sonunda / ya da yol olmadan). Girilen: ${siteUrl}`);
}
const movedToOwnDomain = !!siteUrl && new URL(siteUrl).host !== OLD_HOST;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    if (!movedToOwnDomain) return [];
    // Geçici (307) yönlendirme: gerekirse geri dönülebilir; tarayıcılar kalıcı olarak ezberlemez
    return [{ source: "/:path*", has: [{ type: "host", value: OLD_HOST }], destination: `${siteUrl}/:path*`, permanent: false }];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
