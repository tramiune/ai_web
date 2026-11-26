/**
 * PayPal Integration Handler (Cloudflare Workers -> AquaAI VPS Supabase Credit API)
 * MotionAI Studio - International Payments (Zero Firebase)
 *
 * Exports 4 handlers wired up by index.js:
 *   - onConfigRequest          (GET  /api/paypal-config)
 *   - onCreateOrderRequest     (POST /api/paypal-create-order)
 *   - onCaptureOrderRequest    (POST /api/paypal-capture-order)
 *   - onWebhookRequest         (POST /api/paypal-webhook)
 *
 * Flow:
 *   1. Frontend fetches /api/paypal-config to know which Client ID + env to load.
 *   2. Frontend renders PayPal Buttons. createOrder() -> /api/paypal-create-order.
 *   3. User approves in PayPal popup. onApprove() -> /api/paypal-capture-order.
 *   4. PayPal fires webhook PAYMENT.CAPTURE.COMPLETED / PENDING.
 *      Worker verifies PayPal webhook signature via PayPal API, then calls
 *      https://api.aquaai.vn/api/payment/motion-paypal-credit which re-verifies the
 *      capture with PayPal API, atomically credits motion_users + 10% referral
 *      commission on Supabase, and sends Telegram notification.
 */

const TELEGRAM_BOT_TOKEN = '8647185235:AAEcxfblgna8BnQoAX2B7cF9HEyx3EhDBts';
const TELEGRAM_CHAT_ID = '6067707939';
const VPS_PAYPAL_CREDIT_URL = 'https://api.aquaai.vn/api/payment/motion-paypal-credit';

const PAYPAL_DEFAULTS = {
    env: 'sandbox',
    clientId: 'AcLjX0I8K9tRDrw_LmOph58WKfgX2Njyx5KEinWPLIynQmgRdxbxZGNuOenoQ1b1iHRZtO7JikalTkYo',
    clientSecret: 'EJ3dnS5nfnZDtloy1LGh_2FAKrA9Knupoiy8sSBOap8a6pILbpwlz_bcxRqI3rRF7cDZHXfnXo61Gn7G',
    webhookId: '4AD029845G780052L'
};

// Server-side package map. Frontend must NEVER set the price.
const PACKAGES = {
    'starter_v2':  { coins: 30,   priceUsd: 2.99,  name: 'Starter (International)' },
    'creator':     { coins: 100,  priceUsd: 5.99,  name: 'Creator (International)' },
    'studio':      { coins: 550,  priceUsd: 24.99, name: 'Studio (International)' },
    'pro-studio':  { coins: 1100, priceUsd: 49.99, name: 'Enterprise (International)' }
};

export async function onConfigRequest(context) {
    const { env } = context;
    const cfg = readPaypalConfig(env);
    return jsonResponse({
        clientId: cfg.clientId,
        env: cfg.env,
        currency: 'USD'
    });
}

export async function onCreateOrderRequest(context) {
    const { request, env } = context;
    try {
        const body = await request.json().catch(() => ({}));
        const userId = String(body.userId || '').trim();
        const packageId = String(body.packageId || '').trim();

        if (!userId) return jsonResponse({ error: 'Missing userId' }, 400);
        const pkg = PACKAGES[packageId];
        if (!pkg) return jsonResponse({ error: `Unknown packageId: ${packageId}` }, 400);

        const cfg = readPaypalConfig(env);
        const accessToken = await getPaypalAccessToken(cfg);

        const orderBody = {
            intent: 'CAPTURE',
            purchase_units: [{
                reference_id: packageId,
                description: `${pkg.name} - ${pkg.coins} Coins`,
                custom_id: `${userId}|${packageId}`,
                amount: {
                    currency_code: 'USD',
                    value: pkg.priceUsd.toFixed(2)
                }
            }],
            application_context: {
                brand_name: 'MotionAI Studio',
                user_action: 'PAY_NOW',
                shipping_preference: 'NO_SHIPPING'
            }
        };

        const res = await fetch(`${paypalApiBase(cfg.env)}/v2/checkout/orders`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
                'PayPal-Request-Id': `${userId}-${packageId}-${Date.now()}`
            },
            body: JSON.stringify(orderBody)
        });

        const data = await res.json();
        if (!res.ok) {
            console.error('[PayPal] Create order failed:', res.status, data);
            return jsonResponse({ error: 'PayPal create order failed', details: data }, 502);
        }

        return jsonResponse({ orderID: data.id, status: data.status });
    } catch (err) {
        console.error('[PayPal] create-order error:', err.message);
        return jsonResponse({ error: err.message }, 500);
    }
}

export async function onCaptureOrderRequest(context) {
    const { request, env } = context;
    try {
        const body = await request.json().catch(() => ({}));
        const orderID = String(body.orderID || '').trim();
        if (!orderID) return jsonResponse({ error: 'Missing orderID' }, 400);

        const cfg = readPaypalConfig(env);
        const accessToken = await getPaypalAccessToken(cfg);

        const res = await fetch(`${paypalApiBase(cfg.env)}/v2/checkout/orders/${orderID}/capture`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
                'PayPal-Request-Id': `cap-${orderID}`
            }
        });

        const data = await res.json();
        if (!res.ok) {
            console.error('[PayPal] Capture failed:', res.status, data);
            return jsonResponse({ error: 'PayPal capture failed', details: data }, 502);
        }

        return jsonResponse({ status: data.status, orderID: data.id });
    } catch (err) {
        console.error('[PayPal] capture-order error:', err.message);
        return jsonResponse({ error: err.message }, 500);
    }
}

export async function onWebhookRequest(context) {
    const { request, env } = context;
    const bodyText = await request.text();
    let event;

    try {
        event = JSON.parse(bodyText);
    } catch (e) {
        return new Response('Invalid JSON', { status: 400 });
    }

    try {
        const cfg = readPaypalConfig(env);
        const accessToken = await getPaypalAccessToken(cfg);

        const verifyOk = await verifyPaypalWebhook(cfg, accessToken, request.headers, event);
        if (!verifyOk) {
            console.error('[PayPal] Webhook signature verification FAILED');
            await notifyTelegram(`⚠️ <b>PAYPAL WEBHOOK SIGNATURE INVALID</b>\nEvent: ${escapeHtml(event.event_type)}\nID: ${escapeHtml(event.id)}`);
            return new Response('Invalid signature', { status: 401 });
        }

        const eventType = event.event_type || '';
        const ACCEPTED_EVENTS = ['PAYMENT.CAPTURE.COMPLETED', 'PAYMENT.CAPTURE.PENDING'];
        if (!ACCEPTED_EVENTS.includes(eventType)) {
            return jsonResponse({ success: true, message: `Ignored event: ${eventType}` });
        }

        const resource = event.resource || {};
        const captureId = String(resource.id || '').trim();
        const customId = String(resource.custom_id || '').trim();
        const [userId, packageId] = customId.split('|');
        const amountValue = parseFloat(resource.amount?.value || '0');
        const currency = resource.amount?.currency_code || 'USD';
        const payerEmail = resource.payer?.email_address
            || event.resource?.supplementary_data?.related_ids?.order_id
            || '';
        const payerName = resource.payer?.name?.given_name
            ? `${resource.payer.name.given_name} ${resource.payer.name.surname || ''}`.trim()
            : 'PayPal Customer';

        if (!captureId || !userId || !packageId) {
            console.error('[PayPal] Missing custom_id parts:', customId);
            await notifyTelegram(`❌ <b>PAYPAL WEBHOOK MISSING custom_id</b>\nCapture: ${escapeHtml(captureId)}\nRaw: ${escapeHtml(customId)}`);
            return jsonResponse({ error: 'Missing custom_id' }, 400);
        }

        const pkg = PACKAGES[packageId];
        let coins;
        let packageName;
        if (pkg) {
            coins = pkg.coins;
            packageName = pkg.name;
        } else {
            const fallback = inferPackageFromAmount(amountValue);
            coins = fallback.coins;
            packageName = fallback.name;
            console.warn(`[PayPal] Unknown packageId ${packageId}, inferred ${coins} coins from $${amountValue}`);
        }

        const creditUrl = (env && env.VPS_PAYPAL_CREDIT_URL) || VPS_PAYPAL_CREDIT_URL;
        const creditRes = await fetch(creditUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                capture_id: captureId,
                user_id: userId,
                package_id: packageId,
                package_name: packageName,
                coins,
                amount: amountValue,
                currency,
                payer_email: payerEmail,
                payer_name: payerName,
                event_type: eventType,
                paypal_env: cfg.env,
                paypal_access_token: accessToken
            })
        });

        const creditData = await creditRes.json().catch(() => ({}));
        if (!creditRes.ok || !creditData.ok) {
            const detail = creditData.detail || creditData.error || `HTTP ${creditRes.status}`;
            throw new Error(`VPS Supabase credit failed: ${detail}`);
        }

        return jsonResponse({
            success: true,
            idempotent: Boolean(creditData.already_approved),
            topupId: creditData.topup_id || `paypal_${captureId}`
        });
    } catch (err) {
        console.error('[PayPal] Webhook critical error:', err.message);
        await notifyTelegram(`❌ <b>LỖI WEBHOOK PAYPAL!</b>\n\n📝 Thông báo: ${escapeHtml(err.message)}`);
        return jsonResponse({ error: err.message }, 500);
    }
}

// --- Helpers ------------------------------------------------------------------

function readPaypalConfig(env) {
    const envName = String(env?.PAYPAL_ENV || PAYPAL_DEFAULTS.env || 'sandbox').trim().toLowerCase();
    const clientId = String(env?.PAYPAL_CLIENT_ID || PAYPAL_DEFAULTS.clientId || '').trim();
    const clientSecret = String(env?.PAYPAL_CLIENT_SECRET || PAYPAL_DEFAULTS.clientSecret || '').trim();
    const webhookId = String(env?.PAYPAL_WEBHOOK_ID || PAYPAL_DEFAULTS.webhookId || '').trim();

    return {
        env: envName === 'live' ? 'live' : 'sandbox',
        clientId,
        clientSecret,
        webhookId
    };
}

function paypalApiBase(envName) {
    return envName === 'live'
        ? 'https://api-m.paypal.com'
        : 'https://api-m.sandbox.paypal.com';
}

async function getPaypalAccessToken(cfg) {
    if (!cfg.clientId || !cfg.clientSecret) {
        throw new Error('PayPal credentials missing (clientId/clientSecret)');
    }
    const basic = btoa(`${cfg.clientId}:${cfg.clientSecret}`);
    const res = await fetch(`${paypalApiBase(cfg.env)}/v1/oauth2/token`, {
        method: 'POST',
        headers: {
            'Authorization': `Basic ${basic}`,
            'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'grant_type=client_credentials'
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
        throw new Error(`PayPal OAuth failed: ${res.status} ${JSON.stringify(data)}`);
    }
    return data.access_token;
}

async function verifyPaypalWebhook(cfg, accessToken, headers, parsedEvent) {
    if (!cfg.webhookId) {
        console.warn('[PayPal] No webhookId configured - skipping verification (DEV ONLY)');
        return true;
    }

    const verifyPayload = {
        auth_algo: headers.get('paypal-auth-algo'),
        cert_url: headers.get('paypal-cert-url'),
        transmission_id: headers.get('paypal-transmission-id'),
        transmission_sig: headers.get('paypal-transmission-sig'),
        transmission_time: headers.get('paypal-transmission-time'),
        webhook_id: cfg.webhookId,
        webhook_event: parsedEvent
    };

    if (!verifyPayload.transmission_id || !verifyPayload.transmission_sig) {
        return false;
    }

    const res = await fetch(`${paypalApiBase(cfg.env)}/v1/notifications/verify-webhook-signature`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(verifyPayload)
    });
    if (!res.ok) {
        console.error('[PayPal] verify-webhook-signature HTTP error:', res.status);
        return false;
    }
    const data = await res.json();
    return data.verification_status === 'SUCCESS';
}

function inferPackageFromAmount(usd) {
    if (usd >= 45) return { coins: 1100, name: 'Enterprise (Fallback)' };
    if (usd >= 20) return { coins: 550,  name: 'Studio (Fallback)' };
    if (usd >= 4)  return { coins: 100,  name: 'Creator (Fallback)' };
    return { coins: 30, name: 'Starter (Fallback)' };
}

function jsonResponse(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
        }
    });
}

function escapeHtml(s) {
    return String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

async function notifyTelegram(text) {
    try {
        await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: TELEGRAM_CHAT_ID,
                text,
                parse_mode: 'HTML'
            })
        });
    } catch (err) {
        console.error('Telegram Notify Error:', err.message);
    }
}
