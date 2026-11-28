# Traffic Service

## Description
API FastAPI de signalements et niveaux de trafic simplifiés. Dans Docker Compose, les signalements sont partagés et persistés dans MongoDB entre les instances. Sans `MONGO_URI`, le mode local et les tests utilisent un stockage mémoire temporaire. Uvicorn est installé sans extras optionnels, inutiles pour ce service.

## Technologies et structure
Python 3.11+, FastAPI et Pydantic; `main.py` expose l'API et les contrats validés.

## Installation / lancement
`python -m pip install -r requirements.txt`, puis `uvicorn main:app --reload`.

## Tests
`python -m pytest`.

## Variables
`PORT` (8000), `MONGO_URI` et `MONGO_DATABASE` (`kinnav` par défaut); aucune clé requise pour le MVP.

## API
`GET/POST /traffic/reports`, `POST /traffic/reports/{id}/vote`, `GET /traffic/segments`; OpenAPI sur `/docs`.

## Maintenance
Équipe KinNav.
