# WEBCON Custom Burndown

Project: `WEBCON`
Board: `175`
Current sprint used for first chart: `34516` / `Webcon Japan 162 - 6 May`
Sprint window: `2026-05-06T16:10:35.591Z` to `2026-05-20T07:00:00.000Z`

## Jira Fields

- Story points: `customfield_10039` (`Story Points`)
- Sprint: `customfield_10020` (`Sprint`)
- Completion date for standard done cards: `resolutiondate`
- Status change date fallback: `statuscategorychangedate`
- Status name: `status.name`
- Status category key: `status.statusCategory.key`

## Custom Completion Rule

An issue is complete when either condition is true:

1. Jira considers the card done:

```jql
statusCategory = Done
```

2. The card is a `B.Lite` card and is in `Verified Test` or `Verified Stage`:

```jql
summary ~ "B.Lite" AND status in ("Verified Test", "Verified Stage")
```

Combined complete condition:

```jql
statusCategory = Done OR (summary ~ "B.Lite" AND status in ("Verified Test", "Verified Stage"))
```

## Current Sprint Query

All cards for the chart:

```jql
project = WEBCON AND sprint = 34516 ORDER BY key ASC
```

Completed cards for the custom burndown:

```jql
project = WEBCON
AND sprint = 34516
AND (statusCategory = Done OR (summary ~ "B.Lite" AND status in ("Verified Test", "Verified Stage")))
ORDER BY key ASC
```

## Burndown Calculation

For each issue:

- `points = customfield_10039 || 0`
- `isBLite = summary.includes("B.Lite")`
- `isStandardDone = status.statusCategory.key === "done"`
- `isCustomDone = isStandardDone || (isBLite && ["Verified Test", "Verified Stage"].includes(status.name))`
- `completeDate = resolutiondate || statuscategorychangedate`

For each day in the sprint:

```text
remainingPoints =
  totalSprintPoints
  - sum(points for issues where isCustomDone and completeDate <= endOfDay)
```

## Notes

Jira's native burndown report likely will not support this conditional rule directly because `Verified Test` and `Verified Stage` are still categorized as `In Progress`. This custom logic needs to live in a dashboard gadget, spreadsheet/report export, eazyBI-style report, or a small custom chart.
