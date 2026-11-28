# User Service

## Description
Service NestJS de profil, historique et favoris. Les profils et favoris sont stockés dans MongoDB partagé pour rester cohérents entre plusieurs instances; l'historique lit la collection `routes`.

## Technologies / structure
Node.js 20+, NestJS et validation TypeScript; `src/main.ts` expose le contrôleur `users`.

## Installation / lancement
`npm install`, puis `npm run start:dev` avec MongoDB disponible sur `MONGO_URI`. Avec Docker Compose, accéder au service via la passerelle sur le port 8080.

## Tests
`npm test`.

## Variables
`PORT` (3002), `JWT_SECRET` (doit correspondre au service auth), `MONGO_URI` (par défaut `mongodb://127.0.0.1:27017`) et `MONGO_DATABASE` (par défaut `kinnav`).

## API
Toutes les routes demandent `Authorization: Bearer <token>` : `GET/PATCH /users/me`, `GET /users/me/history?page=&limit=`, `POST /users/me/favorites`, `DELETE /users/me/favorites/:id`.

## Maintenance
Équipe KinNav.
