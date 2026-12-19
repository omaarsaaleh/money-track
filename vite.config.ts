import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative paths let the build run from any address, including a subfolder.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'icon.svg'],
      // Adds the font to the files that are kept for offline use.
      workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] },
      manifest: {
        name: 'money-track',
        short_name: 'money-track',
        description: 'Track what you spend and earn.',
        lang: 'en',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#060607',
        theme_color: '#060607',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
  test: {
    // Web tests opt into a browser-like environment with a comment at the top of the file.
    environment: 'node',
    exclude: ['node_modules', 'dist', '.claude', '.impeccable'],
  },
})
