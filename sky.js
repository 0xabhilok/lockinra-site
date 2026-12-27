// Ridge samples are in original painting coordinates. Only the sky layer moves.
const plates = {
    wide: {
        moon: [1445.5, 206, 20],
        sample: [1210, 190],
        from: 0.62,
        interval: 0.01,
        ridge: [
            681, 679, 674, 681, 684, 678, 683, 676, 684, 674, 651, 645, 645, 630, 616, 596, 585, 574, 563, 561,
            562, 562, 551, 540, 527, 526, 517, 509, 503, 510, 515, 520, 515, 511, 506, 501, 503, 508, 547,
        ],
    },
    middle: {
        moon: [1284, 252.5, 23.5],
        sample: [1100, 284],
        from: 0.62,
        interval: 0.01,
        ridge: [
            808, 803, 803, 805, 806, 803, 805, 796, 785, 777, 770, 759, 746, 735, 721, 709, 697, 689, 687, 688,
            685, 673, 661, 649, 648, 639, 632, 622, 629, 633, 638, 643, 639, 635, 630, 623, 628, 632, 636,
        ],
    },
    tall: {
        moon: [730.5, 1473, 14],
        sample: [592, 1494],
        from: 666 / 887,
        interval: 4 / 887,
        ridge: [
            1522, 1518, 1517, 1513, 1511, 1507, 1505, 1503, 1501, 1516, 1513, 1510, 1507, 1503, 1502, 1499,
            1495, 1492, 1492, 1493, 1492, 1487, 1482, 1482, 1480, 1476, 1476, 1473, 1471, 1468, 1481, 1482,
            1471, 1472, 1473, 1475, 1475, 1477, 1478, 1476, 1476, 1474, 1472, 1473, 1472, 1470, 1470, 1467,
            1469, 1474, 1469, 1470, 1471, 1472, 1474, 1475,
        ],
    },
};
export function mountSky(art) {
    const night = art.querySelector('.night img');
    const sky = art.querySelector('.sky');
    const patch = art.querySelector('.sky-cover');
    const stars = art.querySelector('.stars');
    const heading = document.getElementById('hero-title');
    const theme = document.getElementById('theme');
    if (!CSS.supports('offset-path', 'path("M 0 0 L 1 1")') ||
        !CSS.supports('mask-image', 'radial-gradient(black,transparent)'))
        return;
    const lunar = new Image();
    const px = (n) => n.toFixed(2) + 'px';
    let last = '', pending = 0;
    function position() {
        pending = 0;
        if (!night.naturalWidth || !night.complete || !lunar.naturalWidth)
            return;
        const parent = art.getBoundingClientRect(), box = night.getBoundingClientRect();
        const toolbar = theme.getBoundingClientRect();
        const header = { bottom: toolbar.bottom };
        const type = {
            top: heading.offsetTop + heading.parentElement.offsetTop + art.parentElement.offsetTop,
        };
        const start = art.offsetTop + art.parentElement.offsetTop;
        const w = parent.width, h = parent.height;
        const kind = night.currentSrc.includes('-tall.')
            ? 'tall'
            : night.currentSrc.includes('-mid.')
                ? 'middle'
                : 'wide';
        const key = [
            w,
            h,
            kind,
            box.width,
            box.height,
            box.top - parent.top,
            type.top - start,
            header.bottom - start,
        ].join('/');
        if (key === last || !w || !h)
            return;
        last = key;
        const { moon, sample, ridge, from, interval } = plates[kind];
        const scale = Math.max(box.width / night.naturalWidth, box.height / night.naturalHeight);
        const iw = night.naturalWidth * scale, ih = night.naturalHeight * scale;
        const [ox, oy] = getComputedStyle(night)
            .objectPosition.split(' ')
            .map((s) => parseFloat(s) * 0.01);
        const x0 = box.left - parent.left + (box.width - iw) * ox, y0 = box.top - parent.top + (box.height - ih) * oy;
        const x = (u) => x0 + u * iw, y = (v) => y0 + v * scale;
        const tall = kind === 'tall';
        // Reveal clear sky from the same artwork beneath the travelling disc.
        const r = moon[2] * scale, feather = r * (tall ? 3.25 : 3.8);
        const mx = x0 + moon[0] * scale, my = y(moon[1]);
        const points = ridge.map((v, i) => [x(from + interval * i), y(v)]);
        const edge = (dx, dy) => 'polygon(0 0,100% 0,100% ' +
            px(points.at(-1)[1] - dy) +
            ',' +
            points
                .slice()
                .reverse()
                .map(([a, b]) => px(a - dx) + ' ' + px(b - dy))
                .join(',') +
            ',0 ' +
            px(points[0][1] - dy) +
            ')';
        Object.assign(patch.style, {
            left: px(mx - feather),
            top: px(my - feather),
            width: px(feather * 2),
            height: px(feather * 2),
            backgroundImage: 'url("' + night.currentSrc + '")',
            backgroundSize: px(iw) + ' ' + px(ih),
            backgroundPosition: px(feather - sample[0] * scale) + ' ' + px(feather - sample[1] * scale),
            clipPath: tall ? 'none' : edge(mx - feather, my - feather),
        });
        patch.style.setProperty('--disc', px(r * 1.14));
        sky.style.clipPath = edge(0, 0);
        const headroom = type.top - header.bottom;
        const size = tall
            ? Math.max(22, Math.min(w * 0.077, 48, (headroom - 9) * 0.8))
            : Math.max(36, Math.min(w * 0.035, 68));
        const startX = tall ? x(0.85) : Math.min(w * 0.84, Math.max(w * 0.755, x(0.805)));
        const startY = y(ridge[Math.min(ridge.length - 1, Math.max(0, Math.round(((startX - x0) / iw - from) / interval)))]) +
            size * 0.68;
        const endX = tall ? w * 0.904 : Math.max(w * 0.862, Math.min(w - 34, w * 0.5 + 320));
        // On phones land between the header and headline, clear of the words.
        const endY = tall
            ? header.bottom + 58 - start
            : Math.max(header.bottom - start + size * 1.25, h * 0.29);
        const span = startY - endY;
        // Leave room for the full disc between the last letter and the screen edge.
        const lane = Math.min(42, Math.max(18, w * 0.048));
        const rail = w - lane * 0.54;
        sky.style.setProperty('--drift', String(Math.min(0.76, (lane - 5) / size)));
        const arc = tall
            ? [
                'M',
                startX,
                startY,
                'C',
                startX + w * 0.064,
                startY - span * 0.07,
                rail,
                startY - span * 0.15,
                rail,
                startY - span * 0.34,
                'L',
                rail,
                endY + Math.min(span * 0.17, w * 0.13, headroom * 0.56),
                'Q',
                rail,
                endY,
                endX,
                endY,
            ].join(' ')
            : 'M ' +
                startX +
                ' ' +
                startY +
                ' C ' +
                Math.min(w - 26, Math.max(startX + w * 0.057, endX)) +
                ' ' +
                (startY - h * 0.14) +
                ' ' +
                Math.min(w - 24, endX + w * 0.016) +
                ' ' +
                (endY + h * 0.096) +
                ' ' +
                endX +
                ' ' +
                endY;
        sky.style.setProperty('--arc', 'path("' + arc + '")');
        sky.style.setProperty('--size', px(size));
        sky.style.setProperty('--horizon', px(startY - size * 0.85));
        sky.style.setProperty('--origin', px(startX));
        drawStars(stars, parent);
        art.classList.add('layered');
    }
    function layout() {
        if (!pending)
            pending = requestAnimationFrame(position);
    }
    lunar.addEventListener('load', layout);
    lunar.src = './assets/moon.webp';
    night.addEventListener('load', layout);
    const resize = new ResizeObserver(layout);
    for (const target of [art, night, heading, theme])
        resize.observe(target);
    document.fonts.ready.then(() => {
        last = '';
        layout();
    });
    window.addEventListener('resize', layout, { passive: true });
    window.addEventListener('alpine:position', () => {
        last = '';
        layout();
    });
    layout();
}
// Fixed star positions. Repaint only on resize, then vary the layer's exposure.
function drawStars(canvas, bounds) {
    const { width: w, height: h } = bounds;
    // Exclude the actual lines of type, including wrapped text on small screens.
    const clear = [];
    for (const block of document.querySelectorAll('.masthead .bar > *, .intro > *')) {
        const range = document.createRange();
        range.selectNodeContents(block);
        clear.push(...Array.from(range.getClientRects()));
    }
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return;
    const ratio = Math.min(1.6, devicePixelRatio);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.scale(ratio, ratio);
    let seed = 17;
    const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < Math.min(320, (w * h) / 4500); i++) {
        const x = next() * w, y = next() * h * 0.64;
        if (x > w * 0.15 && x < w * 0.79 && y > h * 0.12)
            continue;
        const sx = bounds.left + x, sy = bounds.top + y;
        if (clear.some((b) => sx > b.left - 9 && sx < b.right + 9 && sy > b.top - 9 && sy < b.bottom + 9))
            continue;
        const r = 0.32 + Math.pow(next(), 5) * 0.94;
        ctx.fillStyle = i % 8 === 0 ? '#ffedcf' : '#eff7ff';
        ctx.globalAlpha = 0.38 + next() * 0.53;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}
