# DRAG X non-production testing

## Isolation rule

Use a **separate Supabase project** for all test accounts, test purchases, entitlements, and calibration data. Never point a preview deployment or local test process at the production Supabase project. The provisioning script contains a denylist for the currently identified production project ref and also requires an exact test-project-ref match.

Do not copy production customer data into the test project. Use synthetic test data only.

## Test accounts

The seed utility creates (or safely reuses) two dedicated identities:

- Customer: `dx-test-customer@dragx.invalid`, role `user`
- Admin: `dx-test-admin@dragx.invalid`, role `admin`

The Auth trigger creates the base profile. The utility idempotently ensures the profile and role rows exist. Existing users are not silently password-reset; set or rotate their passwords through the test project's Auth dashboard.

### Required test-only environment

Create a local `.env.test` from `.env.test.example`. Set every Supabase value from the **test project only**. Generate two different, unique passwords of at least 16 characters. Keep the service-role key only in this local ignored file or a server-side secret store; never add it to a `VITE_*` variable, client bundle, issue, pull request, or chat.

Run from the repository root with a recent Node.js release:

```sh
node --env-file=.env.test scripts/seed-test-accounts.mjs
```

The script fails closed unless `DRAGX_ENVIRONMENT=test`, the Supabase URL matches `DRAGX_TEST_SUPABASE_PROJECT_REF`, and the project is not the known production ref. It never prints passwords or API keys.

## Preview deployment boundary

Configure the Vercel **Preview** environment for a dedicated non-production branch/deployment with the test project's values only:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_PROJECT_ID` and `VITE_SUPABASE_PROJECT_ID`, if required by the build

Do not change Production environment variables. Do not assign the production domain to a preview deployment. Confirm the preview's Supabase URL/project ref before signing in or creating test records.

## Payment sandbox status

The current repository's documented checkout is a manual WhatsApp purchase request with admin confirmation. No payment gateway adapter or provider sandbox is currently configured, so there is no safe sandbox checkout to run yet. Select the provider first (Paystack test mode is a sensible Nigeria-first option); then implement its test-key-only adapter, signed webhook verification, idempotency, and test-mode guard. Never use live keys in Preview, and never grant an entitlement from a browser redirect or client-supplied payment status.

## Test sequence

1. Verify the preview points to the test Supabase project.
2. Sign in as the test customer; confirm the customer cannot load admin pages or call admin functions.
3. Sign in as the test admin; confirm server-side admin access works.
4. Exercise customer purchase creation and admin confirmation only against test records.
5. When a provider sandbox has been integrated, test successful, declined, duplicate, forged, and delayed webhook events.
6. Verify entitlements and calibration access in the test database only.

A deployment being READY does not mean these flows have passed. Record each result separately and do not label unexecuted checks as successful.
