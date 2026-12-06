# A2 Key Email Studio

An AI-powered Cambridge A2 Key (KET) Writing Part 6 practice website.

## Project structure

- `index.html`, `style.css`, `app.js`: static frontend (GitHub Pages compatible)
- `server.js`: Node.js/Express API for AI task generation and assessment
- `.env.example`: environment variable template

## 1. Run the backend locally

Requires Node.js 18 or newer.

```bash
npm install
cp .env.example .env
```

Open `.env` and add your API key to `OPENAI_API_KEY`. Keep `.env` private; do not upload it to GitHub.

```bash
npm start
```

The API runs at `http://localhost:3000`. Check `http://localhost:3000/api/health`.

## 2. Connect the frontend

By default, the frontend calls `/api/...` on the same origin. For local testing where the frontend is opened through a static server, add this line before loading `app.js` in `index.html`:

```html
<script>window.A2_API_BASE = "http://localhost:3000";</script>
<script src="app.js"></script>
```

For deployment, set `window.A2_API_BASE` to your deployed backend URL. For example:

```html
<script>window.A2_API_BASE = "https://YOUR-BACKEND.onrender.com";</script>
<script src="app.js"></script>
```

Do not add API keys to frontend files.

## 3. Deploy

### Frontend: GitHub Pages
1. Create a GitHub repository.
2. Upload `index.html`, `style.css`, and `app.js` to the repository root.
3. In Settings → Pages, deploy from the `main` branch / root.
4. Set `window.A2_API_BASE` in `index.html` to the backend URL before committing.

### Backend: Render (example)
1. Create a new **Web Service** from the repository containing `server.js` and `package.json`.
2. Build command: `npm install`
3. Start command: `npm start`
4. Add environment variables in the service dashboard:
   - `OPENAI_API_KEY`
   - `OPENAI_MODEL` (optional; default `gpt-4.1-mini`)
   - `ALLOWED_ORIGIN` (your GitHub Pages origin, e.g. `https://USERNAME.github.io`)
5. Deploy and copy the service URL into `window.A2_API_BASE` in the frontend.

If frontend and backend are hosted on different domains, set `ALLOWED_ORIGIN` to the exact frontend origin. Do not use a wildcard for a public production deployment.

## 4. Important notes

- The AI score is a practice estimate, not an official Cambridge result.
- Student submissions are sent to the AI provider configured by the server. Tell students/parents before use and avoid collecting names, addresses, school details or other personal data.
- The writing history is stored in browser `localStorage` on the device being used. It is not synced between devices and can be deleted by clearing browser data.
- API use may incur charges. Add usage limits and monitor provider usage.
- The backend includes basic rate limiting and request-size limits. For a public school deployment, consider authentication, stricter per-student limits, abuse monitoring and a privacy notice.
- This version is designed so a database such as Supabase can be added later. The current version uses localStorage only.
