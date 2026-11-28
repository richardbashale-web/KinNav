# Auth Service

## Description
API NestJS de création d'identités anonymes et de comptes par email. Les comptes sont stockés dans MongoDB, partagé par les instances derrière Nginx.

## Technologies et structure
Node.js 20+, NestJS, JWT signé HS256 et `bcryptjs`; `src/auth/` contient contrôleur et service.

## Installation / lancement
`npm install`, puis `npm run start:dev` avec MongoDB disponible sur `MONGO_URI`. Avec Docker Compose, accéder au service via la passerelle sur le port 8080.

## Tests
`npm test`.

## Variables
`PORT` (3000), `JWT_SECRET` (obligatoire en production), `JWT_EXPIRES_IN`, `MONGO_URI` (par défaut `mongodb://127.0.0.1:27017`) et `MONGO_DATABASE` (par défaut `kinnav`).

## API
`POST /auth/anonymous` `{device_uuid}`; `/auth/register` `{email,password,display_name}`; `/auth/login` `{email,password}`. Retours : token, refresh_token et user.

## Maintenance
Équipe KinNav.
