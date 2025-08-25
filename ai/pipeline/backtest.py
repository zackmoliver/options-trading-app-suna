# ai/pipeline/backtest.py
from __future__ import annotations
import json, hashlib, time
from dataclasses import dataclass
from pathlib import Path
from typing import Dict

import numpy as np
import pandas as pd


# -------------------- helpers --------------------

def _hash_config(cfg: Dict) -> str:
    return hashlib.md5(json.dumps(cfg, sort_keys=True).encode()).hexdigest()[:8]

def _ensure_unique_mi(obj: pd.DataFrame | pd.Series, who: str = "obj"):
    """
    Ensure a 2-level MultiIndex (date, symbol) has no duplicates; keep last.
    If a plain index but columns contain date/symbol, rebuild the MI.
    """
    idx = obj.index
    if isinstance(idx, pd.MultiIndex) and idx.nlevels == 2:
        if idx.has_duplicates:
            obj = obj[~idx.duplicated(keep="last")]
    elif isinstance(obj, pd.DataFrame) and {"date", "symbol"}.issubset(obj.columns):
        obj = obj.set_index(["date", "symbol"])
    return obj

def _normalize_index(obj: pd.DataFrame | pd.Series) -> pd.DataFrame | pd.Series:
    """
    Force index names/types and sort. Expect exactly 2 levels (date, symbol).
    """
    idx = obj.index
    if not isinstance(idx, pd.MultiIndex) or idx.nlevels != 2:
        raise AssertionError("Expected MultiIndex (date, symbol).")
    dates = pd.to_datetime(idx.get_level_values(0)).tz_localize(None)
    syms  = idx.get_level_values(1).astype(str)
    obj.index = pd.MultiIndex.from_arrays([dates, syms], names=["date", "symbol"])
    return obj.sort_index()


# -------------------- config wrapper --------------------

@dataclass
class Config:
    cfg: Dict
    @staticmethod
    def load(p: str) -> "Config":
        import yaml
        with open(p, "r") as f:
            return Config(yaml.safe_load(f))
    def get(self, path: str, default=None):
        cur = self.cfg
        for k in path.split("."):
            if not isinstance(cur, dict):
                return default
            cur = cur.get(k, {})
        return cur or default


# -------------------- IO --------------------

def load_panel(prices_path: str) -> pd.DataFrame:
    """
    Load prices parquet and guarantee:
      - MultiIndex index exactly (date, symbol)
      - date tz-naive, symbol str
      - no duplicate (date, symbol) rows
      - has 'close' column (others optional)
    """
    df = pd.read_parquet(prices_path)

    if not isinstance(df.index, pd.MultiIndex) or df.index.nlevels != 2:
        if {"date", "symbol"}.issubset(df.columns):
            df = df.set_index(["date", "symbol"])
        else:
            raise AssertionError("prices must be MultiIndex (date, symbol) or have date/symbol columns.")

    df = _ensure_unique_mi(df, "prices")
    df = _normalize_index(df)

    if "close" not in df.columns:
        raise AssertionError("'close' column missing in prices.")

    # Fill optional columns if absent (keeps later code simple)
    for c in ["open", "high", "low", "volume"]:
        if c not in df.columns:
            df[c] = pd.NA

    return df


# -------------------- features & labels --------------------

def compute_labels(panel: pd.DataFrame, horizon: int) -> pd.Series:
    """
    Label = future return over 'horizon' days, aligned to t via shift(-horizon).
    """
    lbl = panel.groupby(level="symbol", group_keys=False)["close"].pct_change(horizon).shift(-horizon)
    lbl.name = "fwd_ret"
    lbl = _ensure_unique_mi(lbl, "labels")
    lbl = _normalize_index(lbl)
    return lbl

def ta_features(panel: pd.DataFrame, cfg: Config) -> pd.DataFrame:
    """
    Robust feature builder using wide (date × symbol) -> rolling -> stack.
    Avoids groupby/apply that can duplicate index level names.
    """
    panel = _normalize_index(_ensure_unique_mi(panel, "panel"))
    close = panel["close"].copy()
    close = _normalize_index(_ensure_unique_mi(close, "close"))

    # Wide view (rows: dates, cols: symbols)
    close_w = close.unstack("symbol").sortindex()

    out = {}

    # Returns windows (past pct changes)
    for w in cfg.get("features.returns_windows", [3, 5, 10, 20]):
        ret_w = close_w.pct_change(w).stack().rename(f"ret_{w}")
        out[f"ret_{w}"] = ret_w

    # Vol windows (std of 1-day returns)
    daily_ret_w = close_w.pct_change()
    for w in cfg.get("features.vol_windows", [10, 20]):
        vol_w = daily_ret_w.rolling(w, min_periods=w).std().stack().rename(f"vol_{w}")
        out[f"vol_{w}"] = vol_w

    # EMA ratio: ema/close - 1
    for w in cfg.get("features.ema_windows", [10, 20, 50]):
        ema_w = close_w.ewm(span=w, adjust=False).mean()
        ema_ratio = (ema_w / close_w - 1).stack().rename(f"ema_{w}")
        out[f"ema_{w}"] = ema_ratio

    # RSI
    for w in cfg.get("features.rsi_windows", [14]):
        delta = close_w.diff()
        gains = delta.clip(lower=0)
        losses = (-delta.clip(upper=0))
        avg_gain = gains.rolling(w, min_periods=w).mean()
        avg_loss = losses.rolling(w, min_periods=w).mean()
        rs = avg_gain / (avg_loss + 1e-12)
        rsi = (100 - 100 / (1 + rs)).stack().rename(f"rsi_{w}")
        out[f"rsi_{w}"] = rsi

    # Bollinger position
    bb_w = int(cfg.get("features.bb_window", 20))
    bb_k = float(cfg.get("features.bb_k", 2.0))
    ma = close_w.rolling(bb_w, min_periods=bb_w).mean()
    sd = close_w.rolling(bb_w, min_periods=bb_w).std()
    bb_pos = ((close_w - ma) / (bb_k * sd + 1e-12)).stack().rename("bb_pos")
    out["bb_pos"] = bb_pos

    feats = pd.concat(out.values(), axis=1)

    # SHIFT (remove lookahead) per symbol without changing index names
    shift_n = int(cfg.get("features.shift_bars", 1))
    if shift_n > 0:
        feats = feats.groupby(level="symbol", group_keys=False).shift(shift_n)

    feats = _normalize_index(_ensure_unique_mi(feats, "feats")).sort_index()
    return feats


# -------------------- CV & sizing --------------------

def time_splits(dates: np.ndarray, n_splits: int, purge_days: int, embargo_days: int):
    uniq = np.unique(dates)
    cuts = np.linspace(0.6, 0.95, n_splits)
    for frac in cuts:
        cut = int(len(uniq) * frac)
        train_end = max(0, cut - embargo_days)
        train_stop = max(0, train_end - purge_days)
        tr = uniq[:train_stop]
        va = uniq[train_end:]
        if len(tr) and len(va):
            yield (tr, va)

def position_sizer(scores: pd.Series, max_pos: float, max_gross: float) -> pd.Series:
    scores = _normalize_index(_ensure_unique_mi(scores, "scores"))
    ranks = scores.groupby(level="date", group_keys=False).rank(pct=True)
    picks = (ranks > 0.9).astype(float)  # top decile
    per_day_sum = picks.groupby(level="date").transform("sum").clip(lower=1.0)
    w = (picks / per_day_sum) * max_gross
    w = w.clip(upper=max_pos)
    return _normalize_index(_ensure_unique_mi(w, "weights"))


# -------------------- simulation --------------------

def simulate(panel: pd.DataFrame, preds: pd.Series, cfg: Config) -> Dict:
    trade_at = cfg.get("execution.trade_at", "next_open")
    com_bps = float(cfg.get("execution.commission_bps", 1.0))
    slp_bps = float(cfg.get("execution.slippage_bps", 2.0))
    max_pos = float(cfg.get("risk.max_position_weight", 0.05))
    max_gross = float(cfg.get("risk.max_gross_exposure", 1.0))

    if trade_at != "next_open":
        raise NotImplementedError("only next_open supported in this minimal sim")

    preds = _normalize_index(_ensure_unique_mi(preds, "preds"))
    w = position_sizer(preds, max_pos, max_gross)

    # daily returns (close-to-close proxy)
    rets = panel.groupby(level="symbol", group_keys=False)["close"].pct_change().rename("ret1")
    rets = _normalize_index(_ensure_unique_mi(rets, "rets"))

    # align by (date, symbol)
    w = w.reindex(rets.index, fill_value=0.0)
    port_ret = (w * rets).groupby(level="date").sum(min_count=1)

    # turnover & costs
    wchg = w.groupby(level="symbol", group_keys=False).diff().abs()
    turnover = wchg.groupby(level="date").sum(min_count=1).fillna(0.0)
    cost = (com_bps + slp_bps) / 1e4
    net = port_ret - turnover * cost

    eq = (1 + net.fillna(0)).cumprod()
    dd = eq / eq.cummax() - 1
    cagr = float(eq.iloc[-1] ** (252 / max(1, len(eq))) - 1) if len(eq) > 50 else float("nan")
    sharpe = float(np.sqrt(252) * net.mean() / (net.std() + 1e-12)) if net.notna().sum() > 2 else float("nan")

    return {
        "CAGR": cagr,
        "Sharpe": sharpe,
        "MaxDD": float(dd.min()) if len(dd) else float("nan"),
        "Equity_tail": [[str(d), float(v)] for d, v in eq.iloc[-10:].items()],
    }


# -------------------- runner --------------------

def run(config_path: str):
    cfg_all = Config.load(config_path).cfg
    tag = cfg_all["reports"]["tag"]
    out_dir = Path(cfg_all["reports"]["out_dir"]) / f"{int(time.time())}_{tag}_{_hash_config(cfg_all)}"
    out_dir.mkdir(parents=True, exist_ok=True)

    np.random.seed(cfg_all.get("seed", 42))

    # load & clip dates
    panel = load_panel(cfg_all["data"]["prices_path"])
    d0 = np.datetime64(cfg_all["data"]["start"])
    d1 = np.datetime64(cfg_all["data"]["end"])
    mask = (panel.index.get_level_values("date") >= d0) & (panel.index.get_level_values("date") <= d1)
    panel = panel.loc[mask]

    # features & labels
    feats = ta_features(panel, Config(cfg_all))
    labels = compute_labels(panel, cfg_all["labels"]["horizon_days"]).rename(cfg_all["labels"]["label"])
    feats = _normalize_index(_ensure_unique_mi(feats, "feats"))
    labels = _normalize_index(_ensure_unique_mi(labels, "labels"))

    Xy = pd.concat([feats, labels], axis=1).dropna()
    Xy = _normalize_index(_ensure_unique_mi(Xy, "Xy"))
    dates = Xy.index.get_level_values("date").values

    # model
    from lightgbm import LGBMRegressor
    model = LGBMRegressor(**cfg_all["model"]["params"])

    preds_list = []
    for tr_dates, va_dates in time_splits(
        dates, cfg_all["cv"]["n_splits"], cfg_all["cv"]["purge_days"], cfg_all["cv"]["embargo_days"]
    ):
        tr_mask = Xy.index.get_level_values("date").isin(tr_dates)
        va_mask = Xy.index.get_level_values("date").isin(va_dates)
        if not tr_mask.any() or not va_mask.any():
            continue

        Xtr = Xy.loc[tr_mask].drop(columns=[cfg_all["labels"]["label"]])
        ytr = Xy.loc[tr_mask, cfg_all["labels"]["label"]]
        Xva = Xy.loc[va_mask].drop(columns=[cfg_all["labels"]["label"]])

        if len(Xtr) == 0 or len(Xva) == 0:
            continue

        model.fit(Xtr, ytr)
        fold_pred = pd.Series(model.predict(Xva), index=Xva.index, name="pred")
        fold_pred = _normalize_index(_ensure_unique_mi(fold_pred, "fold_pred"))
        preds_list.append(fold_pred)

    if not preds_list:
        raise RuntimeError("No validation folds produced predictions; check date range and CV config.")

    preds = pd.concat(preds_list).sort_index()
    sim = simulate(panel, preds, Config(cfg_all))

    # safe JSON (convert any lingering non-serializable objects)
    def _json_converter(o):
        if isinstance(o, (pd.Timestamp, np.datetime64)):
            return str(o)
        return str(o)

    summary = {
        "config": cfg_all,
        "metrics": sim,
        "n_preds": int(preds.shape[0])
    }

    (out_dir / "summary.json").write_text(
        json.dumps(summary, indent=2, default=_json_converter)
    )

    print(f"[OK] Wrote {out_dir}/summary.json with metrics:", sim)


if __name__ == "__main__":
    import sys
    run(sys.argv[1] if len(sys.argv) > 1 else "ai/configs/exp_baseline.yaml")
