import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://vanilvibecoder.github.io',
  base: '/green-paradise/',
  output: 'static',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'never' },
});
