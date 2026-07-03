# news-app-backend

Node.js + Express + TypeScript backend. Currently implements a Gmail
"past-email reuse" feature: search your previously sent emails, pull the
recipient address and greeting/salutation line out of one with a single
click, and use it to prefill a new Gmail draft — either ad hoc or saved as a
reusable template.

## Setup

```bash
npm install
cp .env.example .env   # fill in the values below
npx prisma migrate dev --name init
npm run dev
```

### Environment variables (`.env`)

| Variable | Description |
| --- | --- |
| `PORT` | HTTP port (default `3000`) |
| `FRONTEND_URL` | Origin allowed by CORS and used as the post-login redirect target |
| `COOKIE_SECURE` | Set `true` in production (HTTPS) |
| `DATABASE_URL` | Prisma datasource URL (SQLite by default: `file:./dev.db`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | From a Google Cloud OAuth2 client ([console](https://console.cloud.google.com/apis/credentials)) |
| `GOOGLE_REDIRECT_URI` | Must match the callback URL registered in the Google Cloud console, e.g. `http://localhost:3000/auth/google/callback` |
| `JWT_SECRET` | Random string used to sign the session cookie |
| `TOKEN_ENCRYPTION_KEY` | 32-byte base64 key used to encrypt stored Gmail OAuth tokens at rest. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |

The Google OAuth client needs the following scopes enabled (already requested
by the login flow): `gmail.readonly`, `gmail.compose`, plus basic profile/email.

## Auth flow

1. `GET /auth/google` — redirects the user to Google's consent screen.
2. `GET /auth/google/callback` — exchanges the code, upserts the `User` row
   (Gmail access/refresh tokens are AES-256-GCM encrypted before being
   stored), sets an httpOnly session cookie, then redirects to `FRONTEND_URL`.
3. `GET /auth/me` — returns the current user.
4. `POST /auth/logout` — clears the session cookie.

All `/api/*` routes require this session cookie.

## Past-email reuse API

- `GET /api/emails/search?q=&scope=sent|all&maxResults=` — search Gmail
  (defaults to your Sent folder) and return lightweight summaries
  (`id`, `subject`, `to`, `date`, `snippet`) for picking one to reuse.

- `GET /api/emails/:id/reuse` — preview what would be reused from a given
  message: `{ to, subject, salutation, bodyPreview }`. `salutation` is the
  detected greeting line (e.g. `田中様` / `Dear Mr. Tanaka,`) plus the
  extracted name, or `null` if nothing was detected.

- `POST /api/emails/:id/reuse` — the "one button" action: creates a new
  Gmail draft prefilled with the recipient and salutation extracted from
  that past email (body defaults to `"<salutation line>\n\n"`). Accepts
  optional `{ to, subject, body }` overrides in the request body. Returns
  `{ draftId, messageId, composeUrl, to, subject, body }`.

## Templates API

Templates let you save a reusable `{ to, subject, bodyText }` combination
(optionally seeded from a past email via `sourceMessageId`) and reuse it
repeatedly to create new drafts.

- `POST /api/templates` — `{ name, to?, subject?, bodyText?, sourceMessageId? }`.
  When `sourceMessageId` is given, any omitted field is auto-filled from that
  email (recipient + detected salutation line).
- `GET /api/templates` — list the current user's templates.
- `GET /api/templates/:id`
- `PUT /api/templates/:id` — `{ name?, to?, subject?, bodyText? }`
- `DELETE /api/templates/:id`
- `POST /api/templates/:id/reuse` — one-click: creates a new Gmail draft from
  the stored template, with optional `{ to, subject, body }` overrides.

## Scripts

- `npm run dev` — run with hot reload
- `npm run build` / `npm start` — compile and run the production build
- `npm test` — run the unit test suite (salutation extraction, MIME
  encode/decode — pure logic, no live Gmail calls)
- `npm run lint` — type-check only
- `npm run prisma:migrate` — create/apply a Prisma migration
