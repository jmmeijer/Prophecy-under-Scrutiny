# Milestone 10 — usability and performance baseline (2026-12-13)

Scope: UI/UX workstream, issue #81. No research or assessment edits.

## Verified baseline

PR #106 merged. Reviewed its exact-head CI evidence (head 4feaa97c2c6ef2437a8a0453b5411e16a14f6687, audited merge revision 66adfdfa919d765354b7089536fe02faff0483e9, Chromium 158.0.8127.88), not a claim that subsequent data changes were audited. Main when preparing this increment: c335cdef99ddc418e38d7e2f153660aad35840b8. Build job [151054924373](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/49106093259/job/151054924373); audit job [151054924156](https://github.com/jmmeijer/Prophecy-under-Scrutiny/actions/runs/49106093264/job/151054924156), artifact 16672579306 (available until 2027-01-12; keep durable results here, not screenshots in Git). All exact-head build, audit and CodeQL checks succeeded.

- 150/150 primary captures (15 route states, five viewport sizes, two themes). Every capture had one h1 and one main. No reported document overflow or page errors.
- 60,150 sampled text instances; 90 skipped because the automated inspection did not establish a flat background pair. Zero sampled contrast warnings. Not a complete graphical/UI contrast test.
- All 1,200 first-eight Tab stops had an in-viewport bounding box and a solid 2px outline. Header focus/resize, reduced motion and enlarged header text tests passed. This does not certify full keyboard sequences or unobscured focus on every control.
- Build regression logs verified 503 claim records, 217 figures, research search, filters, source backlinks, citations, synthesis drilldowns, passage roles, comparison and relationship navigation on 1280 and 390 widths. The full-text research index was 1,204,686 uncompressed bytes at that revision.
- Retrieved the actual 39,903,858-byte ZIP artifact. Reviewed dark-theme first-viewport montages for all 15 routes at 390 and 1280 widths. This is representative visual review, not pixel-level inspection of all 150 captures or physical device testing.

## Observations and prioritized follow-up

| ID | Priority | Evidence and observed friction | Proposed follow-up |
| --- | --- | --- | --- |
| M10-01 | High | 390-dark-assessment.png, 390-dark-figures.png, 390-dark-unreviewed.png: two exploration links, print and citation controls precede contents and overview; important findings have moved further down. | Consolidate optional claim tools, retain semantic links, prioritize findings and reading. Recheck print behavior and mobile focus order. |
| M10-02 | Medium | 390-dark-passages.png, 390-dark-comparison.png, 390-dark-relationships.png, 390-dark-sources.png: long introductory notices and navigation precede the core input/results. | Short essential qualification adjacent to task, longer explanation in accessible disclosure; retain all methodological limitations. |
| M10-03 | Medium | 390-dark-home.png and other 390 captures: Methodology wraps mid-word. Existing geometric assertions passed. | Adjust compact navigation breakpoint/layout; keep all destinations and DOM/focus order. Test 320/390, 200% zoom and enlarged text. |
| M10-04 | Measure first | Source/passages directory renders full static list and hides most entries after hydration. The research index file is ~1.2 MB raw when explicitly requested. | Collect real build output bytes, cold readiness and resource/DOM sizes; decide whether to optimize based on evidence, preserving no-JS discovery. |
| M10-05 | Medium | Messianic print PDF page 16 contains only the Complete source registry link (27 extracted characters). Some figure/report sections split across pages; claim headings can be separated from their criterion reasons. | Suppress redundant paper-only navigation or improve break rules; verify actual regenerated PDFs and retention of sources/criteria. |
| M10-06 | Investigate | In all four PDFs, the first extracted text is the article's initial section rather than the visually first document title. Visual montages show titles on page 1. | Check tagged PDF reading order separately; content stream extraction order is not proof of assistive-technology order. Do not claim a screen-reader defect without testing. |

All findings above are from the captured PR #106 revision. Priorities are provisional expert review, not participant outcomes.

## Print spot review

Rendered all 52 pages to thumbnail montages; extracted selectable text. MP-001: 9 pages; LD-003: 14; Last Days: 13; Messianic: 16. No wholly empty page by text extraction. Visible first-page attribution and content, light paper backgrounds, static LD-003 figures, report bars and tables observed. The final Messianic page is almost empty (M10-05). This is not exhaustive proof of text completeness, accessibility, link correctness, or page-level clipping. Test native print cancellation and two engines on real devices when available.

## Performance measurement (introduced here, results pending CI)

Run after building: `deno run -A scripts/audit-performance.mjs`. CI stores `performance.json` in the same artifact as the visual audit. 11 routes × 2 profiles × 3 cold-context samples = 66 samples; report raw observations and medians. Desktop local and synthetic constrained mobile (390px, 150ms latency, 4 Mbit/s down, 1 Mbit/s up, 4× CPU slowdown). Fresh contexts, local uncompressed static server, disabled cache, no external traffic. Explicit route readiness selectors, 750ms post-ready observation; capture static HTML and research-index bytes, navigation/resource timings, transfer/decoded bytes by type, DOM size, FCP, observed LCP candidate, layout shift session-window value and observed long-task time. No INP or field Core Web Vitals claim. Lab observations depend on runner and emulation; compare on the same setup, not against field thresholds as if equivalent. Measurements are diagnostic, no arbitrary latency pass threshold. Fail on execution errors/incomplete samples, retain partial JSON when possible. A later evaluation will record measured values and decide targets.

## Human evaluation — not yet performed

See [reader-task-protocol.md](reader-task-protocol.md). Recruit a small voluntary sample with varied familiarity with biblical research and digital tools. No invented user success rates, physical device results, actual screen-reader testing, or WCAG compliance claims. Automated tests are functional proxies only. Use task observations and manual assistive-tech checks to refine priorities before calling milestone 10 complete.
