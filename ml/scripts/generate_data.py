from pathlib import Path
import numpy as np
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

SEED = 42
rng = np.random.default_rng(SEED)

# 1. Hatlar (Proje Raporu 7.1 - Routes)
ROUTES = [
    {"route_id": 1, "route_name": "Kizilay - Batikent - OSB Metrosu", "transport_type": "metro", "city": "Ankara", "line_code": "M1-M2-M3", "capacity": 900, "base_load": 58},
    {"route_id": 2, "route_name": "Kizilay - Sehitler Metrosu", "transport_type": "metro", "city": "Ankara", "line_code": "M4", "capacity": 750, "base_load": 52},
    {"route_id": 3, "route_name": "ASTI - Dikimevi Ankaray", "transport_type": "tram", "city": "Ankara", "line_code": "A1", "capacity": 600, "base_load": 55},
    {"route_id": 4, "route_name": "Kizilay - Kirkkonaklar EGO", "transport_type": "bus", "city": "Ankara", "line_code": "114", "capacity": 100, "base_load": 48},
    {"route_id": 5, "route_name": "Batikent - Ulus - Kizilay EGO", "transport_type": "bus", "city": "Ankara", "line_code": "220", "capacity": 100, "base_load": 50},
    {"route_id": 6, "route_name": "Eryaman - Sogutozu - Kizilay EGO", "transport_type": "bus", "city": "Ankara", "line_code": "541", "capacity": 100, "base_load": 54},
]

# 2. Duraklar (Proje Raporu 7.1 - Stops)
STOPS = [
    {"stop_id": 1, "stop_name": "Kizilay", "latitude": 39.9208, "longitude": 32.8541, "zone": "Merkez", "stop_factor": 1.15},
    {"stop_id": 2, "stop_name": "Sihhiye", "latitude": 39.9289, "longitude": 32.8553, "zone": "Merkez", "stop_factor": 1.05},
    {"stop_id": 3, "stop_name": "Akkopru", "latitude": 39.9465, "longitude": 32.8256, "zone": "Yenimahalle", "stop_factor": 1.00},
    {"stop_id": 4, "stop_name": "Batikent", "latitude": 39.9693, "longitude": 32.7317, "zone": "Yenimahalle", "stop_factor": 0.96},
    {"stop_id": 5, "stop_name": "Ostim", "latitude": 39.9746, "longitude": 32.7495, "zone": "Yenimahalle", "stop_factor": 0.92},
    {"stop_id": 6, "stop_name": "AKM", "latitude": 39.9412, "longitude": 32.8427, "zone": "Altindag", "stop_factor": 1.02},
    {"stop_id": 7, "stop_name": "Meteoroloji", "latitude": 39.9690, "longitude": 32.8622, "zone": "Kecioren", "stop_factor": 0.95},
    {"stop_id": 8, "stop_name": "Dutluk", "latitude": 39.9835, "longitude": 32.8669, "zone": "Kecioren", "stop_factor": 0.90},
    {"stop_id": 9, "stop_name": "Sehitler", "latitude": 39.9922, "longitude": 32.8684, "zone": "Kecioren", "stop_factor": 0.85},
    {"stop_id": 10, "stop_name": "ASTI", "latitude": 39.9177, "longitude": 32.8127, "zone": "Cankaya", "stop_factor": 1.06},
    {"stop_id": 11, "stop_name": "Besevler", "latitude": 39.9329, "longitude": 32.8235, "zone": "Cankaya", "stop_factor": 1.04},
    {"stop_id": 12, "stop_name": "Kolej", "latitude": 39.9219, "longitude": 32.8624, "zone": "Cankaya", "stop_factor": 0.98},
    {"stop_id": 13, "stop_name": "Dikimevi", "latitude": 39.9261, "longitude": 32.8780, "zone": "Cankaya", "stop_factor": 0.92},
    {"stop_id": 14, "stop_name": "Guvenpark", "latitude": 39.9201, "longitude": 32.8529, "zone": "Merkez", "stop_factor": 1.12},
    {"stop_id": 15, "stop_name": "Esat", "latitude": 39.9087, "longitude": 32.8648, "zone": "Cankaya", "stop_factor": 0.96},
    {"stop_id": 16, "stop_name": "Gaziosmanpasa", "latitude": 39.8959, "longitude": 32.8698, "zone": "Cankaya", "stop_factor": 0.90},
    {"stop_id": 17, "stop_name": "Kirkkonaklar", "latitude": 39.8842, "longitude": 32.8851, "zone": "Cankaya", "stop_factor": 0.82},
    {"stop_id": 18, "stop_name": "Yenimahalle", "latitude": 39.9612, "longitude": 32.8104, "zone": "Yenimahalle", "stop_factor": 0.98},
    {"stop_id": 19, "stop_name": "Ulus", "latitude": 39.9416, "longitude": 32.8544, "zone": "Altindag", "stop_factor": 1.10},
    {"stop_id": 20, "stop_name": "Eryaman", "latitude": 39.9781, "longitude": 32.6335, "zone": "Etimesgut", "stop_factor": 0.94},
    {"stop_id": 21, "stop_name": "Etimesgut", "latitude": 39.9455, "longitude": 32.6710, "zone": "Etimesgut", "stop_factor": 0.96},
    {"stop_id": 22, "stop_name": "Sogutozu", "latitude": 39.9136, "longitude": 32.8087, "zone": "Cankaya", "stop_factor": 1.08},
    {"stop_id": 23, "stop_name": "Milli Kutuphane", "latitude": 39.9163, "longitude": 32.8266, "zone": "Cankaya", "stop_factor": 1.03},
]

# 3. Hat-Durak Eslesmeleri (Proje Raporu 7.1 - RouteStops)
ROUTE_STOPS_MAP = {
    1: [1, 2, 3, 4, 5],
    2: [1, 6, 7, 8, 9],
    3: [10, 11, 1, 12, 13],
    4: [1, 14, 15, 16, 17],
    5: [4, 18, 19, 2, 1],
    6: [20, 21, 22, 23, 1],
}

HOLIDAY_DATES = {
    "2026-01-01",
    "2026-03-20",
    "2026-03-21",
    "2026-03-22",
}

WEEKDAY_HOUR_EFFECT = {
    6: -24, 7: 14, 8: 28, 9: 18, 10: -4, 11: -8,
    12: 4, 13: 2, 14: -6, 15: -2, 16: 12, 17: 26,
    18: 30, 19: 16, 20: -2, 21: -14, 22: -22, 23: -28,
}

WEEKEND_HOUR_EFFECT = {
    6: -32, 7: -26, 8: -18, 9: -10, 10: -2, 11: 4,
    12: 10, 13: 14, 14: 16, 15: 14, 16: 12, 17: 10,
    18: 8, 19: 2, 20: -6, 21: -14, 22: -20, 23: -26,
}


def map_crowd_level(occupancy: float) -> str | None:
    if pd.isna(occupancy):
        return None
    if occupancy < 40:
        return "Low"
    if occupancy < 65:
        return "Medium"
    if occupancy <= 85:
        return "High"
    return "Very High"


def main() -> None:
    routes_df = pd.DataFrame(ROUTES)
    stops_df = pd.DataFrame(STOPS)

    route_stops_rows = []
    for route_id, stop_ids in ROUTE_STOPS_MAP.items():
        for order, stop_id in enumerate(stop_ids, start=1):
            route_stops_rows.append(
                {"route_id": route_id, "stop_id": stop_id, "stop_order": order}
            )
    route_stops_df = pd.DataFrame(route_stops_rows)

    routes_df[["route_id", "route_name", "transport_type", "city", "line_code", "capacity"]].to_csv(
        DATA_DIR / "routes.csv", index=False
    )
    stops_df[["stop_id", "stop_name", "latitude", "longitude", "zone"]].to_csv(
        DATA_DIR / "stops.csv", index=False
    )
    route_stops_df.to_csv(DATA_DIR / "route_stops.csv", index=False)

    all_hours = pd.date_range("2026-01-01 00:00:00", "2026-03-31 23:00:00", freq="h")
    operating_hours = all_hours[(all_hours.hour >= 6) & (all_hours.hour <= 23)]

    n_ts = len(operating_hours)
    day_index = np.arange(n_ts) / 18.0
    seasonal_temp = 2.0 + 0.11 * day_index + 4.5 * np.sin((operating_hours.hour - 8) * np.pi / 12)
    temperature = np.round(seasonal_temp + rng.normal(0, 2.2, size=n_ts), 1)
    rain_flag = rng.random(size=n_ts) < 0.22
    precipitation = np.where(rain_flag, np.round(rng.uniform(0.5, 12.0, size=n_ts), 1), 0.0)

    weather_df = pd.DataFrame({
        "timestamp": operating_hours,
        "temperature": temperature,
        "precipitation": precipitation,
        "is_holiday": operating_hours.strftime("%Y-%m-%d").isin(HOLIDAY_DATES).astype(int),
    })

    pairs_df = (
        route_stops_df
        .merge(routes_df[["route_id", "capacity", "base_load"]], on="route_id", how="left")
        .merge(stops_df[["stop_id", "stop_factor"]], on="stop_id", how="left")
    )

    df = pairs_df.merge(weather_df, how="cross")
    df["day_of_week"] = df["timestamp"].dt.dayofweek
    df["hour"] = df["timestamp"].dt.hour
    df["is_weekend"] = (df["day_of_week"] >= 5).astype(int)

    weekday_eff = df["hour"].map(WEEKDAY_HOUR_EFFECT)
    weekend_eff = df["hour"].map(WEEKEND_HOUR_EFFECT)
    hour_eff = np.where(df["is_weekend"] == 1, weekend_eff, weekday_eff)

    dow_eff = df["day_of_week"].map({0: 4, 1: 2, 2: 2, 3: 3, 4: 5, 5: -10, 6: -16})
    weather_eff = np.where(df["precipitation"] > 0, 9.5, 0.0) + np.where(df["temperature"] < 2, 3.5, 0.0)
    holiday_eff = np.where(df["is_holiday"] == 1, -20.0, 0.0)
    noise = rng.normal(0, 3.8, size=len(df))

    raw_occ = (df["base_load"] * df["stop_factor"]) + hour_eff + dow_eff + weather_eff + holiday_eff + noise
    df["occupancy_rate"] = np.round(np.clip(raw_occ, 5.0, 99.0), 1)
    df["passenger_count"] = np.round(df["capacity"] * df["occupancy_rate"] / 100.0).astype(float)
    df["crowd_level"] = df["occupancy_rate"].apply(map_crowd_level)

    raw_df = df[
        [
            "route_id",
            "stop_id",
            "timestamp",
            "temperature",
            "precipitation",
            "is_holiday",
            "occupancy_rate",
            "passenger_count",
            "crowd_level",
        ]
    ].copy()

    # Veri temizleme pipeline'ini test etmek icin kontrollu eksik/aykiri/mukerrer veri
    n = len(raw_df)
    missing_occ_idx = rng.choice(n, size=int(n * 0.015), replace=False)
    missing_temp_idx = rng.choice(n, size=int(n * 0.010), replace=False)
    missing_prec_idx = rng.choice(n, size=int(n * 0.010), replace=False)
    outlier_idx = rng.choice(n, size=int(n * 0.004), replace=False)

    raw_df.loc[missing_occ_idx, "occupancy_rate"] = np.nan
    raw_df.loc[missing_occ_idx, "passenger_count"] = np.nan
    raw_df.loc[missing_occ_idx, "crowd_level"] = None
    raw_df.loc[missing_temp_idx, "temperature"] = np.nan
    raw_df.loc[missing_prec_idx, "precipitation"] = np.nan

    half = len(outlier_idx) // 2
    raw_df.loc[outlier_idx[:half], "occupancy_rate"] = np.round(rng.uniform(115.0, 145.0, size=half), 1)
    raw_df.loc[outlier_idx[half:], "occupancy_rate"] = np.round(rng.uniform(-20.0, -3.0, size=len(outlier_idx) - half), 1)

    duplicates = raw_df.sample(frac=0.008, random_state=SEED)
    raw_df = pd.concat([raw_df, duplicates], ignore_index=True)
    raw_df = raw_df.sample(frac=1.0, random_state=SEED).reset_index(drop=True)
    raw_df.insert(0, "record_id", np.arange(1, len(raw_df) + 1))

    out_path = DATA_DIR / "raw_crowding_data.csv"
    raw_df.to_csv(out_path, index=False)

    print(f"Referans dosyalari olusturuldu: routes ({len(routes_df)}), stops ({len(stops_df)}), route_stops ({len(route_stops_df)})")
    print(f"Ham veri seti kaydedildi: {out_path} ({len(raw_df):,} satir)")


if __name__ == "__main__":
    main()
