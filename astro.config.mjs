// @ts-check
import { defineConfig } from 'astro/config';

const SITE_URL = (process.env.SITE_URL || 'https://amplify-with-us.com').replace(/\/$/, '');

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'never',
  build: {
    // /about -> about.html, served by Cloudflare static assets without a trailing slash.
    format: 'file',
    // Keep CSS and JS in external files so the Content-Security-Policy can stay strict.
    inlineStylesheets: 'never',
  },
  vite: {
    build: { assetsInlineLimit: 0 },
  },
  devToolbar: { enabled: false },
});
