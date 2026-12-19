# MongoDB KinNav

## Description
Stockage partagé des identités, profils, favoris et signalements pour les instances des services API.

## Technologies / structure
MongoDB 7 en replica set `rs0` à trois membres dans Docker Compose; le schéma des signalements est dans `schemas/traffic_reports.validator.json`.

## Installation / lancement
Démarrer l'ensemble avec `docker compose up --build`; l'initialisation attend les trois membres et élit un primaire. Les ports MongoDB ne sont pas publiés sur l'hôte.

## Tests
Appliquer le validateur et contrôler l'index geospatial `2dsphere` dans un environnement de test.

## Variables
`MONGODB_URI`; par défaut, les services utilisent les trois membres et `replicaSet=rs0`.

## Interfaces
Collections `users`, `favorites` et `traffic_reports`; les signalements contiennent une position GeoJSON `[longitude, latitude]`.

## Maintenance
Les trois conteneurs Compose ne protègent pas contre la panne de l'hôte ni contre la perte de sa zone. La configuration locale n'active pas l'authentification MongoDB; en production, utiliser un cluster managé avec authentification, TLS, sauvegardes testées et séparation multi-zone.

Équipe KinNav.
