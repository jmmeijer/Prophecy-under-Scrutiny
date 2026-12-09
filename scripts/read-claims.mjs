import { assembleClaims } from '../data/assemble-claims.mjs';
const root = new URL('../data/', import.meta.url);
export async function readClaims() {
  const read = async path => JSON.parse(await Deno.readTextFile(new URL(path, root)));
  const [manifest, sources] = await Promise.all([read('collections.json'), read('sources.json')]);
  const records = new Map();
  for (const {path} of manifest.collections) {
    if (!/^claims\/[a-z0-9-]+\.json$/.test(path)) throw new Error('Invalid collection path: '+path);
    records.set(path, await read(path));
  }
  return assembleClaims(manifest, sources, path => records.get(path));
}
