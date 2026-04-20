
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    // Increase the chunk size warning limit to 1600kB (1.6MB) to silence warnings 
    // for heavy dependencies like Firebase and GenAI which are expected to be large.
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Manually split vendor chunks to improve browser caching and organization.
        // This ensures that updating your app code doesn't force users to re-download 
        // heavy libraries if they haven't changed.
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/analytics'],
          'vendor-ui': ['recharts', 'lucide-react'],
          'vendor-ai': ['@google/genai'],
        },
      },
    },
  },
});
