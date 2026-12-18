<<<<<<< HEAD
# NextGenPay

NextGenPay is a pre-launch Next.js USDT account prototype. It includes
authenticated account scaffolding, configurable BEP-20/ERC-20/TRC-20 deposit
verification, internal USDT balances, and manually reviewed sell requests.
Supabase Auth and Postgres back the accounts and wallet ledger. Deposits remain
unavailable until operators apply the SQL migration and configure a server-only
Supabase secret key, verified receiving addresses/QR images, approved token
contracts, and chain RPCs. Sell requests do not execute INR payouts.

This code is not production-ready for custody or financial activity. Before
accepting customer funds, independently review security, operations, legal and
compliance requirements, account recovery, rate limiting, KYC/AML, monitoring,
incident response, and custody/key management. Never put private keys in this
application.

## Run locally

Requirements: Node.js, npm, and a Supabase project.

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Other useful commands:

```powershell
npm run lint
npm run build
npm start
```

## Pages

- `/` — home page and sample-rate converter
- `/wallet` — authenticated balances, on-chain transaction-hash deposit verification, auto-detected Ethereum deposits, linked wallets, and sell requests
- `/login` — Supabase email/password registration and sign-in (registration requires email verification)
- `/admin` — authorized manual sell-request review queue
- `/dashboard` — redirects to `/wallet`
- `/p2p` — sample offers and simulated escrow flow
- `/deposit` — deposit service status and wallet entry point
- `/swap` — swap preview
- `/referrals` — sample referral dashboard
- `/account` — simulated account and verification interface
- `/about` — About NextGenPay
- `/contact` — contact page with WhatsApp and Telegram links

The floating Help panel provides a local chat preview and opens WhatsApp or
Telegram using the configured contact details. The chat preview is not
connected to a live support service.

## Supabase and wallet backend setup

The project uses Supabase Auth for email/password sign-in and Supabase Postgres
for profiles and wallet transactions. Copy `.env.example` to `.env.local` and
configure values there. `.env.local` is Git-ignored. Never prefix the Supabase
secret key, RPC keys, reconciliation secret, or private keys with
`NEXT_PUBLIC_`.

1. Keep the configured Supabase project URL and publishable key in
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Set
   `APP_ORIGIN` to the exact origin used by this app.
2. In the Supabase SQL Editor, apply
   `supabase/migrations/20261015000000_wallet_backend.sql`. This creates the
   profile/transaction tables, RLS policies, and narrowly granted database
   functions used for atomic balance changes.
3. Put the project's server-only secret key in `SUPABASE_SECRET_KEY` in
   `.env.local`. It is required for verified deposit credits, reconciliation,
   sell reviews, and admin setup. Never send it in chat, expose it to browser
   code, or commit it.
4. In Supabase Auth settings, enable email/password sign-up, configure SMTP,
   set the Site URL to `APP_ORIGIN`, and allow the callback URL
   `APP_ORIGIN/auth/confirm`. Set the confirmation email template link to:

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/wallet">Confirm email address</a>
   ```

5. Set each receiving address and upload its matching QR image to `public/`,
   using the configured `DEPOSIT_*_QR` path. Keep BEP-20, ERC-20, and TRC-20
   addresses distinct in the UI; confirm each address on its intended network.
6. Configure backend-only `BSC_RPC_URL`, `ETHEREUM_RPC_URL`, and `TRON_RPC_URL`.
   A TronGrid API key can be set with `TRONGRID_API_KEY`.
7. Set the approved USDT token contracts. Ethereum ERC-20 and TRON TRC-20
   defaults identify Tether USD₮; **BEP-20 must be explicitly configured** for
   the exact Binance-Peg BSC-USD contract approved for the service. Do not assume
   a token is official based on its ticker or name.
8. Set confirmation thresholds to values approved for your operational risk
   policy, then run `npm run dev`.
9. Register an account and verify it through Supabase email. Promote the
   reviewed operator account to admin with
   `npm run admin:set -- admin@example.com`.
10. Apply `supabase/migrations/20261015150000_auto_ethereum_deposits.sql` in
    the Supabase SQL Editor. This migration is required for all automatic
    wallet-linking and scanner operations.
11. In production, run a trusted scheduler against `POST /api/wallet/reconcile`
    with the `Authorization` header set to the standard Bearer scheme followed
    by `DEPOSIT_RECONCILE_SECRET`, to reconcile old hash-based claims and scan
    automatic Ethereum transfers. Keep the secret on the scheduler only. For
    local testing, run `npm run deposits:watch` in a separate terminal while
    the app is running.

Automatic Ethereum deposits require each customer to link their sending wallet
by signing a short-lived message. The server scans confirmed ERC-20 Transfer
logs to the configured receiving address and credits a transfer only when the
sender matches a wallet linked to that account. This signature proves address
ownership; it does not authorize transactions or expose private keys. Transfers
from exchanges, unlinked wallets, or before initial scanner setup cannot be
automatically attributed. A transaction containing multiple matching transfers
is skipped for manual review. The scanner processes at most 1,000 blocks per
pass; production must run a trusted recurring scheduler.

Signed-in users can also submit a transaction hash from the wallet page. The
server independently checks the configured token contract, receiving address,
on-chain amount, and confirmation threshold; only confirmed transfers are
credited. A transaction that has not reached the threshold remains pending.

The second migration creates private wallet-link and scanner-state tables.
Only an account owner can read their linked addresses; only server-side
functions can create links or credit balances. Apply the migration and verify
the watcher/scheduler before enabling real deposits.

Sell requests atomically reserve the user's available USDT and remain pending.
An admin may confirm a payout completed elsewhere or reject the request (which
returns the reserved balance). The admin endpoint does not initiate a bank
transfer or any other payout.

The deposit watcher is not started automatically by the website. The Supabase
migrations, email settings, receiving addresses, and matching QR images must
be configured and verified first. No production deployment or live funds have
been tested.
=======
# NextGenPay

NextGenPay is a pre-launch Next.js USDT account prototype. It includes
authenticated account scaffolding, configurable BEP-20/ERC-20/TRC-20 deposit
verification, internal USDT balances, and manually reviewed sell requests.
Supabase Auth and Postgres back the accounts and wallet ledger. Deposits remain
unavailable until operators apply the SQL migration and configure a server-only
Supabase secret key, verified receiving addresses/QR images, approved token
contracts, and chain RPCs. Sell requests do not execute INR payouts.

This code is not production-ready for custody or financial activity. Before
accepting customer funds, independently review security, operations, legal and
compliance requirements, account recovery, rate limiting, KYC/AML, monitoring,
incident response, and custody/key management. Never put private keys in this
application.

## Run locally

Requirements: Node.js, npm, and a Supabase project.

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Other useful commands:

```powershell
npm run lint
npm run build
npm start
```

## Pages

- `/` — home page and sample-rate converter
- `/wallet` — authenticated balances, on-chain transaction-hash deposit verification, auto-detected Ethereum deposits, linked wallets, and sell requests
- `/login` — Supabase email/password registration and sign-in (registration requires email verification)
- `/admin` — authorized manual sell-request review queue
- `/dashboard` — redirects to `/wallet`
- `/p2p` — sample offers and simulated escrow flow
- `/deposit` — deposit service status and wallet entry point
- `/swap` — swap preview
- `/referrals` — sample referral dashboard
- `/account` — account security settings, authenticator MFA, and optional WhatsApp mobile verification
- `/about` — About NextGenPay
- `/contact` — contact page with WhatsApp and Telegram links

The floating Help panel provides a local chat preview and opens WhatsApp or
Telegram using the configured contact details. The chat preview is not
connected to a live support service.

## Account access and verification setup

The account page contains application flows; Supabase provider configuration
is separate and must be completed before sending real email or WhatsApp messages:

- **Email confirmation:** enable email sign-up and Confirm email in Supabase
  Auth. Configure SMTP, the confirmation template, the Site URL, and the
  `/auth/confirm` callback. Unverified users cannot sign in.
- **Password recovery:** configure the recovery email template and allow the
  `/auth/confirm` and `/account/password-reset` callback flow. Recovery depends
  on the same SMTP delivery setup.
- **Authenticator MFA:** optional TOTP enrollment is managed from `/account`.
  Once enabled, the user must enter an authenticator code at each sign-in.
- **Mobile verification:** signed-in users can add a number in E.164 format
  (for example `+919876543210`) and confirm it with a WhatsApp authentication
  template. Enable Supabase Auth's Phone provider and configure its **Send SMS
  Hook** as an HTTP hook to `https://<APP_ORIGIN>/api/auth/whatsapp-hook`.
  Store the complete `v1,whsec_...` hook secret in the server-only
  `SEND_SMS_HOOK_SECRETS` variable. The hook verifies Supabase's signed webhook
  before forwarding the OTP to Meta.

  In Meta Business/WhatsApp Manager, complete the Cloud API setup, create and
  approve an authentication template with a copy-code OTP button, and obtain
  the business phone-number ID and a suitably scoped access token. Set
  `META_WHATSAPP_ACCESS_TOKEN`, `META_WHATSAPP_PHONE_NUMBER_ID`,
  `META_WHATSAPP_AUTH_TEMPLATE_NAME`, `META_WHATSAPP_AUTH_TEMPLATE_LANGUAGE`,
  and `META_WHATSAPP_GRAPH_API_VERSION` on the app server. Use the same
  authentication template language configured in Meta. The app asks the user
  for WhatsApp opt-in before sending. The user must verify a new number before
  it replaces an existing verified number. This confirms number ownership
  only; app sign-in remains email/password, and phone verification is not MFA.
  The hook routes all Supabase Auth SMS-hook events through WhatsApp; there is
  no automatic SMS fallback. The app must be deployed to a public HTTPS origin
  reachable by Supabase Auth before the hook can be used.

Before enabling WhatsApp verification for real users, approve and test the
authentication template, configure Supabase Auth rate limits, honor WhatsApp
opt-in and messaging policies, and account for Meta messaging costs. CAPTCHA
tokens are not yet integrated into this app's auth requests; do not require
Supabase CAPTCHA on these flows until that integration is implemented and
tested. Keep the Meta token and hook secret server-side; never put them in
browser code or commit them. These flows are not a substitute for a production
security and operational review.

## Supabase and wallet backend setup

The project uses Supabase Auth for email/password sign-in and Supabase Postgres
for profiles and wallet transactions. Copy `.env.example` to `.env.local` and
configure values there. `.env.local` is Git-ignored. Never prefix the Supabase
secret key, RPC keys, reconciliation secret, or private keys with
`NEXT_PUBLIC_`.

1. Keep the configured Supabase project URL and publishable key in
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Set
   `APP_ORIGIN` to the exact origin used by this app.
2. In the Supabase SQL Editor, apply
   `supabase/migrations/20261015000000_wallet_backend.sql`. This creates the
   profile/transaction tables, RLS policies, and narrowly granted database
   functions used for atomic balance changes.
3. Put the project's server-only secret key in `SUPABASE_SECRET_KEY` in
   `.env.local`. It is required for verified deposit credits, reconciliation,
   sell reviews, and admin setup. Never send it in chat, expose it to browser
   code, or commit it.
4. In Supabase Auth settings, enable email/password sign-up and **Confirm email**,
    configure SMTP, set the Site URL to `APP_ORIGIN`, and allow the callback URL
    `APP_ORIGIN/auth/confirm`. Configure both email templates to use the
    application callback and the correct OTP type:

   ```html
    <!-- Confirm signup template -->
    <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email&amp;next=/login%3Fverified%3D1">Confirm email address</a>

    <!-- Reset password template -->
    <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery&amp;next=/account/password-reset">Reset password</a>
   ```

    The password reset page verifies the recovery token before accepting a new
    password. Signup and recovery emails are sent only after configuring SMTP and
    the corresponding Supabase templates. Users can resend signup confirmation
    emails from the sign-in page.
5. Apply `supabase/migrations/20261115071047_enforce_mfa_for_user_actions.sql`
    to enforce AAL2 for enrolled users at the database boundary. Authenticator-app
    MFA is opt-in. Signed-in users can enroll a TOTP factor on `/account`; once
    enrolled, every sign-in requires a valid authenticator code. The application
    and database both check Supabase's AAL2 session level. Password reset does not
    remove an enrolled MFA factor.
6. Apply `supabase/migrations/20261115074626_add_sell_payout_method.sql` after
   the wallet backend and MFA migrations and before deploying this app version.
   It records one of UPI, RTGS, IMPS, or CDM on each new sell request and
   updates the database function used to create requests. Existing sell
   requests remain valid with no recorded method. Selection is a preference
   only: payouts remain under manual review and are not initiated by the app.
7. KYC/AML verification is not implemented. Do not collect identity documents
    until an India-supported verification provider, data-retention terms, and
    account-access policy are selected and configured.
8. Set each receiving address and upload its matching QR image to `public/`,
   using the configured `DEPOSIT_*_QR` path. Keep BEP-20, ERC-20, and TRC-20
   addresses distinct in the UI; confirm each address on its intended network.
   The wallet only lists a network when its address, QR image, token contract,
   and RPC configuration are valid.
9. Configure backend-only `BSC_RPC_URL`, `ETHEREUM_RPC_URL`, and `TRON_RPC_URL`.
   A TronGrid API key can be set with `TRONGRID_API_KEY`.
10. Set the approved USDT token contracts. Ethereum ERC-20 and TRON TRC-20
   defaults identify Tether USD₮; **BEP-20 must be explicitly configured** for
   the exact Binance-Peg BSC-USD contract approved for the service. Do not assume
   a token is official based on its ticker or name.
11. Set confirmation thresholds to values approved for your operational risk
   policy, then run `npm run dev`.
12. Register an account and verify it through Supabase email. Promote the
   reviewed operator account to admin with
   `npm run admin:set -- admin@example.com`.
13. Apply `supabase/migrations/20261015150000_auto_ethereum_deposits.sql` in
    the Supabase SQL Editor. This migration is required for all automatic
    wallet-linking and scanner operations.
14. Run a trusted recurring worker against `POST /api/wallet/reconcile` with
    the `Authorization` header set to the standard Bearer scheme followed by
    `DEPOSIT_RECONCILE_SECRET`. Each run rechecks pending transaction-hash
    deposits on BEP-20, ERC-20, and TRC-20, then scans eligible linked-wallet
    Ethereum transfers. Once the configured chain confirmation threshold is
    reached, the server credits the internal balance without admin review.
    Keep the secret on the worker only. For local testing or a self-hosted
    worker, run `npm run deposits:watch` in a separate terminal while the app
    is running; hosted production deployments should schedule the endpoint
    using their platform's recurring-job feature.
    Configure the same long random `DEPOSIT_RECONCILE_SECRET` as a server-only
    variable for both the app and worker, and make sure `APP_ORIGIN` is reachable
    from the worker. Never expose the secret to browser code.

A hash-submitted deposit is verified on-chain immediately. Once the transfer is
found and recorded, if it has not reached the required confirmation threshold,
it stays pending until the recurring reconciliation worker checks it again; no
admin deposit approval is needed. If the hash is submitted before the transfer
appears on-chain, the user must retry after it is included. The wallet page
refreshes its activity and balance while open.

Automatic Ethereum deposits require each customer to link their sending wallet
by signing a short-lived message. The server scans confirmed ERC-20 Transfer
logs to the configured receiving address and credits a transfer only when the
sender matches a wallet linked to that account. This signature proves address
ownership; it does not authorize transactions or expose private keys. Transfers
from exchanges, unlinked wallets, or before initial scanner setup cannot be
automatically attributed. A transaction containing multiple matching transfers
is skipped for manual review. The scanner processes at most 1,000 blocks per
pass; production must run a trusted recurring scheduler.

Signed-in users can also submit a transaction hash from the wallet page. The
server independently checks the configured token contract, receiving address,
on-chain amount, and confirmation threshold; only confirmed transfers are
credited. A transaction that has not reached the threshold remains pending.

The second migration creates private wallet-link and scanner-state tables.
Only an account owner can read their linked addresses; only server-side
functions can create links or credit balances. Apply the migration and verify
the watcher/scheduler before enabling real deposits.

Sell requests atomically reserve the user's available USDT and remain pending.
An admin may confirm a payout completed elsewhere or reject the request (which
returns the reserved balance). The admin endpoint does not initiate a bank
transfer or any other payout.

The deposit watcher is a separate process and is not started automatically by
the website. The Supabase migrations, email settings, receiving addresses, and
matching QR images must be configured and verified first. No production
deployment or live funds have been tested.
>>>>>>> b921e59 (Sync NextGenPay updates for Vercel deployment)
