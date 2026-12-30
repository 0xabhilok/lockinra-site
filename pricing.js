import { all, get, press } from './ui.js';
import { checkoutDestination, pricingAvailability, reviewOnWebsite, shop, shopPostOptions, website } from './commerce.js';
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
    // Only an explicit selection can change the price. No locale or time zone guessing.
    const enabled = () => ready.includes(region + '_lifetime');
    function render() {
        const price = (region === 'USD' ? '$' : '₹') + rates[region].lifetime;
        buttons.forEach((b) => press(b, b.dataset.currency === region));
        if (amount.textContent !== price) {
            amount.textContent = price;
            amount.getAnimations().forEach((a) => a.cancel());
            if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
                amount.animate([{ opacity: 0.18, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 290, easing: 'cubic-bezier(.22,.72,.14,1)' });
        }
        for (const link of all('a[href^="./pricing.html"]')) {
            link.href = './pricing.html' + (region === 'INR' ? '?currency=INR' : '') + link.hash;
        }
        const available = enabled();
        if (!order || !review || !checkout) {
            status.textContent = 'One payment · No subscription';
            return;
        }
        status.textContent = !available
            ? 'Checkout is currently unavailable.'
            : sandbox
                ? 'Test checkout · No real charges'
                : region === 'INR' ? 'Tax included · Indian billing address required' : 'Tax included · One payment';
        const signup = document.querySelector('#waitlist');
        if (signup)
            signup.hidden = available;
        get('span', review).textContent = available ? 'Get lifetime access' : 'How to get Pro';
        get('#order-summary').textContent = price + ' ' + region + ' · One payment';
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
                    body: JSON.stringify({ region, term: 'lifetime' }),
                    signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30000)]),
                });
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
    if (url.searchParams.has('term') || (url.searchParams.has('currency') && region === 'USD'))
        select(region);
    else
        render();
    if (document.body.dataset.commerce === 'on' && order && review && checkout) {
        void pricingAvailability()
            .then((data) => {
            sandbox = data.test;
            ready = data.plans;
            render();
            if (enabled() && url.hash === '#review' && !order.open) {
                if (reviewOnWebsite(region) || location.origin !== website)
                    return;
                history.replaceState(history.state, '', location.pathname + location.search);
                order.showModal();
            }
        })
            .catch(() => {
            status.textContent = 'Checkout is unavailable.';
        });
    }
}
