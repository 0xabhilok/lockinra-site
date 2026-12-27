import { get, all, press } from './ui.js';
import { mountSky } from './sky.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
// Auto-advance only while the chapter is on screen. Any manual selection takes over.
function chapterTour() {
    const strip = get('.passage');
    const controls = all('[data-chapter]');
    const toggle = get('#chapter-play');
    const objects = all('.relic');
    const copy = all('.story-chapters > div');
    const preview = ['guardian', 'lock', 'insights'];
    let active = 0, manual = false, visible = false, handle;
    function select(index) {
        active = index;
        controls.forEach((button, i) => {
            press(button, i === index);
            objects[i].classList.toggle('current', i === index);
            copy[i].hidden = i !== index;
        });
        get('#explore').setAttribute('aria-label', ['Try the demo – focus timer', 'Try the demo – site blocking', 'Try the demo – Insights'][index]);
    }
    function sync() {
        clearInterval(handle);
        const playing = visible && !manual && !document.hidden && !root.hasAttribute('data-still') && !document.querySelector('dialog[open]');
        strip.toggleAttribute('data-cycle', playing);
        toggle.setAttribute('aria-label', manual || root.hasAttribute('data-still') ? 'Play session story' : 'Pause session story');
        if (playing)
            handle = window.setInterval(() => select((active + 1) % controls.length), 6500);
    }
    toggle.onclick = () => {
        if (root.hasAttribute('data-still')) {
            get('#motion').click();
            manual = false;
        }
        else
            manual = !manual;
        sync();
    };
    controls.forEach((btn, i) => (btn.onclick = () => {
        manual = true;
        select(i);
        sync();
    }));
    get('#explore').addEventListener('click', () => {
        manual = true;
        sync();
        get('#tab-' + preview[active]).click();
    }, true);
    new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        sync();
    }, { threshold: 0.32 }).observe(strip);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('alpine:motion', sync);
    window.addEventListener('lockinra:dialog', sync);
    calm.addEventListener('change', sync);
    select(0);
}
function tools() {
    const grid = get('.work-grid'), actions = all('.work-choices button');
    const choose = (selected) => {
        actions.forEach((button, i) => {
            press(button, i === selected);
            get('#' + button.getAttribute('aria-controls')).hidden = i !== selected;
        });
        grid.dataset.view = String(selected);
    };
    actions.forEach((button, i) => {
        button.onclick = () => choose(i);
        button.onkeydown = (event) => {
            if (['ArrowDown', 'ArrowRight', 'ArrowLeft', 'ArrowUp'].includes(event.key)) {
                event.preventDefault();
                const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
                const next = (i + actions.length + step) % actions.length;
                choose(next);
                actions[next].focus({ preventScroll: true });
            }
        };
    });
    document.addEventListener('lockinra:quick', () => choose(0));
}
function scenes() {
    const art = get('.artwork');
    const desk = get('.tour');
    // Set the mountain skyline just behind the switcher at each aspect ratio.
    const align = () => {
        const box = art.querySelector('img');
        if (!box.naturalWidth)
            return;
        const width = art.offsetWidth, height = art.offsetHeight;
        const scale = Math.max(width / box.naturalWidth, height / box.naturalHeight);
        const ridge = box.currentSrc.includes('tall') ? 0.85 : box.currentSrc.includes('mid') ? 0.571 : 0.552;
        const aim = desk.offsetTop - Math.min(width * 0.1, 122);
        const top = aim -
            box.naturalHeight * scale * ridge +
            (box.naturalHeight * scale - height) * (width <= 680 ? 0.76 : 0.64);
        art.style.top = Math.round(top) + 'px';
        window.dispatchEvent(new Event('alpine:position'));
    };
    get('.day img').addEventListener('load', align);
    const aligner = new ResizeObserver(align);
    for (const el of [art, desk, get('.intro')])
        aligner.observe(el);
    align();
    mountSky(art);
    const os = /Android|iPhone|iPad|Mobile|CrOS/.test(navigator.userAgent) ||
        (navigator.maxTouchPoints > 1 && /^Mac/.test(navigator.platform))
        ? ''
        : /^Win/.test(navigator.platform)
            ? 'win'
            : /^Mac/.test(navigator.platform)
                ? 'mac'
                : /^Linux/.test(navigator.platform)
                    ? 'linux'
                    : '';
    const link = get('#hero-get');
    if (os) {
        link.dataset.os = os;
        link.href = './download.html?os=' + os;
        get('span', link).textContent = 'Download for ' + { win: 'Windows', mac: 'Mac', linux: 'Linux' }[os];
    }
    // Measure the tab positions again after the locally hosted fonts have loaded.
    const strip = get('.tour-steps'), tour = get('.tour');
    let point = 0;
    const relics = get('.relics');
    const desktop = get('.tour');
    // Map the pointer to the lit edge of the active sculpture and the glass window.
    for (const surface of [relics, desktop]) {
        surface.addEventListener('pointermove', (e) => {
            if (calm.matches || e.pointerType !== 'mouse' || root.hasAttribute('data-still') || point)
                return;
            point = requestAnimationFrame(() => {
                point = 0;
                const rect = surface.getBoundingClientRect();
                const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
                surface.style.setProperty('--rx', ((0.5 - y) * 9).toFixed(2) + 'deg');
                surface.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
                surface.style.setProperty('--shine', Math.round(x * 100) + '%');
            });
        });
        surface.onpointerleave = () => {
            cancelAnimationFrame(point);
            point = 0;
            for (const variable of ['--rx', '--ry', '--shine'])
                surface.style.removeProperty(variable);
        };
    }
    const move = () => {
        const button = get('button[aria-pressed=true]', strip);
        get('.glider').style.transform =
            'translateX(' + button.offsetLeft + 'px) scaleX(' + button.offsetWidth / 100 + ')';
    };
    new MutationObserver(move).observe(tour, { attributes: true, attributeFilter: ['data-scene'] });
    new ResizeObserver(move).observe(strip);
    void document.fonts.ready.then(move);
    move();
    const pause = get('#motion');
    function environment(still) {
        root.toggleAttribute('data-still', still);
        press(pause, still);
        pause.setAttribute('aria-label', still ? 'Resume scene animations' : 'Pause scene animations');
        window.dispatchEvent(new Event('alpine:motion'));
    }
    pause.onclick = () => environment(!root.hasAttribute('data-still'));
    calm.addEventListener('change', () => environment(calm.matches));
    environment(calm.matches);
    let pending = false;
    let last = 0;
    const update = () => {
        pending = false;
        const offset = calm.matches || root.hasAttribute('data-still')
            ? 0
            : Math.max(0, Math.min(scrollY, innerHeight * 1.4));
        const flight = Math.round(offset * 0.105);
        if (flight !== last) {
            art.style.setProperty('--flight', flight + 'px');
            last = flight;
        }
    };
    function frame() {
        if (!pending) {
            pending = true;
            requestAnimationFrame(update);
        }
    }
    window.addEventListener('scroll', frame, { passive: true });
    window.addEventListener('alpine:motion', frame);
    frame();
}
export function initAlpine() {
    if (document.querySelector('.artwork')) {
        scenes();
        chapterTour();
        tools();
    }
    const seen = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (e.isIntersecting) {
                if (!calm.matches && !root.hasAttribute('data-still'))
                    e.target.classList.add('arrived');
                seen.unobserve(e.target);
            }
        }
    }, { rootMargin: '0px 0px -5% 0px' });
    all('.lecture-grid, .helper-pitch .wrap, .work>.wrap, .paths .wrap, .privacy .two-col, .pricing-teaser, .case-flow article, .proof, .download .wrap').forEach((el) => seen.observe(el));
    const live = new IntersectionObserver((entries) => {
        for (const e of entries)
            e.target.toggleAttribute('data-near', e.isIntersecting);
    });
    all('.opening,.passage,.download,.land,.work').forEach((x) => live.observe(x));
    for (const drift of all('.flurries')) {
        // Snowflakes drift at separate depths. They share the scene's pause state.
        let seed = 77;
        const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        for (let n = 0; n < 34; n++) {
            const dot = document.createElement('i');
            const size = 1 + random() * 3.4;
            dot.style.cssText =
                'left:' +
                    random() * 100 +
                    '%;width:' +
                    size +
                    'px;animation-duration:' +
                    (11 + random() * 10 - size * 1.5) +
                    's;animation-delay:-' +
                    random() * 25 +
                    's;opacity:' +
                    (0.2 + random() * 0.65);
            drift.append(dot);
        }
    }
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
}
