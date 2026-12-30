# Deploying to production

## How test data stays out of production

- **Each environment has its own MySQL database, Redis and `storage/` folder.** No
  command copies data from one to another.
- `npm run migrate` creates the tables and adds only the content written in
  `src/database/migrations`: the 7 governing body and 24 editorial board members
  published on the IISRR website. Users, courses, enrollments and members you added
  while testing are never included.
- The first `npm run migrate` marks the database with the current `NODE_ENV`. After
  that, `migrate`, `create:super-admin` and the server stop with an error if
  `NODE_ENV` does not match. A production server cannot start on a development
  database, nor a development one on the production database.

**Do this once now, on your development machine:** run `npm run migrate`. It marks
your existing database as `development`.

## First deployment

1. Create an empty database for production. Do not import a development dump.

   ```sql
   CREATE DATABASE iisrr_production CHARACTER SET utf8mb4;
   CREATE USER 'iisrr_production'@'localhost' IDENTIFIED BY 'a-strong-password';
   GRANT ALL PRIVILEGES ON iisrr_production.* TO 'iisrr_production'@'localhost';
   ```

2. Get the code, run `npm ci --omit=dev`, and create `.env` from `.env.example`.
   These values must differ from development:

   | Setting | Production value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` | the ones from step 1 |
   | `REDIS_URL` | a Redis used only by production |
   | `PUBLIC_URL` | the API's public address, such as `https://api.example.org`. Photo links use it |
   | `CLIENT_ORIGINS` | the website and admin panel addresses |
   | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_SECRET` | new values from `openssl rand -hex 32` |
   | `SMTP_HOST` and the other `SMTP_` settings | your email provider |
   | `TRUST_PROXY` | `1` behind Nginx |

3. Create the tables, the published members and the first admin:

   ```sh
   npm run migrate
   SUPER_ADMIN_EMAIL=you@example.com SUPER_ADMIN_NAME="Your Name" \
     SUPER_ADMIN_PASSWORD='a-strong-password' npm run create:super-admin
   ```

4. Start the server with `npm start`, and check that both addresses list the members:

   ```sh
   curl https://api.example.org/api/v1/governing-body
   curl https://api.example.org/api/v1/editorial-board
   ```

5. On the IISRR website, set these and **rebuild**, because allowed photo addresses
   are fixed at build time:

   ```sh
   MEMBERS_DATA_SOURCE=api
   API_BASE_URL=https://api.example.org/api/v1
   ```

   Add `GALLERY_DATA_SOURCE=api` to show the photo gallery from the backend too. Migration
   `007` adds the 11 photographs that were already on the website.

   Add `HERO_DATA_SOURCE=api` to show the homepage slides from the backend. Migration `009`
   adds the six slides that were already there.

   Add `CONTACT_DATA_SOURCE=api` to let visitors send the contact form. Messages appear in
   the admin portal, under Messages.

   Without `MEMBERS_DATA_SOURCE=api` the website keeps showing its bundled list, and
   changes made by admins do not appear. With it, they appear the next time the page
   is opened.

Also go through the checklist in [security.md](security.md#before-going-live).

## Every later deployment

1. Back up the database and the uploaded files:

   ```sh
   mysqldump --single-transaction -u iisrr_production -p iisrr_production > backup.sql
   tar czf storage-backup.tar.gz storage
   ```

2. Get the new code and run `npm ci --omit=dev`.
3. Run `npm run migrate`. Only new files run, so changes made by admins are kept.
4. Restart the server.

Keep the `storage/` folder between deployments. It holds member photos and payment
receipts and is not in git. If each release gets a new folder, link `storage` to one
permanent folder.

## Changing the database later

- Never edit a migration that has run anywhere. Add a new numbered file, such as
  `006_....sql`, and try it on development first.
- A migration runs in production too. Put only real content in it, never test data.
- Members added in the development admin panel do not move to production. Add them in
  the production admin panel.

## If something goes wrong

| Message | What to do |
|---|---|
| `NODE_ENV is "production", but the database ... belongs to "development"` | `.env` points to the wrong database. Correct `MYSQL_DATABASE` |
| `NODE_ENV is "development", but the database ... belongs to "production"` | On the production server, set `NODE_ENV=production`. Elsewhere, correct `MYSQL_DATABASE` |
| `... is not marked as a production database` | Run `npm run migrate` |
| `... already has tables but is not marked as production` | Use a new, empty database. Only if this is already the live database with real data, run `npm run migrate -- --adopt` once |
| `PUBLIC_URL: Required in production` | Add it to `.env` |

A migration that creates or changes tables cannot be undone automatically by MySQL. If
one fails halfway, restore the backup, correct the cause and run it again.
