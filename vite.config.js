import { defineConfig } from 'vite';

export default defineConfig({
  server: { open: true }, // ouvre le navigateur au lancement de "npm run dev"
  build: { chunkSizeWarningLimit: 1000 }, // three.js pèse ~500 ko, c'est normal
});
