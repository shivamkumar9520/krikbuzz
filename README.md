# Krikbuzz Live
Real-time cricket match centre: Node, Express, ws, Postgres, Groq.

## Run
Set `DATABASE_URL`, `JWT_SECRET`, `GROQ_API_KEY`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, then `npm install && npm start`.

## Deploy (Render + Neon)
1. Create a free Postgres database on Neon and copy its connection string.
2. Push this folder to a public GitHub repo.
3. Render: New Web Service, build `npm install`, start `npm start`, add the variables above.

## How it works
- Missed balls: each ball has an increasing `seq`. The client reconnects with `since=<last seq>`; the server replays synchronously before any live ball.
- No invented stats: the LLM only classifies the question; code computes every number from stored balls.
- Predictions lock when the next over's first ball is bowled; a unique constraint stops duplicates.

## Limits
Single instance. All balls are cached in memory. AI commentary is throttled for free-tier limits, so some balls keep the template line.

## Live demo
https://krikbuzz-bfh7.onrender.com

## Tests
Set BASE_URL to the server address, then run: node --test
