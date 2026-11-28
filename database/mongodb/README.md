# MongoDB KinNav

## Description
Stockage partagé des identités, profils, favoris et signalements pour les instances des services API.

## Technologies / structure
MongoDB 7; le schéma des signalements est dans `schemas/traffic_reports.validator.json`.

## Installation / lancement
Démarrer le service MongoDB avec Docker Compose.

## Tests
Appliquer le validateur et contrôler l'index geospatial `2dsphere` dans un environnement de test.

## Variables
`MONGODB_URI`.

## Interfaces
Collections `users`, `favorites` et `traffic_reports`; les signalements contiennent une position GeoJSON `[longitude, latitude]`.

## Maintenance
Équipe KinNav.
