# Redis KinNav

## Description
Cache, sessions et pub/sub prévus; l'API de routage actuelle n'utilise pas encore Redis.

## Technologies / structure
Redis 7 avec persistance AOF et éviction LRU; mémoire plafonnée à 256 Mo par défaut (`REDIS_MAXMEMORY`).

## Installation / lancement / tests
Démarrer via Docker Compose; vérifier depuis le conteneur avec `docker compose exec redis redis-cli ping`. Le port Redis n'est pas publié sur l'hôte.

## Variables
`REDIS_URL`.

## Interfaces
Clés planifiées : `session:{jwt_id}`, `rate_limit:{user_id}`, `cache:routes:{hash}`. TTL planifiés : session 24 h, itinéraire 5 min.

## Maintenance
Redis est actuellement prévu mais aucun service API ne l'utilise encore; ce réglage borne sa consommation, sans accélérer les requêtes applicatives. Ne pas utiliser cette instance locale comme cache de production hautement disponible.

Équipe KinNav.
