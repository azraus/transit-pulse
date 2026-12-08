from fastapi.testclient import TestClient

from app.main import app
from app.services.predictor import map_crowd_level

client = TestClient(app)

BASE = {"route_id": 1, "stop_id": 2}
WEEKDAY = "2026-12-08"  # Salı
SATURDAY = "2026-12-12"


def rng(day, start, end):
    return {**BASE, "date": day, "start_time": start, "end_time": end}


def test_list_routes():
    r = client.get("/api/routes")
    assert r.status_code == 200
    assert len(r.json()) >= 1
    assert isinstance(r.json()[0]["id"], int)


def test_filter_by_mode():
    r = client.get("/api/routes", params={"mode": "metro"})
    assert r.status_code == 200
    assert all(x["mode"] == "metro" for x in r.json())


def test_invalid_mode_422():
    assert client.get("/api/routes", params={"mode": "ferry"}).status_code == 422


def test_prediction_ok():
    r = client.post("/api/predictions", json=BASE)
    assert r.status_code == 200
    assert r.json()["eta_minutes"] > 0


def test_prediction_unknown_route():
    r = client.post("/api/predictions", json={**BASE, "route_id": 999})
    assert r.status_code == 404


def test_prediction_unknown_stop():
    r = client.post("/api/predictions", json={**BASE, "stop_id": 999})
    assert r.status_code == 404


# --- ST-06: en sakin 3 zaman dilimi ---


def test_map_crowd_level_matches_ml_thresholds():
    assert map_crowd_level(39.9) == "Low"
    assert map_crowd_level(40) == "Medium"
    assert map_crowd_level(64.9) == "Medium"
    assert map_crowd_level(65) == "High"
    assert map_crowd_level(85) == "High"
    assert map_crowd_level(85.1) == "Very High"


def test_no_range_means_no_slots():
    assert client.post("/api/predictions", json=BASE).json()["calmest_slots"] is None


def test_calmest_three_slots_weekday():
    r = client.post("/api/predictions", json=rng(WEEKDAY, "06:00", "12:00"))
    assert r.status_code == 200
    slots = r.json()["calmest_slots"]
    assert [s["timestamp"] for s in slots] == [
        "2026-12-08 06:00",
        "2026-12-08 11:00",
        "2026-12-08 10:00",
    ]
    assert slots[0]["predicted_occupancy"] == 40.0
    assert slots[0]["crowd_level"] == "Medium"
    assert slots[0]["color"] == "yellow"
    assert slots[0]["duration_minutes"] == 60


def test_weekend_is_calmer():
    r = client.post("/api/predictions", json=rng(SATURDAY, "06:00", "12:00"))
    first = r.json()["calmest_slots"][0]
    assert first["predicted_occupancy"] == 32.0
    assert first["crowd_level"] == "Low"
    assert first["color"] == "green"


def test_fewer_than_three_slots_when_range_is_short():
    r = client.post("/api/predictions", json=rng(WEEKDAY, "10:00", "11:00"))
    assert [s["timestamp"] for s in r.json()["calmest_slots"]] == ["2026-12-08 10:00"]


def test_range_without_full_hour_point_gives_empty_list():
    r = client.post("/api/predictions", json=rng(WEEKDAY, "08:10", "08:50"))
    assert r.json()["calmest_slots"] == []


def test_partial_range_fields_422():
    r = client.post("/api/predictions", json={**BASE, "date": WEEKDAY, "start_time": "08:00"})
    assert r.status_code == 422


def test_end_not_after_start_422():
    assert client.post("/api/predictions", json=rng(WEEKDAY, "12:00", "08:00")).status_code == 422


def test_start_before_0600_422():
    assert client.post("/api/predictions", json=rng(WEEKDAY, "05:00", "10:00")).status_code == 422