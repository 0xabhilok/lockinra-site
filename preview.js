import { get, all, tabs, press } from './ui.js';
const format = (seconds) => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
function initTimer() {
    const displays = all('[data-timer]'), state = get('#timer-state');
    const controls = [get('#run'), get('#mini-run')], arc = get('#progress'), hand = get('#hand');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let duration = 1500, remaining = 1122, deadline = 0, interval;
    function paint() {
        const label = deadline ? 'Pause' : remaining === duration || !remaining ? 'Start' : 'Resume';
        controls.forEach(button => { button.textContent = label; });
        const toggleLabel = document.querySelector('#tour-timer');
        if (toggleLabel) {
            toggleLabel.setAttribute('aria-label', label + ' sample session');
            toggleLabel.setAttribute('data-running', String(!!deadline));
        }
        state.textContent = deadline ? 'In focus' : !remaining ? 'Complete' : remaining === duration ? 'Ready' : 'Paused';
        displays.forEach(el => { el.textContent = format(remaining); });
        const ratio = remaining / duration;
        for (const shape of [arc, ...all('.tour-arc')])
            shape.setAttribute('stroke-dasharray', String(ratio * 100) + ' 100');
        for (const pointer of [hand, ...all('.tour-hand')])
            pointer.setAttribute('transform', 'rotate(' + ratio * 360 + ' 140 140)');
    }
    function stop() {
        window.clearInterval(interval);
        deadline = 0;
    }
    function tick() {
        const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        if (next === remaining)
            return;
        remaining = next;
        if (!remaining)
            stop();
        paint();
    }
    function start() {
        if (!remaining)
            remaining = duration;
        deadline = Date.now() + remaining * 1000;
        window.clearInterval(interval);
        interval = window.setInterval(tick, 250);
    }
    function toggle() {
        if (deadline) {
            tick();
            stop();
        }
        else
            start();
        paint();
    }
    function reset() {
        stop();
        remaining = duration;
        paint();
    }
    const choices = all('[data-minutes]');
    choices.forEach(choice => choice.onclick = () => {
        const next = Number(choice.dataset.minutes) * 60;
        if (next === duration)
            return;
        duration = next;
        choices.forEach(c => press(c, c === choice));
        reset();
    });
    controls.forEach(button => button.onclick = toggle);
    get('#reset').onclick = reset;
    const tourToggle = document.querySelector('#tour-timer');
    if (tourToggle)
        tourToggle.onclick = toggle;
    document.addEventListener('visibilitychange', () => { if (deadline)
        tick(); });
    let flashTimer;
    window.addEventListener('lockinra:set-task', event => {
        const title = event.detail?.title;
        if (!title)
            return;
        const taskBox = get('#active-task');
        get('span', taskBox).textContent = title;
        get('#nudge-copy').textContent = `The feed can wait. Ready to return to “${title}”?`;
        taskBox.classList.add('task-flash');
        window.clearTimeout(flashTimer);
        flashTimer = window.setTimeout(() => taskBox.classList.remove('task-flash'), 900);
    });
    if (!reduced)
        start();
    paint();
}
function initGuardian() {
    const source = get('#source');
    const info = get('#guardian-info'), detail = get('#guardian-detail');
    const classification = get('.classification'), label = get('span', classification), nudge = get('.nudge');
    const heading = get('.nudge-title', nudge);
    let snooze;
    function hideInfo() { detail.hidden = true; info.setAttribute('aria-expanded', 'false'); }
    function choose() {
        hideInfo();
        clearTimeout(snooze);
        const feed = source.value === 'feed';
        const kind = feed ? 'Distraction' : source.value === 'tab' ? 'Neutral' : 'Relevant';
        label.textContent = kind;
        classification.dataset.kind = kind.toLowerCase();
        get('.source-icons').dataset.source = source.value;
        nudge.hidden = !feed;
        if (feed)
            heading.focus({ preventScroll: true });
    }
    source.onchange = choose;
    get('#return-doc').onclick = () => {
        source.value = 'doc';
        choose();
        source.focus({ preventScroll: true });
    };
    function snoozeFeed() {
        nudge.hidden = true;
        source.focus({ preventScroll: true });
        label.textContent = 'Snoozed';
        snooze = window.setTimeout(() => {
            if (source.value === 'feed') {
                label.textContent = 'Distraction';
                nudge.hidden = false;
            }
        }, 300000);
    }
    get('#snooze').onclick = snoozeFeed;
    info.onclick = () => {
        detail.hidden = !detail.hidden;
        info.setAttribute('aria-expanded', String(!detail.hidden));
    };
    document.addEventListener('pointerdown', event => {
        const el = event.target;
        if (!info.contains(el) && !detail.contains(el))
            hideInfo();
    });
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || get('#guardian').hidden)
            return;
        if (!detail.hidden) {
            event.preventDefault();
            hideInfo();
            info.focus();
        }
        else if (!nudge.hidden) {
            event.preventDefault();
            nudge.hidden = true;
            source.focus({ preventScroll: true });
        }
    });
}
export function initPreview() {
    initTimer();
    initGuardian();
    const preview = get('#preview'), dialog = get('#preview-dialog'), holder = get('#preview-home');
    const expand = get('#expand');
    let lastTrigger = null;
    function openDialog(trigger, focusTarget) {
        lastTrigger = trigger;
        if (!dialog.open) {
            dialog.append(preview);
            expand.setAttribute('aria-label', 'Close expanded preview');
            dialog.showModal();
        }
        focusTarget.focus({ preventScroll: true });
    }
    function collapse() {
        holder.append(preview);
        expand.setAttribute('aria-label', 'Expand preview');
        (lastTrigger ?? expand).focus({ preventScroll: true });
        lastTrigger = null;
    }
    dialog.onclose = collapse;
    dialog.onclick = event => { if (event.target === dialog)
        dialog.close(); };
    expand.onclick = () => {
        if (dialog.open) {
            dialog.close();
            return;
        }
        openDialog(expand, expand);
    };
    // A lock-in is its own timed commitment. The focus timer never cancels it.
    let expires = 0, watch, shieldTimer;
    const restart = get('#restart-lock'), clock = get('#commit-clock'), lock = get('#lock');
    const shield = get('#shield-flash'), testShield = get('#test-shield');
    const original = get('#commit-text').textContent;
    function hideShield() {
        window.clearTimeout(shieldTimer);
        shield.hidden = true;
    }
    testShield.onclick = () => {
        hideShield();
        shield.hidden = false;
        shieldTimer = window.setTimeout(hideShield, 1800);
    };
    shield.onclick = hideShield;
    function updateLock() {
        const seconds = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
        clock.textContent = format(seconds);
        if (seconds)
            return;
        window.clearInterval(watch);
        hideShield();
        testShield.disabled = true;
        lock.classList.add('expired');
        get('#commit-state').textContent = 'Commitment complete';
        all('.block-item .block-status').forEach(el => { el.textContent = 'Released'; });
        get('#commit-text').textContent = 'Your usual settings apply again. Overrides are available.';
        restart.hidden = false;
    }
    function begin() {
        expires = Date.now() + 1500000;
        restart.hidden = true;
        testShield.disabled = false;
        lock.classList.remove('expired');
        get('#commit-state').textContent = 'Commitment active';
        get('#commit-text').textContent = original;
        all('.block-item .block-status').forEach(el => { el.textContent = 'Blocked'; });
        updateLock();
        watch = window.setInterval(updateLock, 1000);
    }
    restart.onclick = begin;
    const choose = tabs(get('.view-tabs'), panel => {
        if (panel === 'lock' && !expires)
            begin();
        hideShield();
        get('#' + panel).scrollTop = 0;
        get('#guardian-detail').hidden = true;
        get('#guardian-info').setAttribute('aria-expanded', 'false');
    });
    choose(get('#tab-guardian'), false);
    get('#see-scores').onclick = () => {
        const tab = get('#tab-insights');
        choose(tab, false);
        openDialog(get('#see-scores'), tab);
    };
    get('#explore').onclick = event => {
        event.preventDefault();
        const explore = get('#explore');
        const active = get('.view-tabs [aria-selected=true]');
        openDialog(explore, active);
    };
    get('#nav a[href$="#product"]').onclick = () => requestAnimationFrame(() => get('.story-choices [aria-pressed=true]').focus({ preventScroll: true }));
    const capture = get('#capture-mini');
    capture.onclick = () => {
        const taken = get('#capture-line').classList.toggle('taken');
        press(capture, taken);
        get('span', capture).textContent = taken ? 'Clear capture' : 'Capture region';
        get('#mini-ocr').textContent = taken ? 'OCR · ' + get('#capture-line').textContent : 'Which requests reach RAM?';
    };
    const scores = all('[data-score]');
    const explanation = get('#score-detail'), defaultText = explanation.textContent;
    scores.forEach(button => button.onclick = () => {
        scores.forEach(item => press(item, item === button));
        explanation.textContent = button.dataset.score === 'drift'
            ? 'One unrecovered distraction in 3 hours gives 0.33 per hour. Four per hour scores 100. Lower is better.'
            : defaultText;
    });
}
