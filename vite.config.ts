import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  root: 'src',
  base: './',
  server: {
    port: 3456,
    host: true,
  },
  build: {
    outDir: '../dist-web',
    emptyOutDir: true,
  }
})
