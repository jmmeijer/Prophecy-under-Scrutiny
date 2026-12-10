# Claim collections

The collection manifest defines names, IDs, source keys, expected counts, descriptions and file paths. The shared source registry owns source URLs. `data/assemble-claims.mjs` validates identity, count and membership and aggregates records without changing them. Astro eagerly imports the JSON collection files at build time; Deno reads exactly the manifest paths. Both use the same assembler.

## Record roles

- `scripture_as_cited`: passages the claimant treats as predictions or types.
- `fulfilment_scripture_as_cited`: optional passages the claimant presents as fulfilment; required for the messianic collection. These are not independent corroboration.
- `analysis`: investigation and evidence, with references to shared sources. No new analysis was created by the import.

The original Last Days and future records have been split without semantic changes; ID-based links and figure paths remain stable. The 356 messianic claims retain original numbering, paraphrased claim descriptions and normalized BibleGateway links. Incomplete or ambiguous citations are documented, not silently repaired. The same evaluation standard and issue registry apply across groups.

## Add a collection

Add a JSON array under data/claims/, register the source in data/sources.json, and append a manifest entry with a unique key, ID prefix, path and expected count. Use the existing record shape; if a genuinely new shape is needed, extend the TypeScript claim union. Run the usual validation, build and browser tests. All groups appear automatically in navigation and filtering.

## Claim-page summaries

Optional `analysis.key_findings` contains one or more concise, editorially written findings, reflecting the existing analysis and its qualifications. Aim for three to five when appropriate; the number is driven by distinct substantive findings, not a fixed maximum. Avoid repetition. The field may be omitted, but when present it must be a nonempty array of nonblank strings. No migration is required. The claim page shows these above the three assessment dimensions; without them it shows the existing research conclusion once, explicitly labeled as the full conclusion rather than a curated summary. Unassessed claims show research pending, never a generated verdict. When key findings exist, the full conclusion remains in the detailed methodological review. Wider context links belong in the desktop supporting-reference sidebar and follow the research article on smaller screens. Keep the claimant’s prediction and fulfilment citations separate in the main article.
