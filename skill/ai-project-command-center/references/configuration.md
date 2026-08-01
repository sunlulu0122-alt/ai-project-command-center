# Local configuration

Configuration lives in `<install>/.env.local`; the file is ignored by Git.

Required local service fields:

- `COMMAND_CENTER_HOST=127.0.0.1`
- `COMMAND_CENTER_PORT=8787`
- `COMMAND_CENTER_ALLOWED_ORIGINS=http://127.0.0.1:4173,http://localhost:4173`

Optional DeepSeek fields:

- `DEEPSEEK_API_KEY`: user-owned API key. Never print or commit it.
- `DEEPSEEK_MODEL`: exact model identifier supplied by the user's Provider account.
- `DEEPSEEK_BASE_URL`: HTTPS Provider base URL; HTTP is accepted only for a loopback development endpoint.
- `DEEPSEEK_TIMEOUT_MS`: request timeout between 1000 and 600000 milliseconds.

After changing configuration, restart the local app and run `node scripts/manage.mjs doctor`. Provider health reports only `ready`, `missing-config`, or `native-only`; it never returns the key.
