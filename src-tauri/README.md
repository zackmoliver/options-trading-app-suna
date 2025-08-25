
# AI Diagnostics UI (Next.js App Router)

This bundle adds a simple **/ai** page to your Next.js app to visualize the
autotrader_AI training results (walk-forward equity curves + model metrics)
and to render a quick SVG chart—no extra npm dependencies required.

## What it shows
- Equity curves loaded from `walkforward_curves.csv`
- Metrics (AUC/RMSE, feature count, rows) loaded from `metrics.json` (if present)
- Quick insights (detects negative curves, low slope periods)

## How it fetches data
A server API route reads files from disk using absolute paths that you provide in
`.env.local`:

```
# Windows example — EDIT these to match your machine
AI_REPORTS_DIR=C:\Users\zackm\trading-backtest\backtest\autotrader_ai\reports\wf_v1
AI_MODEL_DIR=C:\Users\zackm\trading-backtest\backtest\autotrader_ai\models\autotrader_v1
```

> On Windows, *double backslashes* are required in `.env.local`.

The API endpoint is:
```
/api/ai/reports   =>  { curves: {curve1:number[], ...}, t:number[], metrics?:object }
```

## Install

1) Extract this zip into the **root of your Next.js app**, so the files land under `src/`.
   You should end up with paths like:
```
src/app/ai/page.tsx
src/app/api/ai/reports/route.ts
src/components/AIEquityChart.tsx
src/components/AIInsights.tsx
src/types/ai.ts
```

2) Create or edit `.env.local` in your app root:
```
AI_REPORTS_DIR=C:\Users\zackm\trading-backtest\backtest\autotrader_ai\reports\wf_v1
AI_MODEL_DIR=C:\Users\zackm\trading-backtest\backtest\autotrader_ai\models\autotrader_v1
```

3) Run your dev server:
```
npm run dev
```

4) Open http://localhost:3000/ai

## Notes
- No additional npm packages are required; the chart is an inline SVG.
- If `metrics.json` is missing, the page still works and just hides the metrics card.
- The API will return `curves: {}` if the CSV can’t be read; the page will show a helpful message.

