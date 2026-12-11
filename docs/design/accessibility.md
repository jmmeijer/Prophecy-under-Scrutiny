# Accessibility and verification

Target [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) and document residual issues; do not claim compliance based only on automated checks.

## Manual checks
- Keyboard-only navigation: skip link, landmarks, menu, theme, search, filters, paging, details and figure controls. Visible, unobscured focus; no traps; logical order.
- Semantic heading hierarchy, meaningful labels, accessible names, table headers, status text and live result count without excessive announcements.
- Text contrast at least 4.5:1 for normal text and 3:1 for large text; meaningful UI/graphical contrast 3:1 where applicable. Verify actual foreground/background pairs in both themes.
- Reflow at 320 CSS px and 200% zoom; intentional scrollable figures/tables with accessible alternatives, not document overflow. Test enlarged text and reduced motion.
- Pointer targets: WCAG 2.2 AA 24 by 24 CSS px minimum or applicable exceptions; aim for comfortable larger touch controls.
- Screen reader spot checks for navigation, search results, claim findings, disclosures, charts and source links.

## Existing CI baseline

`.github/workflows/pages.yml` runs Deno dependency installation, `deno task validate`, `deno task build`, `deno task validate:build` and `deno task test:browser`. Browser tests currently use Playwright Chromium, exercise 1280×800 and 390×844 light viewports, theme switching, methodology/issue links, filtering and figures. Extend these tests intentionally; existing tests that count every table row must be updated to validate pagination without weakening coverage. Required main ruleset check is build, with review-thread resolution and CodeQL protection also configured at baseline. Never bypass these protections.

## Proposed matrix

Desktop 1440×900, laptop 1280×800, tablet 768×1024, mobile 390×844, narrow 320px; light/dark and keyboard checks. Use representative pages including an unreviewed claim and figure-rich assessment. Record actual browser version and viewport. Add axe-core only after reviewing dependency and test integration; automated checks supplement manual review.

For substantive visual PRs, capture screenshots and inspect both themes. If visual execution is unavailable, state that explicitly and defer visual acceptance. Use stable fixtures or controlled screenshot regions rather than snapshotting volatile live research text and totals. No false claim of test execution.

## Task-based usability

Ask readers with different backgrounds to find a specific verse, identify the claim's status, locate an opposing interpretation, verify a source, share a filtered URL and navigate to a particular criterion. Record completion, errors and friction; report limitations of a small sample. Do not collect unnecessary personal data.
