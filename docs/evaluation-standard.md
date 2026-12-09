# Evaluation standard

The public standard is stored in `data/evaluation-standard.json` and rendered at `/methodology/`. It defines predictive prophecy without presupposing divine origin, then separates textual support, fulfilment and evidential value. The nine stable criterion IDs are P1–P4, F1–F2 and E1–E3.

## Criterion reviews

When assessing a claim against the standard, add an optional `assessment.standard_review` object:

```json
{
  "version": "1.2.0",
  "criteria": {
    "P1": {
      "status": "uncertain",
      "reason": "Explain the actual evidence and uncertainty.",
      "source_ids": ["bible"]
    }
  }
}
```

This is a structural example, not a completed review. Each source ID must be registered in the claim's analysis source list. Use satisfied, not_satisfied, uncertain or not_applicable. Drafts may have no review or partial reviews. A claim marked reviewed must have a reasoned result for every criterion. No arithmetic score or automatic conclusion follows from the count. The outcome categories in the standard are interpretive guidance; they do not silently relabel existing claims.

Earlier analyses may predate the standard; reassess them explicitly before finalising. Complete criterion records can still be drafts and must not be confused with independent review. If the standard changes, increment its version, preserve previous versions through Git and plan a deliberate migration of criterion records. The validator currently requires the active version. A version change must not silently alter assessments. The existing claim inventory is not a representative sample of all biblical prophecies.

## Version 1.1.0

Clarifies E1's historical baseline: evaluate ordinary foreseeability at the time of the statement, distinguish familiar processes from their modern magnitude, and cite ancient examples where available. No criterion IDs changed. There were no existing formal criterion reviews to migrate. Earlier claim drafts remain drafts.

## Version 1.2.0

This update clarifies P4, F2 and E3: a conditional forecast is testable when its antecedent is established; an unmet or unknown antecedent is not a successful forecast. Do not treat averted threats, successful warnings or unverified divine intervention as demonstrated fulfilment. The Jonah case and its logical outcome table are part of the public standard. Cross-tradition comparisons inform E1 without assuming the absence of divine influence.
