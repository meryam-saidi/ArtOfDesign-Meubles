/**
 * middleware.ts — runs before every page.
 *
 * The new site used to live under /v2 (while the old site was still at the root).
 * Now it IS the root, so an old link like /v2/cuisines sends the visitor to /cuisines.
 * (301 = "moved for good": browsers and Google update their links.)
 * We do it here because the redirects list in astro.config.mjs can't carry
 * the rest of the address (/v2/anything → /anything).
 */
import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware((context, next) => {
  const { pathname, search } = context.url;
  if (pathname === '/v2' || pathname.startsWith('/v2/')) {
    const target = pathname.slice(3) || '/';          // '/v2/cuisines' → '/cuisines', '/v2' → '/'
    return context.redirect(target + search, 301);    // we keep ?query (e.g. ?categorie=Cuisine)
  }
  return next();                                      // every other address: the page as usual
});
