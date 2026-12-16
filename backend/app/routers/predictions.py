from datetime import datetime

from fastapi import APIRouter, HTTPException

from app.data import get_route
from app.schemas import PredictionRequest, PredictionResponse
from app.services.predictor import (
    crowding_slot, find_calmest_slots, hourly_forecast, hourly_occupancy, occupancy_source,
    predict_eta,
)

router = APIRouter(prefix="/api", tags=["predictions"])


@router.post("/predictions", response_model=PredictionResponse)
def create_prediction(body: PredictionRequest):
    route = get_route(body.route_id)
    if route is None:
        raise HTTPException(404, f"Rota bulunamadı: {body.route_id}")
    if not any(s.id == body.stop_id for s in route.stops):
        raise HTTPException(404, f"Durak bu rotada yok: {body.stop_id}")
    now = body.requested_at or datetime.now()
    result = predict_eta(route, body.stop_id, now)
    if body.date is not None:
        departure_occupancy = hourly_occupancy(body.route_id, body.stop_id, body.date, body.start_time.hour)
        result.departure = crowding_slot(body.date, body.start_time, departure_occupancy)
        result.hourly_forecast = hourly_forecast(
            body.route_id, body.stop_id, body.date, body.start_time
        )
        result.calmest_slots = find_calmest_slots(
            body.route_id, body.stop_id, body.date, body.start_time, body.end_time
        )
        result.occupancy_source = occupancy_source(body.route_id, body.stop_id, body.date)
    return result