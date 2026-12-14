from pathlib import Path
import sqlite3

BASE_DIR = Path(__file__).resolve().parent
DATABASE = BASE_DIR / "app.db"
SCHEMA = BASE_DIR / "schema.sql"

SEED = [
    "Prova el harnès des del navegador",
    "Demana una revisió amb /revisa",
]


def main():
    with sqlite3.connect(DATABASE) as db:
        db.executescript(SCHEMA.read_text(encoding="utf-8"))
        count = db.execute("SELECT COUNT(*) FROM tasques").fetchone()[0]
        if count == 0:
            db.executemany("INSERT INTO tasques (titol) VALUES (?)", [(t,) for t in SEED])

    print(f"Base de dades inicialitzada a {DATABASE}")


if __name__ == "__main__":
    main()
