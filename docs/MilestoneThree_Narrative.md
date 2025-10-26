# Milestone Three Narrative – Algorithms & Data Structures

## Artifact Overview
The Travlr Getaways API and admin tooling originated in CS-465 (2021) as a basic Express/Mongoose stack with Angular for administration. The artifact initially provided CRUD endpoints and simple listings without structured search, caching, or index strategy. For Milestone Three (Spring 2025) I enhanced the same artifact to showcase algorithmic problem solving around query acceleration, caching, and data normalization.

## Why This Artifact
I selected Travlr because trip discovery is inherently query-heavy, making it a strong platform to demonstrate algorithm/data-structure skills. The enhancement set introduces:
- An O(1) LRU cache with TTL and instrumentation to reuse expensive search results.
- A case-insensitive prefix trie to serve both suggestion endpoints and to pre-filter names for short free-text queries.
- A repository/service abstraction that applies indexed `$in` lookups, date/price ranges, and pagination while falling back to regex when needed.
- Schema upgrades (price, capacity, booked, tags) with supporting indexes `{ code: 1 } (unique), { name: 1 }, { startDate: 1 }, { startDate: 1, name: 1 }` to align storage with new search workloads.
- Rate-limited `/api/trips/suggest` and validated `/api/trips/search` endpoints with OpenAPI documentation and Angular form updates.

These changes deliver faster, safer search flows and expose clear evidence of algorithmic thinking through measurable improvements.

## Outcomes Addressed
- **Outcome 3 (Algorithms/Data Structures):** Implemented optimized caching, prefix-trie lookup, and paginated query composition. Benchmarks show trie build at ~172 ms for 100k terms and ~0.11 ms average suggestion latency, while the LRU cache sustains 50k operations in ~6 ms (JSON output recorded from `search_bench.js`).
- **Outcome 4 (Software Engineering):** Refactored into repository/service layers with validation, rate limiting, and CI-ready tests (`node --test`). Updated seed/benchmark scripts and documentation demonstrate tool-assisted engineering rigor. I also progressed toward **Outcome 2** via refreshed README/OpenAPI guidance.

## Reflection and Learning
Elevating Travlr exposed trade-offs between precision and responsiveness: the trie narrows cheap prefixes, while cached search results shield MongoDB from repetitive scans. Balancing TTLs, refresh cadences, and validation required a deeper understanding of stale data risk and adversarial access patterns (handled via cache metrics, forced trie refresh, and per-IP rate limits). Running the synthetic benchmarks validated asymptotic expectations with concrete numbers that I can cite in interviews. Updating Angular alongside the API reaffirmed the value of schema-first thinking—ensuring shared models stay in sync avoids silent data drift. The work underscores how deliberate algorithm/data-structure choices translate into tangible user and operational benefits, reinforcing my readiness to design performant services in production environments.
