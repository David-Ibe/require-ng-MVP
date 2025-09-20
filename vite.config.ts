import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  optimizeDeps: {
    force: true, // Force re-optimization of dependencies
    include: ['qrcode'] // Explicitly include new dependency
  },
  server: {
    host: "::",
    port: 8080,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      }
    }
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu', '@radix-ui/react-popover'],
          utils: ['axios', 'date-fns', 'clsx'],
          crypto: ['ethers', 'qrcode', 'crypto-js']
        }
      }
    },
    chunkSizeWarningLimit: 2000,
    sourcemap: false,
    target: 'esnext',
    minify: 'esbuild'
  }
});