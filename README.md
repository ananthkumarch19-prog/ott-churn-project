# OTT ChurnGuard

A Next.js dashboard for exploring subscription churn across eight streaming platforms. It trains a logistic regression model on a reproducible synthetic dataset, ranks subscribers by churn score, and shows factors such as payment failures, inactivity and support calls. The dashboard can simulate new activity every 1.8 seconds.

## Run locally

With Node.js 22 or 24, run the following commands from the repository root.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Select a subscriber in **Customers** to inspect risk factors and request a retention suggestion. For a production build, run `npm run build` followed by `npm start`.

## Data and recommendations

The subscriber records and churn labels are synthetic. The model trains on this same demonstration dataset, so the scores illustrate behavior and do not measure accuracy on real customers.

Retention suggestions work without credentials. To enable Claude, set server-side `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` in `.env.local` or your hosting environment. Use a Messages API model available to your account. The interface labels each suggestion as rule-based or Claude-generated.

## API

- `GET /api/predict` returns the scored subscriber list.
- `POST /api/predict` accepts a subscriber with the 11 numeric fields listed in `lib/dataset.ts`.
- `POST /api/retention` accepts `customer` and `churnPct` and returns a suggestion and its source.
