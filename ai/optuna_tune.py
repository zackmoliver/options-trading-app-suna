# time-series CV + Optuna for LightGBM; logs best params and a new summary
import json, time
from pathlib import Path
import numpy as np
import pandas as pd
import optuna
from lightgbm import LGBMRegressor
from pipeline.backtest import Config, load_panel, ta_features, compute_labels, time_splits, simulate, _hash_config

def objective(trial, cfg):
    params = dict(cfg["model"]["params"])
    params.update({
        "num_leaves": trial.suggest_int("num_leaves", 31, 127),
        "learning_rate": trial.suggest_float("learning_rate", 0.01, 0.2, log=True),
        "subsample": trial.suggest_float("subsample", 0.6, 1.0),
        "colsample_bytree": trial.suggest_float("colsample_bytree", 0.6, 1.0),
        "n_estimators": trial.suggest_int("n_estimators", 200, 1200),
    })

    panel = load_panel(cfg["data"]["prices_path"])
    panel = panel.loc[(panel.index.get_level_values(0) >= cfg["data"]["start"]) &
                      (panel.index.get_level_values(0) <= cfg["data"]["end"])]
    feats = ta_features(panel, Config(cfg))
    labels = compute_labels(panel, cfg["labels"]["horizon_days"]).rename(cfg["labels"]["label"])
    Xy = pd.concat([feats, labels], axis=1).dropna()
    dates = Xy.index.get_level_values(0).values

    all_preds = []
    for tr_dates, va_dates in time_splits(dates, cfg["cv"]["n_splits"], cfg["cv"]["purge_days"], cfg["cv"]["embargo_days"]):
        Xtr = Xy.loc[Xy.index.get_level_values(0).isin(tr_dates)].drop(columns=[cfg["labels"]["label"]])
        ytr = Xy.loc[Xy.index.get_level_values(0).isin(tr_dates), cfg["labels"]["label"]]
        Xva = Xy.loc[Xy.index.get_level_values(0).isin(va_dates)].drop(columns=[cfg["labels"]["label"]])

        model = LGBMRegressor(**params)
        model.fit(Xtr, ytr)
        all_preds.append(pd.Series(model.predict(Xva), index=Xva.index))

    preds = pd.concat(all_preds).sort_index()
    sim = simulate(panel, preds, Config(cfg))
    # maximize CAGR subject to drawdown penalty
    score = sim["CAGR"] - max(0, abs(sim["MaxDD"]) - 0.2) * 0.1
    return score

def run(config_path="ai/configs/exp_baseline.yaml"):
    cfg = Config.load(config_path).cfg
    np.random.seed(cfg.get("seed", 42))

    sampler = optuna.samplers.TPESampler(seed=cfg.get("seed", 42))
    study = optuna.create_study(direction="maximize", sampler=sampler)
    study.optimize(lambda t: objective(t, cfg), n_trials=cfg["optuna"]["n_trials"],
                   timeout=cfg["optuna"]["timeout_minutes"] * 60)

    best = study.best_params
    cfg["model"]["params"].update(best)
    out_dir = Path(cfg["reports"]["out_dir"]) / f"{int(time.time())}_optuna_{_hash_config(cfg)}"
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "best_params.json").write_text(json.dumps(best, indent=2))

    print("[BEST]", best)

if __name__ == "__main__":
    run()
