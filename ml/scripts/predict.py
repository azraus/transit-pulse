import json
import time
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "models" / "crowding_model.joblib"

_BUNDLE_CACHE: dict[str, Any] | None = None

CROWD_COLOR_MAP = {
    "Low": "green",
    "Medium": "yellow",
    "High": "orange",
    "Very High": "red",
}


def map_crowd_level(occupancy: float) -> str:
    if occupancy < 40:
        return "Low"
    if occupancy < 65:
        return "Medium"
    if occupancy <= 85:
        return "High"
    return "Very High"


def load_bundle(model_path: Path = MODEL_PATH) -> dict[str, Any]:
    global _BUNDLE_CACHE
    if _BUNDLE_CACHE is None:
        _BUNDLE_CACHE = joblib.load(model_path)
    return _BUNDLE_CACHE


def _normalize_date(day: date | datetime | str) -> date:
    if isinstance(day, str):
        return datetime.strptime(day, "%Y-%m-%d").date()
    if isinstance(day, datetime):
        return day.date()
    return day


def _build_feature_rows(
    bundle: dict[str, Any],
    route_id: int,
    stop_id: int,
    timestamps: list[datetime],
    temperature: float | None = None,
    precipitation: float | None = None,
    is_holiday: int = 0,
) -> pd.DataFrame:
    hist_lookup = bundle["hist_lookup"]
    global_mean = bundle["global_mean_occupancy"]
    weather_defaults = bundle["weather_defaults"]

    rows = []
    for ts in timestamps:
        dow = ts.weekday()
        hour = ts.hour
        is_weekend = 1 if dow >= 5 else 0
        default_w = weather_defaults.get(hour, {"temperature": 10.0, "precipitation": 0.0})

        temp_val = default_w["temperature"] if temperature is None else float(temperature)
        prec_val = default_w["precipitation"] if precipitation is None else float(precipitation)
        hist_avg = hist_lookup.get((int(route_id), int(stop_id), is_weekend, hour), global_mean)

        rows.append(
            {
                "route_id": int(route_id),
                "stop_id": int(stop_id),
                "day_of_week": dow,
                "hour": hour,
                "month": ts.month,
                "is_weekend": is_weekend,
                "hour_sin": float(np.sin(2 * np.pi * hour / 24.0)),
                "hour_cos": float(np.cos(2 * np.pi * hour / 24.0)),
                "dow_sin": float(np.sin(2 * np.pi * dow / 7.0)),
                "dow_cos": float(np.cos(2 * np.pi * dow / 7.0)),
                "temperature": temp_val,
                "precipitation": prec_val,
                "is_holiday": int(is_holiday),
                "hist_avg_occupancy": float(hist_avg),
            }
        )
    return pd.DataFrame(rows)[bundle["feature_cols"]]


def predict_hourly_occupancy(
    route_id: int,
    stop_id: int,
    day: date | datetime | str,
    hour: int,
    temperature: float | None = None,
    precipitation: float | None = None,
    is_holiday: int = 0,
) -> float:
    """Verilen hat, durak, gun ve saat icin tahmini doluluk yuzdesini (0.0-100.0) dondurur.

    Backend OccupancyFn = Callable[[int, int, dt.date, int], float] imzasiyla birebir uyumludur.
    """
    hour_int = int(hour)
    if not 0 <= hour_int <= 23:
        raise ValueError(f"hour 0-23 arasinda olmali, gelen: {hour}")

    target_date = _normalize_date(day)
    ts = datetime(target_date.year, target_date.month, target_date.day, hour_int, 0)

    bundle = load_bundle()
    X = _build_feature_rows(
        bundle, route_id, stop_id, [ts], temperature, precipitation, is_holiday
    )
    occ = float(np.clip(bundle["regressor"].predict(X)[0], 0.0, 100.0))
    return round(occ, 1)


def predict_hourly_range(
    route_id: int,
    stop_id: int,
    day: date | datetime | str,
    start_hour: int = 6,
    end_hour: int = 23,
    temperature: float | None = None,
    precipitation: float | None = None,
    is_holiday: int = 0,
) -> list[dict[str, Any]]:
    """[start_hour, end_hour] araligindaki tam saatler icin toplu yogunluk tahmin listesi dondurur."""
    start_h, end_h = int(start_hour), int(end_hour)
    if not (0 <= start_h <= end_h <= 23):
        raise ValueError(f"Gecersiz saat araligi: {start_hour}-{end_hour}")

    target_date = _normalize_date(day)
    timestamps = [
        datetime(target_date.year, target_date.month, target_date.day, h, 0)
        for h in range(start_h, end_h + 1)
    ]

    bundle = load_bundle()
    X = _build_feature_rows(
        bundle, route_id, stop_id, timestamps, temperature, precipitation, is_holiday
    )
    occ_preds = np.clip(bundle["regressor"].predict(X), 0.0, 100.0)
    proba_preds = bundle["classifier"].predict_proba(X)
    classes = list(bundle["classifier"].classes_)

    slots: list[dict[str, Any]] = []
    for idx, ts in enumerate(timestamps):
        occ = round(float(occ_preds[idx]), 1)
        level = map_crowd_level(occ)
        probs = {str(cls): round(float(p), 3) for cls, p in zip(classes, proba_preds[idx])}
        confidence = round(float(max(probs.get(level, 0.0), max(probs.values()))), 2)
        slots.append(
            {
                "timestamp": ts.strftime("%Y-%m-%d %H:%M"),
                "duration_minutes": 60,
                "predicted_occupancy": occ,
                "crowd_level": level,
                "color": CROWD_COLOR_MAP[level],
                "confidence_score": confidence,
            }
        )
    return slots


def predict_crowding(
    route_id: int,
    stop_id: int,
    date_str: str,
    time_str: str,
    temperature: float | None = None,
    precipitation: float | None = None,
    is_holiday: int = 0,
) -> dict[str, Any]:
    """Secilen saat ve +1, +3, +6 saat sonrasinin yogunluk tahminlerini dondurur."""
    t0 = time.perf_counter()
    bundle = load_bundle()
    regressor = bundle["regressor"]
    classifier = bundle["classifier"]
    classes = list(classifier.classes_)

    base_dt = datetime.strptime(f"{date_str} {time_str}", "%Y-%m-%d %H:%M")
    horizons = [0, 1, 3, 6]
    target_dts = [base_dt + timedelta(hours=h) for h in horizons]

    # Ayni gunun 06:00-23:00 arasi en sakin 3 saatini de hesapla
    day_dts = [base_dt.replace(hour=h, minute=0) for h in range(6, 24)]
    all_dts = target_dts + day_dts

    X_all = _build_feature_rows(
        bundle, route_id, stop_id, all_dts, temperature, precipitation, is_holiday
    )
    occ_preds = np.clip(regressor.predict(X_all), 0.0, 100.0)
    proba_preds = classifier.predict_proba(X_all)

    def format_slot(idx: int, dt: datetime, horizon_h: int | None = None) -> dict[str, Any]:
        occ = round(float(occ_preds[idx]), 1)
        level = map_crowd_level(occ)
        probs = {
            str(cls): round(float(p), 3)
            for cls, p in zip(classes, proba_preds[idx])
        }
        confidence = round(float(max(probs.get(level, 0.0), max(probs.values()))), 2)
        slot = {
            "timestamp": dt.strftime("%Y-%m-%d %H:%M"),
            "predicted_occupancy": occ,
            "crowd_level": level,
            "color": CROWD_COLOR_MAP[level],
            "confidence_score": confidence,
            "class_probabilities": probs,
        }
        if horizon_h is not None:
            slot["horizon_hours"] = horizon_h
        return slot

    current_slot = format_slot(0, target_dts[0])
    forecasts = [
        format_slot(i, target_dts[i], horizon_h=horizons[i])
        for i in range(1, len(horizons))
    ]

    # En sakin 3 saat (06:00 - 23:00)
    day_candidates = []
    for offset, dt in enumerate(day_dts):
        idx = len(target_dts) + offset
        day_candidates.append((float(occ_preds[idx]), dt.strftime("%H:%M")))
    day_candidates.sort(key=lambda x: x[0])
    suggested_times = [t for _, t in day_candidates[:3]]

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)

    return {
        "route_id": int(route_id),
        "stop_id": int(stop_id),
        "date": date_str,
        "time": time_str,
        "predicted_occupancy": current_slot["predicted_occupancy"],
        "crowd_level": current_slot["crowd_level"],
        "color": current_slot["color"],
        "confidence_score": current_slot["confidence_score"],
        "forecasts": forecasts,
        "suggested_times": suggested_times,
        "inference_time_ms": elapsed_ms,
    }


if __name__ == "__main__":
    sample = predict_crowding(
        route_id=1,
        stop_id=1,
        date_str="2026-04-06",
        time_str="08:30",
    )
    print(json.dumps(sample, indent=2, ensure_ascii=False))
