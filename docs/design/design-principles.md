# Design principles and development boundaries

1. Research first: make evidence and its limitations easier to locate and verify.
2. Editorial rather than commercial: a coherent scholarly publication, not a sales funnel or generic dashboard.
3. Progressive disclosure: a concise entry point, with full reasoning accessible; never conceal material counterarguments or uncertainty.
4. Epistemic neutrality: separate research status, textual support, fulfilment and evidential value; avoid emotionally loaded success/failure symbolism and invented composite scores.
5. Purposeful simplicity: use containers, decoration, icons and motion only where they improve comprehension or interaction.
6. Accessibility by default: semantic HTML, keyboard access, responsive reflow and WCAG 2.2 AA as a target.
7. Traceability: stable links, citations, source roles, provenance and research revisions.
8. Scalability: plan for the complete collection, not the current research progress.

## Parallel development protocol

- Research track owns canonical claim records, sources, research figures and methodology. UI track owns presentation, interaction, UI-specific tests and documentation.
- Start each UI PR from verified latest remote main. Inspect open PRs and reconcile any overlapping files. Do not edit or merge a research PR as part of UI work.
- Avoid long-lived divergent branches. Use narrowly scoped `ui/*` branches, with the expected head checked before any merge.
- Keep Astro, Vue, Vite and Deno unless a concrete, documented need justifies a change.
- Preserve canonical data, schema, stable claim IDs, URLs and fragment links, source relationships, draft status, figure contracts and nine evaluation criteria. Derive displays and counts from data. No invented recent dates, verdicts or findings.
- Renderer changes must remain compatible with existing research figures. Any coordinated schema change requires explicit agreement outside an ordinary UI PR.
- Open a PR with scope, affected pages, acceptance tests, limitations and screenshots for material visual changes. Verify required checks for current head and satisfy reviews/protections. UI changes require separate user review; the research automation must not auto-merge them.
- No changes to branch protection, research automation or methodology under this documentation initiative.
- After merge, re-fetch main before starting next UI issue. Stop on failed CI or conflicts rather than overwrite concurrent work.
