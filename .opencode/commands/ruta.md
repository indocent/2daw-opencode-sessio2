---
description: Afegeix una ruta a l'API amb el seu test
agent: back
subagent: true
---

Afegeix una ruta a l'API Flask: $ARGUMENTS

Segueix els patrons de `backend/app.py`:

1. Implementa el handler amb consultes parametritzades i validació d'entrada.
2. Afegeix o actualitza el test corresponent a `backend/tests/test_api.py`.
3. Executa `backend/.venv/bin/python -m pytest -q`.
4. Si el frontend ha de consumir la ruta, indica-ho clarament al resum perquè es faci amb `/front`.
