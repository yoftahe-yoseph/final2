<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MpesaTransaction;
use App\Models\Order;
use App\Services\MpesaService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class MpesaController extends Controller
{
    public function __construct(private readonly MpesaService $mpesaService)
    {
    }

    public function initiateStkPush(Request $request)
    {
        $validated = $request->validate([
            'phone_number' => 'required|string|max:30',
            'amount' => 'required|numeric|min:1',
            'order_id' => 'nullable|exists:orders,id',
            'account_reference' => 'nullable|string|max:100',
            'transaction_desc' => 'nullable|string|max:255',
            'merchant_request_id' => 'nullable|string|max:150',
            'reference_data' => 'nullable|array',
            'reference_data.*.Key' => 'required_with:reference_data|string|max:100',
            'reference_data.*.Value' => 'required_with:reference_data|string|max:255',
        ]);

        $phone = $this->mpesaService->normalizePhone($validated['phone_number']);
        $amount = (float) $validated['amount'];

        $order = null;
        if (!empty($validated['order_id'])) {
            $order = Order::find($validated['order_id']);
        }

        $transaction = MpesaTransaction::create([
            'order_id' => $order?->id,
            'phone_number' => $phone,
            'amount' => $amount,
            'account_reference' => $validated['account_reference'] ?? ($order?->order_number ?? ('PAY-' . now()->format('YmdHis'))),
            'transaction_desc' => $validated['transaction_desc'] ?? 'Order payment',
            'status' => 'pending',
        ]);

        try {
            $response = $this->mpesaService->initiateStkPush([
                'phone_number' => $phone,
                'amount' => $amount,
                'account_reference' => $transaction->account_reference,
                'transaction_desc' => $transaction->transaction_desc,
                'merchant_request_id' => $validated['merchant_request_id'] ?? null,
                'reference_data' => $validated['reference_data'] ?? null,
            ]);

            $transaction->update([
                'merchant_request_id' => data_get($response, 'MerchantRequestID') ?? data_get($response, 'merchantRequestId'),
                'checkout_request_id' => data_get($response, 'CheckoutRequestID') ?? data_get($response, 'checkoutRequestId'),
                'provider_response' => $response,
            ]);

            if ($order) {
                $order->update([
                    'payment_method' => 'mpesa',
                    'payment_status' => 'pending',
                ]);
            }

            return response()->json([
                'success' => true,
                'message' => 'M-Pesa payment initiated. Check your phone to complete payment.',
                'transaction' => $transaction->fresh(),
                'provider_response' => $response,
            ]);
        } catch (\Throwable $e) {
            $isConfigError = str_contains(strtolower($e->getMessage()), 'not configured');

            $transaction->update([
                'status' => 'failed',
                'result_desc' => $e->getMessage(),
            ]);

            if ($order) {
                $order->update(['payment_status' => 'failed']);
            }

            Log::error('M-Pesa STK push initiation failed', [
                'order_id' => $order?->id,
                'transaction_id' => $transaction->id,
                'message' => $e->getMessage(),
                'error_type' => $isConfigError ? 'configuration' : 'provider_or_runtime',
            ]);

            return response()->json([
                'success' => false,
                'message' => $isConfigError
                    ? 'M-Pesa is not configured on this server.'
                    : 'Failed to initiate M-Pesa payment.',
                'error' => $e->getMessage(),
                'code' => $isConfigError ? 'MPESA_NOT_CONFIGURED' : 'MPESA_INIT_FAILED',
            ], $isConfigError ? 503 : 500);
        }
    }

    public function b2cTransfer(Request $request)
    {
        $validated = $request->validate([
            'phone_number' => 'required|string|max:30',
            'amount' => 'required|numeric|min:1',
            'remarks' => 'nullable|string|max:255',
            'occasion' => 'nullable|string|max:100',
            'originator_conversation_id' => 'nullable|string|max:200',
            'party_a' => 'nullable|string|max:30',
            'party_b' => 'nullable|string|max:30',
            'queue_timeout_url' => 'nullable|url|max:500',
            'result_url' => 'nullable|url|max:500',
        ]);

        try {
            $response = $this->mpesaService->b2cTransfer([
                'phone_number' => $this->mpesaService->normalizePhone($validated['phone_number']),
                'amount' => (float) $validated['amount'],
                'remarks' => $validated['remarks'] ?? null,
                'occasion' => $validated['occasion'] ?? null,
                'originator_conversation_id' => $validated['originator_conversation_id'] ?? null,
                'party_a' => $validated['party_a'] ?? null,
                'party_b' => $validated['party_b'] ?? null,
                'queue_timeout_url' => $validated['queue_timeout_url'] ?? null,
                'result_url' => $validated['result_url'] ?? null,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'B2C request accepted by provider.',
                'provider_response' => $response,
            ]);
        } catch (\Throwable $e) {
            Log::error('M-Pesa B2C transfer failed', ['message' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to process B2C request.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function reverse(Request $request)
    {
        $validated = $request->validate([
            'transaction_id' => 'required|string|max:100',
            'amount' => 'required|numeric|min:1',
            'remarks' => 'nullable|string|max:255',
            'occasion' => 'nullable|string|max:100',
            'originator_conversation_id' => 'nullable|string|max:200',
            'original_conversation_id' => 'nullable|string|max:200',
            'party_a' => 'nullable|string|max:30',
            'receiver_party' => 'nullable|string|max:30',
            'receiver_identifier_type' => 'nullable|string|max:20',
            'queue_timeout_url' => 'nullable|url|max:500',
            'result_url' => 'nullable|url|max:500',
        ]);

        try {
            $response = $this->mpesaService->reverseTransaction([
                'transaction_id' => $validated['transaction_id'],
                'amount' => (float) $validated['amount'],
                'remarks' => $validated['remarks'] ?? null,
                'occasion' => $validated['occasion'] ?? null,
                'originator_conversation_id' => $validated['originator_conversation_id'] ?? null,
                'original_conversation_id' => $validated['original_conversation_id'] ?? null,
                'party_a' => $validated['party_a'] ?? null,
                'receiver_party' => $validated['receiver_party'] ?? null,
                'receiver_identifier_type' => $validated['receiver_identifier_type'] ?? null,
                'queue_timeout_url' => $validated['queue_timeout_url'] ?? null,
                'result_url' => $validated['result_url'] ?? null,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Reversal request accepted by provider.',
                'provider_response' => $response,
            ]);
        } catch (\Throwable $e) {
            Log::error('M-Pesa reversal failed', ['message' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Failed to process reversal request.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function callback(Request $request)
    {
        $payload = $request->all();

        $checkoutRequestId = data_get($payload, 'Body.stkCallback.CheckoutRequestID')
            ?? data_get($payload, 'body.stkCallback.CheckoutRequestID')
            ?? data_get($payload, 'CheckoutRequestID')
            ?? data_get($payload, 'checkoutRequestId');

        $merchantRequestId = data_get($payload, 'Body.stkCallback.MerchantRequestID')
            ?? data_get($payload, 'body.stkCallback.MerchantRequestID')
            ?? data_get($payload, 'MerchantRequestID')
            ?? data_get($payload, 'merchantRequestId');

        $resultCode = data_get($payload, 'Body.stkCallback.ResultCode')
            ?? data_get($payload, 'body.stkCallback.ResultCode')
            ?? data_get($payload, 'ResultCode')
            ?? data_get($payload, 'resultCode');

        $resultDesc = data_get($payload, 'Body.stkCallback.ResultDesc')
            ?? data_get($payload, 'body.stkCallback.ResultDesc')
            ?? data_get($payload, 'ResultDesc')
            ?? data_get($payload, 'resultDesc');

        $transaction = MpesaTransaction::query()
            ->when($checkoutRequestId, fn ($query) => $query->where('checkout_request_id', $checkoutRequestId))
            ->when(!$checkoutRequestId && $merchantRequestId, fn ($query) => $query->where('merchant_request_id', $merchantRequestId))
            ->latest()
            ->first();

        if (!$transaction) {
            Log::warning('M-Pesa callback received for unknown transaction', [
                'checkout_request_id' => $checkoutRequestId,
                'merchant_request_id' => $merchantRequestId,
                'payload' => $payload,
            ]);

            return response()->json([
                'ResultCode' => 0,
                'ResultDesc' => 'Accepted',
            ]);
        }

        $isSuccess = (string) $resultCode === '0';

        $transaction->update([
            'status' => $isSuccess ? 'success' : 'failed',
            'result_code' => is_numeric($resultCode) ? (int) $resultCode : null,
            'result_desc' => $resultDesc,
            'callback_payload' => $payload,
        ]);

        if ($transaction->order) {
            $transaction->order->update([
                'payment_status' => $isSuccess ? 'paid' : 'failed',
                'payment_method' => 'mpesa',
            ]);
        }

        return response()->json([
            'ResultCode' => 0,
            'ResultDesc' => 'Accepted',
        ]);
    }

    public function timeout(Request $request)
    {
        $payload = $request->all();
        $checkoutRequestId = data_get($payload, 'CheckoutRequestID')
            ?? data_get($payload, 'checkoutRequestId');

        if ($checkoutRequestId) {
            $transaction = MpesaTransaction::where('checkout_request_id', $checkoutRequestId)->first();
            if ($transaction) {
                $transaction->update([
                    'status' => 'timeout',
                    'result_desc' => 'Provider timeout callback received.',
                    'callback_payload' => $payload,
                ]);

                if ($transaction->order) {
                    $transaction->order->update([
                        'payment_status' => 'failed',
                        'payment_method' => 'mpesa',
                    ]);
                }
            }
        }

        return response()->json([
            'ResultCode' => 0,
            'ResultDesc' => 'Timeout accepted',
        ]);
    }

    public function transactionStatus(string $id)
    {
        $transaction = MpesaTransaction::with('order')->findOrFail($id);

        return response()->json([
            'success' => true,
            'transaction' => $transaction,
        ]);
    }
}
