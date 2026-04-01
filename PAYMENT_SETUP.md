# Payment Flow Setup Guide

## Current Issues Fixed

1. **Payment Method Handling**: Each payment method now has proper handling logic
2. **Order Confirmation**: Only shows confirmation after successful order creation
3. **M-Pesa Configuration**: Proper error handling for unconfigured M-Pesa
4. **Payment Status**: Clear feedback for each payment method

## M-Pesa Configuration

### Step 1: Get Sandbox Credentials
1. Go to [Safaricom Developer Portal](https://developer.safaricom.et)
2. Create a new app
3. Get your Consumer Key and Consumer Secret
4. Note your Passkey and Shortcode

### Step 2: Configure Backend
Copy `.env.example` to `.env` and update these values:

```bash
# Replace with your actual sandbox credentials
MPESA_CONSUMER_KEY=your_actual_consumer_key
MPESA_CONSUMER_SECRET=your_actual_consumer_secret
MPESA_PASSKEY=your_actual_passkey
MPESA_SHORTCODE=your_actual_shortcode
MPESA_INITIATOR_NAME=your_actual_initiator
MPESA_SECURITY_CREDENTIAL=your_actual_security_credential
```

### Step 3: Update Callback URLs
Make sure these URLs are accessible:
- `http://localhost:8000/api/payments/mpesa/callback`
- `http://localhost:8000/api/payments/mpesa/timeout`
- `http://localhost:8000/api/payments/mpesa/result`

For production, change `MPESA_BASE_URL` to production URL.

## Payment Flow Testing

### Test Cases:
1. **M-Pesa**: Should prompt for payment and show confirmation
2. **Cash on Delivery**: Should immediately confirm order
3. **Bank Transfer**: Should show bank transfer instructions
4. **Other Methods**: Should show pending payment message

### Error Handling:
- Configuration errors show helpful messages
- Payment failures don't confirm orders
- Network errors are properly logged

## Production Deployment

For production:
1. Get production credentials from Safaricom
2. Update `MPESA_BASE_URL` to production endpoint
3. Use production callback URLs (HTTPS required)
4. Test thoroughly before going live

## Common Issues & Solutions

### Issue: "M-Pesa not configured"
**Solution**: Update `.env` with proper credentials

### Issue: Order confirms but payment fails
**Solution**: Fixed - now returns early on payment failure

### Issue: No callback received
**Solution**: Check firewall and ensure callback URL is accessible

### Issue: Invalid phone number format
**Solution**: Phone normalization handles Ethiopian numbers (+251 format)

## Testing the Flow

1. Add products to cart (must be numeric IDs)
2. Proceed to checkout
3. Fill shipping info
4. Select payment method
5. Place order
6. Check appropriate response for each method

The payment flow now properly handles each payment method and provides clear feedback to users.
