# Design system implementation guide

This guide extends, rather than replaces, the [existing editorial identity](../design-system.md). The shared token implementation lives in `src/styles/tokens.css`, imported first by `global.css`. Theme and palette values remain compatible with existing components. The remaining page-level refinements are implementation targets.

## Foundations

| Role | Direction |
| --- | --- |
| Brand ink | #0B1F33 |
| Ivory | #F5F3EC |
| Brass | #B89A62; editorial accent, not default body text |
| Slate | #2D5B7B |
| Graphite | #30343B |
| Theme | Existing semantic background, surface, text, muted, line, link, focus and status tokens; verify light/dark contrast |
| Typography | Retain Georgia/Times and system sans initially; evaluate self-hosted Source Serif 4 / Source Sans 3 only with licensing, performance and visual comparison |
| Body reading | Target 17–19px and comfortable line height; roughly 65–75 characters per line for prose, not tables or figures |
| Spacing | Shared scale 4, 8, 12, 16, 24, 32, 48, 64px at a 16px root, expressed in rem; component-specific values remain local |
| Layout | Fluid gutters, distinct reading/data widths; use existing 74rem maximum as starting point, not universal article width |
| Shapes | Restrained borders, modest radii, no nested cards without semantic purpose |

Centralize reusable semantic tokens in CSS. Prefer existing component contracts and meaningful HTML. Distinguish text links from actions. Use visible focus styles, meaningful labels, consistent control sizing and reduced-motion behavior.

## Components and states

Document header/navigation, breadcrumbs, buttons/links, search, filters, tables, article headings, contents navigation, notices, citations, figure captions and source attribution. For interactive controls specify default, hover, focus, disabled (where relevant), empty/loading/error and mobile states. Use text labels in addition to color.

Maintain separate research-status and assessment dimensions as defined in the canonical data. No composite evidence score; no implied judgment for unreviewed claims. Preserve the existing issue icon semantics and accessibility labels. The figure contract in [visualizations.md](../visualizations.md) governs source-linked figures; every figure retains a textual alternative or fallback and can be understood without color alone.

## Change acceptance

Review representative screens in both themes and across target widths. Record the before/after state and contrast results. Avoid adding font or component dependencies without evidence of benefit. Respect existing image attribution and avoid unnecessary third-party requests.

## Shared token implementation (milestone 2, first increment)

- `--ink`, `--ivory`, `--brass`, `--slate`, `--graphite` retain the approved identity. Existing light/dark semantic tokens and research-status pairs are unchanged. `--on-ink-*` and `--primary-action*` name existing fixed masthead/action colors; figure accent tokens retain existing figure semantics.
- `--font-size-body` (1rem), `--font-size-article` (1.0625rem), caption/meta/small roles and line-height tokens define shared reading defaults. Article text uses 17px at a 16px root in both mobile and desktop layouts; the previous smaller mobile override is removed. No external fonts.
- `--space-*` represents common spacing values; use these for new shared spacing. Existing component-specific values are retained where tokenizing them would imply a false equivalence.
- `--width-prose` retains 49rem, with `--max` for the overall 74rem layout. Article grid, navigation and filter layout redesigns are separate issues.
- `--radius-small`, `--radius-control`, `--border-default`, `--control-*-height` and focus width/offset roles consolidate existing common values. No blanket change to target sizes or focus semantics in this increment. The search focus remains on its wrapper; manual verification is outstanding.
- Issue category colors remain registry-driven. Research figure data, renderer contracts and assessment classifications are untouched. Narrow diagram readability is tracked separately; no attempt to solve it by changing the token scale.
- The independent UI audit runs on stylesheet PRs as well as manual dispatch and audit tooling changes. Existing required build and browser checks are unchanged.

Verification: compare the audit artifact with the baseline run 48904264525. Inspect both themes, all widths, article reading size and existing figure/status rendering. Audit sampling is not a substitute for manual contrast, zoom or screen-reader tests. Do not mark issue #73 complete until the visual comparison is reviewed.
