import { all, get, press } from './ui.js';
export function initPricing() {
    const rates = JSON.parse(get('#prices').textContent);
    const buttons = all('[data-currency]');
    const amount = get('#amount');
    const order = document.querySelector('#order');
    const review = document.querySelector('#review-plan');
    const url = new URL(location.href);
    let region = url.searchParams.get('currency') === 'INR' ? 'INR' : 'USD';
    // This static site only previews prices. The public desktop build cannot activate Pro.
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
            link.href = './pricing.html' + (region === 'INR' ? '?currency=INR' : '');
        }
        if (order)
            get('#order-summary').textContent = price + ' ' + region + ' · One payment';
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
    if (order && review)
        review.onclick = () => order.showModal();
    if (url.searchParams.has('term') || (url.searchParams.has('currency') && region === 'USD'))
        select(region);
    else
        render();
}
