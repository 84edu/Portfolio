import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative base ('./') ensures static assets resolve both on root subdomains
// (portfolio.mohandeszadeh.com) and subfolder deployments (/projekte) on webgo Apache.
export default defineConfig({
  base: './',
  envDir: '..',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
  },
});
