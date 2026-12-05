from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class Stop(BaseModel):
    id: str
    name: str
    lat: float
    lon: float


class Route(BaseModel):
    id: str
    short_name: str
    long_name: str
    mode: Literal["bus", "metro", "tram"]
    stops: list[Stop]


class PredictionRequest(BaseModel):
    route_id: str
    stop_id: str
    requested_at: datetime | None = Field(
        default=None, description="Verilmezse sunucu zamanı kullanılır"
    )


class PredictionResponse(BaseModel):
    route_id: str
    stop_id: str
    predicted_arrival: datetime
    eta_minutes: float
    confidence: float = Field(ge=0, le=1)
    model_version: str
