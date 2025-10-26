**Script: CS 499 Milestone One — Code Review (Travlr Project)**

- Title: “CS 499 Milestone One: Code Review — Travlr”
- Duration: ~30 minutes
- Setup: VS Code with repo open; Terminal; MongoDB running; Browser.

**Opening (2 min)**
- Show: repo root.
- Say: “Hi, I’m [Your Name]. I’ll review my Travlr project across software engin
eering/design, algorithms/data structures, and databases. I’ll show current beha
vior, analyze issues with a checklist, and outline enhancements aligned to outco
mes 2–5.”

**Project Overview (2–3 min)**
- Show: `package.json` (root), `app.js`, `bin/www`.
- Say: “Backend runs with `npm start` using `bin/www` on port 3000; Angular admi
n runs with `cd app_admin && npm start` on 4200. The site uses Handlebars under
`app_server/`, REST API in `app_api/`, and MongoDB via Mongoose.”

**Category 1: Software Engineering & Design (9 min)**

Existing Functionality (2 min)
- Show: `app.js`
  - Say: “Express configures Handlebars views, static assets, and registers two
route groups: site routes under `/` and API under `/api`. Passport is initialize
d; MongoDB connection loads from `app_api/models/db`.”
- Show: `app_api/routes/index.js`
  - Say: “API provides trips list, lookup by code and id, creating and updating
trips (protected by JWT), and auth endpoints for register/login.”

Code Analysis (Checklist) (4 min)
- Structure and separation
  - Show: `app_api/controllers/trips.js`
  - Say: “Controllers directly access Mongoose models and shape HTTP responses.
There’s no service/repository layer, and no request validation. This raises main
tenance and testability costs.”
- Error handling bug
  - Show: `tripsList` in `app_api/controllers/trips.js`
  - Say: “Here, if `find({})` fails or returns falsy, we respond with `res.statu
s(404).json(err)`, but `err` is undefined. Fix with try/catch and return a consi
stent 500 on errors. Also, listing everything without pagination is risky.”
- Auth middleware status code
  - Show: `authenticateJWT` in `app_api/routes/index.js`
  - Say: “For malformed `Authorization` header, this returns `501`. That implies
 ‘not implemented’—wrong semantics. Use `400` for bad format or `401` for missin
g/invalid token. Also check `process.env.JWT_SECRET` at startup.”
- CORS/config sprawl
  - Show: CORS block in `app.js`
  - Say: “Allowed origins are hard-coded (including a private IP). Move to env c
onfig and centralize app settings.”
- Style/consistency
  - Show: Variable names in controllers (e.g., `q`)
  - Say: “Names like `q` reduce clarity. Standardize with ESLint/Prettier (2 spa
ces, single quotes, semi) and meaningful names.”

Enhancement Plan (3 min)
- Layered architecture (TypeScript)
  - Say: “Refactor to routes → controllers → services → repositories. Controller
s only parse/validate and call services.”
- Validation and errors
  - Say: “Use Zod/Joi schemas per endpoint, return typed errors via a centralize
d error handler, and structured logs (Winston/Pino).”
- API contract and tests
  - Say: “Define OpenAPI, add Jest + Supertest tests for success/error paths. Ad
d coverage thresholds.”
- Commands
  - Say: “Run tests with `npm test` (after setup) and generate docs from the Ope
nAPI spec.”

Course Outcomes Link
- Say: “This supports outcomes 2–5: communication (docs/specs), design tradeoffs
 (layering/validation), modern tools (tests/linters), and security mindset (inpu
t validation, consistent auth).”

**Category 2: Algorithms & Data Structures (9 min)**

Existing Functionality (2 min)
- Show: `getTrips`, `tripsFindByCode`, `tripsFindById` in `app_api/controllers/t
rips.js`
- Say: “Endpoints fetch all trips or a single trip by code or id. There’s no pag
ination, sorting, or server-side filtering.”

Analysis (3 min)
- Efficiency and scalability
  - Say: “`Model.find({})` returns all items — O(n) work and unbounded payload.
As data grows, latency and bandwidth increase.”
- Defensive usage
  - Say: “No cap on list sizes or parameter validation. ID lookups don’t validat
e ObjectId format.”

Enhancement Plan (3–4 min)
- Server-side pagination/sorting/filtering
  - Say: “Add query params `?page&size&sort&filter`. Enforce `size <= 50`, defau
lt sort by `start` asc, `name` asc. Use `skip/limit`.”
  - Example: “`Model.find(filters).sort({ start: 1, name: 1 }).skip(page*size).l
imit(size)`.”
- Caching repeated queries
  - Say: “Introduce an LRU cache keyed by a hash of `filter+page+size+sort`. Inv
alidate on creates/updates.”
- Type-ahead suggestions
  - Say: “Build a prefix trie of codes/names in memory for O(k) suggestions used
 by admin UI. Refresh on changes.”
- Measurement
  - Say: “Benchmark cold vs warm cache; compare P95 latency. Document results an
d complexity improvements.”

Admin UI tie-in
- Show: `app_admin/src/app/services/trip-data.service.ts`
  - Say: “`baseUrl` already targets `http://<host>:3000/api`. Extend it to call
new `/trips/search` with `page/size/sort/q`.”
- Show: `app_admin/src/app/trip-listing/trip-listing.component.ts`
  - Say: “Replace `getTrips()` with paginated calls. Display total and pages. Ad
d debounced input driving `/suggest` backed by the trie.”

Course Outcomes Link
- Say: “This aligns with outcomes 3 and 4: design and evaluate a more efficient
solution, use appropriate data structures, and demonstrate improvements with met
rics.”

**Category 3: Databases (8–9 min)**

Existing Functionality (2–3 min)
- Show: `app_api/models/travlr.js`
  - Say: “Trip schema stores `code`, `name`, `start`, and more. Note: `length` a
nd `perPerson` are strings, which complicates sorting and aggregation.”
- Show: `app_api/models/user.js`
  - Say: “Password hashing uses PBKDF2 with 1000 iterations — too low by modern
standards.”
- Show: `app_api/models/db.js`
  - Say: “Connects to `mongodb://${DB_HOST}/travlr` with a delayed connect, and
graceful shutdown handlers.”

Analysis (3 min)
- Schema and indexes
  - Say: “`code` isn’t unique; duplicates could be created. Add `unique: true` a
nd indexes on `start`, and compound (e.g., `{ start: 1, name: 1 }`). Convert `pe
rPerson` to `Number` (prefer cents).”
- Security
  - Say: “Increase KDF strength (Argon2id or bcrypt; or PBKDF2 with ≥310k iterat
ions). Validate email format and password strength. Ensure `JWT_SECRET` presence
 at startup.”
- Operations
  - Say: “Adopt `MONGODB_URI` over separate `DB_HOST`. Add migration scripts for
 indexes and seed admin user. Use proper logging.”

Enhancement Plan (3–4 min)
- Bookings and transactions
  - Say: “Add a `Bookings` collection: `{ userId, tripId, partySize, status, cre
atedAt }` and enforce atomic booking with MongoDB transactions.”
- Analytics
  - Say: “Add aggregation pipelines for revenue and occupancy by month for the a
dmin dashboard.”
- Types and validation
  - Say: “Change `perPerson` and `length` to appropriate numeric fields, derive
display strings at the UI. Enforce schema validators and Mongoose `enum` where a
ppropriate.”
- Config and migration
  - Say: “Create `.env.example` with `JWT_SECRET`, `PORT`, `MONGODB_URI`. Add a
migration script to create indexes and seed roles.”

Course Outcomes Link
- Say: “This supports outcomes 3, 4, and 5: schema/index design, transactional c
orrectness, and secure, operational data handling.”

**Admin UI Specifics To Review (Targeted, 4–5 min)**
- Login flow race
  - Show: `app_admin/src/app/login/login.component.ts`
  - Say: “Login/register navigates immediately without waiting for the async res
ult. Move `navigateByUrl('/')` into the `subscribe` next handler and show errors
 to users.”
- Route protection
  - Show: `app_admin/src/app/app.routes.ts`
  - Say: “`add-trip` and `edit-trip` are unguarded. Add `canActivate` guard that
 checks `AuthenticationService.isLoggedIn()`.”
- Token interceptor
  - Show: `app_admin/src/app/utils/jwt.interceptor.ts`
  - Say: “Interceptor correctly skips auth endpoints and attaches `Bearer` token
; ensure it is provided globally.”
- Model mismatches and typing
  - Show: `app_admin/src/app/models/trip.ts`
  - Say: “`start` is typed as `Date` but the API returns a string. Add a mapper
to convert to `Date` or keep it as `string` consistently.”
- Service base URL
  - Show: `app_admin/src/app/services/trip-data.service.ts`
  - Say: “`baseUrl` uses window hostname. Consider environment files for dev/pro
d. Also add `getTrips(page,size,q)` and `getSuggestions(q)`.”
- Minor Angular nits
  - Show: `trip-listing.component.ts` and `add-trip.component.ts`
  - Say: “`styleUrl` should be `styleUrls: [...]`. Also, remove redundant `provi
ders: [TripDataService]` since it’s provided in root.”

**Live Snippets & Commands (2–3 min)**
- Seed and list
  - Say/Run: “`node app_api/models/seed.js` to seed. `curl http://localhost:3000
/api/trips` to list trips.”
- Auth flow
  - Say/Run: “Register: `curl -X POST -H 'Content-Type: application/json' -d '{\
"name\":\"Ada\",\"email\":\"ada@example.com\",\"password\":\"Str0ng!Pass\"}' htt
p://localhost:3000/api/register` → receive token.”
  - Say/Run: “Create trip (needs token): `curl -H 'Authorization: Bearer <token>
' -H 'Content-Type: application/json' -d '{...}' http://localhost:3000/api/trips
`.”
- Point out issues
  - Say: “Note: listing all trips is unbounded; adding pagination will change th
ese examples to pass `?page=0&size=10`.”

**Quick Fix Punchlist (suitable for immediate PR)**
- Say:
  - “Fix undefined `err` in `tripsList` with try/catch and a 500 path.”
  - “Change `501` to `400/401` in `authenticateJWT`; centralize auth errors.”
  - “Validate `tripId` with `mongoose.isValidObjectId` in ID endpoints.”
  - “Make `code` unique and add indexes on `start`, `(start,name)`.”
  - “Move CORS origins to env and add `.env.example` with `PORT`, `MONGODB_URI`,
 `JWT_SECRET`.”
  - “Upgrade password hashing (bcrypt/Argon2), add email/password validation.”
  - “Angular: add route guard; fix `styleUrls`; await login/register before navi
gating; show error messages.”

**Wrap-Up (1–2 min)**
- Say: “We reviewed current functionality, identified issues using a structured
checklist, and laid out enhancements that improve architecture, efficiency, and
data integrity. These align with outcomes 2–5. Next, I’ll add tests, TypeScript
layering, pagination/caching/suggestions, and database changes with migrations a
nd analytics, then document results and the API contract.”

**Optional Speaker Notes (exact phrases to use)**
- At `app_api/controllers/trips.js:tripsList`: “This returns all trips with no p
agination and references an undefined `err`. I’ll wrap this in try/catch, return
 500 on errors, and add pagination and sorting to bound latency and payload size
.”
- At `app_api/routes/index.js:authenticateJWT`: “`501` is incorrect for a bad he
ader. I’ll return `401` for missing/invalid tokens and ensure we fail fast if `J
WT_SECRET` isn’t set.”
- At `app_api/models/user.js`: “PBKDF2 with 1000 iterations is too weak. I’ll re
place it with bcrypt or Argon2id and enforce password constraints at registratio
n.”
- At `app_admin/src/app/login/login.component.ts`: “We navigate before the login
 observable completes. I’ll move navigation into the success callback and surfac
e errors in the template.”
- At `app_admin/src/app/app.routes.ts`: “I’ll add `canActivate` to protect `add-
trip` and `edit-trip` routes, using `AuthenticationService.isLoggedIn()`.”
- At `app_api/models/travlr.js`: “I’ll change `perPerson` to a `Number` (store c
ents), set `code` to unique, and add indexes for common query patterns.”