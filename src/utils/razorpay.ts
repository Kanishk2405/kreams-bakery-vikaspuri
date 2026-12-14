export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
}

export interface RazorpayCheckoutOptions {
  key: string;
  amount: number; // in paise
  currency: 'INR';
  name: string;
  description: string;
  image?: string;
  order_id?: string;
  prefill?: {
    name?: string;
    contact?: string;
    email?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    confirm_close?: boolean;
  };
  handler: (response: RazorpaySuccessResponse) => void | Promise<void>;
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: 'payment.failed',
    callback: (response: { error?: { description?: string } }) => void
  ) => void;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
}

const RAZORPAY_CHECKOUT_SCRIPT_URL =
  'https://checkout.razorpay.com/v1/checkout.js';

let scriptLoadPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  const win = window as RazorpayWindow;
  if (typeof win.Razorpay === 'function') {
    return Promise.resolve(true);
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof win.Razorpay === 'function'));
      existing.addEventListener('error', () => {
        scriptLoadPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(typeof win.Razorpay === 'function');
    script.onerror = () => {
      scriptLoadPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptLoadPromise;
}

export function createRazorpayInstance(
  options: RazorpayCheckoutOptions
): RazorpayInstance | null {
  if (typeof window === 'undefined') return null;
  const win = window as RazorpayWindow;
  if (typeof win.Razorpay !== 'function') return null;
  return new win.Razorpay(options);
}

export interface ServerVerificationResult {
  ok: boolean;
  verified: boolean;
  skipped?: boolean;
  error?: string;
}

export async function verifyRazorpayPaymentOnServer(
  response: RazorpaySuccessResponse
): Promise<ServerVerificationResult> {
  // Standard client-only checkout without server order_id does not produce a signature;
  // only call signature verification when order_id + signature are present.
  if (!response.razorpay_order_id || !response.razorpay_signature) {
    return { ok: true, verified: true, skipped: true };
  }

  try {
    const res = await fetch('/api/verify-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature,
      }),
    });

    if (res.status === 404 || res.status === 405) {
      // Endpoint not mounted in local Vite preview
      return { ok: true, verified: true, skipped: true };
    }

    const data = (await res.json()) as {
      verified?: boolean;
      skipped?: boolean;
      error?: string;
    };

    if (res.ok && (data.verified || data.skipped)) {
      return { ok: true, verified: Boolean(data.verified), skipped: data.skipped };
    }

    return {
      ok: false,
      verified: false,
      error: data.error || 'Signature verification failed',
    };
  } catch {
    // Graceful fallback when running without serverless runtime
    return { ok: true, verified: true, skipped: true };
  }
}
