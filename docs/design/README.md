# UI/UX development track

This directory defines the interface development programme for Prophecy Under Scrutiny. The site is an interactive research publication: readers should be able to find a claim, understand the assessment, inspect the evidence, and challenge the reasoning.

- [Baseline audit](ux-audit.md)
- [Design principles and workflow](design-principles.md)
- [Design system implementation guide](design-system.md)
- [Information architecture](information-architecture.md)
- [Accessibility and verification](accessibility.md)
- [Implementation roadmap](roadmap.md)

The existing [editorial identity](../design-system.md) and [visualization contract](../visualizations.md) remain authoritative for the current site. The proposed refinements here are targets, not claims about completed implementation.

Use short-lived `ui/*` branches from current remote main and independently reviewed PRs. Research automation owns research assessments and research figure data; UI PRs are not authorized for automatic merge by that pipeline. No research data or evaluation changes are part of this programme. Coordinate shared renderer/schema changes explicitly. See the workflow in [design principles](design-principles.md).
