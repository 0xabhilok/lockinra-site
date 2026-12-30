export const shop = 'https://shop.lockinra.xyz';
export const website = 'https://lockinra.xyz';
const requestOptions = {
    credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
    mode: 'same-origin', cache: 'no-store',
};
// Recovery requires the shop's exact Origin. With same-origin mode a
// no-referrer policy can serialize Origin as null. An empty referrer keeps
// the Referer header absent while strict-origin preserves the shop Origin.
export const shopPostOptions = {
    ...requestOptions, method: 'POST', referrer: '', referrerPolicy: 'strict-origin',
};
// A checkout may run locally only against the existing test server. Never offer
// real license recovery on a preview host or send a lookup across origins.
export async function loadPlans(origin, send = fetch) {
    const address = new URL(origin);
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(address.hostname) &&
        ['http:', 'https:'].includes(address.protocol) && origin === address.origin;
    if (origin !== shop && !local)
        throw Error('Unavailable host');
    return readPlans(origin, local, send);
}
// Pricing on the main website reads availability from the shop API.
// Recovery stays entirely on the shop and never receives cross-origin access.
export function pricingAvailability() {
    return location.origin === website ? readPlans(website, false, fetch) : loadPlans(location.origin);
}
async function readPlans(origin, local, send) {
    const response = await send((local ? origin : shop) + '/api/plans', {
        ...requestOptions, mode: origin === website ? 'cors' : 'same-origin',
        signal: AbortSignal.timeout(8000),
    });
    if (response.status !== 200 || response.redirected)
        throw Error('Plans unavailable');
    const data = await response.json();
    if (!Array.isArray(data?.plans) || data.test !== local ||
        data.plans.some((key) => key !== 'USD_lifetime' && key !== 'INR_lifetime') ||
        data.plans.length !== new Set(data.plans).size)
        throw Error('Unexpected plans');
    const result = { plans: data.plans, test: local };
    if (data.launch != null && !local) {
        const offer = data.launch;
        if (offer.limit !== 670 || !Number.isSafeInteger(offer.claimed) ||
            offer.claimed < 0 || offer.claimed > offer.limit)
            throw Error('Invalid launch count');
        for (const region of ['USD', 'INR']) {
            const quote = offer.prices?.[region];
            if (!Number.isSafeInteger(quote?.amount) || quote.amount < 1 ||
                !Number.isSafeInteger(quote.standard) || quote.standard < quote.amount)
                throw Error('Invalid quote');
        }
        // Accept the previous deployment's online-only snapshot during rollout.
        const outsideClaims = offer.outsideClaims ?? 0;
        if (!Number.isSafeInteger(outsideClaims) || outsideClaims < 0 || outsideClaims > offer.limit)
            throw Error('Invalid outside claim count');
        const remaining = offer.limit - outsideClaims - offer.claimed;
        if (remaining < 0 || (offer.remaining !== undefined && offer.remaining !== remaining) ||
            (offer.allReserved !== undefined && typeof offer.allReserved !== 'boolean') ||
            (offer.allReserved && !remaining))
            throw Error('Inconsistent availability');
        result.launch = { ...offer, outsideClaims, remaining };
    }
    return result;
}
export function reviewOnWebsite(currency) {
    if (location.origin !== shop)
        return false;
    // Forward only the selected currency. The buyer must confirm on the website.
    location.assign(website + '/pricing.html?currency=' + currency + '#review');
    return true;
}
// Cached store modules on other pages still import the previous name.
export { reviewOnWebsite as reviewInShop };
export function checkoutDestination(value, sandbox) {
    if (typeof value !== 'string')
        throw Error('Missing destination');
    const destination = new URL(value);
    const expected = sandbox ? 'https://test.checkout.dodopayments.com' : 'https://checkout.dodopayments.com';
    if (destination.origin !== expected || destination.username || destination.password ||
        destination.hash || destination.pathname === '/' || destination.href !== value)
        throw Error('Unexpected checkout destination');
    return destination.href;
}
export async function requestLicenseCopy(origin, email, paymentId, send = fetch) {
    const payment_id = paymentId.trim();
    email = email.trim();
    if (origin !== shop || !/^[a-zA-Z0-9_-]{4,100}$/.test(payment_id) ||
        email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        throw Error('Invalid request');
    const res = await send(shop + '/api/recover', {
        ...shopPostOptions, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, payment_id }), signal: AbortSignal.timeout(12000),
    });
    if (res.status === 429)
        return 'limited';
    if (res.status !== 202 || res.redirected)
        throw Error('Request unavailable');
    // No server-provided text, address, order state or license can reach the page.
    return 'accepted';
}
export async function initRecovery() {
    const heading = document.querySelector('#recovery');
    if (!heading || location.origin !== shop || document.body.dataset.commerce !== 'on')
        return;
    document.querySelector('[data-recovery-link]')?.setAttribute('hidden', '');
    const offers = await loadPlans(location.origin).catch(() => null);
    if (!offers?.plans.length || offers.test || document.querySelector('#recovery-form'))
        return;
    const form = document.createElement('form');
    form.id = 'recovery-form';
    form.className = 'community-form';
    form.method = 'post';
    form.setAttribute('aria-labelledby', 'recovery');
    // Unnamed controls prevent native form serialization if the script fails.
    form.innerHTML = `
    <fieldset>
      <label class="field">Email used at checkout
        <input type="email" required maxlength="254" autocomplete="email" autocapitalize="none">
      </label>
      <label class="field">Payment ID from your receipt
        <input type="text" required minlength="4" maxlength="100" pattern="[a-zA-Z0-9_\\-]{4,100}" autocomplete="off" autocapitalize="none" spellcheck="false">
      </label>
      <span class="form-fineprint">Only the original purchase email can receive a copy. Never enter your license key or card details.</span>
      <button type="submit" class="btn primary">Request a license copy</button>
    </fieldset>
    <p class="form-status" role="status" aria-live="polite"></p>`;
    const fields = form.querySelector('fieldset');
    const email = form.querySelector('[type=email]');
    const payment = form.querySelector('[type=text]');
    const status = form.querySelector('[role=status]');
    form.onsubmit = async (event) => {
        event.preventDefault();
        if (fields.disabled || !form.reportValidity() || document.body.dataset.commerce !== 'on')
            return;
        fields.disabled = true;
        status.dataset.state = 'pending';
        status.textContent = 'Sending your request…';
        try {
            const result = await requestLicenseCopy(location.origin, email.value, payment.value);
            if (result === 'accepted') {
                form.reset();
                status.dataset.state = 'sent';
                status.textContent = 'If the details match an eligible purchase, check the original inbox and spam folder. Allow 24 hours between requests.';
                return;
            }
            status.dataset.state = 'error';
            status.textContent = 'Too many requests. Please wait a minute before trying again.';
        }
        catch {
            status.dataset.state = 'error';
            status.textContent = 'We couldn’t process this request. Check the details or contact support below.';
        }
        finally {
            fields.disabled = false;
        }
    };
    heading.after(form);
}
