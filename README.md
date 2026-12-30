# IISRR Backend

REST API for IISRR, built with Node.js, Express 5, MySQL and Redis.

## What works today

- **Accounts:** registration with an emailed code, login by password or code,
  sessions and logout
- **Access control:** roles and permissions, with an audit log
- **Course enrollment:** users upload a payment receipt, and a course admin
  approves or rejects the application (there is no payment gateway)
- **Course management:** a course admin adds, edits, publishes, hides and
  deletes courses, with their images, notes, instructors and institute
- **Governing body and editorial board:** admins edit the people shown on the
  website, with their photos and links

The other modules in `src/modules` are empty placeholders for planned work.

## Requirements

- Node.js 22.12 or later in the 22 line, or 24
- MySQL 8
- Redis
- Docker, only to run the tests as described below

## Getting started

1. Install the packages and create your settings file:

   ```sh
   npm install
   cp .env.example .env
   ```

2. Fill in `.env`. Generate a different value for each of `JWT_ACCESS_SECRET`,
   `JWT_REFRESH_SECRET` and `OTP_SECRET`:

   ```sh
   openssl rand -hex 32
   ```

3. Create the database and its user, with the same values as in `.env`:

   ```sql
   CREATE DATABASE iisrr;
   CREATE USER 'iisrr'@'localhost' IDENTIFIED BY 'your-password';
   GRANT ALL PRIVILEGES ON iisrr.* TO 'iisrr'@'localhost';
   ```

4. Create the tables and the first admin, then start the server:

   ```sh
   npm run migrate
   SUPER_ADMIN_EMAIL=you@example.com SUPER_ADMIN_NAME="Your Name" \
     SUPER_ADMIN_PASSWORD='a-strong-password' npm run create:super-admin
   npm run dev
   ```

The API is at `http://localhost:<PORT>/api/v1`; `PORT` is 5000 unless `.env`
changes it. Without `SMTP_HOST`, development prints emails and login codes in
the terminal.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start and restart when files change |
| `npm start` | Start |
| `npm run migrate` | Apply new files from `src/database/migrations`, and mark which environment the database belongs to |
| `npm run create:super-admin` | Create a super admin, or give the role to an existing account |
| `npm test` | Run the tests |

## Settings

All settings are listed in [.env.example](.env.example) and checked at startup by
`src/config/env.config.js`. The server does not start if one is missing or
invalid. `SMTP_HOST` and `PUBLIC_URL` are required in production.

## Tests

The tests need their own MySQL and Redis. **They delete the data in both**, so
use disposable containers:

```sh
docker run -d --rm --name iisrr-test-mysql -e MYSQL_ROOT_PASSWORD=test \
  -e MYSQL_DATABASE=iisrr_test -p 127.0.0.1:33306:3306 mysql:8.4
docker run -d --rm --name iisrr-test-redis -p 127.0.0.1:36379:6379 redis:7.4-alpine

# MySQL needs a few seconds before it accepts connections.
npm test

docker stop iisrr-test-mysql iisrr-test-redis
```

## Project structure

```
src/
  config/         settings, read from the environment
  constants/      roles, permissions, error codes
  core/           database access, errors, responses
  database/       SQL migrations
  integrations/   email and file storage
  middlewares/    authentication, permissions, validation, uploads, logging
  modules/        features, one folder per area
  routes/v1/      connects the modules to /api/v1
scripts/          migration and admin scripts
tests/            integration and authorization tests
storage/          uploaded receipts and member photos, created on first use and not in git
```

Inside a module, a request goes through
`routes -> validation -> controller -> service -> repository`.

## Documentation

- [Authentication and access control](docs/authentication.md)
- [Governing body, editorial board, gallery, institutes and instructors API](docs/api-documentation.md)
- [Deploying to production](docs/deployment.md)
- [Course enrollment](docs/workflows/course-workflow.md)
- [Security design and production checklist](docs/security.md)
- [Reporting a vulnerability](SECURITY.md)
