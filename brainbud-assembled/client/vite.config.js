import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Pinned to 5173 on purpose: that is the origin in the backend's default
// ALLOWED_ORIGINS. strictPort makes Vite fail loudly instead of silently
// hopping to 5174 (which would land off the allowlist and break auth via CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
});
