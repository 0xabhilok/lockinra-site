import { all, get, press } from './ui.js';
// Original browser-only sounds. Build short, seamless buffers on first use.
function synth(ctx, track) {
    const rate = 24000, seconds = track === 'lofi' ? 12 : 9, n = seconds * rate;
    const buffer = ctx.createBuffer(1, n, rate), samples = buffer.getChannelData(0);
    const noise = () => Math.random() * 2 - 1;
    const tau = Math.PI * 2;
    function tone(start, hz, amp, decay, duration, attack = .005, slide = 0) {
        let phi = 0;
        for (let j = 0; j < duration * rate; j++) {
            const t = j / rate, i = (Math.round(start * rate) + j) % n;
            phi += tau * (hz + slide * Math.exp(-28 * t)) / rate;
            const env = Math.min(t / attack, 1) * Math.exp(-decay * t) * Math.min(1, (duration - t) * 10);
            samples[i] += amp * env * (Math.sin(phi) + .13 * Math.sin(phi * 2.004));
        }
    }
    let low = 0, mid = 0, brown = 0;
    for (let i = 0; i < n; i++) {
        const t = i / rate, white = noise();
        brown = (brown + .021 * white) / 1.012;
        low += .07 * (white - low);
        mid += .29 * (white - mid);
        if (track === 'brown')
            samples[i] = brown * 1.55;
        if (track === 'rain')
            samples[i] = (.15 * mid + .18 * low + .18 * brown + .055 * white) * (.92 + .08 * Math.sin(t * tau / seconds * 3));
        if (track === 'cafe')
            samples[i] = .18 * low + .28 * brown + .015 * white;
        if (track === 'lofi')
            samples[i] = .005 * white;
    }
    if (track === 'rain') {
        for (let i = 0; i < 410; i++)
            tone(Math.random() * seconds, 750 + Math.random() * 2500, .008 + Math.random() * .037, 70, .09, .001, 300);
    }
    if (track === 'cafe') {
        // Layer a band-limited murmur with quiet porcelain sounds.
        for (let v = 0; v < 11; v++) {
            const base = 88 + Math.random() * 155;
            for (let i = 0; i < 35; i++) {
                const s = Math.random() * seconds, f = base * (.9 + Math.random() * .24);
                for (let h = 1; h <= 5; h++)
                    tone(s, h * f, .014 / (1 + h * .25), 8, .42, .048, noise() * 16);
            }
        }
        for (const t of [.45, .55, 4.12, 7.52]) {
            tone(t, 1540, .049, 10, .55);
            tone(t, 2370, .024, 14, .44);
        }
    }
    if (track === 'lofi') {
        const chords = [[146.83, 220, 277.18, 329.63, 369.99], [123.47, 185, 220, 293.66, 369.99], [98, 146.83, 185, 246.94, 293.66], [110, 164.81, 220, 277.18, 329.63]];
        chords.forEach((notes, k) => {
            notes.forEach((f, i) => tone(k * 3 + .026 * i, f, i ? .062 : .12, 1.22, 3.9, .029));
            tone(k * 3 + 1.87, notes[3], .052, 2.8, 1.3, .014);
            tone(k * 3 + 2.32, notes[4], .049, 2.7, 1.2, .012);
            for (const beat of [0, 1.5, 2.64])
                tone(k * 3 + beat, 53, .22, 13, .33, .003, 64);
            for (let i = 0; i < 8; i++) {
                const p = Math.floor((k * 3 + i * .375 + (i % 2 ? .021 : 0)) * rate);
                for (let j = 0; j < rate * .09; j++)
                    samples[(p + j) % n] += noise() * (i % 4 === 2 ? .066 : .021) * Math.exp(-j / (rate * .021));
            }
        });
    }
    for (let i = 0; i < 120; i++) {
        samples[i] *= i / 120;
        samples[n - 1 - i] *= i / 120;
    }
    return buffer;
}
export function initMixer() {
    const sliders = all('[data-track]'), mix = get('#mix');
    const status = get('#audio-state'), label = get('span', mix);
    const tracks = new Map();
    let ctx, master, playing = false, suspendTimer;
    const volume = (input) => Number(input.value) * .006;
    function update(input) {
        const name = input.dataset.track;
        get('output', input.parentElement).textContent = input.value + '%';
        input.setAttribute('aria-valuetext', input.value + ' percent');
        if (!ctx || !master)
            return;
        if (!tracks.has(name) && volume(input) > 0 && playing) {
            const source = ctx.createBufferSource(), gain = ctx.createGain();
            source.loop = true;
            source.buffer = synth(ctx, name);
            gain.gain.value = 0;
            source.connect(gain).connect(master);
            source.start();
            tracks.set(name, gain);
        }
        const gain = tracks.get(name);
        if (gain)
            gain.gain.setTargetAtTime(volume(input), ctx.currentTime, .065);
        if (playing)
            status.textContent = sliders.every(s => !volume(s)) ? 'All tracks muted. Raise a slider to hear the mix.' : 'Playing · Sample mix';
    }
    sliders.forEach(input => { input.oninput = () => update(input); });
    mix.onclick = async () => {
        mix.disabled = true;
        try {
            window.clearTimeout(suspendTimer);
            if (!ctx) {
                ctx = new AudioContext();
                master = ctx.createGain();
                master.gain.value = 0;
                master.connect(ctx.destination);
            }
            if (!playing)
                await ctx.resume();
            playing = !playing;
            sliders.forEach(update);
            master.gain.setTargetAtTime(playing ? 1 : 0, ctx.currentTime, playing ? .12 : .073);
            if (!playing) {
                status.textContent = 'Sound off · Sample mix';
                suspendTimer = window.setTimeout(() => { if (!playing)
                    void ctx?.suspend(); }, 475);
            }
            label.textContent = playing ? 'Stop mix' : 'Play mix';
            press(mix, playing);
        }
        catch {
            status.textContent = 'Audio unavailable. Allow sound in your browser and try again.';
            playing = false;
            void ctx?.suspend();
        }
        finally {
            mix.disabled = false;
        }
    };
}
