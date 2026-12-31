import { defineConfig } from 'vite';

// Otomatis menyesuaikan base URL untuk GitHub Pages (misal: /ojol-malam/)
const repoName = process.env.GITHUB_REPOSITORY
  ? process.env.GITHUB_REPOSITORY.split('/')[1]
  : '';

const base = process.env.VITE_BASE_PATH
  ? process.env.VITE_BASE_PATH
  : repoName
    ? `/${repoName}/`
    : './';

export default defineConfig({
  base,
  server: {
    host: true,
    port: 5173,
    strictPort: false
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  }
});
