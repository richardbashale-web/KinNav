# Gateway KinNav

## Description
Nginx distribue les endpoints `/api/v1` entre deux instances de chaque service API.

## Technologies et structure
Nginx utilise `least_conn` et retire temporairement du pool les instances qui échouent. Auth, profils et signalements partagent MongoDB; le routage est stateless et lit le même graphe en lecture seule.

## Installation, lancement et tests
Depuis la racine, lancer `docker compose up --build`. Vérifier avec `curl http://localhost:8080/health`. Les appels API doivent passer par le port 8080.

## Variables d'environnement
Aucune; les noms DNS suivent les services Compose.

## API / interfaces
Proxy `/auth/` vers Auth, `/routes/` vers Routing, `/traffic/` vers Traffic et `/users/` vers Users. Les données d’authentification, profils, favoris et signalements sont partagées entre les instances via MongoDB.

## Maintenance
Équipe KinNav.
