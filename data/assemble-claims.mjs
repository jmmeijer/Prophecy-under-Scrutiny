/** Shared manifest assembly for Astro and Deno. No filesystem or UI dependencies. */
export function assembleClaims(manifest, sources, readCollection) {
  const {collections, ...meta} = manifest;
  const ids = new Set(), groups = new Set(), paths = new Set(), prefixes = new Set(), claims = [];
  for (const collection of collections) {
    const {key, path, expected_count, id_prefix, source_id} = collection;
    if (groups.has(key) || paths.has(path) || prefixes.has(id_prefix) || !/^claims\/[a-z0-9-]+\.json$/.test(path) || !Object.hasOwn(sources, source_id) || !Number.isInteger(expected_count) || expected_count < 0 || !/^[A-Z]+$/.test(id_prefix)) throw new Error('Invalid or duplicate collection: '+key);
    groups.add(key); paths.add(path); prefixes.add(id_prefix);
    const records = readCollection(path);
    if (!Array.isArray(records) || records.length !== expected_count) throw new Error('Collection count mismatch: '+key);
    for (const record of records) {
      if (record.source_group !== key || !Number.isInteger(record.source_number) || record.source_number < 1 || record.source_number > expected_count || record.id !== id_prefix+'-'+String(record.source_number).padStart(3,'0') || ids.has(record.id)) throw new Error('Invalid or duplicate claim: '+record.id);
      ids.add(record.id); claims.push(record);
    }
  }
  return {...meta, collections, sources, claims};
}
