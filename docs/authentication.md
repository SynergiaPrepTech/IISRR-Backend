# Authentication and access control

MySQL stores users, role assignments and the audit log. Redis stores sessions,
OTP codes (hashed), cached roles and rate limits.

## Setup

1. Copy `.env.example` to `.env` and fill it in. Create the MySQL database.
2. `npm run migrate`
3. `SUPER_ADMIN_EMAIL=... SUPER_ADMIN_NAME=... SUPER_ADMIN_PASSWORD=... npm run create:super-admin`
4. `npm run dev`

## Endpoints (`/api/v1`)

| Method | Path | Body |
|---|---|---|
| POST | `/auth/register` | `fullName, email, password` → `challengeId` |
| POST | `/auth/register/verify` | `challengeId, code` |
| POST | `/auth/login` | `email, password` |
| POST | `/auth/login/otp` | `email` → `challengeId` |
| POST | `/auth/login/otp/verify` | `challengeId, code` |
| POST | `/auth/refresh` | none, uses the cookie |
| POST | `/auth/logout` | none, uses the cookie |
| GET | `/auth/me` | |
| GET, DELETE | `/sessions` | list, or end all |
| DELETE | `/sessions/:sessionId` | |
| GET | `/role-assignments` | Query: `role`, `search`, `page`, `limit`. Lists who holds the roles you may assign, with `assignableRoles` |
| POST | `/role-assignments` | `email, role` |
| DELETE | `/role-assignments/:userId/:role` | |
| PATCH | `/users/:userId/status` | `status`: `active` or `suspended` |

## Tokens

- The access token (15 minutes) is returned in the body. Send it as
  `Authorization: Bearer <token>`. Every request also checks its Redis session.
- The refresh token (7 days) is an httpOnly cookie, replaced on every refresh.
  A session lasts 30 days at most.
- On a 401 the website calls `/auth/refresh` (with `credentials: "include"`) and
  retries. On `TOKEN_ALREADY_ROTATED` another tab has just refreshed: try once more.
- Replaying an old refresh token ends the session (`TOKEN_REUSED`).

- `503 SERVICE_UNAVAILABLE` means Redis is down. Keep the user signed in and retry
  after the number of seconds in `Retry-After`.

## Protecting a route

```js
router.post("/", authenticate, authorize(PERMISSIONS.COURSE_CREATE), create);
```

For own or assigned records pass `isOwner` and `managers`; see
`src/middlewares/authorize.middleware.js`. Role permissions are in
`src/modules/identity/permissions/permission.registry.js`, and who may assign
which role is in `src/constants/roles.constants.js`.

## Tests

`npm test` needs a disposable MySQL and Redis. **The Redis database is flushed.**

```sh
docker run -d -e MYSQL_ROOT_PASSWORD=test -e MYSQL_DATABASE=iisrr_test -p 127.0.0.1:33306:3306 mysql:8.4
docker run -d -p 127.0.0.1:36379:6379 redis:7.4-alpine
```
