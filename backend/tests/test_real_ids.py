"""Aybüke (SCRUM-24): gerçek route/stop ID'leriyle ML cevabı gelmeli."""
import datetime as dt

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import ml_adapter

client = TestClient(app)


def test_routes_have_real_ids():
    routes = client.get("/api/routes").json()
    assert sorted(r["id"] for r in routes) == [1, 2, 3, 4, 5, 6]
    assert {r["mode"] for r in routes} == {"metro", "tram", "bus"}
    assert all(len(r["stops"]) == 5 for r in routes)


def test_every_real_route_stop_pair_uses_ml():
    day = dt.date(2026, 12, 8)
    if ml_adapter.day_occupancy(1, 1, day) is None:
        pytest.skip("ML modeli yüklenemedi")
    for r in client.get("/api/routes").json():
        for s in r["stops"]:
            body = client.post(
                "/api/predictions",
                json={"route_id": r["id"], "stop_id": s["id"], "date": "2026-12-08",
                      "start_time": "06:00", "end_time": "23:00"},
            ).json()
            assert body["occupancy_source"] == "ml", (r["id"], s["id"])
            assert len(body["calmest_slots"]) == 3
