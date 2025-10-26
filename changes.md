Here’s a concise, hand-off task list you can paste to an LLM with repo access.

⸻

Milestone Three – Category Two (Algorithms & Data Structures)

Goal: Implement algorithm/data-structure enhancements (LRU cache, Prefix Trie, paginated/filtered search) for Travlr’s admin/search. Provide tests, micro-benchmarks, OpenAPI, and a short narrative.
Constraint: If the repo is already TypeScript, use it. If not, do not block—implement in JS with JSDoc types (or create a small TS subpackage just for the server module).
Branch: feat/algos-category-two

0) Repo audit (short + actionable)
	•	Locate trip model/schema and search/list endpoints.
	•	Note existing indexes on code, name, startDate.
	•	Output: docs/algos/audit.md with current state + gaps (≤100 lines).

1) Data model & indexes
	•	Ensure/define model: { code, name, startDate, capacity, booked, price, tags[] }.
	•	Add indexes: code (unique), name, startDate, compound { startDate: 1, name: 1 }.
	•	Output: migration/seed or index creation snippet + brief note in audit.md.

2) Utilities (Algorithms)
	•	LRU Cache (src/utils/LRUCache.(ts|js)): O(1) get/set, capacity bound, optional TTL, expose metrics {hits, misses, evictions, set}.
	•	Prefix Trie (src/utils/PrefixTrie.(ts|js)): case-insensitive, insert, bulkInsert, suggest(prefix, limit) with deterministic lexical DFS.
	•	Tests (Vitest or Jest): test/lru.test.(ts|js), test/trie.test.(ts|js).

3) Repository
	•	src/repositories/tripRepository.(ts|js):
	•	search(filters, sort, page, pageSize) with $in for names/codes, price range, date range, compound sort { [field]: order, name: 1 }.
	•	listAllCodesAndNames() for trie build.

4) Service (caching + trie + pagination)
	•	src/services/tripService.(ts|js):
	•	ensureTrie(intervalMs=60000) builds/refreshes trie from listAllCodesAndNames().
	•	suggest(q, limit) → trie.suggest.
	•	search({ q?, page, pageSize, sort?, order?, minPrice?, maxPrice?, startFrom?, startTo? }):
	•	Normalize args; build stable cache key (JSON + hash).
	•	Cache lookup (LRU). On miss:
	•	If q length ≤ 3 → use trie candidates to narrow names (cap at 200).
	•	Apply filters, compound sort, pagination; set cache.
	•	Config via env: SEARCH_CACHE_CAPACITY, SEARCH_CACHE_TTL_MS, TRIE_REFRESH_MS (defaults reasonable).

5) Controller + Routes + Validation
	•	src/controllers/tripController.(ts|js):
	•	GET /api/trips/suggest?q=&limit= → returns { items: string[] }.
	•	GET /api/trips/search?... → returns { items, total, page, pageSize }.
	•	Input validation (zod or Joi). Centralized error handler with consistent JSON.
	•	Wire routes under /api/trips and register middleware.

6) Benchmarks (measurement)
	•	benchmarks/search_bench.(ts|js):
	•	Measure trie build time and suggest latency on synthetic N=100k terms.
	•	Measure LRU throughput & metrics under repeated access pattern.
	•	Output single JSON lines to stdout (easy to paste into narrative).

7) Seed (optional but helpful)
	•	scripts/seedTrips.(ts|js) to insert ~5–10k synthetic trips if DB empty (varied names/codes/dates/prices) for demo/bench.

8) OpenAPI + README
	•	docs/openapi.yaml with both endpoints and query params.
	•	Update README.md with:
	•	Run instructions, env vars, example curls.
	•	How to run tests/benchmarks.
	•	Brief complexity table: LRU O(1), Trie O(k+r), paginated search bounded by page size.

9) Security & robustness (minimal)
	•	Validate all query params; reject invalid ranges early.
	•	Cap pageSize ≤ 100 and suggest.limit ≤ 50.
	•	(Optional) Add express-rate-limit on /suggest.

10) Narrative (short, rubric-aligned)
	•	Create docs/MilestoneThree_Narrative.md covering:
	•	Artifact & when created (Travlr admin/search from CS-465).
	•	Why included; what improved (LRU, Trie, pagination/sorting).
	•	Outcomes met: 3, 4 (progress on 2, 5).
	•	Reflection: trade-offs, benchmarks, challenges (staleness, adversarial sweeps, deep paging) and mitigations.
	•	Include a tiny bench summary table (from step 6).

11) CI (quick)
	•	Add GitHub Action: Node 18/20 → npm ci, npm test.
	•	(Do not run benchmarks in CI.)

12) PR
	•	Open PR feat/algos-category-two:
	•	Checklist: tests pass, endpoints work, OpenAPI updated, README updated, narrative added.
	•	Include Complexity summary + bench JSON snippet.
	•	Map deliverables to course outcomes.

⸻

Definition of Done
	•	Endpoints /api/trips/suggest and /api/trips/search function with validation and error handling.
	•	LRU cache + Prefix Trie implemented with unit tests passing.
	•	Benchmarks produce JSON output demonstrating functionality.
	•	OpenAPI + README updated; narrative present and rubric-aligned.
	•	PR opened on feat/algos-category-two with the above artifacts.

Don’t refactor the whole codebase to TypeScript for this milestone. Only use TS if already present or trivially isolated. The grading here is for Algorithms & Data Structures.