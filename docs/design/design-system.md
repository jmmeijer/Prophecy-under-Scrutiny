# Design system implementation guide

This guide extends, rather than replaces, the [existing editorial identity](../design-system.md). Current tokens in `src/styles/global.css` are the baseline. These refinements are proposed implementation targets.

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
| Spacing | Candidate scale 4, 8, 12, 16, 24, 32, 48, 64px expressed in rem where appropriate; align with existing CSS rather than blindly rewriting |
| Layout | Fluid gutters, distinct reading/data widths; use existing 74rem maximum as starting point, not universal article width |
| Shapes | Restrained borders, modest radii, no nested cards without semantic purpose |

Centralize reusable semantic tokens in CSS. Prefer existing component contracts and meaningful HTML. Distinguish text links from actions. Use visible focus styles, meaningful labels, consistent control sizing and reduced-motion behavior.

## Components and states

Document header/navigation, breadcrumbs, buttons/links, search, filters, tables, article headings, contents navigation, notices, citations, figure captions and source attribution. For interactive controls specify default, hover, focus, disabled (where relevant), empty/loading/error and mobile states. Use text labels in addition to color.

Maintain separate research-status and assessment dimensions as defined in the canonical data. No composite evidence score; no implied judgment for unreviewed claims. Preserve the existing issue icon semantics and accessibility labels. The figure contract in [visualizations.md](../visualizations.md) governs source-linked figures; every figure retains a textual alternative or fallback and can be understood without color alone.

## Change acceptance

Review representative screens in both themes and across target widths. Record the before/after state and contrast results. Avoid adding font or component dependencies without evidence of benefit. Respect existing image attribution and avoid unnecessary third-party requests.
