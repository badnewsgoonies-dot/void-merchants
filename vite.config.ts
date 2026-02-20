import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'src/shared'),
      '@logic': path.resolve(__dirname, 'src/logic'),
      '@content': path.resolve(__dirname, 'src/content'),
      '@render': path.resolve(__dirname, 'src/render'),
      '@audio': path.resolve(__dirname, 'src/audio'),
      '@ui': path.resolve(__dirname, 'src/ui'),
      '@bridge': path.resolve(__dirname, 'src/bridge'),
    },
  },
  build: {
    target: 'ES2020',
    outDir: 'dist',
    sourcemap: true,
  },
});
