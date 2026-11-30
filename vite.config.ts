import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src/sw',
      filename: 'sw.ts',
      includeAssets: ['favicon.ico', 'sol-favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Organizador',
        short_name: 'Organizador',
        description: 'Sua vida organizada num lugar só: agenda, alimentação e muito mais.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#FFFFFF',
        theme_color: '#3D5526',
        icons: [
          { src: 'sol-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'sol-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'sol-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      }
    })
  ]
})
