import json
import time
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    f1_score,
    mean_absolute_error,
    root_mean_squared_error,
)

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "clean_crowding_data.csv"
MODELS_DIR = BASE_DIR / "models"
MODELS_DIR.mkdir(parents=True, exist_ok=True)

CROWD_LABELS = ["Low", "Medium", "High", "Very High"]
NFR04_ACCURACY_THRESHOLD = 0.80

FEATURE_COLS = [
    "route_id",
    "stop_id",
    "day_of_week",
    "hour",
    "month",
    "is_weekend",
    "hour_sin",
    "hour_cos",
    "dow_sin",
    "dow_cos",
    "temperature",
    "precipitation",
    "is_holiday",
    "hist_avg_occupancy",
]


def map_crowd_level(occupancy: float) -> str:
    if occupancy < 40:
        return "Low"
    if occupancy < 65:
        return "Medium"
    if occupancy <= 85:
        return "High"
    return "Very High"


def add_cyclical_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["hour_sin"] = np.sin(2 * np.pi * df["hour"] / 24.0)
    df["hour_cos"] = np.cos(2 * np.pi * df["hour"] / 24.0)
    df["dow_sin"] = np.sin(2 * np.pi * df["day_of_week"] / 7.0)
    df["dow_cos"] = np.cos(2 * np.pi * df["day_of_week"] / 7.0)
    return df


def main() -> None:
    t0 = time.perf_counter()
    df = pd.read_csv(DATA_PATH)
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df = df.sort_values("timestamp").reset_index(drop=True)

    # 1. Kronolojik Train / Validation bolmesi (ilk %80 gun egitim, son %20 gun dogrulama)
    unique_dates = sorted(df["timestamp"].dt.date.unique())
    split_idx = int(len(unique_dates) * 0.80)
    split_date = unique_dates[split_idx]

    train_df = df[df["timestamp"].dt.date < split_date].copy()
    val_df = df[df["timestamp"].dt.date >= split_date].copy()

    # 2. Tarihsel ortalama doluluk ozelligi (sadece egitim setinden, data leakage yok)
    hist_lookup_df = (
        train_df.groupby(["route_id", "stop_id", "is_weekend", "hour"])["occupancy_rate"]
        .mean()
        .reset_index()
        .rename(columns={"occupancy_rate": "hist_avg_occupancy"})
    )
    global_mean = float(train_df["occupancy_rate"].mean())

    train_df = train_df.merge(
        hist_lookup_df, on=["route_id", "stop_id", "is_weekend", "hour"], how="left"
    )
    val_df = val_df.merge(
        hist_lookup_df, on=["route_id", "stop_id", "is_weekend", "hour"], how="left"
    )
    train_df["hist_avg_occupancy"] = train_df["hist_avg_occupancy"].fillna(global_mean)
    val_df["hist_avg_occupancy"] = val_df["hist_avg_occupancy"].fillna(global_mean)

    train_df = add_cyclical_features(train_df)
    val_df = add_cyclical_features(val_df)

    X_train = train_df[FEATURE_COLS]
    y_train_reg = train_df["occupancy_rate"]
    y_train_cls = train_df["crowd_level"]

    X_val = val_df[FEATURE_COLS]
    y_val_reg = val_df["occupancy_rate"]
    y_val_cls = val_df["crowd_level"]

    # 3. Random Forest Regressor (sayisal doluluk yuzdesi)
    print("RandomForestRegressor egitiliyor...")
    regressor = RandomForestRegressor(
        n_estimators=50,
        max_depth=12,
        min_samples_leaf=5,
        random_state=42,
        n_jobs=-1,
    )
    regressor.fit(X_train, y_train_reg)

    # 4. Random Forest Classifier (sinif olasiliklari ve confidence_score)
    print("RandomForestClassifier egitiliyor...")
    classifier = RandomForestClassifier(
        n_estimators=50,
        max_depth=12,
        min_samples_leaf=5,
        random_state=42,
        n_jobs=-1,
    )
    classifier.fit(X_train, y_train_cls)

    # 5. Dogrulama metrikleri (ST-04 / NFR-04)
    val_pred_occ = np.clip(regressor.predict(X_val), 0.0, 100.0)
    val_pred_cls_from_reg = [map_crowd_level(v) for v in val_pred_occ]
    val_pred_cls_direct = classifier.predict(X_val)

    mae = float(mean_absolute_error(y_val_reg, val_pred_occ))
    rmse = float(root_mean_squared_error(y_val_reg, val_pred_occ))

    acc_mapped = float(accuracy_score(y_val_cls, val_pred_cls_from_reg))
    f1_weighted = float(f1_score(y_val_cls, val_pred_cls_from_reg, average="weighted"))
    f1_macro = float(f1_score(y_val_cls, val_pred_cls_from_reg, average="macro"))

    acc_classifier = float(accuracy_score(y_val_cls, val_pred_cls_direct))
    f1_classifier_weighted = float(
        f1_score(y_val_cls, val_pred_cls_direct, average="weighted")
    )

    passed_nfr04 = bool(
        acc_mapped >= NFR04_ACCURACY_THRESHOLD
        and acc_classifier >= NFR04_ACCURACY_THRESHOLD
    )
    if not passed_nfr04:
        raise RuntimeError(
            f"NFR-04 dogruluk baraji gecilemedi! Mapped: {acc_mapped:.4f}, Classifier: {acc_classifier:.4f}"
        )

    # Inference icin varsayilan tablolar
    hist_lookup_dict = {
        (int(r.route_id), int(r.stop_id), int(r.is_weekend), int(r.hour)): round(
            float(r.hist_avg_occupancy), 2
        )
        for r in hist_lookup_df.itertuples(index=False)
    }
    weather_defaults_df = (
        df.groupby("hour")[["temperature", "precipitation"]].mean().reset_index()
    )
    weather_defaults = {
        int(r.hour): {
            "temperature": round(float(r.temperature), 1),
            "precipitation": round(float(r.precipitation), 1),
        }
        for r in weather_defaults_df.itertuples(index=False)
    }

    # 6. Model paketini sikistirarak kaydet
    model_bundle = {
        "regressor": regressor,
        "classifier": classifier,
        "feature_cols": FEATURE_COLS,
        "crowd_labels": CROWD_LABELS,
        "hist_lookup": hist_lookup_dict,
        "global_mean_occupancy": round(global_mean, 2),
        "weather_defaults": weather_defaults,
        "trained_at": time.strftime("%Y-%m-%d %H:%M:%S"),
    }

    model_path = MODELS_DIR / "crowding_model.joblib"
    joblib.dump(model_bundle, model_path, compress=3)
    model_size_mb = round(model_path.stat().st_size / (1024 * 1024), 2)

    elapsed = round(time.perf_counter() - t0, 2)
    cls_report = classification_report(
        y_val_cls, val_pred_cls_from_reg, labels=CROWD_LABELS, output_dict=True
    )

    metrics = {
        "model_type": "RandomForestRegressor + RandomForestClassifier",
        "split_date": str(split_date),
        "train_rows": int(len(train_df)),
        "validation_rows": int(len(val_df)),
        "mae": round(mae, 3),
        "rmse": round(rmse, 3),
        "accuracy": round(acc_mapped, 4),
        "accuracy_percent": round(acc_mapped * 100, 2),
        "f1_weighted": round(f1_weighted, 4),
        "f1_macro": round(f1_macro, 4),
        "classifier_accuracy": round(acc_classifier, 4),
        "classifier_f1_weighted": round(f1_classifier_weighted, 4),
        "nfr04_threshold": NFR04_ACCURACY_THRESHOLD,
        "nfr04_passed": passed_nfr04,
        "model_size_mb": model_size_mb,
        "training_seconds": elapsed,
        "per_class_f1": {
            label: round(float(cls_report[label]["f1-score"]), 4)
            for label in CROWD_LABELS
        },
    }

    metrics_path = MODELS_DIR / "model_metrics.json"
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2, ensure_ascii=False)

    print("\n=== MODEL DOGRULAMA METRIKLERI (ST-04 / NFR-04) ===")
    print(json.dumps(metrics, indent=2, ensure_ascii=False))
    print(f"\nModel kaydedildi: {model_path} ({model_size_mb} MB)")


if __name__ == "__main__":
    main()
