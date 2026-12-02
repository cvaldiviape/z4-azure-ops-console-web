# ops-console-web

Consola técnica de Z4 para seguir las Sagas de compra y revisar la bandeja DLT (reprocesar o descartar mensajes fallidos). Solo entran usuarios con rol `ADMIN`. Angular 22 + Angular Material, con CSS propio y el `grid.css` de 12 columnas.

## Requisitos

| #   | Qué           | Versión | Cómo                                                                |
|-----|---------------|---------|---------------------------------------------------------------------|
| 1   | Node          | 26 LTS  | `nvm install --lts` (Angular 22 no acepta Node 21)                  |
| 2   | Angular CLI   | 22      | `npm install -g @angular/cli@22`                                    |
| 3   | Backend       | —       | Docker arriba, auth (8081), order (8082) y ops-service (8085)       |
| 4   | Usuario ADMIN | —       | Fila en `user_roles` de `auth_db` con el rol `ADMIN`                |

## Ejecutar

```bash
npm install
```

```bash
npm start
```

Abre `http://localhost:4200`. Las URLs de cada servicio están en `src/environments/environment.development.ts`.

## Pruebas y build

```bash
npm test
```

```bash
npm run build
```

## Estructura

| #   | Carpeta                   | Qué contiene                                                                    |
|-----|---------------------------|---------------------------------------------------------------------------------|
| 1   | `src/styles/`             | `variables.css`, `base.css`, `grid.css`, `material.css`                         |
| 2   | `app/api/`                | Todo el consumo HTTP: un `*-api.service.ts` por API, con su URL base adentro    |
| 3   | `app/security/`           | `jwt.service`, interceptores (JWT y errores), guards (`admin`, `guest`)         |
| 4   | `app/router/{auth,admin}` | Un área por tipo de usuario, cada una con su layout                             |
| 5   | `app/modules/<x>/`        | `pages/`, `components/`, `<x>.routes.ts` y lo propio del módulo (ver abajo)     |
| 6   | `app/models/`             | DTOs (`request`, `response`), claims del JWT, ítems del menú, tipos             |
| 7   | `app/shared/`             | Layouts, sidebar con submenú, navbar, `status-tag`, `kafka-topic`, `snack-bar`  |

Dentro de cada módulo:

| #   | Carpeta        | Qué va                                                             | Ejemplo (`saga`)                            |
|-----|----------------|--------------------------------------------------------------------|---------------------------------------------|
| 1   | `pages/`       | Pantallas con ruta propia; leen la URL y llaman a la API           | `saga-list`, `saga-detail`                  |
| 2   | `components/`  | Piezas sin ruta que una página usa; reciben datos por `input()`    | `saga-map`, `saga-sequence`, `state-flow`   |
| 3   | `definitions/` | Datos fijos del dominio (estados, caminos, textos)                 | `purchase-saga.definition.ts`               |
| 4   | `sources/`     | Traducen los DTO de la API al modelo de la consola (solo `saga`)   | `purchase-saga.source.ts`                   |

Ningún componente ni página usa `HttpClient` directo: siempre pasan por un servicio de `app/api/`.

## Convenciones

- Componentes standalone con `OnPush`, `input()` / `output()`, signals y `@if` / `@for`.
- Dependencias con `inject()`; las privadas llevan `_` (`private readonly _http = inject(HttpClient)`).
- Estilos en el `.css` de cada componente, con clases BEM (`sidebar__item--active`). Nada de estilos en el HTML.
- Responsive con `grid.css`: `row` y `col-12 sm:col-6 lg:col-3`.
- Parámetros de ruta y query params llegan como `input()` (`withComponentInputBinding`).
