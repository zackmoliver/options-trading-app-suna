
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

function safeRead(p: string): string | null {
  try {
    if (!p) return null;
    return fs.readFileSync(p, "utf-8");
  } catch {
    return null;
  }
}

function parseCSV(text: string) {
  // Very small CSV parser (assumes no commas in fields other than separators)
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return { t: [], curves: {} };
  const headers = lines[0].split(",").map(h => h.trim());
  const tIdx = headers.indexOf("t");
  const curveNames = headers.filter((h) => h !== "t");

  const t: number[] = [];
  const curves: Record<string, number[]> = {};
  curveNames.forEach((c) => (curves[c] = []));

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map(x => x.trim());
    if (!cols.length) continue;
    const tVal = Number(cols[tIdx]);
    if (!Number.isNaN(tVal)) t.push(tVal);
    curveNames.forEach((c) => {
      const idx = headers.indexOf(c);
      const v = Number(cols[idx]);
      curves[c].push(Number.isNaN(v) ? 0 : v);
    });
  }
  return { t, curves };
}

export async function GET() {
  const reportsDir = process.env.AI_REPORTS_DIR || "";
  const modelDir = process.env.AI_MODEL_DIR || "";

  const csvPath = path.join(reportsDir, "walkforward_curves.csv");
  const metricsPathJson = path.join(modelDir, "metrics.json");

  const csv = safeRead(csvPath);
  const payload: any = { t: [], curves: {}, metrics: null };

  if (csv) {
    try {
      const { t, curves } = parseCSV(csv);
      payload.t = t;
      payload.curves = curves;
    } catch (err) {
      payload.error = "Failed to parse CSV: " + (err as Error).message;
    }
  } else {
    payload.error = "CSV not found at: " + csvPath;
  }

  const metricsText = safeRead(metricsPathJson);
  if (metricsText) {
    try {
      payload.metrics = JSON.parse(metricsText);
    } catch {}
  }

  return NextResponse.json(payload);
}
