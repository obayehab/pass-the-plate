# Pass The Plate

Tell the site which ingredients you have in your kitchen and it suggests recipes you can cook.
6,761 recipes (the whole English part of the dataset; the first 220 have their own photo, about 2,100 more get an "Example photo" only when the title names the same dish (pizza, cheesecake, samosa…); every other recipe shows a "No Food Pic" box), a machine-learning ingredient matcher, accounts with 3 roles, favourites, reviews,
recipe submission with photo upload, moderation, live notifications and an admin dashboard.

**Repository:** https://github.com/obayehab/pass-the-plate

**Demo:** run locally with Docker Compose; optionally expose it temporarily through Cloudflare Tunnel for the project defense.

## Languages used
| Language | Where |
|---|---|
| JavaScript (React 18 + JSX) | `frontend/`: the website |
| JavaScript (Node.js + Express) | `backend/`: the API, WebSockets, background jobs |
| Python (FastAPI + scikit-learn) | `ml/`: the machine-learning service, `data/prepare.py` |
| SQL (PostgreSQL) | `backend/src/schema.sql` and the queries |
| CSS | `frontend/src/styles.css` |
| HTML | `frontend/index.html` |

## Run it on Windows (recommended)
1. Install and open Docker Desktop; wait until Docker says it is running.
2. Copy `.env.example` to a new file named `.env` in the project root.
3. Replace `POSTGRES_PASSWORD` and `JWT_SECRET` in `.env` with long random values. Keep `COOKIE_SECURE=false` for local HTTP testing.
4. Run `docker compose up --build -d` from the project root.
5. Open http://localhost:8080 and check http://localhost:8080/api/health.
6. To stop, run `docker compose down`. Do not add `-v` unless you intend to delete the saved database and uploads.

## Test accounts
| Role | Email | Password |
|---|---|---|
| Admin | admin@passtheplate.app | Admin#12345 |
| Moderator | mod@passtheplate.app | Mod#12345 |
| User | user@passtheplate.app | User#12345 |

(The sign-in page also has buttons that fill these in.)

## Run without Docker (for development)
```bash
# 1. PostgreSQL running, then create a database:   createdb ptp_simple
# 2. ML service
cd ml && pip install -r requirements.txt && uvicorn app:app --port 8001
# 3. API (new terminal)
cd backend && npm install && npm run seed && npm run dev      # http://localhost:4000
# 4. Website (new terminal)
cd frontend && npm install && npm run dev                      # http://localhost:5173
```
Settings are environment variables (see `backend/src/config.js`): `DATABASE_URL`, `JWT_SECRET`, `ML_URL`, `CORS_ORIGINS`.

## Tests (52 in total)
```bash
cd backend && npm test      # 30 tests: auth, roles, CRUD, upload, search, finder, jobs (real PostgreSQL)
cd frontend && npm test     # 10 tests: components, finder, login errors, route guard
cd ml && pytest             # 8 tests: matching rules, missing list, diet model
```
GitHub Actions (`.github/workflows/ci.yml`) runs the backend, frontend, and ML tests, then builds the Docker stack and smoke-tests the website, database, ML recommendations, recipe-image upload, and generated CSV report. It does not require Render secrets or paid hosting.

## How it works
```
Browser (React)  ──HTTPS──▶  Express API  ──SQL──▶  PostgreSQL
      ▲   WebSocket (/ws)        │  └─ background worker (jobs table)
      └──── live notifications ──┘
                                 └──HTTP──▶  Python ML service (TF-IDF + logistic regression)
```
In production Express also serves the built React site, so there is one HTTPS address and the login cookie is same-origin.

### The machine learning part (`ml/app.py`)
1. **Ingredient matcher.** Every ingredient in the CSV (about 1,300 different ones) is searchable in the picker, and the most common 110 also have a picture tile. Each ingredient gets a TF-IDF weight (rare ones like saffron count more than common ones). A recipe is suggested only if it uses **all** the ingredients you picked and you are missing **at most 1** of its other ingredients (salt, pepper, oil and sugar are assumed to be in every kitchen). Recipes missing nothing come first, then recipes with a photo, then the best weighted score. If no recipe matches that well, the site shows the **closest recipes** (the ones using the most of your ingredients, missing the fewest) instead of an empty page.
2. **Diet classifier.** Logistic regression trained on the recipes' ingredients to guess vegetarian / non-vegetarian. Its test accuracy is shown by `/health`.
If the ML service is down, the API falls back to a plain SQL count so the finder still works.

### Database (8 tables)
```
users 1──N recipes (author)        users 1──N reviews N──1 recipes
users N──M recipes (favorites)     recipes N──M ingredients (recipe_ingredients)
users 1──N notifications           users 1──N jobs
```
Indexes on `recipes(status, rating)`, `cuisine`, `diet`, `reviews(recipe_id)`, `notifications(user_id, read)`, `jobs(status)`.
Migrations + seed: `backend/src/schema.sql` and `seed.js` (the whole dataset).

### The three advanced workflows
1. **Real-time notifications**: WebSocket (`realtime.js`). A moderator approving your recipe pings you instantly.
2. **Background job queue**: `jobs.js`. The admin's "Create CSV report" button queues a job; a worker runs it, retries up to 3 times, then notifies the admin.
3. **File upload + moderation**: users upload a photo with their recipe (JPG/PNG/WebP, max 2 MB), it waits for a moderator, who approves or rejects it.

### Security checklist (OWASP basics)
Passwords hashed with bcrypt · login token in an HTTP-only cookie · role checks on the server (`auth.js`) · input validation with zod · SQL always parameterised (`$1, $2`) · helmet security headers + CSP · strict CORS · rate limiting (300 requests / 15 min, 20 logins / 15 min) · upload type and size limits · same error for wrong email or wrong password · React escapes all output (no XSS).

## Where to start reading (for the defense)
| Order | File | What to be able to explain |
|---|---|---|
| 1 | `backend/src/schema.sql` | tables, keys, indexes |
| 2 | `backend/src/auth.js`, `routes-auth.js` | login, cookie, roles |
| 3 | `backend/src/routes-recipes.js` | search, filter, pagination, upload, moderation |
| 4 | `backend/src/routes-extras.js` | finder (`/recommend`), favourites, reviews, admin |
| 5 | `ml/app.py` | the two ML models |
| 6 | `backend/src/realtime.js`, `jobs.js` | WebSocket + job queue |
| 7 | `frontend/src/App.jsx`, `context.jsx`, `api.js` | routing, guards, shared state |
| 8 | `frontend/src/pages/Home.jsx` | the ingredient finder |
| 9 | `data/prepare.py` | how the CSV became `recipes.json` |

## Run the complete project for the defense (recommended)
The complete app is a single Docker Compose stack. This preserves the features that serverless hosting would break: same-origin login cookies, WebSocket notifications, the background CSV worker, recipe-image uploads, the PostgreSQL database, and the Python ML service.

1. Install and start Docker Desktop.
2. In the project root, copy `.env.example` to `.env` and replace both passwords with long random values.
3. Run `docker compose up --build -d`.
4. Open `http://localhost:8080` (or the port set by `APP_PORT`).
5. Check `http://localhost:8080/api/health`; it should return `{"status":"ok"}`.
6. To stop the stack, run `docker compose down`. Do not add `-v` if you want to keep the database and uploaded images.

**Data and files:** the Docker image includes the recipe dataset, ingredient catalogue, and frontend dish-photo assets. PostgreSQL is persisted in the `dbdata` volume; uploaded recipe images and generated CSV reports are persisted in the `uploads` volume. The Express server serves the built frontend, API, uploads, and WebSocket endpoint on one origin.

**Share a temporary public demo:** install `cloudflared`. Before exposing the app, change `COOKIE_SECURE=true` in `.env` and recreate the app container with `docker compose up -d --force-recreate app`. Then run `cloudflared tunnel --url http://localhost:8080`. Keep the terminal open during the presentation and use the HTTPS URL printed by the command. The tunnel URL is temporary and changes when restarted; it is not a permanent production deployment. Do not share the demo credentials publicly.

The old Render blueprint is retained for reference, but it is not part of the recommended defense deployment. GitHub Actions now runs tests only and does not call Render deploy hooks.

## Accessibility and responsive design
Tested at 1440, 768 and 375 px. Visible focus rings, skip link, labelled form fields, 44 px touch targets, text contrast ≥ 4.5:1 (black on orange/yellow, white on green), reduced-motion respected.

## Photos
Each recipe `id` is its row number in the dataset, and `frontend/public/dishes/{id}.webp` is the matching cut-out photo (ids 1 to 220). Recipes after id 220 get an "Example photo" (`frontend/public/dishes/extra/`) only when a rule in `data/photo_labels.py` matches the title (pizza -> pizza photo). A recipe with no photo at all shows a "No Food Pic" box (`frontend/src/components/Photo.jsx`).

## Arabic / English and live search
- The button in the header switches the language. `frontend/src/i18n.js` is one dictionary (English text -> Arabic); `t("text")` in `context.jsx` translates it. Text that is not in the dictionary stays English. The choice is saved in `localStorage`, and `<html dir="rtl">` flips the layout.
- Arabic titles exist for recipes 1-220 (`data/titles_ar.json`, column `recipes.title_ar`). Recipe ingredients and steps stay English (they come from the dataset).
- Ingredient search filters the tiles on every key press (`matches()` in `i18n.js`: the typed letters must start a word). Recipe search asks the server on every key press and also searches the Arabic title.
