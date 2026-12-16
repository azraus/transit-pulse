"""Rota ve durak verisi ml/data/*.csv dosyalarından okunur.

ID'ler ML modeliyle birebir aynıdır (route_id, stop_id).
"""
import csv
from functools import lru_cache
from pathlib import Path

from app.schemas import Route, Stop

DATA_DIR = Path(__file__).resolve().parents[2] / "ml" / "data"


def _read(name: str) -> list[dict]:
    with open(DATA_DIR / name, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


@lru_cache(maxsize=1)
def load_routes() -> list[Route]:
    stops = {int(s["stop_id"]): s for s in _read("stops.csv")}
    order: dict[int, list[tuple[int, int]]] = {}
    for rs in _read("route_stops.csv"):
        order.setdefault(int(rs["route_id"]), []).append(
            (int(rs["stop_order"]), int(rs["stop_id"]))
        )
    routes = []
    for r in _read("routes.csv"):
        rid = int(r["route_id"])
        route_stops = [
            Stop(
                id=sid,
                name=stops[sid]["stop_name"],
                lat=float(stops[sid]["latitude"]),
                lon=float(stops[sid]["longitude"]),
            )
            for _, sid in sorted(order.get(rid, []))
        ]
        routes.append(
            Route(
                id=rid,
                short_name=r["line_code"],
                long_name=r["route_name"],
                mode=r["transport_type"],
                stops=route_stops,
            )
        )
    return routes


ROUTES: list[Route] = load_routes()


def get_route(route_id: int) -> Route | None:
    return next((r for r in ROUTES if r.id == route_id), None)
