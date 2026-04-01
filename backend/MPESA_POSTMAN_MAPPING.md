# M-Pesa Postman Mapping (Safaricom Ethiopia Sandbox)

This project now supports the same request style used in your Postman collection.

## 1) Environment Setup

Set these in `.env`:

- `MPESA_BASE_URL=https://apisandbox.safaricom.et`
- `MPESA_CONSUMER_KEY=...`
- `MPESA_CONSUMER_SECRET=...`
- `MPESA_SHORTCODE=6564`
- `MPESA_PASSKEY=...`
- `MPESA_INITIATOR_NAME=Okay`
- `MPESA_SECURITY_CREDENTIAL=...`
- `MPESA_CALLBACK_URL=https://your-public-url/api/payments/mpesa/callback`
- `MPESA_TIMEOUT_URL=https://your-public-url/api/payments/mpesa/timeout`
- `MPESA_RESULT_URL=https://your-public-url/api/payments/mpesa/callback`
- `MPESA_PARTNER_NAME=Partner name`
- `MPESA_B2C_OCCASION_KEY=Occassion`
- `MPESA_RECEIVER_IDENTIFIER_KEY=RecieverIdentifierType`
- `MPESA_RECEIVER_IDENTIFIER_TYPE=4`

Optional explicit URLs (if not using defaults):

- `MPESA_TOKEN_URL=https://apisandbox.safaricom.et/v1/token/generate`
- `MPESA_STK_PUSH_URL=https://apisandbox.safaricom.et/mpesa/stkpush/v3/processrequest`
- `MPESA_B2C_URL=https://apisandbox.safaricom.et/mpesa/b2c/v2/paymentrequest`
- `MPESA_REVERSAL_URL=https://apisandbox.safaricom.et/mpesa/reversal/v2/request`

## 2) Token Contract

The backend token request uses:

- Basic auth with `MPESA_CONSUMER_KEY` and `MPESA_CONSUMER_SECRET`
- `grant_type=client_credentials`
- HTTP method from `MPESA_TOKEN_METHOD` (default `GET`)

## 3) Internal API Endpoints

Use these app endpoints from frontend/Postman:

- `POST /api/payments/mpesa/stk-push`
- `POST /api/payments/mpesa/b2c`
- `POST /api/payments/mpesa/reversal`
- `POST /api/payments/mpesa/callback`
- `POST /api/payments/mpesa/timeout`
- `GET /api/payments/mpesa/transactions/{id}`

## 4) Request Body Mapping

### STK Push (`/api/payments/mpesa/stk-push`)

Supported fields:

- `phone_number` (required)
- `amount` (required)
- `order_id` (optional)
- `account_reference` (optional)
- `transaction_desc` (optional)
- `merchant_request_id` (optional)
- `reference_data` (optional array of `{ Key, Value }`)

If `merchant_request_id` is omitted, backend auto-generates it like `Partner name -<uuid>`.

### B2C (`/api/payments/mpesa/b2c`)

Supported fields:

- `phone_number` (required)
- `amount` (required)
- `remarks` (optional)
- `occasion` (optional)
- `originator_conversation_id` (optional)
- `party_a` (optional)
- `party_b` (optional)
- `queue_timeout_url` (optional)
- `result_url` (optional)

Generated/derived defaults match your Postman style:

- `OriginatorConversationID` auto-generated if not provided
- `Occassion` key used by default (configurable)

### Reversal (`/api/payments/mpesa/reversal`)

Supported fields:

- `transaction_id` (required)
- `amount` (required)
- `remarks` (optional)
- `occasion` (optional)
- `originator_conversation_id` (optional)
- `original_conversation_id` (optional)
- `party_a` (optional)
- `receiver_party` (optional)
- `receiver_identifier_type` (optional)
- `queue_timeout_url` (optional)
- `result_url` (optional)

By default, the provider key used is `RecieverIdentifierType` (same as your Postman payload spelling).

## 5) Run Steps

1. `php artisan migrate`
2. `php artisan config:clear`
3. Expose callback URLs publicly (for example via ngrok)
4. Retry payment from frontend cart/buyer checkout
