---
description: Executa els tests de l'API i compila el frontend
agent: dev
---

Verifica el projecte:

1. Executa `backend/.venv/bin/python -m pytest -q`.
2. Executa `npm --prefix frontend run build`.
3. Si alguna comprovació falla, corregeix el problema i torna-la a executar.
4. Resumeix els resultats en català, indicant què ha passat i què has canviat.
