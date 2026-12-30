# Governing body and editorial board

Admins edit both lists; the IISRR site shows the result. Approved 30 December 2026.

- **Structure:** the existing `institution/governing-body` and
  `journals/editorial-board` modules, laid out like `learning/courses`. One table
  each. Considered: one shared table (less code, but it does not fit the folders,
  and the two lists may diverge).
- **Response:** the format the site already validates (`Person`).
- **Photos:** optional JPG, PNG or WebP up to 5 MB, kept in `storage/members`, public.
- **Access:** Super Admin manages both; Editor-in-Chief also manages the board.
- **Existing people:** inserted once by a migration. Later deployments never touch
  edits made by admins.
- **Environments:** one database per environment. `npm run migrate` records which
  environment a database belongs to, and the server refuses a mismatch.
- **Site:** `MEMBERS_DATA_SOURCE` switches only these two pages to the API.
- **Not included:** admin panel screens, the think tank page, the IISR-Journal site.
