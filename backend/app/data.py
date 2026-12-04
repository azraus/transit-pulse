
from app.schemas import Route, Stop

ROUTES: list[Route] = [
    Route(
        id="M1", short_name="M1", long_name="Kızılay - Batıkent", mode="metro",
        stops=[
            Stop(id="S1", name="Kızılay", lat=39.9208, lon=32.8541),
            Stop(id="S2", name="Demirtepe", lat=39.9310, lon=32.8350),
            Stop(id="S3", name="Batıkent", lat=39.9680, lon=32.7300),
        ],
    ),
    Route(
        id="B413", short_name="413", long_name="Ulus - ODTÜ", mode="bus",
        stops=[
            Stop(id="S10", name="Ulus", lat=39.9420, lon=32.8540),
            Stop(id="S11", name="Kızılay", lat=39.9208, lon=32.8541),
            Stop(id="S12", name="ODTÜ", lat=39.8910, lon=32.7780),
        ],
    ),
]


def get_route(route_id: str) -> Route | None:
    return next((r for r in ROUTES if r.id == route_id), None)
