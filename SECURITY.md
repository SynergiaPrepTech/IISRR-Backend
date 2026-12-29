# Security policy

## Reporting a vulnerability

Please do not open a public issue, pull request or discussion about a security
problem.

Report it privately on GitHub: open the repository's **Security** tab and choose
**Report a vulnerability**. If that button is missing, contact a repository
maintainer directly and share the details only in private.

Please include:

- what an attacker could do
- the steps or requests that show the problem
- the affected endpoint, file or commit
- a suggested fix, if you have one

Remove real passwords, tokens, receipts and personal data from the report.

## Testing rules

- Test on your own local copy, with accounts and data you created.
- Do not access, change or delete other people's data.
- Do not run denial-of-service tests against a shared or live server.

## Supported versions

Security fixes are made on the `main` branch. Older commits are not patched.

## If a secret is exposed

Replace the secret first. Removing it from the code or from git history is not
enough, because it may already have been copied. See
[replacing secrets](docs/security.md#replacing-secrets).
