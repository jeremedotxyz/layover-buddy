# Garden rules

`scripts/check-garden.py` enforces these. `--self-test` replays the historical
mistake for each rule and expects a failure, then the fixed form and expects a
pass.

## Existing iOS rules

- `noop_actor` — an actor with no instance state does nothing
- `swallowed_try` — `try?` hides a failed save or seed load
- `seed_failure_returns` — a missing seed file must throw
- `price_coercion` — unknown price tiers must not become `.moderate` or `$60+`
- `weekday_parallel_array` — weekday names are not a raw-int array, in Swift or in `web/`
- `missing_hours_assume_open` — missing hours today means closed, in Swift and in `web/lib/hours.ts`
- `hours_window` — equal open/close is closed all day; a close before open wraps, in Swift and on the web
- `parallel_place_buckets` — place categories are not parallel stored arrays
- `places_error_swallowed` — a failed place search must not look like an empty neighborhood
- `mile_factor` — `1609.34` lives in one `Miles.meters`
- `radius_single_source` — hotel radius strings come from the service constant, including the web Stay page
- `random_identity` — Hotel/Place ids are not random UUIDs
- `dedupe_key` — coordinate rounding lives only in `mapItemKey`
- `layover_thresholds` — layover cutovers live in `LayoverWindow`
- `gate_prefix` — a short name with a digit matches only as a whole token, in Swift and in `web/lib/airports.ts`
- `gitignore` — shared schemes stay commitable; build products stay ignored
- `featured_ids` — editor's picks come from the rating sort, not a hardcoded set
- `restating_comments` — a full-line `//` must state a constraint, or be `// MARK:`. The same rule applies to `web/` sources; web explanations use `/** */`.
- `readme_typo` — README does not say `te color set`

## Web rules

- `web_resource_copies` — `web/` must not keep a second copy of the iOS seed,
  restaurant images, or `sources.md`. Those paths are symlinks to
  `LayoverBuddy/Resources/`.
- `web_lint_suppressions` — `eslint-disable` is not used to keep raw `<img>` tags.
  Local seed files go through `next/image`.
- `web_seed_cast` — seed JSON is parsed, not asserted as `Restaurant[]`. An unknown
  price tier fails the load, matching iOS `SeedLoader`.
- `web_ci` — when `web/package.json` exists, the garden workflow runs `npm run lint`
  and `npm run build`.
