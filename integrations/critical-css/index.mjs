import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Astro may insert compiled stylesheet links ahead of authored head elements.
// Put the authored critical layer first so ordinary CSS can still override it.
// This phase intentionally does not defer ordinary styles: a partial first
// paint is not a win if the photograph, controls or chart layouts then jump.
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
  return {
    name: 'pus-critical-css',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        let pages = 0, maximum = 0;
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
          const result = without.slice(0, at) + match[0] + without.slice(at);
          if (result !== html) await writeFile(path, result);
          pages++;
        }
        if (!pages) throw new Error('No generated pages contain the critical CSS layer');
        logger.info('Critical CSS: '+pages+' pages, largest inline layer '+maximum+' / '+budget+' bytes.');
      }
    }
  };
}
