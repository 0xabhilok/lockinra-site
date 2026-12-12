// Each background has a matching pair. Load only what's close to the viewport.
const designs = {
    hybrid: ['ridge', 'ridge', 'desk', 'summit'],
    glass: ['ridge', 'ridge', 'ridge', 'ridge'],
    cabin: ['journal', 'den', 'desk', 'den']
};
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width:860px)');
const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
function plate(el, name) {
    if (el.dataset.loaded === name)
        return;
    el.dataset.loaded = name;
    el.style.setProperty('--day', 'url("/assets/' + name + '-day.webp")');
    el.style.setProperty('--dark', 'url("/assets/' + name + '-night.webp")');
}
export function endScene() {
    const land = document.querySelector('.endscape');
    if (!land)
        return;
    const observer = new IntersectionObserver(entries => {
        if (entries[0].isIntersecting) {
            plate(land, 'chalet');
            observer.disconnect();
        }
    }, { rootMargin: '900px' });
    observer.observe(land);
}
export function setupScenes(section) {
    const find = (selector) => section.querySelector(selector);
    const all = (selector) => [...section.querySelectorAll(selector)];
    const steps = all('.step');
    const nav = all('.rail a');
    const track = find('.rail');
    const theme = find('#session-theme');
    const motion = find('#snow');
    const art = all('.set .land');
    const mobile = all('.mobile-land');
    const weather = createWeather(find('.weather'));
    const panes = all('.visual .pane');
    const links = [find('.distraction'), find('.reference')];
    let paused = false;
    const design = root.dataset.direction;
    let index = -1, scene = '', queued = false, nearby = false;
    const labelTheme = () => {
        theme.title = root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
        theme.setAttribute('aria-label', theme.title);
    };
    new MutationObserver(labelTheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    labelTheme();
    theme.addEventListener('click', () => document.getElementById('theme').click());
    motion.title = 'Pause snowfall';
    motion.addEventListener('click', () => {
        paused = !paused;
        motion.setAttribute('aria-pressed', String(paused));
        motion.title = paused ? 'Resume snowfall' : 'Pause snowfall';
        motion.setAttribute('aria-label', motion.title);
        draw();
    });
    function draw() {
        queued = false;
        const box = section.getBoundingClientRect();
        if (!nearby && (box.top > innerHeight + 900 || box.bottom < -900))
            return;
        const h = innerHeight;
        const rects = steps.map(el => el.getBoundingClientRect());
        const pos = rects.map(r => (r.top + r.height / 2 - h / 2) / Math.min(r.height, h));
        const i = pos.reduce((closest, d, n) => Math.abs(d) < Math.abs(pos[closest]) ? n : closest, 0);
        const story = designs[design];
        const name = story[i];
        const watch = box.top < h && box.bottom > 0 && !document.hidden;
        const animate = !reduced.matches && !narrow.matches;
        if (i !== index) {
            index = i;
            section.dataset.step = String(i);
            nav.forEach((a, n) => {
                steps[n].classList.toggle('active', i === n);
                if (i === n)
                    a.setAttribute('aria-current', 'step');
                else
                    a.removeAttribute('aria-current');
            });
        }
        track.style.setProperty('--rail', String(clamp((i - pos[i]) / 3)));
        if (narrow.matches) {
            mobile.forEach((land, n) => { if (Math.abs(pos[n]) < 2.1)
                plate(land, story[n]); });
        }
        else {
            const needed = new Set(story.filter((_, k) => Math.abs(pos[k]) < 1.32));
            needed.add(name);
            for (const el of art) {
                const key = el.classList[1];
                if (needed.has(key))
                    plate(el, key);
                el.classList.toggle('live', key === name);
            }
        }
        if (scene !== name) {
            scene = name;
            section.dataset.scene = name;
        }
        weather.set(animate && watch && !paused, scene);
        for (const [j, step] of steps.entries()) {
            const offset = pos[j];
            // Independent foreground travel. No scroll interception, no screen pinning.
            const amount = animate ? Math.sign(offset) * Math.pow(clamp((Math.abs(offset) - .12) / .82), 1.6) : 0;
            step.style.setProperty('--travel', amount.toFixed(4));
        }
    }
    const request = () => { if (!queued && nearby) {
        queued = true;
        requestAnimationFrame(draw);
    } };
    new IntersectionObserver(entries => {
        nearby = entries[0].isIntersecting;
        if (!nearby)
            weather.set(false, scene);
        else
            draw();
    }, { rootMargin: '900px' }).observe(section);
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    document.addEventListener('visibilitychange', request);
    reduced.addEventListener('change', request);
    new ResizeObserver(request).observe(section);
    section.addEventListener('keydown', ev => {
        if (ev.key === 'Escape')
            find('.requirements').open = false;
    });
    section.addEventListener('pointerdown', event => {
        if (!event.target.closest('.requirements'))
            find('.requirements').open = false;
    });
    const resetGlow = () => section.style.removeProperty('--light');
    section.addEventListener('pointermove', e => {
        if (reduced.matches || narrow.matches || e.pointerType !== 'mouse')
            return;
        const x = clamp((e.clientX / innerWidth - .44) * 2);
        section.style.setProperty('--light', (x * 230 - 68).toFixed(1) + '%');
        weather.move(x);
    }, { passive: true });
    section.addEventListener('pointerleave', resetGlow);
    section.addEventListener('click', event => {
        if (reduced.matches)
            return;
        const control = event.target.closest('button');
        if (!control)
            return;
        if (control.matches('[data-case]')) {
            panes.forEach(pane => pane.animate([{ translate: '0 8px', opacity: .62 }, { translate: 'none', opacity: 1 }], { duration: 350, easing: 'cubic-bezier(.18,.8,.28,1)' }));
        }
        if (control.matches('[data-minutes]')) {
            find('.timed strong').animate([{ scale: '.9' }, { scale: '1.09', offset: .6 }, { scale: '1' }], { duration: 350 });
        }
        if (control.matches('[data-mode]')) {
            const lock = control.dataset.mode === 'lock';
            const el = links[lock ? 0 : 1];
            if (lock && !paused)
                weather.scatter(el.getBoundingClientRect(), false);
            if (!lock)
                el.animate([{ translate: '0 0' }, { translate: '0 -14px' }, { translate: '0 0' }], { duration: 460, easing: 'ease-out' });
        }
        if (control.id === 'finish' && section.classList.contains('finished')) {
            const recap = find('.recap');
            if (!paused)
                weather.scatter(recap.getBoundingClientRect(), true);
            find('.number').animate([{ translate: '0 8px', opacity: .48 }, { translate: 'none', opacity: 1 }], { duration: 420, easing: 'ease-out' });
        }
    });
    draw();
}
// Transparent particle plane. A single animation loop only runs during the visible desktop story.
function createWeather(canvas) {
    const ctx = canvas.getContext('2d');
    let running = false, frame = 0, last = 0, w = 0, h = 0, name = '', wind = 0;
    const snow = Array.from({ length: 102 }, () => ({
        x: Math.random(), y: Math.random(), r: .52 + Math.random() * 1.45, phase: Math.random() * 6.28
    }));
    const flakes = [];
    function resize() {
        const ratio = Math.min(devicePixelRatio, 1.5);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    new ResizeObserver(resize).observe(canvas);
    function tick(now) {
        if (!ctx || !running)
            return;
        frame = requestAnimationFrame(tick);
        if (!w || !h || now - last < (flakes.length ? 14 : 31))
            return;
        const dt = Math.min(.05, (now - last) / 1000);
        last = now;
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        if (name === 'den' || name === 'desk') {
            ctx.beginPath();
            ctx.rect(w * .433, 0, w * .56, h * .64);
            ctx.clip();
        }
        ctx.fillStyle = '#fff';
        for (const p of snow) {
            p.y += dt * (12 + 14 * p.r) / h;
            p.x = (p.x + (Math.sin(p.phase + now * .00065) * 7 + wind * 6) * dt / w + 1) % 1;
            if (p.y > 1)
                p.y = 0;
            if (name === 'journal' || p.x < .39)
                continue;
            ctx.globalAlpha = (.25 + .2 * p.r) * clamp((p.x - .39) * 9);
            ctx.beginPath();
            ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        wind *= .95;
        for (let i = flakes.length - 1; i >= 0; i--) {
            const p = flakes[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 185 * dt;
            p.t -= dt;
            if (p.t <= 0) {
                flakes.splice(i, 1);
                continue;
            }
            ctx.fillStyle = i % 4 ? '#fff' : '#97c7af';
            ctx.globalAlpha = clamp(p.t * 1.65);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * clamp(p.t * 1.9), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    return {
        move(x) { wind = (x - .5) * 4; },
        set(active, scene) {
            name = scene;
            active = active && scene !== 'journal';
            if (running === active)
                return;
            running = active;
            if (active) {
                resize();
                frame = requestAnimationFrame(tick);
            }
            else {
                cancelAnimationFrame(frame);
                flakes.length = 0;
                ctx?.clearRect(0, 0, w, h);
            }
        },
        scatter(panel, complete) {
            if (!running)
                return;
            const box = canvas.getBoundingClientRect();
            for (let i = 0; i < (complete ? 84 : 60); i++) {
                flakes.push({
                    x: panel.x - box.x + panel.width * (complete ? Math.random() : .7 + Math.random() * .28),
                    y: panel.y - box.y + panel.height * (complete ? .06 : Math.random()),
                    vx: complete ? (Math.random() - .5) * 380 : Math.random() * 270,
                    vy: -Math.random() * 280 + (complete ? -15 : 90), t: .38 + Math.random() * .8, r: 1 + Math.random() * 2
                });
            }
        }
    };
}
