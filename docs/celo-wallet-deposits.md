# DRAG X wallet deposits — Celo testnet foundation

## Scope and safety

This is a **testnet-only implementation**. It is not a live payment system and must not be used to receive customer money.

- Network: Celo Sepolia (chain ID `11142220`).
- RPC: `https://forno.celo-sepolia.celo-testnet.org`.
- Assets: USDC and USDT only when their Celo Sepolia test-token contract addresses have been independently verified and configured.
- The receiving address is supplied through a server-side environment variable; it is never committed.
- The Edge Function refuses to run unless `DRAGX_ENVIRONMENT=test` and the configured chain ID is Celo Sepolia.
- The frontend requires a signed-in DRAG X account. The Edge Function independently validates the Supabase access token.
- No production Supabase project, Vercel Production environment, live wallet, or real funds may be used for this phase.

Celo Sepolia network details are documented by the Celo ecosystem and public chain registries. The RPC and chain ID are also listed in the network registry:
https://forno.celo-sepolia.celo-testnet.org
https://celo-sepolia.blockscout.com

## User flow

1. User signs in and opens **WALLET**.
2. User chooses USDC or USDT and enters an amount.
3. The Edge Function creates a 30-minute deposit intent and returns the configured test receiving address and exact token contract.
4. User sends the exact amount from a Celo Sepolia-compatible wallet.
5. User pastes the transaction hash.
6. The server checks the chain ID, successful receipt, three confirmations, configured ERC-20 contract, Transfer event recipient, and exact token amount.
7. A database RPC credits the user's asset balance and inserts a unique ledger entry in one transaction.

A browser redirect, screenshot, wallet toast, user-submitted amount, or client-side status is never accepted as proof of payment.

## Files

- `src/routes/wallet.tsx`: deposit UI and balance display.
- `src/components/community-bottom-nav.tsx`: Wallet navigation entry.
- `supabase/functions/celo-deposits/index.ts`: authenticated deposit creation, on-chain verification and balance retrieval.
- `supabase/drafts/celo_wallet_deposits.sql`: schema and atomic credit RPC draft. This is deliberately not in the migrations directory and has not been applied to any database.

## Test-only configuration

Set these as Supabase Edge Function secrets on a dedicated test project only:

- `DRAGX_ENVIRONMENT=test`
- `CELO_CHAIN_ID=11142220`
- `CELO_RPC_URL=https://forno.celo-sepolia.celo-testnet.org`
- `CELO_RECEIVER_ADDRESS`: a testnet receiving address controlled by the authorised project operator.
- `CELO_ACCEPTED_TOKENS`: JSON map with verified Sepolia test-token contracts, for example:
  `{"USDC":{"address":"0x...","decimals":6},"USDT":{"address":"0x...","decimals":6}}`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Never put the service-role key or any private wallet key in a `VITE_*` variable, browser code, GitHub, or chat. The payment receiver is a public address, not a private key.

Do not guess token contract addresses or use mainnet token addresses on Sepolia. Until both token contracts are verified and configured, deposit intent creation should remain unavailable.

## Database setup gate

The SQL in `supabase/drafts/celo_wallet_deposits.sql` is a review draft. It creates isolated wallet balance, deposit intent and ledger tables with RLS enabled, no end-user table policies, and a credit RPC executable only by `service_role`.

Before applying it:
1. Create or connect a dedicated DRAG X test Supabase project. The currently connected project is production and is off-limits.
2. Verify the test project's schema and migration history.
3. Use the Supabase CLI to generate a properly versioned migration from the reviewed SQL draft.
4. Apply and test the migration only against the dedicated test project.
5. Deploy `celo-deposits` to that test project with JWT verification enabled.
6. Add the test-only Edge Function secrets above.
7. Run customer tests for success, wrong chain, wrong token, wrong recipient, wrong amount, failed receipt, insufficient confirmations, expired intent, duplicate hash and repeated verification.

The current GitHub branch does not deploy the function or apply the SQL. No Supabase database has been changed by this implementation.

## Not yet included

- WalletConnect / in-app wallet connection. The first iteration uses a copy-address + transaction-hash flow so users can pay from any compatible wallet without installing another connector.
- Live Celo mainnet deposits.
- Other chains and local bank-transfer rails.
- Fiat conversion, exchange rates, withdrawals, refunds or merchant settlement.
- Conversion of stablecoin balances into DRAG X Premium entitlements. That requires an explicit pricing and accounting rule; a USDC balance must not be silently treated as NGN.
- Production treasury custody, compliance review, monitoring and operational key management.
