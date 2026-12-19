# Gateway KinNav

## Description
Nginx distribue les endpoints `/api/v1` entre trois instances de chaque service API.

## Technologies et structure
Nginx utilise `least_conn` et retire temporairement du pool les instances qui échouent. Les limites de débit et de connexions sont calculées par adresse IP et renvoient `429`; elles ne sont ni par compte utilisateur ni partagées entre plusieurs gateways. Auth, profils et signalements partagent une replica set MongoDB à trois membres; le routage est stateless et lit le même graphe en lecture seule.

## Installation, lancement et tests
Depuis la racine, définir `JWT_SECRET` et `POSTGRES_PASSWORD` dans `.env`, puis lancer `docker compose up --build`. Vérifier avec `curl http://localhost:8080/health`. Les appels API doivent passer par le port 8080.

## Variables d'environnement
`REDIS_MAXMEMORY` (256mb par défaut). Les noms DNS des services suivent Compose.

## API / interfaces
Proxy `/auth/` vers Auth, `/routes/` vers Routing, `/traffic/` vers Traffic et `/users/` vers Users. Les données d’authentification, profils, favoris et signalements sont partagées entre les instances via MongoDB.

## Maintenance
Cette configuration Compose est destinée au développement et à la validation de la réplication, pas à une charge de dix millions d'utilisateurs simultanés. MongoDB, Redis et PostgreSQL restent sur un seul hôte; le gateway Nginx reste un point de défaillance unique. Pour la production, placer plusieurs gateways derrière un répartiteur externe, déployer les API sur plusieurs nœuds, utiliser des bases managées multi-zone et un limiteur distribué partagé. Redis est borné en mémoire mais n'accélère pas encore les API, qui ne s'y connectent pas.

Équipe KinNav.
