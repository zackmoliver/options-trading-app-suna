// app/api/ai/reports/route.ts
import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Get the path from environment or default to reports/wf_v1
    const reportsDir =
      process.env.AI_REPORTS_DIR ||
      path.join(process.cwd(), "autotrader_ai", "reports", "wf_v1");
    const csvPath = path.join(reportsDir, "walkforward_curves.csv");

    // Read and parse CSV
    const raw = await fs.readFile(csvPath, "utf8");
    const lines = raw.trim().split(/\r?\n/);
    const header = lines[0].split(",");

    const tIndex = header.indexOf("t");
    const curve1Index = header.indexOf("curve1");
    const curve2Index = header.indexOf("curve2");
    const curve3Index = header.indexOf("curve3");

    const rows = lines.slice(1).map((line) => {
      const parts = line.split(",");
      return {
        t: Number(parts[tIndex]),
        curve1: Number(parts[curve1Index]),
        curve2: Number(parts[curve2Index]),
        curve3: Number(parts[curve3Index]),
      };
    });

    return NextResponse.json({ ok: true, rows });
  } catch (err: unknown) {
    console.error("Error loading reports:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to load AI reports" },
      { status: 500 }
    );
  }
}
