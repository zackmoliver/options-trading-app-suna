# ai/tools/build_prices.py
from pathlib import Path
import sys
import pandas as pd
import yaml

def load_cfg(p):
    with open(p, "r") as f:
        return yaml.safe_load(f)

def _normalize_cols(df: pd.DataFrame) -> pd.DataFrame:
    """Normalize price column names to lowercase: open, high, low, close, volume, adj_close."""
    colmap = {
        "Open": "open", "High": "high", "Low": "low", "Close": "close",
        "Adj Close": "adj_close", "AdjClose": "adj_close",
        "Volume": "volume",
        "open": "open", "high": "high", "low": "low", "close": "close",
        "adj close": "adj_close", "adjclose": "adj_close", "volume": "volume",
    }
    return df.rename(columns=lambda c: colmap.get(c, c))

def _multiindex_to_panel(df_wide: pd.DataFrame, tickers: list[str]) -> pd.DataFrame:
    """
    Handle MultiIndex columns from yfinance. Works for:
    - (ticker, field)
    - (field, ticker)
    (Names may be e.g. ('Ticker','Price') or ('Price','Ticker'), we ignore names.)
    """
    # Which level looks like tickers?
    lvl0_vals = set(map(str, df_wide.columns.get_level_values(0)))
    lvl1_vals = set(map(str, df_wide.columns.get_level_values(1)))
    tickers_upper = {t.upper() for t in tickers}

    lvl0_is_ticker = len({v.upper() for v in lvl0_vals} & tickers_upper) >= max(1, len(tickers) // 2)
    lvl1_is_ticker = len({v.upper() for v in lvl1_vals} & tickers_upper) >= max(1, len(tickers) // 2)

    if lvl0_is_ticker == lvl1_is_ticker:
        # Ambiguous: fall back by assuming level 0 is ticker, which matches most yfinance versions
        ticker_level = 0
        field_level = 1
    else:
        ticker_level = 0 if lvl0_is_ticker else 1
        field_level = 1 - ticker_level

    # Build per-ticker frames safely with xs (no stacking/unstable recoding)
    frames = []
    available_tickers = sorted(set(map(str, df_wide.columns.get_level_values(ticker_level))))
    for t in available_tickers:
        # Only keep tickers we asked for (case-insensitive)
        if t.upper() not in tickers_upper:
            continue

        # Slice columns belonging to this ticker
        sub = df_wide.xs(t, axis=1, level=ticker_level, drop_level=True).copy()
        # sub now has columns of "fields"
        sub = _normalize_cols(sub)

        # Keep known fields if present
        keep = [c for c in ["open", "high", "low", "close", "adj_close", "volume"] if c in sub.columns]
        if not keep:
            # Some feeds only return Close/Volume — still accept if at least 'close'
            if "close" in sub.columns:
                keep = ["close"]
            else:
                continue
        sub = sub[keep]

        # Move index date to a column
        sub = sub.reset_index()
        # Normalize the date column name to 'date'
        if "Date" in sub.columns:
            sub = sub.rename(columns={"Date": "date"})
        elif "date" not in sub.columns:
            sub = sub.rename(columns={sub.columns[0]: "date"})

        sub["symbol"] = t
        frames.append(sub)

    if not frames:
        raise ValueError("Could not extract any ticker frames from MultiIndex columns.")

    df = pd.concat(frames, ignore_index=True)

    # Final tidy-up
    df["date"] = pd.to_datetime(df["date"]).dt.tz_localize(None)
    # Ensure core fields exist; if some missing, fill with NaN (backtester mainly needs 'close')
    for c in ["open", "high", "low", "close", "volume"]:
        if c not in df.columns:
            df[c] = pd.NA

    df = df[["date", "symbol", "open", "high", "low", "close", "volume"]]
    df = df.set_index(["date", "symbol"]).sort_index()
    return df

def _single_to_panel(df_wide: pd.DataFrame, tickers: list[str]) -> pd.DataFrame:
    """Handle single-ticker (flat columns) output."""
    df = df_wide.reset_index()
    if "Date" in df.columns:
        df = df.rename(columns={"Date": "date"})
    elif "date" not in df.columns:
        df = df.rename(columns={df.columns[0]: "date"})
    df = _normalize_cols(df)
    sym = tickers[0] if tickers else "<SINGLE>"
    for c in ["open", "high", "low", "close", "volume"]:
        if c not in df.columns:
            df[c] = pd.NA
    df["symbol"] = sym
    df = df[["date", "symbol", "open", "high", "low", "close", "volume"]]
    df["date"] = pd.to_datetime(df["date"]).dt.tz_localize(None)
    df = df.set_index(["date", "symbol"]).sort_index()
    return df

def wide_to_panel(df_wide: pd.DataFrame, tickers: list[str]) -> pd.DataFrame:
    if df_wide is None or (isinstance(df_wide, pd.DataFrame) and df_wide.empty):
        raise ValueError("yfinance returned an empty DataFrame — check tickers/date range/network.")
    if isinstance(df_wide.columns, pd.MultiIndex):
        return _multiindex_to_panel(df_wide, tickers)
    else:
        return _single_to_panel(df_wide, tickers)

def main(cfg_path):
    cfg = load_cfg(cfg_path)
    start = cfg["data"]["start"]
    end   = cfg["data"]["end"]
    uni_path = cfg["data"]["universe_list_file"]
    out_path = cfg["data"]["prices_path"]

    tickers = [t.strip() for t in Path(uni_path).read_text().splitlines() if t.strip()]
    if not tickers:
        print("[ERR] universe.txt is empty.")
        sys.exit(1)

    try:
        import yfinance as yf
    except Exception:
        print("[ERR] Please install yfinance: pip install yfinance")
        raise

    print(f"[INFO] Downloading {len(tickers)} tickers from {start} to {end} ...")
    df_wide = yf.download(
        tickers,
        start=start,
        end=end,
        group_by="ticker",      # tends to create MultiIndex
        auto_adjust=False,
        progress=False,
        threads=True,
    )

    panel = wide_to_panel(df_wide, tickers)

    out = Path(out_path)
    out.parent.mkdir(parents=True, exist_ok=True)

    try:
        panel.to_parquet(out, engine="pyarrow")
    except Exception:
        panel.to_parquet(out)

    n_syms = panel.index.get_level_values(1).nunique()
    print(f"[OK] Wrote {out} with shape {panel.shape} and {n_syms} symbols.")

if __name__ == "__main__":
    cfg_p = sys.argv[1] if len(sys.argv) > 1 else "ai/configs/exp_baseline.yaml"
    main(cfg_p)
