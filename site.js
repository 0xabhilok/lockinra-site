import { get, all, press, tabs } from './ui.js';
import { initPreview } from './preview.js';
import { initWork } from './work.js';
import { initAlpine } from './alpine.js';
import { initStore } from './store.js';
import { initMixer } from './audio.js';
import { initJourney } from './journey.js';
const root = document.documentElement;
const theme = get('#theme');
function updateTheme() {
    const dark = root.dataset.theme === 'dark';
    theme.setAttribute('aria-label', 'Switch to ' + (dark ? 'light' : 'dark') + ' mode');
    get('meta[name=theme-color]').content = dark ? '#0f1e30' : '#fffaf0';
}
updateTheme();
theme.onclick = () => {
    root.classList.add('switching');
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
        localStorage.setItem('lockinra-theme', root.dataset.theme);
    }
    catch { }
    updateTheme();
    root.getBoundingClientRect();
    requestAnimationFrame(() => root.classList.remove('switching'));
};
const menu = get('.menu'), nav = get('#nav'), scrim = document.querySelector('#nav-scrim');
function toggleMenu(open, restore = false) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    nav.toggleAttribute('data-open', open);
    if (!open)
        closeDrops();
    if (scrim)
        scrim.hidden = !open;
    if (open)
        get('summary', nav).focus();
    else if (restore)
        menu.focus();
}
menu.onclick = () => toggleMenu(!nav.hasAttribute('data-open'));
const drops = all('.drop');
const closeDrops = () => drops.forEach((d) => (d.open = false));
drops.forEach((d) => {
    d.ontoggle = () => {
        if (d.open)
            drops.forEach((other) => {
                if (other !== d)
                    other.open = false;
            });
    };
    d.addEventListener('keydown', (event) => {
        const links = all('a', d);
        const current = links.indexOf(document.activeElement);
        if (!['ArrowDown', 'ArrowUp'].includes(event.key))
            return;
        event.preventDefault();
        d.open = true;
        const next = event.key === 'ArrowDown'
            ? (current + 1) % links.length
            : current <= 0
                ? links.length - 1
                : current - 1;
        links[next].focus();
    });
});
nav.onclick = (event) => {
    if (event.target.closest('a')) {
        toggleMenu(false);
        closeDrops();
    }
};
for (const type of ['pointerdown', 'focusin'])
    document.addEventListener(type, (e) => {
        if (!e.target?.closest('.drop'))
            closeDrops();
    });
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
        const d = drops.find((d) => d.open);
        if (d) {
            get('summary', d).focus();
            closeDrops();
        }
    }
});
for (const link of all('#nav a'))
    if (link.getAttribute('href') === './' + document.body.dataset.page + '.html')
        link.setAttribute('aria-current', 'page');
if (scrim)
    scrim.onclick = () => toggleMenu(false, true);
document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.hasAttribute('data-open')) {
        event.preventDefault();
        toggleMenu(false, true);
    }
});
document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest('.masthead'))
        toggleMenu(false);
});
document.addEventListener('focusin', (event) => {
    if (!event.target.closest('.masthead') && nav.hasAttribute('data-open'))
        toggleMenu(false);
});
matchMedia('(max-width:900px)').addEventListener('change', () => toggleMenu(false));
function initDownloads() {
    const ua = navigator.userAgent;
    const device = navigator;
    const platform = device.userAgentData?.platform || navigator.platform || ua;
    const mobile = device.userAgentData?.mobile ||
        /iPhone|iPad|iPod|Android|Mobile|CrOS/i.test(ua) ||
        (/Mac/i.test(platform) && navigator.maxTouchPoints > 1);
    const detected = mobile
        ? ''
        : /^Win/i.test(platform)
            ? 'win'
            : /^Mac/i.test(platform)
                ? 'mac'
                : /^Linux/i.test(platform)
                    ? 'linux'
                    : '';
    const wanted = new URLSearchParams(location.search).get('os') || '';
    const names = { win: 'Windows', mac: 'macOS', linux: 'Linux' };
    const first = Object.hasOwn(names, wanted) ? wanted : detected || 'win';
    const choose = tabs(get('.platform'), (id) => {
        get('#detection').textContent =
            detected === id ? names[id] + ' detected' : !detected ? 'Choose your desktop operating system' : '';
    });
    choose(get('#choose-' + first), false);
    const chips = all('[data-chip]');
    chips.forEach((button) => (button.onclick = () => {
        chips.forEach((item) => {
            press(item, item === button);
            get('#' + item.dataset.chip).hidden = item !== button;
        });
    }));
}
if (document.querySelector('#download'))
    initDownloads();
if (document.querySelector('#product')) {
    initPreview();
    initWork();
    initMixer();
}
initStore();
initAlpine();
initJourney();
// Keep the former landing page links working for bookmarks and shared campaigns.
if (document.body.dataset.page === 'index') {
    function followLegacyLink() {
        const hash = location.hash;
        const chapter = ['#start', '#protect', '#reflect'].indexOf(hash);
        if (chapter >= 0)
            get('[data-chapter="' + chapter + '"]').click();
        if (chapter >= 0 || hash === '#how')
            get('#product').scrollIntoView();
    }
    followLegacyLink();
    addEventListener('hashchange', followLegacyLink);
}
