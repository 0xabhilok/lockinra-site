import { mountSky } from './sky.js';
import { setupScenes, endScene } from './scenes.js';
import { setupJourney } from './journey.js';
const root = document.documentElement;
const byId = (id) => document.getElementById(id);
const media = matchMedia('(prefers-color-scheme: dark)');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const theme = byId('theme');
const storageKey = 'lockinra-theme';
let choice = '';
try {
    choice = localStorage.getItem(storageKey) || '';
}
catch { }
function applyTheme(mode) {
    root.dataset.theme = mode;
    const dark = mode === 'dark';
    const title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    theme.setAttribute('aria-label', title);
    theme.title = title;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#101d2c' : '#e1edf8');
}
applyTheme(root.dataset.theme);
const landscape = document.querySelector('.hero .artwork');
if (landscape)
    mountSky(landscape);
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));
theme.addEventListener('click', () => {
    choice = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(choice);
    try {
        localStorage.setItem(storageKey, choice);
    }
    catch { }
});
media.addEventListener('change', () => {
    if (!choice)
        applyTheme(media.matches ? 'dark' : 'light');
});
window.addEventListener('storage', ev => {
    if (ev.key !== storageKey && ev.key !== null)
        return;
    choice = ev.newValue || '';
    applyTheme(choice || (media.matches ? 'dark' : 'light'));
});
const menu = byId('menu');
const nav = byId('nav');
function toggleMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    if (open)
        nav.querySelector('a')?.focus({ preventScroll: true });
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
        toggleMenu(false);
        menu.focus({ preventScroll: true });
    }
});
document.addEventListener('click', e => {
    if (!menu.contains(e.target))
        toggleMenu(false);
});
document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && !menu.contains(e.target))
        toggleMenu(false);
});
matchMedia('(min-width: 761px)').addEventListener('change', () => toggleMenu(false));
const tabs = Array.from(document.querySelectorAll('.platform [role=tab]'));
if (tabs.length) {
    function select(id, focus = false) {
        for (const tab of tabs) {
            const panel = tab.getAttribute('aria-controls');
            const selected = id === panel;
            tab.setAttribute('aria-selected', String(selected));
            tab.tabIndex = selected ? 0 : -1;
            byId(panel).hidden = !selected;
            if (selected && focus)
                tab.focus({ preventScroll: true });
        }
    }
    // Keep links from older releases pointed at the corresponding download tab.
    const previousTab = () => document.body.dataset.page === 'download'
        ? new Map([['#windows','win'], ['#macos','mac'], ['#linux','linux']]).get(location.hash.toLowerCase())
        : undefined;
    const ask = new URLSearchParams(location.search).get('os') || previousTab();
    window.addEventListener('hashchange', () => {
        const tab = previousTab();
        if (tab) select(tab);
    });
    const os = /Macintosh/.test(navigator.userAgent) ? 'mac' : /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent) ? 'linux' : 'win';
    select(ask && ['win', 'mac', 'linux'].includes(ask) ? ask : os);
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => select(tab.getAttribute('aria-controls')));
        tab.addEventListener('keydown', ev => {
            const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[ev.key];
            if (next === undefined)
                return;
            ev.preventDefault();
            select(tabs[(next + tabs.length) % tabs.length].getAttribute('aria-controls'), true);
        });
    });
    document.querySelectorAll('[data-platform]').forEach(a => {
        a.addEventListener('click', () => select(a.dataset.platform));
    });
    const chips = document.querySelectorAll('[data-chip]');
    for (const chip of chips)
        chip.addEventListener('click', () => {
            for (const el of chips) {
                el.setAttribute('aria-pressed', String(el === chip));
                byId(el.dataset.chip).hidden = el !== chip;
            }
        });
}
const story = byId('session');
endScene();
if (story) {
    setupJourney(story);
    setupScenes(story);
}
// Natural scroll remains in charge. The text stays visible with scripting off.
if (!reduce.matches && 'IntersectionObserver' in window) {
    const reveals = new IntersectionObserver(entries => {
        for (const entry of entries)
            if (entry.isIntersecting) {
                entry.target.classList.add('shown');
                reveals.unobserve(entry.target);
            }
    }, { rootMargin: '0px 0px 32px 0px' });
    const moments = new IntersectionObserver(entries => {
        for (const entry of entries)
            if (entry.isIntersecting)
                entry.target.classList.add('interrupted');
    }, { rootMargin: '0px 0px -30% 0px' });
    document.querySelectorAll('.reveal').forEach(el => reveals.observe(el));
    document.querySelectorAll('.moment').forEach(el => moments.observe(el));
}
