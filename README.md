# Pass The Plate

Tell the site which ingredients you have in your kitchen and it suggests recipes you can cook.
6,761 recipes (the whole English part of the dataset; the first 220 have their own photo, about 2,100 more get an "Example photo" only when the title names the same dish (pizza, cheesecake, samosa…); every other recipe shows a "No Food Pic" box), a machine-learning ingredient matcher, accounts with 3 roles, favourites, reviews,
recipe submission with photo upload, moderation, live notifications and an admin dashboard.

**Live site:** `https://YOUR-APP.onrender.com`  (fill in after deploying, see "Deploy")
**Repo:** `https://github.com/YOUR-NAME/pass-the-plate`

## Languages used
| Language | Where |
|---|---|
| JavaScript (React 18 + JSX) | `frontend/`: the website |
| JavaScript (Node.js + Express) | `backend/`: the API, WebSockets, background jobs |
| Python (FastAPI + scikit-learn) | `ml/`: the machine-learning service, `data/prepare.py` |
| SQL (PostgreSQL) | `backend/src/schema.sql` and the queries |
| CSS | `frontend/src/styles.css` |
| HTML | `frontend/index.html` |

## Run it on Windows (easiest)
1. Install and **open Docker Desktop** (wait until it says "running").
2. In this folder run: `docker compose up --build`
3. Open http://localhost:8080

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
GitHub Actions (`.github/workflows/ci.yml`) runs all three on every push. On `main`, if they pass, it calls the Render deploy hooks and smoke-tests `/api/health`.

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

## Deploy (free, HTTPS)
1. **Database:** create a free project on neon.tech and copy the connection string.
2. **Render:** New → Blueprint → select this repo (`render.yaml` creates `pass-the-plate` and `pass-the-plate-ml`). Set `DATABASE_URL` (Neon string), `ML_URL` (the ML service URL) and `CORS_ORIGINS` (the site URL).
3. In each Render service copy the **Deploy Hook** URL into GitHub → Settings → Secrets: `RENDER_DEPLOY_HOOK_APP`, `RENDER_DEPLOY_HOOK_ML`, `LIVE_URL`.
4. Put the live URL at the top of this README. (Free Render services sleep when idle; the first visit takes ~30 s.)

## Accessibility and responsive design
Tested at 1440, 768 and 375 px. Visible focus rings, skip link, labelled form fields, 44 px touch targets, text contrast ≥ 4.5:1 (black on orange/yellow, white on green), reduced-motion respected.

## Photos
Each recipe `id` is its row number in the dataset, and `frontend/public/dishes/{id}.webp` is the matching cut-out photo (ids 1 to 220). Recipes after id 220 get an "Example photo" (`frontend/public/dishes/extra/`) only when a rule in `data/photo_labels.py` matches the title (pizza -> pizza photo). A recipe with no photo at all shows a "No Food Pic" box (`frontend/src/components/Photo.jsx`).

## Arabic / English and live search
- The button in the header switches the language. `frontend/src/i18n.js` is one dictionary (English text -> Arabic); `t("text")` in `context.jsx` translates it. Text that is not in the dictionary stays English. The choice is saved in `localStorage`, and `<html dir="rtl">` flips the layout.
- Arabic titles exist for recipes 1-220 (`data/titles_ar.json`, column `recipes.title_ar`). Recipe ingredients and steps stay English (they come from the dataset).
- Ingredient search filters the tiles on every key press (`matches()` in `i18n.js`: the typed letters must start a word). Recipe search asks the server on every key press and also searches the Arabic title.
