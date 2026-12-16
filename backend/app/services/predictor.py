import datetime as dt
from typing import Callable

from app.schemas import ForecastPoint, PredictionResponse, Route, TimeSlot
from app.services import ml_adapter

MODEL_VERSION = "baseline-0.3"  # ETA tahmini hâlâ taban hesap
BASE_MIN_PER_STOP = {"metro": 2.0, "bus": 4.0, "tram": 3.0}

# ml/scripts/predict.py ile aynı eşikler ve renkler
CROWD_COLOR_MAP = {"Low": "green", "Medium": "yellow", "High": "orange", "Very High": "red"}


def map_crowd_level(occupancy: float) -> str:
    if occupancy < 40:
        return "Low"
    if occupancy < 65:
        return "Medium"
    if occupancy <= 85:
        return "High"
    return "Very High"


# Taban doluluk tablosu (% , hafta içi). Model 06:00-23:00 arasını kapsıyor.
HOURLY_OCCUPANCY = {
    6: 40, 7: 75, 8: 95, 9: 80, 10: 55, 11: 50,
    12: 60, 13: 60, 14: 50, 15: 50, 16: 65, 17: 90,
    18: 95, 19: 75, 20: 50, 21: 40, 22: 30, 23: 20,
}
WEEKDAY_TO_WEEKEND = 0.8

OccupancyFn = Callable[[int, int, dt.date, int], float]


def baseline_occupancy(day: dt.date, hour: int) -> float:
    """Model yoksa kullanılan sabit tablo."""
    value = HOURLY_OCCUPANCY[hour]
    if day.weekday() >= 5:
        value *= WEEKDAY_TO_WEEKEND
    return round(float(value), 1)


def hourly_occupancy(route_id: int, stop_id: int, day: dt.date, hour: int) -> float:
    """Verilen gün ve saat için doluluk yüzdesi (0-100).

    Önce Furkan'ın modeli (ml/scripts/predict.py), model yüklenemezse taban tablo.
    """
    ml = ml_adapter.day_occupancy(route_id, stop_id, day)
    if ml is not None:
        return ml[hour]
    return baseline_occupancy(day, hour)


def occupancy_source(route_id: int, stop_id: int, day: dt.date) -> str:
    """Doluluk değerlerinin kaynağı: "ml" ya da "baseline"."""
    return "ml" if ml_adapter.day_occupancy(route_id, stop_id, day) is not None else "baseline"


def predict_eta(route: Route, stop_id: int, now: dt.datetime) -> PredictionResponse:
    """Taban tahmin: durak sırası x ortalama süre + yoğun saat cezası."""
    idx = next(i for i, s in enumerate(route.stops) if s.id == stop_id)
    eta = (idx + 1) * BASE_MIN_PER_STOP[route.mode]
    rush = now.hour in (7, 8, 9, 17, 18, 19)
    if rush:
        eta *= 1.3
    return PredictionResponse(
        route_id=route.id,
        stop_id=stop_id,
        predicted_arrival=now + dt.timedelta(minutes=eta),
        eta_minutes=round(eta, 1),
        confidence=0.5 if rush else 0.6,
        model_version=MODEL_VERSION,
    )


def crowding_slot(day: dt.date, time: dt.time, occupancy: float) -> TimeSlot:
    level = map_crowd_level(occupancy)
    return TimeSlot(
        timestamp=f"{day.isoformat()} {time:%H:%M}",
        predicted_occupancy=occupancy,
        crowd_level=level,
        color=CROWD_COLOR_MAP[level],
    )


def find_calmest_slots(
    route_id: int,
    stop_id: int,
    day: dt.date,
    start: dt.time,
    end: dt.time,
    n: int = 3,
    occupancy_fn: OccupancyFn = hourly_occupancy,
) -> list[TimeSlot]:
    """[start, end) aralığındaki tam saatler (HH:00) arasından en sakin n tanesi.

    Model saat başı tahmin ürettiği için dilimler tam saatlerdir (08:00, 09:00...).
    Sıralama: doluluk artan, eşitlikte erken saat önce. 06:00-23:00 dışı saat yok.
    """
    start_min = start.hour * 60 + start.minute
    end_min = end.hour * 60 + end.minute
    candidates: list[tuple[float, int]] = []
    for hour in range(6, 24):
        if start_min <= hour * 60 < end_min:
            candidates.append((occupancy_fn(route_id, stop_id, day, hour), hour))
    candidates.sort()
    return [crowding_slot(day, dt.time(hour), occ) for occ, hour in candidates[:n]]


FORECAST_OFFSETS = (0, 1, 3, 6)


def hourly_forecast(
    route_id: int,
    stop_id: int,
    day: dt.date,
    start: dt.time,
    offsets: tuple[int, ...] = FORECAST_OFFSETS,
    occupancy_fn: OccupancyFn = hourly_occupancy,
) -> list[ForecastPoint]:
    """Seçilen saatten +0/+1/+3/+6 saat sonraki doluluk (grafik için).

    Model 06:00-23:00 arasını tahmin eder; bu aralığa ya da aynı güne düşmeyen
    saatler listeden çıkarılır.
    """
    points = []
    for off in offsets:
        hour = start.hour + off
        if not 6 <= hour <= 23:
            continue
        occ = occupancy_fn(route_id, stop_id, day, hour)
        slot = crowding_slot(day, dt.time(hour), occ)
        points.append(ForecastPoint(offset_hours=off, **slot.model_dump()))
    return points
