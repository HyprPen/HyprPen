# Wifto Backend

This is a small secure backend for the Wifto hackathon demo. It provides:

- Email/password registration
- JWT access tokens (short-lived) and refresh tokens (stored server-side)
- Protected endpoint example

Quick start

1. Copy `.env.example` to `.env` and set strong random secrets for `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET`.
2. Install dependencies: `npm install`
3. Run: `npm run dev` or `npm start`

Tests

Run `npm test`.

Security notes

- Access tokens are short-lived (15 minutes). Refresh tokens are stored in the database to allow revocation.
- Passwords are hashed using bcrypt.
- Uses `helmet` and input validation (Joi).

Docker & Postgres

You can run the app with Postgres using Docker Compose included in this folder.

1. Update secrets in `docker-compose.yml` (ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET) and optionally DB credentials.
2. Run:

```bash
docker-compose up --build
```

The compose file will run `npm run migrate` to create the Postgres schema and then start the app.

Postgres migration

If you want to run migrations manually against a Postgres database, set `DATABASE_URL` in your environment and run:

```bash
npm run migrate
```

Frontend integration

I added a minimal demo page `shruti/auth-demo.html` and `shruti/auth-client.js` to demonstrate registration and login flows. The demo uses `localStorage` to keep tokens — for production prefer secure, http-only cookies.
