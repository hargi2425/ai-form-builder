export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  // The builder is a client-side editor (drag-and-drop, localStorage), so render it as an SPA.
  ssr: false,
  devtools: { enabled: false },
  modules: ['@pinia/nuxt'],
  // Server-only secrets. Set NUXT_GEMINI_API_KEY (and optionally NUXT_GEMINI_MODEL) in .env or in Vercel.
  // Keys outside `public` are never sent to the browser.
  runtimeConfig: {
    geminiApiKey: '',
    geminiModel: 'gemini-3.1-flash-lite',
  },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'AI Form Builder — Vue 3 + Nuxt',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Build forms with drag and drop or describe them in plain English. Schema-driven forms with live preview, validation, undo/redo and JSON export. Built with Vue 3, Nuxt and Pinia.' },
        { name: 'theme-color', content: '#4f46e5' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },
})
