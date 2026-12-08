import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';

export default defineConfig({
  site: 'https://jmmeijer.github.io',
  base: '/Prophecy-under-Scrutiny',
  output: 'static',
  trailingSlash: 'always',
  integrations: [vue()],
});
