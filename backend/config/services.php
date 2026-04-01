<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'mpesa' => [
        'api_mode' => env('MPESA_API_MODE', 'daraja'),
        'base_url' => env('MPESA_BASE_URL', 'https://apisandbox.safaricom.et'),
        'consumer_key' => env('MPESA_CONSUMER_KEY'),
        'consumer_secret' => env('MPESA_CONSUMER_SECRET'),
        'token_url' => env('MPESA_TOKEN_URL', rtrim(env('MPESA_BASE_URL', 'https://apisandbox.safaricom.et'), '/') . '/v1/token/generate'),
        'token_method' => env('MPESA_TOKEN_METHOD', 'GET'),
        'grant_type' => env('MPESA_GRANT_TYPE', 'client_credentials'),
        'stk_push_url' => env('MPESA_STK_PUSH_URL', rtrim(env('MPESA_BASE_URL', 'https://apisandbox.safaricom.et'), '/') . '/mpesa/stkpush/v3/processrequest'),
        'b2c_url' => env('MPESA_B2C_URL', rtrim(env('MPESA_BASE_URL', 'https://apisandbox.safaricom.et'), '/') . '/mpesa/b2c/v2/paymentrequest'),
        'reversal_url' => env('MPESA_REVERSAL_URL', rtrim(env('MPESA_BASE_URL', 'https://apisandbox.safaricom.et'), '/') . '/mpesa/reversal/v2/request'),
        'callback_url' => env('MPESA_CALLBACK_URL'),
        'timeout_url' => env('MPESA_TIMEOUT_URL'),
        'result_url' => env('MPESA_RESULT_URL'),
        'country_code' => env('MPESA_COUNTRY_CODE', '251'),
        'shortcode' => env('MPESA_SHORTCODE'),
        'party_b' => env('MPESA_PARTY_B'),
        'passkey' => env('MPESA_PASSKEY'),
        'transaction_type' => env('MPESA_TRANSACTION_TYPE', 'CustomerPayBillOnline'),
        'initiator_name' => env('MPESA_INITIATOR_NAME'),
        'security_credential' => env('MPESA_SECURITY_CREDENTIAL'),
        'b2c_command_id' => env('MPESA_B2C_COMMAND_ID', 'BusinessPayment'),
        'b2c_occasion_key' => env('MPESA_B2C_OCCASION_KEY', 'Occassion'),
        'reversal_command_id' => env('MPESA_REVERSAL_COMMAND_ID', 'TransactionReversal'),
        'receiver_identifier_key' => env('MPESA_RECEIVER_IDENTIFIER_KEY', 'RecieverIdentifierType'),
        'receiver_identifier_type' => env('MPESA_RECEIVER_IDENTIFIER_TYPE', 4),
        'partner_name' => env('MPESA_PARTNER_NAME', 'Partner name'),
        'cashier_name' => env('MPESA_CASHIER_NAME'),
    ],

];
