import os
import sqlite3

from flask import Flask, g, jsonify, request

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_DATABASE = os.path.join(BASE_DIR, "app.db")


def create_app(test_config=None):
    app = Flask(__name__)
    app.config.from_mapping(DATABASE=DEFAULT_DATABASE)
    app.json.ensure_ascii = False

    if test_config:
        app.config.update(test_config)

    def get_db():
        if "db" not in g:
            g.db = sqlite3.connect(app.config["DATABASE"])
            g.db.row_factory = sqlite3.Row
        return g.db

    @app.teardown_appcontext
    def close_db(_exception=None):
        db = g.pop("db", None)
        if db is not None:
            db.close()

    @app.errorhandler(sqlite3.OperationalError)
    def database_error(_error):
        return (
            jsonify(
                error=(
                    "No s'ha pogut accedir a la base de dades. "
                    "Executa `python3 backend/init_db.py` per crear-la."
                )
            ),
            500,
        )

    def row_to_task(row):
        return {
            "id": row["id"],
            "titol": row["titol"],
            "feta": bool(row["feta"]),
            "creada": row["creada"],
        }

    def fetch_task(task_id):
        return get_db().execute(
            "SELECT id, titol, feta, creada FROM tasques WHERE id = ?",
            (task_id,),
        ).fetchone()

    @app.get("/api/salut")
    def salut():
        return jsonify(ok=True)

    @app.get("/api/tasques")
    def llistar_tasques():
        rows = get_db().execute(
            "SELECT id, titol, feta, creada FROM tasques ORDER BY id"
        ).fetchall()
        return jsonify([row_to_task(row) for row in rows])

    @app.post("/api/tasques")
    def crear_tasca():
        payload = request.get_json(silent=True) or {}
        titol = payload.get("titol")

        if not isinstance(titol, str) or not titol.strip():
            return jsonify(error="El títol és obligatori."), 400

        db = get_db()
        cursor = db.execute(
            "INSERT INTO tasques (titol) VALUES (?)",
            (titol.strip(),),
        )
        db.commit()
        return jsonify(row_to_task(fetch_task(cursor.lastrowid))), 201

    @app.put("/api/tasques/<int:task_id>")
    def actualitzar_tasca(task_id):
        if fetch_task(task_id) is None:
            return jsonify(error="Tasca no trobada."), 404

        payload = request.get_json(silent=True) or {}
        db = get_db()

        if "titol" in payload:
            titol = payload["titol"]
            if not isinstance(titol, str) or not titol.strip():
                return jsonify(error="El títol no pot estar buit."), 400
            db.execute(
                "UPDATE tasques SET titol = ? WHERE id = ?",
                (titol.strip(), task_id),
            )

        if "feta" in payload:
            if not isinstance(payload["feta"], bool):
                return jsonify(error="El camp 'feta' ha de ser booleà."), 400
            db.execute(
                "UPDATE tasques SET feta = ? WHERE id = ?",
                (int(payload["feta"]), task_id),
            )

        db.commit()
        return jsonify(row_to_task(fetch_task(task_id)))

    return app


if __name__ == "__main__":
    create_app().run(debug=True)
