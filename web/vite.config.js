import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // CSP melarang alamat data: untuk skrip dan gaya, jadi berkas kecil tidak disisipkan.
  build: { assetsInlineLimit: 0 },
  server: {
    port: Number(process.env.PORT_TAMPILAN ?? 5173),
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${process.env.PORT ?? 8000}` },
  },
})
