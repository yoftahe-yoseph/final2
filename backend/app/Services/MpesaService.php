<?php

namespace App\Services;

use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class MpesaService
{
    public function getAccessToken(): string
    {
        $consumerKey = (string) config('services.mpesa.consumer_key');
        $consumerSecret = (string) config('services.mpesa.consumer_secret');
        $tokenUrl = (string) config('services.mpesa.token_url');
        $grantType = (string) config('services.mpesa.grant_type', 'client_credentials');
        $tokenMethod = strtoupper((string) config('services.mpesa.token_method', 'GET'));

        if (empty($consumerKey) || empty($consumerSecret) || empty($tokenUrl)) {
            throw new \RuntimeException('M-Pesa credentials are not configured.');
        }

        $request = Http::withBasicAuth($consumerKey, $consumerSecret)
            ->acceptJson()
            ->timeout(30);

        if ($tokenMethod === 'POST') {
            $response = $request->asForm()->post($tokenUrl, ['grant_type' => $grantType]);
        } else {
            $response = $request->get($tokenUrl, ['grant_type' => $grantType]);
        }

        if ($response->failed()) {
            throw new RequestException($response);
        }

        $body = $response->json();
        $token = data_get($body, 'access_token')
            ?? data_get($body, 'token')
            ?? data_get($body, 'data.access_token');

        if (!$token) {
            throw new \RuntimeException('M-Pesa token was not present in response.');
        }

        return $token;
    }

    public function initiateStkPush(array $payload): array
    {
        $token = $this->getAccessToken();
        $endpoint = (string) config('services.mpesa.stk_push_url');
        $mode = (string) config('services.mpesa.api_mode', 'daraja');

        if (empty($endpoint)) {
            throw new \RuntimeException('M-Pesa STK Push URL is not configured.');
        }

        $requestBody = $mode === 'generic'
            ? $this->buildGenericStkPayload($payload)
            : $this->buildDarajaStkPayload($payload);

        $response = Http::withToken($token)
            ->acceptJson()
            ->timeout(30)
            ->post($endpoint, $requestBody);

        if ($response->failed()) {
            throw new RequestException($response);
        }

        return $response->json();
    }

    public function b2cTransfer(array $payload): array
    {
        $token = $this->getAccessToken();
        $endpoint = (string) config('services.mpesa.b2c_url');
        $mode = (string) config('services.mpesa.api_mode', 'daraja');

        if (empty($endpoint)) {
            throw new \RuntimeException('M-Pesa B2C URL is not configured.');
        }

        $requestBody = $mode === 'generic'
            ? $payload
            : [
                'OriginatorConversationID' => (string) ($payload['originator_conversation_id'] ?? $this->generateConversationId()),
                'InitiatorName' => (string) config('services.mpesa.initiator_name'),
                'SecurityCredential' => (string) config('services.mpesa.security_credential'),
                'CommandID' => (string) config('services.mpesa.b2c_command_id', 'BusinessPayment'),
                'Amount' => (int) round((float) ($payload['amount'] ?? 0)),
                'PartyA' => (string) ($payload['party_a'] ?? config('services.mpesa.shortcode')),
                'PartyB' => (string) ($payload['party_b'] ?? $payload['phone_number'] ?? ''),
                'Remarks' => (string) ($payload['remarks'] ?? 'Pay to Customer'),
                'QueueTimeOutURL' => (string) ($payload['queue_timeout_url'] ?? config('services.mpesa.timeout_url')),
                'ResultURL' => (string) ($payload['result_url'] ?? config('services.mpesa.result_url', config('services.mpesa.callback_url'))),
                (string) config('services.mpesa.b2c_occasion_key', 'Occassion') => (string) ($payload['occasion'] ?? 'PayOut'),
            ];

        $response = Http::withToken($token)
            ->acceptJson()
            ->timeout(30)
            ->post($endpoint, $requestBody);

        if ($response->failed()) {
            throw new RequestException($response);
        }

        return $response->json();
    }

    public function reverseTransaction(array $payload): array
    {
        $token = $this->getAccessToken();
        $endpoint = (string) config('services.mpesa.reversal_url');
        $mode = (string) config('services.mpesa.api_mode', 'daraja');

        if (empty($endpoint)) {
            throw new \RuntimeException('M-Pesa reversal URL is not configured.');
        }

        $receiverParty = (string) ($payload['receiver_party'] ?? $payload['phone_number'] ?? config('services.mpesa.shortcode'));

        $requestBody = $mode === 'generic'
            ? $payload
            : [
                'OriginatorConversationID' => (string) ($payload['originator_conversation_id'] ?? $this->generateConversationId()),
                'Initiator' => (string) config('services.mpesa.initiator_name'),
                'SecurityCredential' => (string) config('services.mpesa.security_credential'),
                'CommandID' => (string) config('services.mpesa.reversal_command_id', 'TransactionReversal'),
                'TransactionID' => (string) ($payload['transaction_id'] ?? ''),
                'Amount' => (int) round((float) ($payload['amount'] ?? 0)),
                'OriginalConversationID' => (string) ($payload['original_conversation_id'] ?? ''),
                'PartyA' => (string) ($payload['party_a'] ?? config('services.mpesa.shortcode')),
                'ReceiverParty' => $receiverParty,
                (string) config('services.mpesa.receiver_identifier_key', 'RecieverIdentifierType') => (string) ($payload['receiver_identifier_type'] ?? config('services.mpesa.receiver_identifier_type', 4)),
                'ResultURL' => (string) ($payload['result_url'] ?? config('services.mpesa.result_url', config('services.mpesa.callback_url'))),
                'QueueTimeOutURL' => (string) ($payload['queue_timeout_url'] ?? config('services.mpesa.timeout_url')),
                'Remarks' => (string) ($payload['remarks'] ?? 'B2C Reversal'),
                'Occasion' => (string) ($payload['occasion'] ?? 'Payout'),
            ];

        $response = Http::withToken($token)
            ->acceptJson()
            ->timeout(30)
            ->post($endpoint, $requestBody);

        if ($response->failed()) {
            throw new RequestException($response);
        }

        return $response->json();
    }

    public function normalizePhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        $countryCode = preg_replace('/\D+/', '', (string) config('services.mpesa.country_code', '251'));

        if (Str::startsWith($digits, '0')) {
            return $countryCode . ltrim($digits, '0');
        }

        if (!empty($countryCode) && !Str::startsWith($digits, $countryCode)) {
            return $countryCode . $digits;
        }

        return $digits;
    }

    private function buildDarajaStkPayload(array $payload): array
    {
        $timestamp = now()->format('YmdHis');
        $shortcode = (string) config('services.mpesa.shortcode');
        $passkey = (string) config('services.mpesa.passkey');

        if (empty($shortcode) || empty($passkey)) {
            throw new \RuntimeException('M-Pesa shortcode/passkey are not configured for Daraja mode.');
        }

        $amount = (int) round((float) ($payload['amount'] ?? 0));
        $phone = (string) ($payload['phone_number'] ?? '');
        $merchantRequestId = (string) ($payload['merchant_request_id'] ?? $this->generateConversationId('Partner names'));
        $referenceData = $payload['reference_data'] ?? [];

        if (empty($referenceData) && !empty((string) config('services.mpesa.cashier_name'))) {
            $referenceData = [
                [
                    'Key' => 'CashierName',
                    'Value' => (string) config('services.mpesa.cashier_name'),
                ],
            ];
        }

        $request = [
            'MerchantRequestID' => $merchantRequestId,
            'BusinessShortCode' => $shortcode,
            'Password' => base64_encode($shortcode . $passkey . $timestamp),
            'Timestamp' => $timestamp,
            'TransactionType' => (string) config('services.mpesa.transaction_type', 'CustomerPayBillOnline'),
            'Amount' => $amount,
            'PartyA' => $phone,
            'PartyB' => (string) config('services.mpesa.party_b', $shortcode),
            'PhoneNumber' => $phone,
            'CallBackURL' => (string) config('services.mpesa.callback_url'),
            'AccountReference' => (string) ($payload['account_reference'] ?? 'Order Payment'),
            'TransactionDesc' => (string) ($payload['transaction_desc'] ?? 'Payment for order'),
        ];

        if (!empty($referenceData)) {
            $request['ReferenceData'] = $referenceData;
        }

        return $request;
    }

    private function buildGenericStkPayload(array $payload): array
    {
        return [
            'phone_number' => (string) ($payload['phone_number'] ?? ''),
            'amount' => (float) ($payload['amount'] ?? 0),
            'account_reference' => (string) ($payload['account_reference'] ?? 'Order Payment'),
            'transaction_desc' => (string) ($payload['transaction_desc'] ?? 'Payment for order'),
        ];
    }

    private function generateConversationId(?string $fallbackPartner = null): string
    {
        $partner = trim((string) config('services.mpesa.partner_name', $fallbackPartner ?: 'Partner name'));

        return $partner . ' -' . (string) Str::uuid();
    }
}
