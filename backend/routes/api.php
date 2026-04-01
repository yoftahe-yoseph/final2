<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ReviewController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\AuctionController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\MpesaController;

Route::middleware('api')->group(function () {
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::get('/auth/artisans', [AuthController::class, 'getArtisans']);
    Route::get('/auth/buyers', [AuthController::class, 'getBuyers']);
    Route::post('/auth/toggle-status', [AuthController::class, 'toggleStatus']);
    Route::post('/auth/verification-status', [AuthController::class, 'updateVerificationStatus']);
    Route::get('/auth/verification-summary', [AuthController::class, 'verificationSummary']);

    Route::get('/products', [ProductController::class, 'index']);
    Route::post('/products', [ProductController::class, 'store']);
    Route::put('/products/{id}', [ProductController::class, 'update']);
    Route::delete('/products/{id}', [ProductController::class, 'destroy']);

    Route::get('/cart', [CartController::class, 'index']);
    Route::post('/cart', [CartController::class, 'store']);
    Route::put('/cart/{id}', [CartController::class, 'update']);
    Route::delete('/cart/{id}', [CartController::class, 'destroy']);
    Route::delete('/cart', [CartController::class, 'clear']);

    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders', [OrderController::class, 'index']);
    Route::put('/orders/{id}', [OrderController::class, 'update']);

    Route::post('/payments/mpesa/stk-push', [MpesaController::class, 'initiateStkPush']);
    Route::post('/payments/mpesa/b2c', [MpesaController::class, 'b2cTransfer']);
    Route::post('/payments/mpesa/reversal', [MpesaController::class, 'reverse']);
    Route::post('/payments/mpesa/callback', [MpesaController::class, 'callback']);
    Route::post('/payments/mpesa/timeout', [MpesaController::class, 'timeout']);
    Route::get('/payments/mpesa/transactions/{id}', [MpesaController::class, 'transactionStatus']);

    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);

    Route::post('/auctions', [AuctionController::class, 'store']);
    Route::get('/auctions', [AuctionController::class, 'index']);
    Route::post('/auctions/approve', [AuctionController::class, 'approve']);
    Route::post('/auctions/reject', [AuctionController::class, 'reject']);

    // Offer & Promotion Management
    Route::get('/offers', [\App\Http\Controllers\Api\OfferController::class, 'index']);
    Route::post('/offers', [\App\Http\Controllers\Api\OfferController::class, 'store']);
    Route::get('/offers/{id}', [\App\Http\Controllers\Api\OfferController::class, 'show']);
    Route::put('/offers/{id}', [\App\Http\Controllers\Api\OfferController::class, 'update']);
    Route::delete('/offers/{id}', [\App\Http\Controllers\Api\OfferController::class, 'destroy']);

    Route::get('/analytics', [AnalyticsController::class, 'index']);

    Route::post('/reviews', [ReviewController::class, 'store']);
    Route::get('/reviews', [ReviewController::class, 'index']);
});
