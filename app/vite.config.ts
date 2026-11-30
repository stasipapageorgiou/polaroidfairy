import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The app is served from https://stasipapageorgiou.github.io/polaroidfairy/
export const BASE = '/polaroidfairy/';

export default defineConfig({
  base: BASE,
  plugins: [react()],
});
