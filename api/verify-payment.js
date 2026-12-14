import crypto from 'node:crypto';

/**
 * Vercel Serverless Function: POST /api/verify-payment
 * Verifies Razorpay Checkout signatures using HMAC-SHA256 when RAZORPAY_KEY_SECRET
 * is configured in environment variables.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ verified: false, error: 'Method Not Allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ verified: false, error: 'Invalid JSON payload' });
    }
  }

  if (!body || typeof body !== 'object') {
    return res.status(400).json({ verified: false, error: 'Missing request body' });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

  const isValidString = (value) =>
    typeof value === 'string' && value.trim().length > 0 && value.length <= 256;

  if (!isValidString(razorpay_payment_id)) {
    return res.status(400).json({
      verified: false,
      error: 'Missing or invalid razorpay_payment_id',
    });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret || typeof keySecret !== 'string' || keySecret.trim().length === 0) {
    return res.status(200).json({
      verified: false,
      skipped: true,
      message:
        'RAZORPAY_KEY_SECRET is not configured on the server; signature check skipped.',
    });
  }

  if (!isValidString(razorpay_order_id) || !isValidString(razorpay_signature)) {
    return res.status(400).json({
      verified: false,
      error: 'Missing razorpay_order_id or razorpay_signature for verification',
    });
  }

  const payload = `${razorpay_order_id.trim()}|${razorpay_payment_id.trim()}`;
  const expectedSignature = crypto
    .createHmac('sha256', keySecret.trim())
    .update(payload)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const providedBuf = Buffer.from(razorpay_signature.trim(), 'utf8');

  const isSignatureValid =
    expectedBuf.length === providedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, providedBuf);

  if (!isSignatureValid) {
    return res.status(400).json({
      verified: false,
      error: 'Payment signature mismatch',
    });
  }

  return res.status(200).json({
    verified: true,
    paymentId: razorpay_payment_id.trim(),
  });
}
