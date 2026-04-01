<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MpesaTransaction extends Model
{
    protected $fillable = [
        'order_id',
        'merchant_request_id',
        'checkout_request_id',
        'phone_number',
        'amount',
        'account_reference',
        'transaction_desc',
        'status',
        'result_code',
        'result_desc',
        'provider_response',
        'callback_payload',
    ];

    protected $casts = [
        'provider_response' => 'array',
        'callback_payload' => 'array',
        'amount' => 'decimal:2',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class);
    }
}
