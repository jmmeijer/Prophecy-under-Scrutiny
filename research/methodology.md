## Operational research workflow

The public evaluation standard is the canonical framework in `data/evaluation-standard.json`. This workflow describes how research is performed. Apply the same standards irrespective of outcome.

1. Preserve the source claim, derivative claim and original references separately.
2. Read the cited passage in context using NRSVUE links to BibleGateway; investigate original languages, genre, dating and audience where material.
3. Separate explicit prediction from interpretation, and consider credible alternative readings.
4. Define specific and complete fulfilment conditions, including falsifiability and historical baselines.
5. Seek independent evidence and establish whether the interpretation predates the alleged fulfilment.
6. Assess possible ordinary explanations, literary dependence, hindsight, self-fulfilment and overlapping predictions.
7. Record counterarguments, uncertainty and sources. Do not count unfulfilled predictions as verified evidence, or infer the truth of an entire collection from a single match.
8. Keep textual support, fulfilment and evidential value independent; unreviewed claims have no verdict.
9. Before marking a claim reviewed, record the evaluation standard version and a reasoned result for every criterion in `assessment.standard_review`. Drafts can retain incomplete or absent criterion reviews; do not infer a verdict from absence. Record sources, uncertainty and non-applicability explicitly.

Use short attributed quotations where necessary; do not republish substantial copyrighted translation text. Distinguish research status from outcome. Revise transparently using Git history.

## Methodological issue registry

Issue tags are maintained in `data/methodological-issues.json`. Register new tags with an accurate definition, category and existing SVG icon before using them in claim records. Category colors indicate issue families, not severity, and issue counts do not represent a combined evidence score. Lucide SVG symbols are vendored at the pinned version documented in `public/assets/issue-icons.LICENSE.txt`. Run `deno task validate` to check registration, icons and palette contrast.
