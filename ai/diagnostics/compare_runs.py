# Diff two runs and flag common failure modes
import json, math
from pathlib import Path

def load_summary(p: str):
    p = Path(p)
    if p.is_dir():
        p = p / "summary.json"
    return json.loads(p.read_text())

def pct(a, b):
    if a == 0 or math.isnan(a) or math.isnan(b):
        return float("nan")
    return (b - a) / abs(a) * 100.0

def main(old_run, new_run):
    A = load_summary(old_run); B = load_summary(new_run)
    print("=== Compare Runs ===")
    print("Old:", old_run)
    print("New:", new_run)
    for k in ["CAGR", "Sharpe", "MaxDD"]:
        av = A["metrics"].get(k); bv = B["metrics"].get(k)
        print(f"{k:>6}: {av:.4f} -> {bv:.4f}  ({pct(av,bv):+.1f}%)")

    # Heuristics
    notes = []
    if B["metrics"]["CAGR"] < A["metrics"]["CAGR"] and B["metrics"]["Sharpe"] << A["metrics"]["Sharpe"]:
        notes.append("General degradation: check CV method, universe, and costs.")
    if abs(B["metrics"]["MaxDD"]) > 0.3 and B["metrics"]["Sharpe"] < 0.5:
        notes.append("High drawdown and low Sharpe: risk rules or turnover increased.")
    if A["config"]["cv"]["type"] != B["config"]["cv"]["type"]:
        notes.append("CV type changed; ensure time-based split with purge/embargo.")
    if A["config"]["execution"] != B["config"]["execution"]:
        notes.append("Execution costs/settings changed (commission/slippage/trade_at).")
    if A["config"]["features"] != B["config"]["features"]:
        notes.append("Feature set changed; re-run leakage checks.")

    print("\nDiagnostics:")
    for n in notes or ["No obvious red flags from config diff."]:
        print(" -", n)

if __name__ == "__main__":
    import sys
    if len(sys.argv) < 3:
        print("Usage: python ai/diagnostics/compare_runs.py <old_run_dir> <new_run_dir>")
        raise SystemExit(1)
    main(sys.argv[1], sys.argv[2])
