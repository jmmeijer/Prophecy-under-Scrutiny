import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import criticalCss from './integrations/critical-css/index.mjs';
import researchCache from './integrations/research-cache/index.mjs';

export default defineConfig({
  site: 'https://jmmeijer.github.io',
  base: '/Prophecy-under-Scrutiny',
  output: 'static',
  trailingSlash: 'always',
  integrations: [vue(), criticalCss(), researchCache()],
});
