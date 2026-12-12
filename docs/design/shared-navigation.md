# Shared navigation — milestone 3, first increment

## Milestone 2 verification

PR #84 merged at afe95777e5c30b41c73385bd57bcb20bf93236ba. [Audit 48905407800](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/48905407800) succeeded: 100/100 primary captures, no reported document overflow, sampled text contrast warnings or page errors. Both audit ZIPs were retrieved and all 180 corresponding PNGs compared programmatically; 68 identical, with remaining differences including the intentional article font-size changes and scroll-position differences. Representative comparison of 320 dark home, 390 light findings, 1280 dark chart, 768 light explorer and 1440 light home showed consistent editorial appearance. Not an exhaustive visual or manual accessibility signoff. Narrow diagram readability and manual checks remain outstanding (#73, #72).

## Shared layout changes

Addresses UX-01 from the [baseline findings](baseline-findings-2026-12-12.md), tracked in #74. Keep all four primary destinations visible rather than hiding them in a hamburger menu or a horizontally scrolling strip. Desktop uses a single row; narrower viewports use brand and theme control above four destinations, switching to two columns at 24rem and below. Brand may wrap instead of forcing the theme control onto its own row. The initial implementation placed the theme control before navigation at every width; the follow-up below corrects desktop utility placement. Header links and theme toggle target a 2.75rem height. Footer links are a labelled navigation landmark, with flexible columns and larger touch areas.

Current page is marked aria-current=page only for an exact destination; descendants retain visual section highlighting via data-active. Existing URLs, skip link, theme persistence, main widths and research article content remain unchanged; main is explicitly focusable via the skip link.

## Verification

The separate UI audit triggers on shared layout and brand changes. It now checks full navigation link bounds (not merely document overflow), target heights, active/current state and keyboard order across all 100 existing captures. It also exercises skip-link focus, navigation and theme persistence at 320/1280px, and follows navigation without JS. Inspect the resulting screenshots, particularly 320/390px and desktop. No claim of complete accessibility: manual keyboard/touch, screen reader, enlarged text, zoom and focus review still outstanding. Page widths and broader shared layout refinements can follow separately if visual evidence warrants. No changes to canonical data, methodology, research rendering or existing required CI.

## Utility placement follow-up

PR #86 merged at dccfc3831a96b41a7384754d0bb9b0aba3bc3c99. Its final-head [audit 48959788061](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/48959788061) passed 100/100 primary captures, no reported document overflow, sampled contrast warnings or page errors, and both navigation interaction/no-JS checks at 320/1280px.

Following review of [NN/g utility navigation](https://www.nngroup.com/articles/utility-navigation/), [NN/g hamburger menu research](https://www.nngroup.com/articles/hamburger-menus/), [USWDS header](https://designsystem.digital.gov/components/header/) and [WCAG focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html), keep four visible primary links and distinguish the theme utility. Desktop: brand, primary links, theme at right. Mobile: brand and right-aligned theme above primary navigation, retaining two-column fallback at narrow widths. Grid areas determine the layout and a single button is relocated on the matching 53.125em breakpoint so sequential focus follows the visible header. Preserve focus during relocation. No positive tabindex, duplicate buttons or hidden primary destinations. Without JS the inert theme button is hidden, system colors and all navigation remain available. No change to theme preference options or storage.

Audit assertions check visual positions, breakpoint-specific Tab order, target bounds, current-page semantics and theme persistence. Additional tests cover live resize across the breakpoint while focused, keyboard theme activation and 200% CSS root font enlargement at 320/390/1280px. Enlarged-text captures are supplementary; not equivalent to manual browser zoom, screen reader or real touch verification. Review screenshots before visual acceptance.

## Scroll-aware header follow-up

PR #87 merged at 7e69c67e0f0d377995f3b65cdbced0e35313d468. Its [audit 48964729152](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/48964729152) passed 100/100 primary captures, all responsive navigation, no-JS, resize/focus and targeted enlarged-text checks, with zero reported document overflow, sampled contrast warnings or page errors.

The shared header now follows the partially persistent pattern described by [NN/g: Sticky Headers](https://www.nngroup.com/articles/sticky-headers/). It remains visible at the top, hides after 24 CSS px of downward travel beyond its original height, and returns after 12 CSS px of upward travel. These thresholds are initial tuning choices, not usability-study results. CSS sticky positioning keeps the header in normal flow; no scroll interception, layout placeholder or duplicated navigation. The same desktop/mobile navigation structure remains intact.

Keyboard focus reveals the header without animation; focused navigation remains visible. Measured scroll padding provides space for fragment targets and keyboard scrolling (see [W3C C43](https://www.w3.org/WAI/WCAG22/Techniques/css/C43)); focus overlap is additionally guarded. Reduced-motion mode disables the transition. When JS is unavailable, the viewport is shorter than 400px, or the header would occupy more than 35% of usable viewport height, the header remains static. Resize and visual viewport changes re-evaluate these limits. These conservative thresholds preserve reading space, especially at enlarged text and in landscape.

The existing audit adds 320/390/1280px scroll-direction, threshold, focus reveal, keyboard theme activation, deep-link and short-viewport checks, plus screenshots of hidden/revealed states. Existing figure tests explicitly focus the theme utility before activating it when deep in a page. Manual device/touch and assistive-technology testing still required. Claim-detail redesign (#75) follows in a separate PR; no research or methodology changes.
