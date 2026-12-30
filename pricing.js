import { all, get, press } from './ui.js';
import { checkoutDestination, pricingAvailability, reviewOnWebsite, shop, shopPostOptions, website } from './commerce.js';
const countKey = 'lockinra-launch-670';
function previousClaimed() {
    try {
        const saved = localStorage.getItem(countKey);
        if (saved && /^\d{1,3}$/.test(saved) && Number(saved) <= 670)
            return Number(saved);
    }
    catch { /* Storage is optional. */ }
}
const money = (region, cents) => (region === 'USD' ? '$' : '₹') + (cents / 100).toLocaleString(region === 'INR' ? 'en-IN' : 'en-US');
export function initPricing() {
    const rates = JSON.parse(get('#prices').textContent);
    const buttons = all('[data-currency]');
    const amount = get('#amount');
    const status = get('#availability');
    const order = document.querySelector('#order');
    const review = document.querySelector('#review-plan');
    const checkout = document.querySelector('#checkout');
    const url = new URL(location.href);
    let region = url.searchParams.get('currency') === 'INR' ? 'INR' : 'USD';
    let ready = [];
    let sandbox = false;
    let launch;
    let loading = true;
    let baseline = previousClaimed();
    const meter = document.querySelector('#launch-meter');
    const teaser = !order;
    const live = location.origin === website || location.origin === shop;
    const quote = () => launch?.prices[region].amount ?? rates[region].lifetime * 100;
    const localPreview = !live && document.body.dataset.commerce !== 'on';
    // The server decides the current tier. Browser storage only supplies a
    // comparison with a real count this browser has previously displayed.
    const enabled = () => ready.includes(region + '_lifetime') && !launch?.allReserved;
    function render() {
        const price = launch || sandbox || localPreview ? money(region, quote()) : '—';
        amount.toggleAttribute('data-wide', price.length > 5);
        const active = !!launch && launch.remaining > 0;
        if (meter) {
            get('#price-label').textContent = active ? 'Launch price · Lifetime' : 'Lifetime license';
            get('#launch-savings').hidden = !active;
            meter.hidden = !launch;
            if (launch) {
                const { amount: current, standard } = launch.prices[region];
                const left = launch.remaining;
                const combined = launch.limit - left;
                const low = left > 0 && left <= launch.limit * 0.15;
                get('#after-launch').textContent = money(region, standard) + ' after launch';
                get('#price-saving').textContent = 'Save ' + money(region, standard - current);
                get('#launch-claimed').textContent = combined + ' out of ' + launch.limit + ' claimed';
                get('#launch-left').textContent = left === 0 ? 'Offer ended'
                    : launch.allReserved ? left + ' on hold' : (low ? 'Only ' : '') + left + ' left';
                meter.classList.toggle('low', low);
                const progress = get('#launch-progress');
                progress.max = launch.limit;
                progress.value = combined;
                // The dated update belongs to this launch and ends with its last place.
                const pace = document.querySelector('#launch-pace');
                if (pace)
                    pace.hidden = !active || launch.limit !== 670 || launch.outsideClaims < 592;
                const recent = document.querySelector('#recent-buyers');
                if (recent) {
                    const count = launch.buyersLastFiveDays;
                    const valid = typeof count === 'number' && Number.isSafeInteger(count) && count > 0;
                    const label = valid
                        ? count.toLocaleString('en-US') + (count === 1 ? ' person' : ' people') +
                            ' bought lifetime Pro here in the past 5 days.'
                        : '';
                    if (recent.textContent !== label)
                        recent.textContent = label;
                    recent.hidden = !valid;
                }
                const change = get('#launch-change');
                const delta = launch.claimed - (baseline ?? launch.claimed);
                change.hidden = delta <= 0 || left === 0;
                if (delta > 0)
                    change.textContent = delta + ' more claimed since you last looked';
            }
        }
        buttons.forEach((b) => press(b, b.dataset.currency === region));
        if (amount.textContent !== price) {
            amount.textContent = price;
            amount.getAnimations().forEach((a) => a.cancel());
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
                amount.animate([{ opacity: 0.18, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 290, easing: 'cubic-bezier(.22,.72,.14,1)' });
        }
        for (const link of all('[data-plan-link]')) {
            link.setAttribute('href', './pricing.html' + (region === 'INR' ? '?currency=INR' : '') + link.hash);
        }
        const signup = document.querySelector('#waitlist');
        if (launch?.allReserved) {
            status.textContent = 'Pending payments are holding the last discounts. Availability updates automatically.';
            if (review) {
                review.disabled = true;
                get('span', review).textContent = 'Discounts on hold';
            }
            if (checkout)
                checkout.hidden = true;
            if (signup)
                signup.hidden = true;
            return;
        }
        const available = enabled();
        if (!order || !review || !checkout) {
            status.textContent = loading ? 'Checking price…' : available || localPreview
                ? 'One payment · Tax included' : 'See pricing for availability';
            return;
        }
        status.textContent = loading ? 'Checking price…' : !available
            ? 'Checkout is currently unavailable.'
            : sandbox
                ? 'Test checkout · No real charges'
                : region === 'INR' ? 'Tax included · Indian billing address required' : 'Tax included · One payment';
        if (signup)
            signup.hidden = available || loading;
        review.disabled = loading;
        get('span', review).textContent = loading ? 'Checking price…' : available ? 'Get lifetime access' : 'How to get Pro';
        get('#order-summary').textContent = price + ' ' + region + ' · One payment';
        const pricing = document.querySelector('#order-pricing');
        if (pricing) {
            pricing.hidden = !active;
            if (active)
                pricing.textContent = 'Launch discount applied automatically. Check that Dodo shows ' +
                    price + ' before you pay.';
        }
        get('#order-note').textContent = !available
            ? 'You can use LockinRa for free today. Version 1.10.0 includes an optional 14-day trial. Join the waitlist for a single launch email.'
            : sandbox
                ? 'Test mode. Use sandbox payment details only.'
                : 'Before you pay, check that Settings → License is available in your desktop app. Version 1.10.0 or later is required. Dodo Payments handles checkout. We’ll send your lifetime key to your purchase email.';
        checkout.hidden = !available;
        const waitlist = document.querySelector('#order-waitlist');
        if (waitlist)
            waitlist.hidden = available;
        get('#preview-download').hidden = available;
    }
    function select(next) {
        region = next;
        render();
        const page = new URL(location.href);
        if (region === 'INR')
            page.searchParams.set('currency', 'INR');
        else
            page.searchParams.delete('currency');
        page.searchParams.delete('term');
        try {
            history.replaceState(history.state, '', page);
        }
        catch {
            // Some browsers disallow editing the URL of a file preview.
        }
    }
    buttons.forEach((button, index) => {
        button.onclick = () => select(button.dataset.currency);
        button.onkeydown = (e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')
                return;
            e.preventDefault();
            const next = buttons[1 - index];
            next.focus();
            next.click();
        };
    });
    if (order && review && checkout) {
        const message = get('[role=status]', order);
        review.onclick = () => {
            if (enabled() && reviewOnWebsite(region))
                return;
            message.textContent = '';
            order.showModal();
        };
        const reset = () => {
            checkout.disabled = false;
            message.textContent = '';
        };
        addEventListener('pageshow', reset);
        let request;
        order.onclose = () => {
            request?.abort();
            reset();
        };
        checkout.onclick = async () => {
            if (!enabled() || checkout.disabled || document.body.dataset.commerce !== 'on')
                return;
            if (reviewOnWebsite(region) || (!sandbox && location.origin !== website))
                return;
            const controller = new AbortController();
            request = controller;
            checkout.disabled = true;
            message.textContent = 'Opening checkout…';
            try {
                const response = await fetch(sandbox ? '/api/checkout' : shop + '/api/checkout', {
                    ...shopPostOptions,
                    mode: sandbox ? 'same-origin' : 'cors',
                    headers: { 'content-type': 'application/json' },
                    body: JSON.stringify({ region, term: 'lifetime', ...(!sandbox ? { expectedAmount: quote() } : {}) }),
                    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
                });
                if (response.status === 409) {
                    if (controller.signal.aborted)
                        return;
                    checkout.disabled = true;
                    message.textContent = 'Availability changed. Close this window to review the current price and remaining offers.';
                    return;
                }
                if (response.status !== 200 || response.redirected)
                    throw Error();
                const destination = checkoutDestination((await response.json()).url, sandbox);
                if (controller.signal.aborted)
                    return;
                // Dodo verifies the opening website. Share only its HTTPS origin with
                // the validated hosted checkout, never the pricing URL or query.
                const link = document.createElement('a');
                link.href = destination;
                link.referrerPolicy = 'strict-origin';
                link.hidden = true;
                order.append(link);
                link.click();
                link.remove();
            }
            catch {
                if (controller.signal.aborted)
                    return;
                checkout.disabled = false;
                message.textContent = 'Checkout could not open. Please try again later.';
            }
        };
    }
    const poll = (teaser && live) || (document.body.dataset.commerce === 'on' && !!order);
    loading = poll;
    if (url.searchParams.has('term') || (url.searchParams.has('currency') && region === 'USD'))
        select(region);
    else
        render();
    if (!poll)
        return;
    let busy = false;
    let lastRead = 0;
    let nextRead;
    async function refresh(force = false) {
        const minimumDelay = launch?.allReserved ? 10000 : 30000;
        if (busy || order?.open || document.hidden || (!force && Date.now() - lastRead < minimumDelay))
            return;
        busy = true;
        try {
            const data = await pricingAvailability();
            if (order?.open)
                return;
            if (live && data.plans.length) {
                const offer = data.launch;
                if (!offer || !meter)
                    throw Error('Refresh pricing');
                for (const currency of ['USD', 'INR']) {
                    const expected = offer.remaining > 0 ? rates[currency].lifetime : rates[currency].standard;
                    if (offer.prices[currency].standard !== rates[currency].standard * 100 ||
                        offer.prices[currency].amount !== expected * 100)
                        throw Error('Price mismatch');
                }
                baseline ??= offer.claimed;
                try {
                    localStorage.setItem(countKey, String(offer.claimed));
                }
                catch { /* Optional. */ }
            }
            launch = data.launch;
            sandbox = data.test;
            ready = data.plans;
            lastRead = Date.now();
        }
        catch {
            if (order?.open)
                return;
            launch = undefined;
            ready = [];
        }
        finally {
            busy = false;
        }
        loading = false;
        render();
        // Use one timer and check sooner while a pending payment holds the last place.
        window.clearTimeout(nextRead);
        nextRead = window.setTimeout(() => {
            if (visible)
                void refresh(true);
        }, launch?.allReserved ? 15000 : 60000);
        if (order && enabled() && location.hash === '#review' && !order.open) {
            if (reviewOnWebsite(region) || location.origin !== website)
                return;
            history.replaceState(history.state, '', location.pathname + location.search);
            order.showModal();
        }
    }
    order?.addEventListener('close', () => void refresh(true));
    document.addEventListener('visibilitychange', () => { if (visible || !teaser)
        void refresh(); });
    window.addEventListener('pageshow', event => { if (event.persisted)
        void refresh(true); });
    const card = get('.lifetime');
    let visible = !teaser;
    const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible)
            void refresh();
    }, { rootMargin: '300px' });
    observer.observe(card);
    if (!teaser)
        void refresh();
}
