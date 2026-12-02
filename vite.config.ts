/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  base: '/dependency-graveyard/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    setupFiles: ['src/vitest.setup.ts'],
    passWithNoTests: true,
    // Let a11y tests read theme.css via ?raw (CSS is otherwise stubbed to empty).
    css: { include: [/theme\.css/] },
  },
});
