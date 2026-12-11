# UI/UX implementation roadmap

The first PR establishes documentation only. GitHub Issues track implementation. Use independently reviewable changes and record verification in each PR.

| Milestone | Outcome | Acceptance focus |
| --- | --- | --- |
| 1. Baseline audit | Reproducible visual and accessibility baseline | Screenshots, actual viewport/theme/commit and findings; existing CI understood |
| 2. Design system | Centralized tokens and shared component rules | Both themes, contrast, readable type, no research changes |
| 3. Shared layout | Navigation, landmarks, responsive page widths | Keyboard, small viewport, preserved URLs/anchors and theme |
| 4. Claim details | Editorial reading flow and contents navigation | Analyzed/unreviewed pages, counterarguments, criteria anchors, source links, figure regression |
| 5. Claim Explorer 2.0 | Facets, persistent URL, pagination, reference search | Counts, deep links, back/forward, mobile, empty states, accessible results |
| 6. Homepage | Discovery-first research portal | Real data, search links, preserved method/attribution, smaller hero |
| 7. Research/statistics | Synthesis-oriented research index | No duplicated inventory, honest coverage/progress and no misleading evidence counts |
| 8. Sources and citations | Searchable bibliography, reverse links, print/citation | Metadata accuracy, access limitations, stable source/claim links |
| 9. Advanced exploration | Passage explorer, comparison, relationship graphs, full-text search | Real relationships, accessible alternatives, no unsupported independence assumptions |
| 10. Usability evaluation | Manual testing, performance and iteration | Evidence of task results, accessibility and performance findings |

Dependencies: baseline before material CSS/layout changes; shared tokens before page redesign; URL state and normalized search before homepage search integration. Accessibility and regression checks run throughout, not only in milestone 10.

First follow-up: capture the visual baseline and establish test evidence. Then implement the design system in a separate PR. No milestone is completed simply by writing documentation.
