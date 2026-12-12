# Messianic interim synthesis — UI/UX handoff

Research-owned content: `data/research/messianic-interim-096.json`. This is a versioned draft snapshot (MP-001–096, 12 December 2026), not a schema change or a new claim assessment. The UI/UX track owns the rendering, layout, navigation and tests. Implement in roadmap milestone 7 (Research/statistics), within the existing Research destination. Use the existing design tokens, theme controls, stable route conventions and editorial layouts. Do not edit the canonical assessments to make charts fit.

## Required presentation, in reading order

1. **Executive summary and coverage.** Show 96 / 356 assessed, 260 unreviewed and 27.0% (one decimal), with progress bar. Four separate count cards: interpretive extension 96/96, demonstrated fulfilment 0/96, evidential value established 0/96, temporal priority satisfied 95/96. Use the recorded verdict fields; do not infer a verdict by summing criteria. Explicitly label the assessment status as draft and show the snapshot date, evaluation version and linked basis commit. Live dataset progress, if shown, must have a distinct label and denominator.
2. **Methodological issues.** Descending horizontal bars, count and percentage of 96; show top ten by default with access to the complete set. Resolve human-readable issue names from the existing registry. Bar scale fixed at 0–100%; multi-label counts are nonexclusive. Link each row to a supported filtered claim view or a list of the snapshot claim IDs in the data. A filtered live view must be identified as live; do not imply it is a historical list.
3. **Nine criteria.** Horizontal 100% stacked bars in canonical stage order (P1–P4, F1–F2, E1–E3). Each row has satisfied / uncertain / not satisfied, always in that order. Use accessible semantic colors with dark/light equivalents, visible legend, counts and text alternatives, no inference from color alone. Zero-width segments must not create visible false marks. Counts for small segments must still be readable outside the bar or in the adjacent table. The chart is a distribution of recorded statuses, not a funnel or composite score; do not treat uncertain as failed. Use the included criterion-to-claim mappings for drilldown or details.
4. **Coverage context.** Horizontal bar chart or compact table of books, using the supplied first-cited-book rule. Make the sequential/nonrandom nature of the subset conspicuous. Do not extrapolate to all 356 or all biblical prophecy.
5. **Case studies and evidence overlap.** Render supported/missing as distinct text fields with links to claim details and cited source entries. Render the two overlap examples as a simple grouping diagram (shared passage/claim → labelled groups → claim IDs), with an equivalent accessible nested list. Edges/groupings mean shared literary source or alleged outcome only, not causal dependence or measured statistical independence. No deduplicated count or probability calculation.
6. **Counterarguments, limitations and conclusion.** Preserve all text, including the proposed-not-performed internal audit and the distinction between not demonstrated and disproved. The report must not imply peer review or independent re-verification of underlying evidence.

## Data contract and reproducibility

Read the JSON directly; the aggregate numbers are intentionally frozen at the linked basis commit, generated from the canonical data at that revision. Do not hardcode the chart values in the component. Any future milestone should have a distinct snapshot ID/file and date; a live dashboard may recompute counts separately from current canonical records. Snapshot issue/status claim IDs are explicit and should be used for historical drilldown. No new visualization schema, dependencies, or renderer changes are proposed by research; the existing claim-specific visualization schema is not intended for collection-level aggregates. The JSON is a research content contract for UI implementation, not a claim figure companion.

## Acceptance checks

- At 320px and common mobile/desktop widths, both themes: no horizontal page overflow, legible labels, no clipped counts, clear heading hierarchy; chart tables remain available to keyboard and screen-reader users without hover.
- Each chart has a title, denominator, interpretation and accessible table/list equivalent; no color-only distinctions. Respect reduced motion; charts should work without requiring animation or interaction.
- Verify totals: 96/356; all three verdict distributions sum to 96; every criterion row sums to 96; F1 = 2/38/56; F2 = 1/19/76; E2 = 0/48/48; E3 = 0/0/96 (satisfied/uncertain/not satisfied). Top issues = 94, 81, 72. All linked IDs resolve.
- Check keyboard focus, touch targets, theme contrast, deep links, and browser back/forward. Use existing build, browser and UI audit workflows; add page-specific assertions in the UI PR if needed. No canonical claim edits in that PR.
- Preserve the existing Last Days synthesis and its route, and existing navigation/anchors. Record actual CI results before merging.

## Cross-track workflow

Start the UI branch from main after the research content PR merges. The research track can continue independently on the next claims. A new research batch must not rewrite this historical snapshot; only a separate documented correction or next milestone may change the synthesis. Keep UI PRs scoped to presentation. No need to transfer chat screenshots: this document is the implementation specification.
