# DRAG X Emrys10 permanent owner unlock

## What is implemented in this stage

- A private `owner_entitlements` table keyed by the immutable Supabase Auth user ID.
- A server function, `getOwnerAccessStatus`, that requires a valid Supabase bearer token and checks the entitlement server-side.
- A migration seed for the existing verified owner account.
- No fingerprint/biometric data is collected or stored.
- Existing access-key logic is not changed by this foundation stage.

## Important rollout note

This is the secure entitlement foundation, not the complete passkey UI or the final keyless calibration flow yet. Do not describe the product as fully implemented until the calibration endpoints, owner UI, passkey registration/authentication, recovery, and tests are complete.

## Next implementation stages

1. Wire the verified owner entitlement into the Premium UI and calibration server checks, without weakening normal access-key validation for other users.
2. Add WebAuthn passkey registration and authentication using a maintained library. Store credential public keys and credential metadata only; keep private keys and biometrics on the authenticator.
3. Add a second passkey/trusted-device recovery path and a separately protected manual recovery flow.
4. Test owner access, non-owner denial, key-user compatibility, passkey cancellation, replay resistance, and recovery before production rollout.

## Database migration

Review and apply `supabase/migrations/20261029150000_emrys_owner_entitlement.sql` through the project's normal migration workflow. This repository change does not apply the migration to the live Supabase project automatically.
