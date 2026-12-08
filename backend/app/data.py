"""Geçici bellek içi örnek veri.

ID'ler ML modeliyle aynı türde (sayı). Gerçek route_id/stop_id değerleri
ml/data/routes.csv ve stops.csv içinde, ileride buradan okunacak.
"""
from app.schemas import Route, Stop

ROUTES: list[Route] = [
    Route(
        id=1, short_name="M1", long_name="Kızılay - Batıkent", mode="metro",
        stops=[
            Stop(id=1, name="Kızılay", lat=39.9208, lon=32.8541),
            Stop(id=2, name="Demirtepe", lat=39.9310, lon=32.8350),
            Stop(id=3, name="Batıkent", lat=39.9680, lon=32.7300),
        ],
    ),
    Route(
        id=2, short_name="114", long_name="Ulus - ODTÜ", mode="bus",
        stops=[
            Stop(id=4, name="Ulus", lat=39.9420, lon=32.8540),
            Stop(id=5, name="Kızılay", lat=39.9208, lon=32.8541),
            Stop(id=6, name="ODTÜ", lat=39.8910, lon=32.7780),
        ],
    ),
]


def get_route(route_id: int) -> Route | None:
    return next((r for r in ROUTES if r.id == route_id), None)
