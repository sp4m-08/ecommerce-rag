from apps.api.app import create_app as create_api_app
from apps.chat.app import create_app as create_chat_app


def test_api_health():
    client = create_api_app().test_client()
    response = client.get("/healthz")
    assert response.status_code == 200
    assert response.json == {"service": "api", "status": "ok"}
    assert client.get("/api/openapi.json").json["info"]["title"] == "Electronics Store API"


def test_chat_health():
    response = create_chat_app().test_client().get("/healthz")
    assert response.status_code == 200
    assert response.json == {"service": "chat", "status": "ok"}


def test_compatibility_route_validates_and_returns_rule_results():
    client = create_api_app().test_client()
    response = client.post(
        "/api/v1/compatibility/check",
        json={
            "board": {
                "id": "esp32",
                "logic_level": 3.3,
                "supply_voltage": 3.3,
                "interfaces": ["I2C"],
            },
            "modules": [
                {
                    "id": "sensor",
                    "logic_level": "5V",
                    "voltage_min": 4.5,
                    "voltage_max": 5.5,
                    "interfaces": ["I2C"],
                }
            ],
        },
    )
    assert response.status_code == 200
    assert response.json["ok"] is False
    assert response.json["issues"][0]["rule_id"] == "logic_level_mismatch"


def test_compatibility_route_rejects_invalid_input():
    response = create_api_app().test_client().post("/api/v1/compatibility/check", json={})
    assert response.status_code == 422
