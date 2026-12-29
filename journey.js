import { all, get, press } from './ui.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const destinations = [
    ['Download LockinRa', 'download.html', 'desktop installer'],
    ['Focus sessions', 'index.html#product', 'timer pomodoro session distraction'],
    ['Glass Notes', 'index.html#glass-notes', 'lecture pen capture ocr timestamp'],
    [
        'Focus Helper',
        'extension.html#install',
        'extension browser chrome edge firefox youtube shorts sites',
    ],
    ['Desktop tools', 'index.html#workspace', 'insights sounds calendar workspaces tasks'],
    ['Digital Detox', 'detox.html', 'shield games sites lock-in'],
    ['Pricing', 'pricing.html', 'cost free pro lifetime usd inr rupees'],
    ['Students', 'students.html', 'exam study learn lecture'],
    ['Developers', 'developers.html', 'code workspaces schedule'],
    ['Compare tools', 'index.html#compare', 'cost calculator'],
    ['Frequently asked questions', 'index.html#faq', 'faq offline'],
    ['Windows setup', 'windows.html', 'download install windows smartscreen'],
    ['macOS setup', 'mac.html', 'download mac install intel apple silicon'],
    ['Linux setup', 'linux.html', 'download install appimage deb rpm ubuntu'],
    ['Privacy policy', 'privacy.html', 'data storage tracking'],
    ['Terms of Service', 'terms.html', 'license personal use purchase conditions'],
    ['Refund policy', 'refunds.html', 'cancel order duplicate payment money back'],
    ['Recover a license', 'support.html#recovery', 'lost email key activation reinstall'],
    ['Support', 'support.html', 'contact help feedback email'],
];
function finder() {
    const dialog = get('#finder');
    const query = get('#query');
    const results = get('#results');
    const empty = get('.empty-results');
    let index = 0;
    let matches = destinations;
    function highlight(n) {
        if (!matches.length)
            return;
        index = (n + matches.length) % matches.length;
        const item = results.children[index];
        results.querySelector('[aria-selected="true"]')?.setAttribute('aria-selected', 'false');
        item.setAttribute('aria-selected', 'true');
        query.setAttribute('aria-activedescendant', item.id);
        item.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
    function filter() {
        const words = query.value.toLowerCase().trim().split(/\s+/);
        matches = destinations.filter(([title, , tags]) => words.every((w) => (title + ' ' + tags).toLowerCase().includes(w)));
        results.replaceChildren();
        query.removeAttribute('aria-activedescendant');
        empty.hidden = matches.length > 0;
        for (const [i, [title, url]] of matches.entries()) {
            const item = document.createElement('a');
            // A local chapter jump should preserve the active timer and other demo state.
            const [page, section] = url.split('#');
            item.href =
                section && page === document.body.dataset.page + '.html' ? '#' + section : './' + url;
            item.textContent = title;
            item.role = 'option';
            item.id = 'result-' + i;
            item.tabIndex = -1;
            item.setAttribute('aria-selected', 'false');
            item.onpointermove = (e) => {
                if (e.pointerType === 'mouse' && index !== i)
                    highlight(i);
            };
            item.onclick = () => dialog.close();
            results.append(item);
        }
        highlight(0);
    }
    function open() {
        if (dialog.open)
            return;
        query.value = '';
        dialog.showModal();
        filter();
        query.focus();
    }
    get('#find').onclick = open;
    const help = document.querySelector('#help-search');
    if (help)
        help.onclick = open;
    query.oninput = filter;
    query.onkeydown = (e) => {
        if (e.isComposing)
            return;
        if (e.key === 'Escape') {
            // Search inputs otherwise consume the first Escape to clear their text.
            e.preventDefault();
            dialog.close();
        }
        else if (e.key === 'Enter') {
            e.preventDefault();
            results.querySelector('[aria-selected=true]')?.click();
        }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            highlight(index + (e.key === 'ArrowDown' ? 1 : -1));
        }
    };
    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) &&
            e.key.toLowerCase() === 'k' &&
            !document.querySelector('dialog[open]:not(#finder)')) {
            e.preventDefault();
            if (dialog.open)
                dialog.close();
            else
                open();
        }
    });
}
function guides() {
    const headings = all('.guide h2[id]');
    const links = all('.contents a');
    if (!headings.length)
        return;
    const toc = get('.contents details');
    const compact = matchMedia('(max-width: 850px)');
    const layout = () => {
        toc.open = !compact.matches;
    };
    compact.addEventListener('change', layout);
    layout();
    links.forEach((link) => link.addEventListener('click', () => {
        if (compact.matches)
            toc.open = false;
    }));
    let active = -1, pending = false;
    function indicate() {
        pending = false;
        let n = 0;
        for (const [i, h] of headings.entries())
            if (h.getBoundingClientRect().top < innerHeight * 0.34)
                n = i;
        if (active === n)
            return;
        links[active]?.removeAttribute('aria-current');
        links[n].setAttribute('aria-current', 'location');
        if (!compact.matches && toc.open) {
            const nav = get('nav', toc);
            const top = links[n].offsetTop;
            if (top < nav.scrollTop || top + links[n].offsetHeight > nav.scrollTop + nav.clientHeight)
                nav.scrollTop = top - nav.clientHeight / 2;
        }
        active = n;
    }
    function frame() {
        if (!pending)
            requestAnimationFrame(indicate);
        pending = true;
    }
    addEventListener('scroll', frame, { passive: true });
    addEventListener('resize', frame);
    indicate();
    for (const pre of all('.guide pre')) {
        const button = document.createElement('button');
        const code = get('code', pre);
        const row = document.createElement('div');
        row.className = 'command-row';
        button.textContent = 'Copy';
        button.title = 'Copy command';
        button.setAttribute('aria-live', 'polite');
        let reset;
        button.onclick = async () => {
            clearTimeout(reset);
            try {
                await navigator.clipboard.writeText(code.textContent.trim());
                button.textContent = 'Copied';
            }
            catch {
                const range = document.createRange();
                range.selectNodeContents(code);
                getSelection()?.removeAllRanges();
                getSelection()?.addRange(range);
                button.textContent = 'Selected';
            }
            reset = window.setTimeout(() => {
                button.textContent = 'Copy';
            }, 2000);
        };
        pre.before(row);
        row.append(pre, button);
    }
}
function samples() {
    const cues = all('[data-minute]');
    const prompts = [
        'Why is cache memory closer to the CPU?',
        'What happens when the CPU finds the data in cache?',
        'How much time does a cache miss add?',
    ];
    cues.forEach((button, i) => {
        button.onclick = () => {
            cues.forEach((item) => press(item, item === button));
            get('.lecture-track i').style.transform =
                'scaleX(' + Number(button.dataset.minute) / 1800 + ')';
            get('#recall').textContent = prompts[i];
        };
    });
    const restore = document.querySelector('#restore-demo');
    if (restore)
        restore.onclick = () => {
            const open = restore.getAttribute('aria-pressed') !== 'true';
            press(restore, open);
            get('span', restore).textContent = open ? 'Reset preview' : 'Preview workspace';
            get('#restore-status').textContent = open
                ? 'Sample ready · Editor, references and task together for 90 minutes.'
                : 'A sample only. No apps or tabs will open.';
            const entries = all('.case-grid .entry');
            entries.forEach((resource, i) => {
                resource.style.setProperty('--delay', i * 100 + 'ms');
                resource.classList.toggle('restored', open);
            });
        };
    const strip = document.querySelector('.day-strip');
    if (strip) {
        const days = all('[data-days]');
        for (let i = 0; i < 30; i++) {
            const tick = document.createElement('i');
            tick.style.setProperty('--delay', i * 14 + 'ms');
            strip.append(tick);
        }
        const draw = (button) => {
            Array.from(strip.children).forEach((tick, i) => tick.classList.toggle('filled', i < Number(button.dataset.days)));
        };
        days.forEach((button) => button.addEventListener('click', () => draw(button)));
        draw(days[0]);
    }
    const toggle = document.querySelector('#filter-demo');
    if (toggle)
        toggle.onclick = () => {
            const hidden = toggle.getAttribute('aria-pressed') !== 'true';
            press(toggle, hidden);
            get('span', toggle).textContent = hidden ? 'Show distractions' : 'Hide distractions';
            get('.feed-sample').classList.toggle('filtered', hidden);
            get('.up-next').setAttribute('aria-hidden', String(hidden));
        };
}
function dialogs() {
    const notify = () => window.dispatchEvent(new Event('lockinra:dialog'));
    const watcher = new MutationObserver(notify);
    for (const dialog of all('dialog')) {
        watcher.observe(dialog, { attributes: true, attributeFilter: ['open'] });
        dialog.addEventListener('click', (e) => {
            if (e.target !== dialog)
                return;
            const b = dialog.getBoundingClientRect();
            if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
                dialog.close();
        });
    }
}
function highlightScenes() {
    // The ease-out moves the label into place even when the user reverses a choice.
    for (const el of all('.platform,.pay-cycle,.chips,.currency,.tour-steps')) {
        el.addEventListener('click', (e) => {
            const button = e.target.closest('button');
            if (!button || calm.matches || root.hasAttribute('data-still'))
                return;
            button.animate([
                { translate: '0 2px', opacity: 0.7 },
                { translate: '0 0', opacity: 1 },
            ], { duration: 220, easing: 'ease-out' });
        });
    }
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (!entry.isIntersecting)
                continue;
            entry.target.classList.add('in-view');
            observer.unobserve(entry.target);
        }
    }, { rootMargin: '0px 0px -4%' });
    all('.guide h2, .feed-demo, .license-face, .os-picker, .signature, .license-benefits').forEach((el) => observer.observe(el));
}
export function initJourney() {
    // A second navigation can interrupt a same-origin page transition.
    for (const event of ['pagereveal', 'pageswap']) {
        window.addEventListener(event, (e) => {
            const transition = e.viewTransition;
            transition?.ready.catch((error) => {
                if (error.name !== 'AbortError')
                    throw error;
            });
        });
    }
    finder();
    guides();
    samples();
    dialogs();
    highlightScenes();
}
