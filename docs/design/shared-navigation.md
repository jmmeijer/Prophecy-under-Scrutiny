# Shared navigation — milestone 3, first increment

## Milestone 2 verification

PR #84 merged at afe95777e5c30b41c73385bd57bcb20bf93236ba. [Audit 48905407800](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/48905407800) succeeded: 100/100 primary captures, no reported document overflow, sampled text contrast warnings or page errors. Both audit ZIPs were retrieved and all 180 corresponding PNGs compared programmatically; 68 identical, with remaining differences including the intentional article font-size changes and scroll-position differences. Representative comparison of 320 dark home, 390 light findings, 1280 dark chart, 768 light explorer and 1440 light home showed consistent editorial appearance. Not an exhaustive visual or manual accessibility signoff. Narrow diagram readability and manual checks remain outstanding (#73, #72).

## Shared layout changes

Addresses UX-01 from the [baseline findings](baseline-findings-2026-12-12.md), tracked in #74. Keep all four primary destinations visible rather than hiding them in a hamburger menu or a horizontally scrolling strip. Desktop uses a single row; narrower viewports use brand and theme control above four destinations, switching to two columns at 24rem and below. Brand may wrap instead of forcing the theme control onto its own row. DOM and visual reading order match (brand, theme, navigation); desktop theme placement intentionally changes. Header links and theme toggle target a 2.75rem height. Footer links are a labelled navigation landmark, with flexible columns and larger touch areas.

Current page is marked aria-current=page only for an exact destination; descendants retain visual section highlighting via data-active. Existing URLs, skip link, theme persistence, main widths and research article content remain unchanged; main is explicitly focusable via the skip link.

## Verification

The separate UI audit triggers on shared layout and brand changes. It now checks full navigation link bounds (not merely document overflow), target heights, active/current state and keyboard order across all 100 existing captures. It also exercises skip-link focus, navigation and theme persistence at 320/1280px, and follows navigation without JS. Inspect the resulting screenshots, particularly 320/390px and desktop. No claim of complete accessibility: manual keyboard/touch, screen reader, enlarged text, zoom and focus review still outstanding. Page widths and broader shared layout refinements can follow separately if visual evidence warrants. No changes to canonical data, methodology, research rendering or existing required CI.
