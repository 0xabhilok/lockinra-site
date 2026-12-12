const examples = {
    study: {
        task: 'Study how caches work', intro: 'When I sit down to study', reference: 'the lecture',
        allowed: 'University lecture', blocked: 'Social feed', nudge: 'Still studying? Your lecture is one tab away.',
        source: 'Computer architecture · Lecture 06', topic: 'Why caches work', note: 'A cache hit saves a trip to RAM.',
        alt: 'University lecture slide showing a CPU, cache and RAM.',
        benefit: 'With Glass Notes, write over your university lecture while the slide stays in view.',
        outcome: 'Reviewed the lecture on cache memory.'
    },
    write: {
        task: 'Draft the opening scene', intro: 'When I open my draft', reference: 'my outline',
        allowed: 'Chapter outline', blocked: 'News headlines', nudge: 'Ready to return to your opening scene?',
        source: 'Chapter one · First draft', topic: 'The mountain pass', note: 'Move the fence posts into the first line.',
        alt: 'An opening paragraph about a snow-covered trail.',
        benefit: 'Keep an editing idea in Glass Notes while the sentence you’re writing stays in view.',
        outcome: 'Drafted the opening scene.'
    },
    code: {
        task: 'Review the profile cache', intro: 'When I start a code review', reference: 'the pull request',
        allowed: 'Pull request #42', blocked: 'Live scores', nudge: 'Still reviewing? Pick up at the cache check.',
        source: 'Pull request #42 · profile.ts', topic: 'Cache lookup', note: 'Check what happens when a profile changes.',
        alt: 'A code review showing a profile cache lookup.',
        benefit: 'Jot down a question in Glass Notes while the code change stays in view.',
        outcome: 'Reviewed the profile cache change.'
    }
};
export function setupJourney(section) {
    let kind = 'study';
    let minutes = 25;
    let finished = false;
    let mode = 'lock';
    const get = (id) => document.getElementById(id);
    const note = get('note'), sheet = get('sheet'), finish = get('finish');
    const announce = (text) => { get('announce').textContent = text; };
    function render() {
        const ex = examples[kind];
        section.dataset.case = kind;
        section.dataset.mode = mode;
        section.classList.toggle('finished', finished);
        const elapsed = finished ? minutes : minutes - 2;
        const plan = ex.intro + ', I’ll set a ' + minutes + '‑minute session, keep ' + ex.reference + ' open, and block my usual distractions.';
        const values = {
            ...ex, plan, duration: minutes + ' min',
            strict: ex.blocked + ' stays blocked for all ' + minutes + ' minutes.',
            focused: String(elapsed),
            total: elapsed + ' of ' + minutes + ' minutes focused',
            outcome: finished ? ex.outcome : ex.task,
            status: finished ? 'Complete' : 'In progress'
        };
        section.querySelectorAll('[data-bind]').forEach(el => {
            const text = values[el.dataset.bind];
            if (el.textContent !== text)
                el.textContent = text;
        });
        section.style.setProperty('--duration', String(minutes / 45));
        section.style.setProperty('--progress', String(elapsed / minutes));
        finish.querySelector('span').textContent = finished ? 'Reset example' : 'Finish session';
        return values;
    }
    function setNote(open) {
        sheet.hidden = !open;
        note.setAttribute('aria-expanded', String(open));
        note.querySelector('span').textContent = open ? 'Hide Glass Notes' : 'Show Glass Notes';
    }
    function group(key, select) {
        const controls = [...section.querySelectorAll('button[data-' + key + ']')];
        for (const button of controls)
            button.addEventListener('click', () => {
                if (button.getAttribute('aria-pressed') === 'true')
                    return;
                for (const item of controls)
                    item.setAttribute('aria-pressed', String(item === button));
                select(button.dataset[key]);
            });
    }
    group('case', value => {
        kind = value;
        finished = false;
        const v = render();
        announce(v.task + '. ' + v.duration + '. ' + (sheet.hidden ? '' : v.note));
    });
    group('minutes', value => {
        minutes = Number(value);
        finished = false;
        announce(render().plan);
    });
    group('mode', value => {
        mode = value;
        const v = render();
        announce(mode === 'guardian' ? v.nudge : v.strict);
    });
    note.addEventListener('click', () => {
        setNote(sheet.hidden);
        announce(sheet.hidden ? 'Note hidden.' : examples[kind].note);
    });
    finish.addEventListener('click', () => {
        finished = !finished;
        const v = render();
        announce(v.status + '. ' + v.total + '. ' + v.outcome);
    });
    render();
}
