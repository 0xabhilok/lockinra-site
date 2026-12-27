export function get(selector, root = document) {
    const el = root.querySelector(selector);
    if (!el)
        throw new Error('Required element missing: ' + selector);
    return el;
}
export const all = (s, root = document) => Array.from(root.querySelectorAll(s));
export function press(button, on) {
    button.setAttribute('aria-pressed', String(on));
}
export function tabs(list, selected) {
    const choices = all('[role=tab]', list);
    const indicator = document.createElement('span');
    indicator.className = 'tab-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    list.dataset.sliding = 'true';
    list.append(indicator);
    let current = choices.find(c => c.getAttribute('aria-selected') === 'true') ?? choices[0];
    const position = (button) => {
        current = button;
        indicator.style.width = `${button.offsetWidth}px`;
        indicator.style.transform = `translateX(${button.offsetLeft}px)`;
    };
    const choose = (button, focus = true) => {
        const panel = button.getAttribute('aria-controls');
        for (const item of choices) {
            const active = item === button;
            item.setAttribute('aria-selected', String(active));
            item.tabIndex = active ? 0 : -1;
            get('#' + item.getAttribute('aria-controls')).hidden = !active;
        }
        position(button);
        selected?.(panel);
        if (focus)
            button.focus({ preventScroll: true });
    };
    choices.forEach((button, i) => {
        button.onclick = () => choose(button);
        button.onkeydown = event => {
            const last = choices.length - 1;
            const order = { ArrowRight: i === last ? 0 : i + 1, ArrowLeft: i === 0 ? last : i - 1, Home: 0, End: last };
            if (event.key in order) {
                event.preventDefault();
                choose(choices[order[event.key]]);
            }
        };
    });
    requestAnimationFrame(() => position(current));
    void document.fonts?.ready.then(() => position(current));
    if (typeof ResizeObserver !== 'undefined')
        new ResizeObserver(() => position(current)).observe(list);
    return choose;
}
export function bringIntoView(area, target) {
    area.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    target.focus({ preventScroll: true });
}
