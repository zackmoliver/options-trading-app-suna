# Quick leakage sanity checks
import pandas as pd
import numpy as np

def check_alignment(features: pd.DataFrame, labels: pd.Series):
    # Should be near-zero immediate correlation if features are properly shifted
    aligned = features.join(labels, how="inner").dropna()
    corrs = aligned.corr()[labels.name].drop(labels.name).sort_values(ascending=False).head(10)
    print("Top immediate correlations to label (shouldn't be suspiciously high):")
    print(corrs)

def check_scaler_leakage(X_train: pd.DataFrame, X_test: pd.DataFrame):
    # If you scale, fit only on train; here we just compare means/stds as a proxy
    m_train, s_train = X_train.mean(), X_train.std()
    m_test, s_test = X_test.mean(), X_test.std()
    drift = ((m_test - m_train).abs() / (s_train.replace(0, np.nan))).fillna(0)
    print("Potential drift/leak signals (z-diff):")
    print(drift.sort_values(ascending=False).head(10))
