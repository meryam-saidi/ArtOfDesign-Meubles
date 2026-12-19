// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
// the adapter = what turns our Astro server into a Cloudflare Worker (where the site is hosted)
import cloudflare from '@astrojs/cloudflare';

// https://astro.build/config
export default defineConfig({
  // (removed: server: { host: true } — it opened the dev server to the whole network.
  //  To test on a phone, we run: npm run dev -- --host)
  adapter: cloudflare({
    // we don't use Astro's <Image> component: no need for Cloudflare's image service
    imageService: 'passthrough',
  }),
  vite: {
    plugins: [tailwindcss()]
  },
    devToolbar: {
    enabled: false,
  },
  output: 'server', // <-- C'est ça qui active le mode dynamique (SSR)

  // Old addresses → new ones (301 = "moved for good": browsers and Google update their links).
  // Two pages of the old site changed name. (The old /v2/... addresses are handled in src/middleware.ts)
  redirects: {
    '/dressing': { status: 301, destination: '/dressings' },
    '/search': { status: 301, destination: '/' },
  },
});
