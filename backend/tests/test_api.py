from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_list_routes():
    r = client.get("/api/routes")
    assert r.status_code == 200
    assert len(r.json()) >= 1


def test_filter_by_mode():
    r = client.get("/api/routes", params={"mode": "metro"})
    assert r.status_code == 200
    assert all(x["mode"] == "metro" for x in r.json())


def test_invalid_mode_422():
    assert client.get("/api/routes", params={"mode": "ferry"}).status_code == 422


def test_prediction_ok():
    r = client.post("/api/predictions", json={"route_id": "M1", "stop_id": "S2"})
    assert r.status_code == 200
    assert r.json()["eta_minutes"] > 0


def test_prediction_unknown_route():
    r = client.post("/api/predictions", json={"route_id": "X", "stop_id": "S2"})
    assert r.status_code == 404


def test_prediction_unknown_stop():
    r = client.post("/api/predictions", json={"route_id": "M1", "stop_id": "S99"})
    assert r.status_code == 404
