import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' ensures the built PWA works identically on GitHub Pages,
// Cloudflare Pages, Netlify, and Vercel without broken asset paths.
export default defineConfig({
  base: './',
  plugins: [react()],
});
