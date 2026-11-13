# DRAG X wallet deposits — MiniPay / Celo testnet foundation

## Scope and safety

This is a **testnet-only implementation**. It is not a live payment system and must not be used to receive customer money.

- Wallet: MiniPay injected EIP-1193 provider.
- Network: Celo Sepolia (chain ID `11142220`).
- Assets: USDT and USDC only when their Celo Sepolia test-token contract addresses have been independently verified and configured.
- The receiving address is supplied through a server-side environment variable; it is never committed or displayed as a copyable payment instruction in the MiniPay UI.
- The Edge Function refuses to run unless `DRAGX_ENVIRONMENT=test` and the configured chain ID is Celo Sepolia.
- The frontend checks that it is running inside MiniPay, auto-requests the wallet connection, and requires the testnet chain ID before enabling a transfer.
- The app does not display the connected user's wallet address and never requests a recovery phrase or private key.
- No production Supabase project, Vercel Production environment, live wallet, or real funds may be used for this phase.

## MiniPay payment flow

1. User opens the DRAG X wallet page using MiniPay Developer Settings → Load URL.
2. The page detects `window.ethereum.isMiniPay === true` and requests wallet access automatically; there is no separate connect-wallet button.
3. The page checks the active chain is Celo Sepolia. It does not silently switch networks.
4. User chooses USDT or USDC test token and enters an amount.
5. The Edge Function creates a short-lived deposit intent and returns the configured test receiver, token contract and decimals.
6. The page checks the user's ERC-20 token balance and native CELO balance for the estimated transaction fee.
7. MiniPay displays the ERC-20 transfer for the user to review and approve. The app sends no transaction without the wallet's explicit approval.
8. The page submits the returned transaction hash to the Edge Function.
9. The server checks chain ID, successful receipt, three confirmations, configured ERC-20 contract, Transfer event recipient and exact token amount.
10. A database RPC credits the user's test asset balance and inserts a unique ledger entry in one transaction. If confirmations are not ready, the user can check status again.

A browser redirect, screenshot, wallet toast, user-submitted amount, or client-side status is never accepted as proof of payment.

## Files

- `src/routes/wallet.tsx`: MiniPay detection, automatic wallet connection, token/gas preflight checks, transfer approval and server verification.
- `src/components/community-bottom-nav.tsx`: Wallet navigation entry.
- `supabase/functions/celo-deposits/index.ts`: authenticated deposit creation, on-chain verification and balance retrieval.
- `supabase/drafts/celo_wallet_deposits.sql`: schema and atomic credit RPC draft. This is deliberately not in the migrations directory and has not been applied to any database.

## Test-only configuration

Set these as Supabase Edge Function secrets on a dedicated test project only:

- `DRAGX_ENVIRONMENT=test`
- `CELO_CHAIN_ID=11142220`
- `CELO_RPC_URL=https://forno.celo-sepolia.celo-testnet.org`
- `CELO_RECEIVER_ADDRESS`: a testnet receiving address controlled by the authorised project operator.
- `CELO_ACCEPTED_TOKENS`: JSON map with independently verified Sepolia test-token contracts, for example:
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
7. Run tests for success, wrong chain, wrong token, wrong recipient, wrong amount, failed receipt, insufficient confirmations, expired intent, duplicate hash and repeated verification.

The GitHub branch does not deploy the function or apply the SQL. No Supabase database has been changed by this implementation.

## Not yet included

- Celo mainnet deposits or live customer funds.
- Other chains and local bank-transfer rails.
- Fiat conversion, exchange rates, withdrawals, refunds or merchant settlement.
- Conversion of stablecoin balances into DRAG X Premium entitlements. That requires an explicit pricing and accounting rule; a USDC balance must not be silently treated as NGN.
- Production treasury custody, compliance review, monitoring and operational key management.
- A public test URL: the branch still needs a successful build and a dedicated test backend before it is safe to load in MiniPay.
