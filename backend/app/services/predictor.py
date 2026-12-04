from datetime import datetime, timedelta

from app.schemas import PredictionResponse, Route

MODEL_VERSION = "baseline-0.1"
BASE_MIN_PER_STOP = {"metro": 2.0, "bus": 4.0, "tram": 3.0}


def predict_eta(route: Route, stop_id: str, now: datetime) -> PredictionResponse:
    
    idx = next(i for i, s in enumerate(route.stops) if s.id == stop_id)
    eta = (idx + 1) * BASE_MIN_PER_STOP[route.mode]
    rush = now.hour in (7, 8, 9, 17, 18, 19)
    if rush:
        eta *= 1.3
    return PredictionResponse(
        route_id=route.id,
        stop_id=stop_id,
        predicted_arrival=now + timedelta(minutes=eta),
        eta_minutes=round(eta, 1),
        confidence=0.5 if rush else 0.6,
        model_version=MODEL_VERSION,
    )
