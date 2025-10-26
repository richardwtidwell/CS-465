# Repository Guidelines

## Project Structure & Module Organization
Travlr spans three coordinated apps:
- `app_server/` hosts the Express + Handlebars site (controllers, routes, `views/partials`).
- `app_api/` exposes the REST API (controllers, models, JWT auth) and relies on Mongo via `models/db.js` with seed data in `data/trips.json`.
- `app_admin/` contains the Angular admin SPA (`src/app/**/*` components, services, and storage helpers).
Static assets live in `public/`, while `app.js` and `bin/www` compose the Node entry point.

## Build, Test, and Development Commands
- `npm install` (repo root) installs API and server dependencies.
- `npm start` (repo root) runs the API plus Handlebars front end on `http://localhost:3000`.
- `npm install` then `npm start` inside `app_admin/` serves the Angular admin at `http://localhost:4200` with CORS already configured.
- `npm run build` in `app_admin/` outputs a production bundle under `dist/`.
- `node app_api/models/seed.js` refreshes Mongo with `data/trips.json`; stop the server first to avoid race conditions.

## Coding Style & Naming Conventions
Server JavaScript favors 4-space indentation, `const`/`let`, and CommonJS modules. Angular/TypeScript uses 2-space indentation, `PascalCase` classes (`TripCardComponent`), and `kebab-case` directories (`trip-card/`). Keep templates lean, move logic into services, and place shared interfaces under `src/app/models/`. Register new Handlebars partials via `hbs.registerPartials` in `app.js` when adding reusable fragments.

## Testing Guidelines
Run `npm test` inside `app_admin/` (Karma + Jasmine). Place specs alongside components (`*.spec.ts`) and cover both template bindings and service interactions. The API currently relies on manual checks; document `curl`/Postman flows for `/api/trips`, `/api/login`, and authenticated mutations. Add lightweight supertest smoke coverage when expanding controllers, and keep seed data aligned with new fields.

## Commit & Pull Request Guidelines
Prefer Conventional Commit subjects (`feat:`, `fix:`, `refactor:`) to mirror existing history; keep subjects ≤72 characters and add detail in the body if needed. Pull requests should supply a concise summary, linked issue or assignment, evidence of local testing (`npm test`, manual API calls), and screenshots when UI changes touch Handlebars or Angular views. Capture any seeding or `.env` prerequisites in the PR description.

## Security & Environment Notes
Secrets live in `.env` (loaded via `dotenv` in `app.js`): set `JWT_SECRET` and override `DB_HOST` when Mongo runs off localhost. Never commit `.env`. Update the CORS allowlist in `app.js` when adding new admin hosts, and rotate tokens after changing auth logic.
