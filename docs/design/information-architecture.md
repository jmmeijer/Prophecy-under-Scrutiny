# Information architecture

## Navigation responsibilities

| Destination | User task |
| --- | --- |
| Home | Understand the project and begin discovery |
| Claims | Find and filter individual claim records |
| Research | Read collection reports and thematic investigations |
| Methodology | Understand the canonical framework and issue glossary |
| Sources | Locate and verify sources and associated assessments |

Keep existing destinations and stable anchors. The home page should place search and collection discovery earlier while retaining evaluation-standard access, transparent progress (derived from the canonical data), research status and licensed image attribution. A recent-research view requires reliable revision metadata; otherwise label a selection honestly as featured.

## Claim explorer

Provide query, collection, book, status, interpretation/evidence and methodological issue filters only when supported by data. Preserve existing group/category/issue query parameters and shared links; add documented URL state for other controls and restore state with browser navigation. Show total matched results, active filters, clear/reset, meaningful empty state, 25/50 pagination and context-sensitive counts with a documented counting rule. Normalize reference aliases without silently broadening meaning. Keep accessible table or list semantics and responsive mobile controls. Ensure unreviewed records remain discoverable.

## Individual assessments

Proposed reading order: claim identity and original source; prophecy and alleged fulfilment references; key findings; separate evidence dimensions; detailed analysis with figures; counterarguments and limitations; nine criteria; conclusion; sources and open questions; related claims and context. Keep existing content available for both analyzed and unreviewed claims. Use curated summaries when present and clearly labelled fallbacks otherwise. Use a sticky contents navigation on wider screens and an accessible compact version on mobile. Fragment links to hidden details must reveal the requested target. Do not duplicate issue lists, and do not remove substantive evidence in pursuit of brevity.

## Research and source discovery

Research becomes a curated entry to genuine published syntheses and thematic investigations, not an inventory duplicate. Do not publish placeholder reports as completed research. Sources should offer search, available author/type/access metadata and reverse links from actual references. Preserve original source lists, translation information, evaluation foundations and licensing.

Future enhancements: scripture passage explorer, side-by-side claim comparison, source/evidence relationships, collection statistics, full-text search, citation and print/export, revision history. Distinguish claim counts from independent evidence units and document graph relationships and their limitations. Do not infer independence or causation from a visual connection.

## Claim detail implementation — milestone 4, first increment

The shared sticky header shipped in PR #88; [final audit 48978620750](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/48978620750) passed all 100 primary captures and direction/focus/short-viewport checks. This increment preserves the established claim/source → scripture → key findings → assessment reading order and all existing section fragments, findings, research-status distinctions, counterarguments, sources, open questions and figure renderers.

- Replace the wrapped section-link strip with a single native On this page disclosure. Mobile and narrower/shorter desktop layouts start collapsed. At 70em width and 32em height or greater, use a sticky contents rail on the left, article in the middle and existing supporting references on the right, with a two-column variant when there are no supporting references. The extra column is intentionally limited to spacious screens so the article is not squeezed on tablets. At intermediate widths retain the existing article/context columns; mobile supporting references continue after the article in the DOM. Reserve the measured shared header height even while hidden to avoid competing sticky layers. No duplicate navigation or positive tabindex; native disclosure and anchors remain usable without scripting.
- Display prophecy and alleged fulfilment references side by side only when there is enough room in the article. Preserve roles, caveats, citation notes and external references; single-panel claims occupy the full row. Compact spacing on mobile rather than truncating findings or changing their order.
- Remove the redundant sidebar issue preview; the complete identified-issues section and its contents link remain. Add links to conclusion and related claims only when those sections exist. Give each criterion a stable local fragment and permalink, retaining the existing link to the public standard and all source/reason text. Reveal the criterion disclosure on fragment navigation; no change to criteria or assessments.
- Build validation checks all claim contents fragments and criterion permalinks. Browser tests exercise native disclosure, sticky rail, actual section links, criterion deep links, pending states, original summaries and figure regressions. Independent audit now triggers on claim-page changes and captures expanded contents at representative widths. The breakpoints and rail widths are initial design choices; inspect actual screenshots before accepting. No automated active-section highlighting or narrow diagram redesign in this increment; manual device/accessibility review remains outstanding.

## Claim Explorer 2.0 — first increment

PR #89 merged at f141f30b441ef192c3dc0ee766b65e437b0b5211. Its [audit 48989780645](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/48989780645) passed all 100 configurations with no reported browser errors, overflow or sampled contrast warnings. Representative screenshots of desktop contents, mobile disclosure, tablet and findings in both themes were reviewed. Remaining shared-header word wrapping at 390px (Methodology), active-section highlighting and manual accessibility checks are separate refinements.

Explorer state is restored from and synchronized to query parameters: q, group, status, sort, category, issue, page and size. Existing group/category/issue links remain compatible. Defaults are omitted, invalid selections normalized, conflicting category/issue links reconciled in favor of the specific issue, and out-of-range pages clamped. Unrelated URL parameters and fragments are preserved. Discrete changes create history entries; a search editing session pushes once then replaces subsequent keystrokes, ending on blur/Enter. Back/forward restores the URL's complete state. Search/filter/sort/page-size changes reset to page one. Clear filters restores defaults.

Render 25 results by default, optionally 50. Report total matching count separately from visible page range; previous/next controls are keyboard accessible and move focus to the result summary. Preserve source order and existing sort options. A static no-JS inventory retains links to every claim. No new dependencies or canonical data changes.

Normalize case, whitespace and common Unicode dashes; recognize explicit Bible-book aliases for reference-shaped queries, including Ps/Psalms and Gal/Galatians. Match cited reference prefixes at numeric boundaries, not inferred membership inside a cited range; unrecognized queries use normalized substring search of the existing searchable fields. Original references remain unchanged. Contextual facet counts, book/assessment facets, active filter chips, mobile disclosure and search-index expansion beyond existing fields follow separately. The current collection counts still reflect the full inventory, not other filters. Browser tests compare total counts AND exact visible row membership, restore pagination on reload/back/forward, check filter URL state, alias search, empty results and full no-JS inventory. Visual and manual review pending.
