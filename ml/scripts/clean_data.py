import json
from pathlib import Path
import numpy as np
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


def map_crowd_level(occupancy: float) -> str:
    if occupancy < 40:
        return "Low"
    if occupancy < 65:
        return "Medium"
    if occupancy <= 85:
        return "High"
    return "Very High"


def main() -> None:
    raw_path = DATA_DIR / "raw_crowding_data.csv"
    routes_path = DATA_DIR / "routes.csv"

    df = pd.read_csv(raw_path)
    routes_df = pd.read_csv(routes_path)[["route_id", "capacity"]]

    initial_rows = int(len(df))
    initial_nulls = int(df.isna().sum().sum())

    # 1. Zaman damgasini datetime formatina cevir ve sirala
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df = df.sort_values(["route_id", "stop_id", "timestamp"]).reset_index(drop=True)

    # 2. Mukerrer kayitlari kaldir
    before_dedup = len(df)
    df = df.drop_duplicates(subset=["route_id", "stop_id", "timestamp"], keep="first").reset_index(drop=True)
    duplicates_removed = int(before_dedup - len(df))

    # 3. Aykiri degerleri (0-100 disi) tespit et ve interpolasyon icin bosalt
    outlier_mask = df["occupancy_rate"].notna() & ((df["occupancy_rate"] < 0) | (df["occupancy_rate"] > 100))
    outliers_flagged = int(outlier_mask.sum())
    df.loc[outlier_mask, "occupancy_rate"] = np.nan

    # 4. Eksik hava durumu verilerini saat bazli doldur
    df = df.sort_values("timestamp")
    df["temperature"] = df["temperature"].ffill().bfill()
    df["precipitation"] = df["precipitation"].ffill().bfill()

    # 5. Eksik doluluk oranlarini hat-durak zaman serisinde interpolasyon ile doldur
    df = df.sort_values(["route_id", "stop_id", "timestamp"]).reset_index(drop=True)
    df["occupancy_rate"] = (
        df.groupby(["route_id", "stop_id"])["occupancy_rate"]
        .transform(lambda s: s.interpolate(method="linear").ffill().bfill())
    )
    df["occupancy_rate"] = np.round(df["occupancy_rate"].clip(0.0, 100.0), 1)

    # 6. Yolcu sayisi, zaman ozellikleri ve 4 seviyeli etiketi hesapla
    df = df.merge(routes_df, on="route_id", how="left")
    df["passenger_count"] = np.round(df["capacity"] * df["occupancy_rate"] / 100.0).astype(int)
    df["day_of_week"] = df["timestamp"].dt.dayofweek
    df["hour"] = df["timestamp"].dt.hour
    df["month"] = df["timestamp"].dt.month
    df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)
    df["crowd_level"] = df["occupancy_rate"].apply(map_crowd_level)

    df["record_id"] = np.arange(1, len(df) + 1)
    clean_cols = [
        "record_id",
        "route_id",
        "stop_id",
        "timestamp",
        "day_of_week",
        "hour",
        "month",
        "is_weekend",
        "temperature",
        "precipitation",
        "is_holiday",
        "occupancy_rate",
        "passenger_count",
        "crowd_level",
    ]
    clean_df = df[clean_cols].copy()

    counts_per_pair = clean_df.groupby(["route_id", "stop_id"]).size()
    is_synchronized = bool(counts_per_pair.nunique() == 1)

    clean_path = DATA_DIR / "clean_crowding_data.csv"
    clean_df.to_csv(clean_path, index=False)

    report = {
        "initial_rows": initial_rows,
        "final_rows": int(len(clean_df)),
        "duplicates_removed": duplicates_removed,
        "outliers_flagged_and_corrected": outliers_flagged,
        "initial_total_nulls": initial_nulls,
        "remaining_total_nulls": int(clean_df.isna().sum().sum()),
        "time_series_synchronized": is_synchronized,
        "rows_per_route_stop_pair": int(counts_per_pair.iloc[0]),
        "crowd_level_distribution": {
            str(k): int(v) for k, v in clean_df["crowd_level"].value_counts().items()
        },
    }

    report_path = DATA_DIR / "data_quality_report.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    print("=== VERI KALITE RAPORU ===")
    print(json.dumps(report, indent=2, ensure_ascii=False))
    print(f"\nTemiz veri seti kaydedildi: {clean_path}")


if __name__ == "__main__":
    main()
