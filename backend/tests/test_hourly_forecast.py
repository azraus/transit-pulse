"""SCRUM-24: seçilen saat için +1/+3/+6 saat tahminleri (hourly_forecast)."""
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import ml_adapter

client = TestClient(app)
DAY = "2026-12-08"  # Salı


@pytest.fixture(autouse=True)
def baseline_only(monkeypatch):
    monkeypatch.setattr(ml_adapter, "day_occupancy", lambda *a, **k: None)


def post(start, end="23:00"):
    r = client.post(
        "/api/predictions",
        json={"route_id": 1, "stop_id": 2, "date": DAY, "start_time": start, "end_time": end},
    )
    assert r.status_code == 200
    return r.json()


def test_forecast_has_four_offsets():
    body = post("10:30")
    fc = body["hourly_forecast"]
    assert [p["offset_hours"] for p in fc] == [0, 1, 3, 6]
    assert [p["timestamp"] for p in fc] == [f"{DAY} {h}:00" for h in ("10", "11", "13", "16")]
    assert fc[0]["predicted_occupancy"] == 55.0  # taban tablo, 10:00
    assert fc[0]["crowd_level"] == "Medium" and fc[0]["color"] == "yellow"
    assert fc[0]["duration_minutes"] == 60


def test_late_hour_drops_out_of_range_offsets():
    assert [p["offset_hours"] for p in post("20:00")["hourly_forecast"]] == [0, 1, 3]
    assert [p["offset_hours"] for p in post("23:00", "23:59")["hourly_forecast"]] == [0]


def test_no_range_means_no_forecast():
    r = client.post("/api/predictions", json={"route_id": 1, "stop_id": 2})
    assert r.json()["hourly_forecast"] is None


def test_uses_ml_values(monkeypatch):
    fake = {h: float(h) for h in range(6, 24)}
    monkeypatch.setattr(ml_adapter, "day_occupancy", lambda *a, **k: fake)
    body = post("10:00")
    assert [p["predicted_occupancy"] for p in body["hourly_forecast"]] == [10.0, 11.0, 13.0, 16.0]
    assert body["occupancy_source"] == "ml"
