# Security

## Rules

- Never commit secrets
- Use environment variables for sensitive values
- Prefer established auth infrastructure
- Protect user health activity and private social data with row-level security
- Keep private session records off public surfaces by default
- Avoid trusting the client for reward logic
- Keep future wallet identity and token ledger records behind RLS

## Setup items that will eventually be needed

- Supabase URL
- Supabase anon/public key
- Row-level security policy definitions
- Auth provider configuration if social login is enabled

