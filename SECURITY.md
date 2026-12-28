# Security policy

## Reporting a vulnerability

Please do **not** open a public issue for a security problem.

Report it privately with a **GitHub Security Advisory**: on the repository page, open **Security → Report a vulnerability**. Describe the problem, the steps to reproduce it and the affected file or endpoint. We will answer as soon as we can.

## Secrets

- **Never post an API key, token or password** in an issue, pull request, comment or commit, not even to show an error. If you did, revoke the key at your provider right away and tell us (without repeating the key).
- Keys belong in environment variables (`ALEX_API_KEY`) or in a file outside the repository (`ALEX_KEY_FILE`). The repository ignores `.env`, `*.key` and `work/`.
