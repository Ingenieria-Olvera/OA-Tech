import { defineConfig } from 'vite';
import { readFileSync } from 'fs';
import { resolve } from 'path';

// Vanilla, no-framework project — rather than pull in a templating
// dependency for the persistent nav/footer that now live on every page,
// inject them at the marker comments (<!--#include nav--> / foot) via
// Vite's own transformIndexHtml hook, at both dev and build time.
function htmlPartials() {
  const partials = {
    nav: readFileSync(resolve(process.cwd(), 'src/partials/nav.html'), 'utf-8'),
    foot: readFileSync(resolve(process.cwd(), 'src/partials/foot.html'), 'utf-8'),
  };
  return {
    name: 'html-partials',
    transformIndexHtml(html) {
      return html.replace(/<!--\s*#include\s+(\w+)\s*-->/g, (match, name) =>
        partials[name] ?? match
      );
    },
  };
}

const pages = ['index', 'clearnote', 'gige', 'circuithub', 'parrot', 'earlier', 'about', 'freelance'];

// base: './' keeps asset paths relative so the built site works on
// GitHub Pages project sites (https://<user>.github.io/OA-Tech/)
// without knowing the repo name at build time.
export default defineConfig({
  base: './',
  plugins: [htmlPartials()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        pages.map((p) => [p, resolve(process.cwd(), `${p}.html`)])
      ),
    },
    chunkSizeWarningLimit: 600,
  },
});
