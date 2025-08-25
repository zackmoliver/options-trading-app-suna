// app/api/ai/reports/route.ts
import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

// Tiny CSV parser (no quoted-comma handling). Fine for our file shape.
function parseCsv(raw: string) {
  const lines = raw.trim().split(/\r?\n/);
  if (!lines.length) return [];
  const headers = lines[0].split(",").map((s) => s.trim());
  const rows: Record<string, string | number>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const cols = line.split(",").map((s) => s.trim());
    const obj: Record<string, string | number> = {};
    headers.forEach((h, idx) => {
      const v = cols[idx] ?? "";
      const n = Number(v);
      obj[h] = v !== "" && Number.isFinite(n) ? n : v;
    });
    rows.push(obj);
  }
  return rows;
}

export async function GET() {
  try {
    const base = process.env.AI_REPORTS_DIR;
    if (!base) {
      return NextResponse.json(
        { ok: false, error: "AI_REPORTS_DIR is not set in .env.local" },
        { status: 500 }
      );
    }

    const csvPath = path.join(base, "walkforward_curves.csv");

    if (!fs.existsSync(csvPath)) {
      return NextResponse.json(
        { ok: false, error: `File not found: ${csvPath}` },
        { status: 404 }
      );
    }

    const raw = fs.readFileSync(csvPath, "utf8");
    const rows = parseCsv(raw);

    return NextResponse.json({ ok: true, rows }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: String(err?.message || err) },
      { status: 500 }
    );
  }
}
