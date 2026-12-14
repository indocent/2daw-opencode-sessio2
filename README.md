# Harnès OpenCode: Flask API + React

Harnès mínim per aprendre a treballar amb agents, MCP, ordres personalitzades i plugins d'OpenCode. L'excusa és una aplicació de tasques:

- **Backend**: Flask 3 + SQLite, només API JSON.
- **Frontend**: Vite + React 19 + CSS bàsic.
- **Harnès**: quatre agents, un MCP, cinc ordres i un plugin.

Els exercicis pràctics amb els prompts per enviar a cada agent són a [PROMPTS.md](PROMPTS.md).

## Requisits

- Python 3.11 o superior.
- Node.js 22 o superior.
- OpenCode 2.

## Posada en marxa

```sh
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
backend/.venv/bin/python backend/init_db.py
npm --prefix frontend install
```

Aixeca l'API i el frontend en dues terminals:

```sh
# Terminal 1: API a http://127.0.0.1:5000
backend/.venv/bin/flask --app backend.app run --debug --port 5000

# Terminal 2: frontend a http://localhost:5173
npm --prefix frontend run dev
```

Obre <http://localhost:5173>. Vite fa de proxy de `/api` cap a Flask, així que no cal configurar CORS.

## Estructura

```text
.
├── backend/
│   ├── app.py                 # API Flask (factory create_app)
│   ├── init_db.py             # crea i sembra backend/app.db
│   ├── schema.sql             # taula tasques
│   ├── requirements.txt
│   └── tests/test_api.py      # tests de l'API
├── pytest.ini                 # testpaths i pythonpath=backend
├── PROMPTS.md                 # prompts dels exercicis
├── frontend/                  # SPA React + CSS bàsic
│   ├── vite.config.js         # proxy /api -> :5000
│   └── src/App.jsx
└── .opencode/
    ├── agents/
    │   ├── dev.md             # agent primari (per defecte)
    │   ├── back.md            # subagent de backend
    │   ├── front.md           # subagent de frontend
    │   └── revisor.md         # subagent de només lectura
    ├── commands/
    │   ├── prova.md           # /prova
    │   ├── revisa.md          # /revisa
    │   ├── ruta.md            # /ruta (back)
    │   ├── back.md            # /back
    │   └── front.md           # /front
    └── plugins/
        └── contracte_api.ts   # tool contracte_api
```

## API

| Mètode   | Ruta                 | Cos                    | Resposta        |
| -------- | -------------------- | ---------------------- | --------------- |
| `GET`    | `/api/salut`         | —                      | `{"ok": true}`  |
| `GET`    | `/api/tasques`       | —                      | `[Tasca]`       |
| `POST`   | `/api/tasques`       | `{"titol": "..."}`     | `201` + `Tasca` |
| `PUT`    | `/api/tasques/<id>`  | `{"titol"?, "feta"?}`  | `200` + `Tasca` |

`Tasca` té la forma `{"id": 1, "titol": "...", "feta": false, "creada": "..."}`.

Prova-ho:

```sh
curl http://127.0.0.1:5000/api/salut
curl http://127.0.0.1:5000/api/tasques
curl -X POST http://127.0.0.1:5000/api/tasques \
  -H 'Content-Type: application/json' \
  -d '{"titol": "Nova tasca"}'
```

## Les peces del harnès

### Agents

- **`dev`** (`primary`, per defecte, `steps: 15`): orquestrador i agent full-stack. Pot editar el codi del projecte (`backend/`, `frontend/`, `README.md`), però no l'harnès (`.opencode/**` ni `opencode.json`). Pot executar `backend/.venv/bin/*`, `python3`, `pytest`, `sqlite3` i `npm`, i només pot delegar als subagents `back`, `front` i `revisor`. No pot executar `git add`, `git commit` ni `git push`: aquestes ordres queden denegades; `git status` i `git diff` sí que estan permesos.
- **`back`** (`subagent`, `steps: 10`): implementa i testa l'API dins de `backend/`. Només pot editar `backend/**`, executar `backend/.venv/bin/*` i `sqlite3`, i fer servir les eines MCP de `sqlite`. La resta de shell li queda denegada.
- **`front`** (`subagent`, `steps: 10`): implementa el frontend dins de `frontend/`. Només pot editar `frontend/**` i executar `npm --prefix frontend *`; té denegat el shell en general i les eines MCP de `sqlite`.
- **`revisor`** (`subagent`, `steps: 6`): només llegeix. Té `edit`, `shell` i `sqlite_execute_sql` denegats. S'activa amb `/revisa` o quan el `dev` el delega.

Els permisos globals d'`opencode.json` posen totes les ordres de shell en `ask`; les regles de cada agent les refinen. L'última regla que coincideix guanya.

`steps` fixa el nombre màxim de passos del bucle de l'agent. En arribar-hi, OpenCode treu les eines i demana al model que respongui amb un resum; un missatge nou de l'usuari reinicia el comptador. Si no es defineix `steps`, l'agent no té límit.

### MCP

`opencode.json` configura **DBHub** (`@bytebase/dbhub`, versió fixada a `2.2.0`) com a servidor local sobre `./backend/app.db`:

```jsonc
"mcp": {
  "servers": {
    "sqlite": {
      "type": "local",
      "command": [
        "npx", "-y", "@bytebase/dbhub@2.2.0",
        "--transport", "stdio",
        "--dsn", "sqlite:///./backend/app.db"
      ],
      "cwd": ".",
      "timeout": { "startup": 120000 }
    }
  }
}
```

Tools disponibles:

- `sqlite_search_objects`: explorar taules, columnes i índexs.
- `sqlite_execute_sql`: executar SQL.

Comprova la connexió:

```sh
opencode mcp list
```

La primera connexió pot trigar perquè `npx` ha de descarregar el paquet.

### Ordres

- `/prova`: executa `pytest` i `npm run build`, i corregeix el que falli.
- `/back <tasca>`: delega la tasca al subagent `back` en segon pla.
- `/front <tasca>`: delega la tasca al subagent `front` en segon pla.
- `/ruta <nom>`: delega a `back` la creació d'una ruta d'API amb el seu test; si cal connectar-la al frontend, ho indica perquè es faci amb `/front`.
- `/revisa [fitxer]`: llança el subagent `revisor` en segon pla.

### Plugin

`.opencode/plugins/contracte_api.ts` registra el tool **`contracte_api`**, que compara les rutes definides al backend Flask amb les crides que fa el frontend a `/api` i assenyala els desajustos:

```text
Contracte API

Rutes al backend: 4
Crides al frontend: 3

Desajustos (crides del frontend sense ruta al backend):
- Cap

Rutes del backend que el frontend no usa:
- GET /api/salut
```

És una comprovació heurística basada en el codi font: no substitueix els tests, però ajuda a detectar quan l'API i la interfície es desincronitzen. Demana-ho a l'agent o crida'l directament des de Code Mode. El plugin es carrega sol en desar el fitxer; si no, executa `/reload`.

## Verificació

```sh
backend/.venv/bin/python -m pytest -q
npm --prefix frontend run build
opencode mcp list
opencode debug agents
```

## Notes

- `backend/app.db` no es versiona. Es pot regenerar amb `backend/.venv/bin/python backend/init_db.py`.
- La venv viu a `backend/.venv/` i tampoc no es versiona.
- Els tests creen una base de dades temporal; no toquen `backend/app.db`.
- Els agents tenen límits de passos: `dev` 15, `back`/`front` 10 i `revisor` 6. Es poden canviar al frontmatter de cada agent.
- `dev` no pot executar `git add`, `git commit` ni `git push`; la gestió de git queda a les teves mans.
- `dev` no pot modificar l'harnès (`.opencode/**` ni `opencode.json`); els canvis d'agents, ordres, plugin o configuració es fan amb l'agent `build` o manualment.
- Si el port 5000 o 5173 està ocupat, canvia'l al comandament i al proxy de `vite.config.js`.
