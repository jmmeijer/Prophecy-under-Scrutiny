import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Astro may insert compiled stylesheet links ahead of authored head elements.
// Put the authored critical layer first so ordinary CSS can still override it.
// Screen layout and readable component styles remain blocking. Media-specific
// print CSS is safe to remove from the screen-critical dependency chain.
const budget = 5 * 1024;
async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (entry.name.endsWith('.html')) files.push(path);
  }
  return files;
}
export default function criticalCss() {
  let scope, assetDir;
  return {
    name: 'pus-critical-css',
    hooks: {
      'astro:config:setup': ({ config }) => {
        scope = config.base.replace(/\/$/, '') + '/';
        assetDir = config.build.assets;
      },
      'astro:build:done': async ({ dir, logger }) => {
        let pages = 0, maximum = 0, printPages = 0;
        // A print stylesheet has no screen-rendering dependency. Use a
        // fingerprinted external file, not JS-dependent async CSS loading.
        // This runs before research-cache, so the file is in its manifest.
        const output = fileURLToPath(dir);
        const print = await readFile(new URL('../../src/styles/research-print.css', import.meta.url));
        const digest = createHash('sha256').update(print).digest('hex').slice(0,16);
        const filename = 'research-print.' + digest + '.css';
        await mkdir(join(output, assetDir), { recursive: true });
        await writeFile(join(output, assetDir, filename), print);
        const printLink = '<link rel="stylesheet" media="print" data-pus-print-css href="' + scope + assetDir + '/' + filename + '">';
        for (const path of await walk(fileURLToPath(dir))) {
          const html = await readFile(path, 'utf8');
          const match = html.match(/<style\b[^>]*\bdata-pus-critical(?:="[^"]*"|='[^']*'|=[^\s>]+)?[^>]*>([\s\S]*?)<\/style>/i);
          if (!match) continue;
          const bytes = Buffer.byteLength(match[1]);
          maximum = Math.max(maximum, bytes);
          if (bytes > budget) throw new Error('Critical CSS exceeds '+budget+' bytes: '+path+' ('+bytes+')');
          const without = html.replace(match[0], '');
          const head = without.match(/<head\b[^>]*>[\s\S]*?<\/head>/i);
          if (!head) throw new Error('Critical CSS outside document head: '+path);
          const firstStyle = head[0].search(/<style\b|<link\b[^>]*\brel=["']?stylesheet\b/i);
          const at = head.index + (firstStyle < 0 ? head[0].lastIndexOf('</head>') : firstStyle);
          let result = without.slice(0, at) + match[0] + without.slice(at);
          if (/<div\b[^>]*\bdata-pus-print(?:[\s=>]|$)/i.test(result)) {
            result = result.replace(/<\/head>/i, printLink + '</head>');
            printPages++;
          }
          if (result !== html) await writeFile(path, result);
          pages++;
        }
        if (!pages) throw new Error('No generated pages contain the critical CSS layer');
        if (!printPages) throw new Error('No generated print routes found');
        logger.info('Critical CSS: '+pages+' pages, largest inline layer '+maximum+' / '+budget+' bytes; media-specific print CSS '+print.length+' bytes on '+printPages+' pages.');
      }
    }
  };
}
