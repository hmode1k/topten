import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Share previews (Open Graph) need absolute addresses. Use VITE_SITE_URL if set (for example the real domain),
// otherwise Vercel's production address, otherwise nothing (the tags then use plain /paths).
function siteUrl(): string {
  const explicit = process.env.VITE_SITE_URL?.trim()
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  const url = explicit || (vercel ? `https://${vercel}` : '')
  return url.replace(/\/+$/, '')
}

function siteUrlPlugin(): Plugin {
  return {
    name: 'site-url-in-html',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl()),
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), siteUrlPlugin()],
})
