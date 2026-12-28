import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Relative base: the same build works on GitHub Pages (/Football-owner/), Vercel, or any sub-folder.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  test: { testTimeout: 120_000 },
});
