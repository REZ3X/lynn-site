import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'public/assets',
    lib: { entry: 'src/avatar.js', formats: ['es'], fileName: () => 'avatar.js' },
  },
});
