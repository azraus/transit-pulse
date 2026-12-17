from typing import Literal

from fastapi import APIRouter, Query

from app.data import ROUTES
from app.schemas import Route

router = APIRouter(prefix="/api", tags=["routes"])


@router.get("/routes", response_model=list[Route])
def list_routes(mode: Literal["bus", "metro", "tram"] | None = Query(default=None)):
    if mode:
        return [r for r in ROUTES if r.mode == mode]
    return ROUTES
