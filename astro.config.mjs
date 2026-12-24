import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://maximuslabs-ai.github.io',
  base: '/Eco-green-website-preview/',
  build: { assets: 'assets' },
  devToolbar: { enabled: false },
})
