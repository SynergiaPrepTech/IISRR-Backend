# Security

What the API does to protect accounts and data, what it does not do yet, and
what to check before going live. To report a problem, see
[SECURITY.md](../SECURITY.md).

## Accounts and sessions

- Passwords are hashed with bcrypt (12 rounds).
- Login codes have 6 digits, work once, last 5 minutes and allow 5 attempts. Only
  a keyed hash of the code is stored.
- An account is created only after its email is confirmed.
- Registration, code requests and failed logins do not reveal whether an email is
  registered.
- Access tokens last 15 minutes. Each request also checks the session in Redis,
  so logout and suspension work at once.
- The refresh token is an httpOnly, `SameSite=Strict` cookie, and `Secure` in
  production. It changes on every use, and replaying an old one ends the session.

See [authentication](authentication.md) for the full flow.

## Access control

- Routes check a permission, not a role name. Roles get their permissions in
  `src/modules/identity/permissions/permission.registry.js`.
- Each manager can assign only the roles listed for them in
  `src/constants/roles.constants.js`. Super admins are created only by script.
- Successful actions on permission-protected routes are saved in `audit_logs`
  with the user, IP address and time.
- The `student` role is not tied to a course. Code that serves course content must
  also check for an approved enrollment in that course.

## Requests

- Input is validated with Zod, and SQL values are passed as parameters.
- Sign-in, token refresh and enrollment are rate limited.
- Helmet sets security headers, and CORS allows only `CLIENT_ORIGINS`.
- JSON bodies are limited to 100 KB.
- Unexpected errors return a general message. Details stay in the server log.
- Request logs leave out bodies, headers and query strings.

## Payment receipts

Receipts contain personal and bank details.

- Only PDF, JPG and PNG files up to 5 MB are accepted, recognised by their first
  bytes. This does not prove that a file is harmless.
- Files get a random name in `storage/receipts`, readable only by the server's
  user account.
- Only the applicant and course admins can open a receipt, and browsers are told
  not to cache it.

## Known gaps

- Uploaded files are not scanned for viruses.
- Receipts are not encrypted by the application and are never deleted
  automatically.
- Admin accounts have no two-factor login.
- There is no automated security check; the workflow files are placeholders.

## Before going live

- [ ] `NODE_ENV=production`, which also makes the refresh cookie HTTPS-only
- [ ] The API is reachable only over HTTPS
- [ ] New secrets, not the ones used in development
- [ ] `CLIENT_ORIGINS` lists only the real website addresses
- [ ] `TRUST_PROXY` equals the number of proxies in front of the API; a wrong value
      breaks rate limits by IP address
- [ ] The website and API share the same site (such as `example.org` and
      `api.example.org`), or the refresh cookie is not sent
- [ ] MySQL and Redis are not reachable from the internet, and Redis has a password
- [ ] `MYSQL_SSL=true` if MySQL is on another machine
- [ ] The MySQL user has access only to this database
- [ ] The proxy accepts uploads of about 6 MB (`client_max_body_size` in Nginx)
- [ ] The database and `storage/receipts` are backed up, and the backups are
      protected
- [ ] `npm audit` reports nothing that needs fixing

## Replacing secrets

Change the value in `.env` and restart the server.

| Secret | Effect of changing it |
|---|---|
| `JWT_ACCESS_SECRET` | Current access tokens stop working; clients refresh them |
| `JWT_REFRESH_SECRET` | Users must sign in again when their access token expires |
| `OTP_SECRET` | Codes already sent stop working |
| `MYSQL_PASSWORD` | Change it in MySQL as well |
| `SMTP_PASSWORD` | Change it with the email provider as well |

If someone may have used a leaked JWT secret, replace both JWT secrets.
