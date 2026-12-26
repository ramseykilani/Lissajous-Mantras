# Reading the comparison tables

All positions and shares in the motion and carrier tables are dimensionless unless a column states a different unit. The seven named columns use Studio's regions. These numbers are predictions or aggregate checks. None is a count of people reporting a chakra sensation.

| Output | Meaning |
|---|---|
| [models.csv](models.csv) and [geometry.json](geometry.json) | Motion limits, tallest bin, near-peak regions, power shares and grid totals for the reference and candidate models. |
| [inventory.csv](inventory.csv) and [readings.csv](readings.csv) | Broader input controls, phoneme readings, timing alternatives and their retained power by region. |
| [ranges.csv](ranges.csv) | All 4,656 rising whole-percentage Om intervals at least five percentage points wide. The endpoint columns use percentages. |
| [bounds.csv](bounds.csv) | Constraints on replacing an arbitrary prefix of a fixed ending. See [PREFIX](../physics/PREFIX.md). |
| [windows.csv](windows.csv) | Aggregate counts under common time selections. The first run completed. An independent rerun needs verification as described in [CLOUD](../CLOUD.md). |
| [coreSupplement.json](coreSupplement.json) | Additional simulations including duration, geometry, envelope, motion, seated guides and alternative scoring. |
| [evidence.json](evidence.json) and [empiricalSupplement.json](empiricalSupplement.json) | Aggregate checks on external data, including sensor contrasts, carryover, anatomical ratios and model sensitivity. |
| [measured.csv](measured.csv) and [carry-profile.json](carry-profile.json) | A comparison using a measured decay of initial influence. The predicted carrier remains mathematical. |
| [tract-fractions.json](tract-fractions.json) | Spacing estimates for the illustrative geometry controls. |
| [exercises.csv](exercises.csv) and [widths.csv](widths.csv) | Source links and digests of the spoken examples, and results across alternative analysis windows and representations. |

Use [aggregate.py](../physics/aggregate.py) and [window_table.py](../physics/window_table.py) for field selection and rounding. The [reproduction guide](../physics/REPRODUCE.md) gives the commands and source credits. See [research status](../physics/RESULTS.md) before interpreting a match. The separate simulation checkpoints allow interrupted work to resume. New shared-scale tables should be produced only after all resolutions are complete.
