import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Pages publiques à indexer ; le reste de l'application demande une connexion. */
const PUBLIC_PATHS = [
  '/',
  '/login',
  '/register',
  '/mentions-legales',
  '/cgu',
  '/cgv',
  '/privacy',
  '/contact',
];

/**
 * Génère robots.txt et sitemap.xml au build, avec l'URL publique du site
 * (VITE_SITE_URL) : un sitemap exige des adresses absolues.
 */
function seoFiles(siteUrl: string): Plugin {
  const base = siteUrl.replace(/\/+$/, '');
  return {
    name: 'patrimoine-seo-files',
    apply: 'build',
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10);
      const urls = PUBLIC_PATHS.map(
        (path) =>
          `  <url>\n    <loc>${base}${path}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`,
      ).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\nDisallow: /oauth/\nDisallow: /delete-account\nDisallow: /reset-password\nDisallow: /verify-email\nDisallow: /magic-link\n\nSitemap: ${base}/sitemap.xml\n`,
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return {
    plugins: [react(), seoFiles(env.VITE_SITE_URL || 'http://localhost:5173')],
  };
});
