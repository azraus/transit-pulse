import datetime as dt
from typing import Literal

from pydantic import BaseModel, Field, model_validator

# ML modeli 06:00-23:00 arası veriyle eğitildi (ml/README.md)
FIRST_HOUR = dt.time(6, 0)


class Stop(BaseModel):
    id: int
    name: str
    lat: float
    lon: float


class Route(BaseModel):
    id: int
    short_name: str
    long_name: str
    mode: Literal["bus", "metro", "tram"]
    stops: list[Stop]


class TimeSlot(BaseModel):
    """Alan adları ml/scripts/predict.py çıktısıyla aynı."""

    timestamp: str = Field(description='"YYYY-MM-DD HH:MM"')
    duration_minutes: int = 60
    predicted_occupancy: float = Field(ge=0, le=100)
    crowd_level: Literal["Low", "Medium", "High", "Very High"]
    color: Literal["green", "yellow", "orange", "red"]


class ForecastPoint(TimeSlot):
    """Seçilen saatten itibaren +N saat sonraki doluluk tahmini."""

    offset_hours: int = Field(description="0 = seçilen saat, 1, 3, 6")


class PredictionRequest(BaseModel):
    route_id: int
    stop_id: int
    requested_at: dt.datetime | None = Field(
        default=None, description="Verilmezse sunucu zamanı kullanılır"
    )
    # Sakin zaman aralığı için: üçü birlikte verilmeli
    date: dt.date | None = Field(default=None, description="YYYY-MM-DD")
    start_time: dt.time | None = Field(default=None, description="HH:MM, en erken 06:00")
    end_time: dt.time | None = Field(default=None, description="HH:MM")

    @model_validator(mode="after")
    def check_range(self):
        given = [self.date is not None, self.start_time is not None, self.end_time is not None]
        if any(given) and not all(given):
            raise ValueError("date, start_time ve end_time birlikte verilmeli")
        if all(given):
            if self.start_time < FIRST_HOUR:
                raise ValueError("start_time en erken 06:00 olabilir")
            if self.end_time <= self.start_time:
                raise ValueError("end_time, start_time'dan sonra olmalı")
        return self


class PredictionResponse(BaseModel):
    route_id: int
    stop_id: int
    predicted_arrival: dt.datetime
    eta_minutes: float
    confidence: float = Field(ge=0, le=1)
    model_version: str
    calmest_slots: list[TimeSlot] | None = Field(
        default=None, description="Aralık verildiyse en sakin 3 saat (en sakin önce)"
    )
    departure: TimeSlot | None = Field(default=None, description="Seçilen başlangıç saati için doluluk tahmini")
    occupancy_source: Literal["ml", "baseline"] | None = Field(
        default=None, description="Doluluk değerlerinin kaynağı (aralık verildiyse)"
    )
    hourly_forecast: list[ForecastPoint] | None = Field(
        default=None,
        description="Aralık verildiyse seçilen başlangıç saati için +0/+1/+3/+6 saat doluluk; "
        "06:00-23:00 dışına düşen saatler listede yoktur",
    )
