import sqlite3
from pathlib import Path

import pytest

from app import create_app

BASE_DIR = Path(__file__).resolve().parents[1]
SCHEMA = (BASE_DIR / "schema.sql").read_text(encoding="utf-8")


@pytest.fixture
def app(tmp_path):
    database = tmp_path / "test.db"
    with sqlite3.connect(database) as db:
        db.executescript(SCHEMA)

    return create_app({"TESTING": True, "DATABASE": str(database)})


@pytest.fixture
def client(app):
    return app.test_client()


def crear(client, titol="Comprar pa"):
    return client.post("/api/tasques", json={"titol": titol})


def test_salut(client):
    resposta = client.get("/api/salut")

    assert resposta.status_code == 200
    assert resposta.get_json() == {"ok": True}


def test_llista_buida(client):
    resposta = client.get("/api/tasques")

    assert resposta.status_code == 200
    assert resposta.get_json() == []


def test_crear_tasca(client):
    resposta = crear(client)

    assert resposta.status_code == 201
    tasca = resposta.get_json()
    assert tasca["id"] > 0
    assert tasca["titol"] == "Comprar pa"
    assert tasca["feta"] is False
    assert tasca["creada"]


def test_crear_tasca_sense_titol(client):
    resposta = client.post("/api/tasques", json={"titol": "   "})

    assert resposta.status_code == 400
    assert "títol" in resposta.get_json()["error"]


def test_crear_tasca_amb_json_invalid(client):
    resposta = client.post(
        "/api/tasques",
        data="no és json",
        content_type="application/json",
    )

    assert resposta.status_code == 400


def test_actualitzar_feta(client):
    tasca = crear(client).get_json()

    resposta = client.put(
        f"/api/tasques/{tasca['id']}",
        json={"feta": True},
    )

    assert resposta.status_code == 200
    assert resposta.get_json()["feta"] is True


def test_actualitzar_titol_buit(client):
    tasca = crear(client).get_json()

    resposta = client.put(f"/api/tasques/{tasca['id']}", json={"titol": ""})

    assert resposta.status_code == 400


def test_actualitzar_tasca_inexistent(client):
    resposta = client.put("/api/tasques/99", json={"feta": True})

    assert resposta.status_code == 404


def test_llistar_ordena_per_id(client):
    crear(client, "Primera")
    crear(client, "Segona")

    tasques = client.get("/api/tasques").get_json()

    assert [tasca["titol"] for tasca in tasques] == ["Primera", "Segona"]
