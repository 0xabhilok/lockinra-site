import { all, get, press, bringIntoView } from './ui.js';
import { initPricing } from './pricing.js';
import { initRecovery } from './commerce.js';
function demo() {
    const tour = get('.tour'), automatic = get('#tour-auto'), items = all('[data-scene-btn]');
    const sequence = ['focus', 'glass', 'block'];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let current = 0, playing = !reduce.matches, visible = true;
    let next;
    function show(index) {
        current = index;
        tour.dataset.scene = sequence[index];
        for (const [selector, hidden] of [
            ['.note-float', index === 2],
            ['.block-float', index === 1],
            ['.session-sample', index !== 0],
        ]) {
            get(selector).inert = hidden;
        }
        get('.focus-line span').textContent = ['Focus session', 'Timestamp saved', 'Shorts blocked'][index];
        items.forEach((item) => press(item, item.dataset.sceneBtn === sequence[index]));
    }
    function sync() {
        clearInterval(next);
        if (document.documentElement.hasAttribute('data-still'))
            playing = false;
        const canPlay = playing && visible && !document.hidden && !document.querySelector('dialog[open]');
        tour.toggleAttribute('data-playing', canPlay);
        automatic.setAttribute('aria-label', playing ? 'Pause walkthrough' : 'Play walkthrough');
        if (canPlay)
            next = window.setInterval(() => show((current + 1) % 3), 5000);
    }
    window.addEventListener('alpine:motion', () => {
        playing = !document.documentElement.hasAttribute('data-still');
        sync();
    });
    automatic.onclick = () => {
        if (document.documentElement.hasAttribute('data-still')) {
            get('#motion').click();
            playing = true;
            sync();
            return;
        }
        playing = !playing;
        sync();
    };
    items.forEach((item) => (item.onclick = () => {
        playing = false;
        show(sequence.indexOf(item.dataset.sceneBtn));
        sync();
    }));
    tour.addEventListener('focusin', (event) => {
        if (event.target.matches(':focus-visible') && event.target !== automatic) {
            playing = false;
            sync();
        }
    });
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
    }).observe(tour);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('lockinra:dialog', sync);
    reduce.onchange = () => {
        if (reduce.matches) {
            playing = false;
            sync();
        }
    };
    sync();
    for (const key of all('.session-keys button'))
        key.addEventListener('click', () => {
            playing = false;
            sync();
        });
    get('#tour-reset').onclick = () => get('#reset').click();
    all('[data-detail]').forEach((el) => (el.onclick = () => {
        if (el.dataset.detail === 'tasks') {
            document.dispatchEvent(new Event('lockinra:quick'));
            bringIntoView(get('#capture-form'), get('#quick-text'));
            return;
        }
        get('#tab-' + el.dataset.detail).click();
        get('#expand').click();
        get('#preview-dialog').addEventListener('close', () => el.focus({ preventScroll: true }), { once: true });
    }));
    const film = get('#movie'), video = get('video', film);
    const watch = get('#watch');
    const chapters = all('[data-seek]', film);
    const notice = get('[role=status]', film);
    let opening = 0;
    const warm = () => {
        if (video.preload !== 'none')
            return;
        video.poster = './assets/walkthrough.webp';
        video.preload = 'metadata';
    };
    watch.addEventListener('pointerenter', warm, { once: true });
    watch.addEventListener('focus', warm, { once: true });
    video.addEventListener('error', () => { notice.hidden = false; }, true);
    const play = (second) => {
        clearTimeout(opening);
        notice.hidden = true;
        if (second || video.currentTime > 0)
            video.currentTime = second;
        void video.play().catch(e => {
            if (film.open && e.name !== 'AbortError' && e.name !== 'NotAllowedError')
                notice.hidden = false;
        });
    };
    const chapter = () => {
        const current = video.currentTime < 6 ? 0 : video.currentTime < 12 ? 1 : 2;
        chapters.forEach((button, i) => {
            if (button.getAttribute('aria-pressed') !== String(i === current))
                press(button, i === current);
        });
    };
    video.addEventListener('timeupdate', chapter);
    video.addEventListener('play', () => clearTimeout(opening));
    chapters.forEach(button => { button.onclick = () => play(Number(button.dataset.seek)); });
    watch.onclick = () => {
        clearInterval(next);
        warm();
        film.showModal();
        video.preload = 'auto';
        // Prime the decoder behind the poster during the backdrop fade. Starting
        // both at once can drop the first few frames on a cold browser.
        opening = window.setTimeout(() => {
            if (film.open && video.paused)
                play(0);
        }, 480);
    };
    get('button', film).onclick = () => film.close();
    film.onclose = () => {
        clearTimeout(opening);
        video.pause();
        if (video.readyState > 0)
            video.currentTime = 0;
        sync();
    };
    const feed = get('.switch-feed'), sample = get('.sample-feed');
    feed.onclick = () => {
        sample.hidden = !sample.hidden;
        const container = get('.mini-helper');
        if (!reduce.matches) {
            if (sample.hidden)
                container.animate([{ transform: 'scale(.98)' }, { transform: 'none' }], {
                    duration: 350,
                    easing: 'cubic-bezier(.22,.72,.14,1)',
                });
            else
                sample.animate([
                    { opacity: 0, transform: 'translateY(-10px)' },
                    { opacity: 1, transform: 'none' },
                ], { duration: 340, easing: 'ease-out' });
        }
        press(feed, sample.hidden);
        get('span', feed).textContent = sample.hidden ? 'Show distractions' : 'Hide distractions';
    };
    const costs = all('[data-cost]');
    function total() {
        const amount = costs.reduce((n, box) => n + (box.checked ? Number(box.dataset.cost) : 0), 0);
        get('#sum').textContent = '$' + (amount / 100).toFixed(2);
    }
    costs.forEach((el) => (el.onchange = total));
    total();
    document.addEventListener('lockinra:set-task', (e) => (get('.session-task span').textContent = e.detail.title));
}
function install() {
    const buttons = all('[data-browser]'), link = get('#browser-zip');
    const select = (name) => {
        buttons.forEach((b) => press(b, b.dataset.browser === name));
        link.href = './extensions/LockinRa-Focus-Helper-' + name + '-1.0.0.zip';
        get('span', link).textContent = 'Download ' + name + ' ZIP';
        link.dataset.event = 'install_' + name.toLowerCase();
        get('#browser-notice').textContent =
            name === 'Firefox'
                ? 'Firefox 142 or newer. Extract the ZIP. At about:debugging#/runtime/this-firefox choose Load Temporary Add-on and open manifest.json. Repeat after restarting Firefox.'
                : 'Extract the ZIP to a permanent folder. Enable Developer mode at ' +
                    name.toLowerCase() +
                    '://extensions and select Load unpacked. Choose the folder containing manifest.json.';
    };
    buttons.forEach((b) => (b.onclick = () => select(b.dataset.browser)));
    const query = new URLSearchParams(location.search).get('browser');
    select(query && ['Chrome', 'Edge', 'Firefox'].includes(query)
        ? query
        : /Firefox\//.test(navigator.userAgent)
            ? 'Firefox'
            : /Edg\//.test(navigator.userAgent)
                ? 'Edge'
                : 'Chrome');
}
export function initStore() {
    const mast = get('.masthead');
    const scroll = () => mast.classList.toggle('scrolled', window.scrollY > 3);
    addEventListener('scroll', scroll, { passive: true });
    scroll();
    if (document.querySelector('.tour'))
        demo();
    if (document.querySelector('#browser-zip'))
        install();
    if (document.querySelector('#prices'))
        initPricing();
    if (document.querySelector('#recovery'))
        void initRecovery();
    const choices = all('[data-days]');
    choices.forEach((button) => (button.onclick = () => {
        choices.forEach((b) => press(b, button === b));
        get('#end').textContent =
            'Ends around ' +
                new Date(Date.now() + Number(button.dataset.days) * 86400000).toLocaleDateString(undefined, {
                    dateStyle: 'long',
                });
    }));
    choices[0]?.click();
}
