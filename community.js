// A standalone module shared by the static site and the storefront.
const shop = 'https://shop.lockinra.xyz';
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) &&
    ['http:', 'https:'].includes(location.protocol);
const api = [shop, 'https://lockinra.xyz'].includes(location.origin) ? shop :
    local ? location.origin : null;
function post(endpoint, payload, signal) {
    if (!api)
        throw new Error('Unavailable on this origin');
    return fetch(api + '/api/' + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        redirect: 'error',
        body: JSON.stringify(payload),
        keepalive: endpoint === 'stats',
        signal,
    });
}
function optedOut() {
    const privacy = navigator;
    const dnt = [navigator.doNotTrack, privacy.msDoNotTrack, window.doNotTrack];
    return privacy.globalPrivacyControl || dnt.some(flag => flag === '1' || flag === 'yes');
}
function initCounters() {
    if (!api || document.body.dataset.counts !== 'aggregate' || optedOut())
        return;
    const count = (event) => void post('stats', { event }).catch(() => { });
    const page = document.body.dataset.page;
    if (page === 'download' || page === 'pricing') {
        const viewed = () => {
            if (document.visibilityState !== 'visible')
                return;
            document.removeEventListener('visibilitychange', viewed);
            count(page === 'download' ? 'download_view' : 'pricing_view');
        };
        document.addEventListener('visibilitychange', viewed);
        viewed();
    }
    // Installer files only. Links to guides, checksums and OS pickers are not downloads.
    function clicked(e) {
        if (!e.isTrusted || !(e.target instanceof Element) || (e.type === 'auxclick' && e.button !== 1))
            return;
        if (e.type === 'click' && e.target.closest('#review-plan'))
            return count('pro_interest');
        const link = e.target.closest('a');
        if (!(link instanceof HTMLAnchorElement))
            return;
        if (link.id === 'browser-zip' && link.pathname.endsWith('.zip'))
            return count('download_extension');
        if (!link.href.startsWith('https://github.com/0xabhilok/lockinra-site/releases/download/'))
            return;
        if (/\.(exe|msi|appx)$/i.test(link.pathname))
            count('download_windows');
        else if (/\.(dmg|zip)$/i.test(link.pathname))
            count('download_mac');
        else if (/\.(appimage|rpm|deb)$/i.test(link.pathname))
            count('download_linux');
    }
    document.addEventListener('click', clicked);
    document.addEventListener('auxclick', clicked);
}
function initTopics(form) {
    const category = form.querySelector('[name=category]');
    const message = form.querySelector('textarea');
    const survey = form.querySelector('[name=survey]');
    const surveyLink = document.querySelector('#exit-survey');
    const clear = form.querySelector('#clear-rating');
    const prompts = {
        idea: 'What would you like to do, and how would it help?',
        bug: 'What did you try, what did you expect and what happened?',
        detection: 'What did LockinRa misclassify? Leave out private titles and URLs.',
        support: 'What do you need help with? Add an email below if you’d like a reply.',
        rating: 'What shaped your rating? You can leave this blank.',
        survey: 'What could have made you stay? You can leave this blank.',
        general: message.placeholder,
    };
    const initial = new URLSearchParams(location.search).get('category');
    if (initial && Object.hasOwn(prompts, initial))
        category.value = initial;
    const update = () => {
        const showSurvey = category.value === 'survey';
        surveyLink.hidden = showSurvey;
        survey.disabled = !showSurvey;
        form.querySelector('#survey-question').hidden = survey.disabled;
        message.placeholder = prompts[category.value];
        clear.hidden = !form.querySelector('input[name=rating]:checked');
    };
    form.addEventListener('change', update);
    surveyLink.querySelector('a').onclick = (event) => {
        event.preventDefault();
        category.value = 'survey';
        update();
        survey.focus();
    };
    clear.onclick = () => {
        const selected = form.querySelector('input[name=rating]:checked');
        if (selected) {
            selected.checked = false;
            selected.focus();
        }
        update();
    };
    update();
}
function initForm(kind) {
    const form = document.querySelector('#' + kind + '-form');
    if (!form)
        return;
    const fields = form.querySelector('fieldset');
    const status = form.querySelector('[role=status]');
    function announce(text, state) {
        status.dataset.state = state;
        status.textContent = text;
        if (state !== 'sending')
            status.focus();
    }
    if (!api) {
        status.textContent = 'This form is available on lockinra.xyz.';
        return;
    }
    if (kind === 'feedback')
        initTopics(form);
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (fields.disabled)
            return;
        const values = new FormData(form);
        const value = (name) => String(values.get(name) || '').trim() || undefined;
        const website = value('website') ?? '';
        const rating = Number(value('rating')) || undefined;
        const message = value('message');
        const survey = value('survey');
        if (kind === 'feedback' && !message && !rating && !survey) {
            announce('Add a message, choose a rating or answer the exit survey.', 'error');
            return;
        }
        if (kind === 'waitlist' && (!value('email') || !values.has('consent'))) {
            announce('Enter your email and confirm that you want the launch email.', 'error');
            return;
        }
        const payload = kind === 'feedback'
            ? { source: 'website', category: value('category'), message, replyTo: value('replyTo'), rating, survey, website }
            : { email: value('email'), consent: true, website, ...(optedOut() ? { count: false } : {}) };
        fields.disabled = true;
        announce('Sending…', 'sending');
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), 15000);
        try {
            const result = await post(kind, payload, controller.signal);
            if (result.status === 429) {
                announce('Too many requests. Please wait a few minutes and try again.', 'error');
                return;
            }
            if (result.status === 400 || result.status === 422) {
                announce('Please check your details, remove any sensitive information and try again.', 'error');
                return;
            }
            if (!result.ok)
                throw new Error();
            let confirmation = 'Thanks. We received your waitlist request.';
            if (kind === 'feedback') {
                const { referenceId } = await result.json();
                if (typeof referenceId !== 'string' || !referenceId)
                    throw new Error();
                confirmation = 'Thanks for your feedback. Your reference is ' + referenceId + '.';
            }
            else if (result.status !== 202)
                throw new Error();
            form.reset();
            fields.hidden = true;
            announce(confirmation, 'sent');
        }
        catch {
            announce('We couldn’t confirm receipt. Check your connection or try again later.', 'error');
        }
        finally {
            clearTimeout(timeout);
            if (!fields.hidden)
                fields.disabled = false;
        }
    });
    fields.disabled = false;
}
document.querySelector('#order-waitlist')?.addEventListener('click', (event) => {
    event.preventDefault();
    document.querySelector('#order')?.close();
    location.hash = 'waitlist';
    document.querySelector('#waitlist-email')?.focus({ preventScroll: true });
});
initForm('feedback');
initForm('waitlist');
initCounters();
export {};
