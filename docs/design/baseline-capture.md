# Reproducible UI baseline capture

Issue #72, milestone 1. This is a measurement tool, not a visual redesign or a claim of accessibility compliance.

The independent **UI baseline audit** Actions workflow builds the unchanged frontend and runs `scripts/audit-ui.mjs` in Chromium. It runs on PRs touching the audit script/workflow and can be dispatched manually once on main. Existing required build, research validation and CodeQL workflows are unchanged.

Run locally from a clean checkout with Deno and Chrome available:

```sh
deno ci
deno task build
AUDIT_REVISION="$(git rev-parse HEAD)" PUS_BROWSER_CHANNEL=chrome deno run -A scripts/audit-ui.mjs
```

The audit captures ten routes/states across 1440, 1280, 768, 390 and 320 CSS-pixel widths, in fresh light/dark browser contexts. Includes selected findings, interactive chart/argument and first-focus screenshots. The unreviewed example is selected from current canonical data and recorded. All captures are viewport screenshots; long pages are not exhaustively captured. Output: `artifacts/ui-audit/report.json` and PNGs, published in a run-specific artifact with 30-day retention. Record or download the baseline before expiration. No screenshots are committed.

The report records checked-out revision (PR merge ref in Actions), PR head, browser version, viewport, document overflow, heading/main counts, first eight Tab stops and limited flat-background contrast samples. These measurements flag candidates for manual inspection; contrast sampling cannot assess all foreground/background combinations, images, overlays, focus visibility or accessibility generally. Initial keyboard stops do not prove complete keyboard access. External requests are blocked for reproducibility. Capture failures, page errors and missing captures fail the independent audit job; discovered usability issues are reported rather than silently fixed or used to fail existing research CI.

## Review checklist before closing #72

- Verify the artifact and report correspond to the intended revision, include all 100 primary captures and report execution errors.
- Inspect representative screenshots in both themes and every width. Review top-level hierarchy, spacing, mobile navigation, filters, findings, figures and long-page content. Record concrete observations with artifact filenames.
- Inspect flagged overflow and contrast samples; confirm with manual checks (including backgrounds not covered by the sampler).
- Manually navigate keyboard controls and review focus, zoom/reflow, labels, disclosures and screen reader behavior; record which tests were and were not performed.
- Add a dated baseline findings document and link issues for confirmed problems. Do not mark milestone complete solely because capture CI succeeds.

No frontend, research data, methodology or required validation workflow changes are included here.
