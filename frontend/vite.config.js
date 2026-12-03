import { defineConfig, loadEnv } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');

  // VITE_ROOT_API is baked into the bundle at build time. Fail the build loudly
  // instead of shipping a frontend that silently calls the wrong server.
  if (command === 'build' && !env.VITE_ROOT_API) {
    throw new Error(
      'VITE_ROOT_API is not set. Add it to frontend/.env (or the host build settings) before running npm run build.'
    );
  }

  return {
    plugins: [vue()],
    // absolute asset paths; required for history-mode routing on nested URLs
    // like /clientdetails/:id. Change only if the app is served from a sub-folder.
    base: '/',
    resolve: {
      // cross-platform path resolution (no backslashes, works on Windows/macOS/Linux)
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
    },
    // dev server and production preview both on 5173 so one CORS_ORIGIN covers both
    server: { port: 5173, strictPort: true },
    preview: { port: 5173, strictPort: true },
    test: {
      environment: 'jsdom',
      globals: true
    }
  };
});
