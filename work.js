import { get, all, press, bringIntoView } from './ui.js';
function lecture() {
    const tools = all('[data-tool]'), capture = get('#capture-wide'), slide = get('.lecture-page');
    const node = get('#node'), connection = get('#connection');
    const svg = get('#connect-svg');
    let tx = 0, ty = 0, dragging = false, startX = 0, startY = 0, baseTx = 0, baseTy = 0, moved = false;
    function setNodePos(nextX, nextY) {
        tx = Math.max(-14, Math.min(1, nextX));
        ty = Math.max(0, Math.min(48, nextY));
        node.setAttribute('transform', `translate(${tx.toFixed(1)} ${ty.toFixed(1)})`);
        const rx = 184 + tx, ry = 23 + ty, mid = (118 + rx) / 2;
        connection.setAttribute('d', `M118 45H${mid.toFixed(1)}V${ry.toFixed(1)}H${rx.toFixed(1)}`);
    }
    function svgPoint(clientX, clientY) {
        const ctm = svg.getScreenCTM();
        if (!ctm)
            return { x: clientX, y: clientY };
        const pt = svg.createSVGPoint();
        pt.x = clientX;
        pt.y = clientY;
        const res = pt.matrixTransform(ctm.inverse());
        return { x: res.x, y: res.y };
    }
    node.onpointerdown = event => {
        const p = svgPoint(event.clientX, event.clientY);
        dragging = true;
        moved = false;
        startX = p.x;
        startY = p.y;
        baseTx = tx;
        baseTy = ty;
        node.classList.add('dragging');
        node.setPointerCapture(event.pointerId);
    };
    node.onpointermove = event => {
        if (!dragging)
            return;
        const p = svgPoint(event.clientX, event.clientY);
        const dx = p.x - startX, dy = p.y - startY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2)
            moved = true;
        setNodePos(baseTx + dx, baseTy + dy);
    };
    const endDrag = () => { dragging = false; node.classList.remove('dragging'); };
    node.onpointerup = endDrag;
    node.onpointercancel = endDrag;
    node.onkeydown = event => {
        if (event.key === ' ' || event.key === 'Enter') {
            event.preventDefault();
            setNodePos(0, ty > 24 ? 0 : 48);
        }
    };
    node.onclick = () => { if (!moved)
        setNodePos(0, ty > 24 ? 0 : 48); };
    function select(id) {
        const moving = id === 'connect' && !get('#connect-note').hidden;
        if (moving)
            setNodePos(0, ty > 24 ? 0 : 48);
        else
            setNodePos(0, 0);
        tools.forEach(button => {
            const active = button.dataset.tool === id;
            get('#' + button.dataset.tool + '-note').hidden = !active;
            press(button, active);
        });
        slide.classList.toggle('scanned', id === 'ocr');
        get('[data-tool=connect] span').textContent = id === 'connect' ? 'Move box' : 'Connect';
        get('span', capture).textContent = id === 'ocr' ? 'Show original notes' : 'Capture an excerpt';
    }
    tools.forEach(button => button.onclick = () => select(button.dataset.tool));
    capture.onclick = () => {
        const next = get('#ocr-note').hidden ? 'ocr' : 'ink';
        select(next);
        if (matchMedia('(max-width:900px)').matches)
            bringIntoView(get('.scene'), get('[data-tool=' + next + ']'));
    };
}
function quickAdd() {
    const form = get('#capture-form'), input = get('#quick-text');
    const result = get('#capture-result'), initial = result.textContent;
    input.onkeydown = event => {
        if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            form.requestSubmit();
        }
    };
    input.oninput = () => { input.setCustomValidity(''); result.textContent = initial; };
    form.onsubmit = event => {
        event.preventDefault();
        let project = '', priority = '';
        const tags = [];
        // Unambiguous tags can appear anywhere. Only consume a trailing date.
        let title = input.value.trim().split(/\s+/).filter(word => {
            if (/^@\S+/.test(word)) {
                project = word.slice(1);
                return false;
            }
            if (/^!(high|medium|low)$/i.test(word)) {
                priority = word.slice(1);
                return false;
            }
            if (/^#\S+/.test(word)) {
                tags.push(word);
                return false;
            }
            return true;
        }).join(' ');
        const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const date = title.match(/\s+(today|tomorrow|sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/i)?.[1];
        if (date)
            title = title.slice(0, -date.length - 1);
        if (!title) {
            input.setCustomValidity('Enter a task title before adding a project or priority.');
            input.reportValidity();
            return;
        }
        const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
        const metadata = [];
        if (date) {
            const due = new Date();
            const key = date.toLowerCase();
            const delta = key === 'tomorrow' ? 1 : key === 'today' ? 0 : ((days.indexOf(key) - due.getDay() + 7) % 7 || 7);
            due.setDate(due.getDate() + delta);
            metadata.push('Due ' + capitalize(key) + ', ' + due.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
        }
        if (project)
            metadata.push(capitalize(project) + ' project');
        if (priority)
            metadata.push(capitalize(priority) + ' priority');
        const heading = document.createElement('strong');
        heading.textContent = title;
        const detail = document.createElement('span');
        detail.textContent = [...metadata, ...tags].join(' · ') || 'Task captured in this preview';
        const focusBtn = document.createElement('button');
        focusBtn.type = 'button';
        focusBtn.className = 'textlink focus-task-btn';
        focusBtn.textContent = 'Focus on this →';
        focusBtn.onclick = () => {
            window.dispatchEvent(new CustomEvent('lockinra:set-task', { detail: { title } }));
            focusBtn.textContent = 'Active in preview ✓';
        };
        result.replaceChildren(heading, detail, focusBtn);
    };
}
function workspace() {
    const open = get('#workspace-open'), view = get('#workspace-view');
    const original = view.innerHTML;
    open.onclick = () => {
        const entering = open.getAttribute('aria-expanded') === 'false';
        open.setAttribute('aria-expanded', String(entering));
        open.textContent = entering ? 'Close workspace' : 'Open workspace';
        view.innerHTML = entering ? `<div class="active-space">
      <div class="space-status">University profile open in Chrome</div>
      <div class="space-pages"><span>Lecture slides</span><span>Cache reference</span></div>
      <div>Allowed sites only · mit.edu, wikipedia.org</div>
    </div>` : original;
    };
}
function dayRecap() {
    const segments = all('.bar-seg');
    const timeEl = get('#day-time'), titleEl = get('#day-title'), metaEl = get('#day-meta');
    function pick(btn) {
        segments.forEach(s => press(s, s === btn));
        timeEl.textContent = btn.dataset.time || '';
        titleEl.textContent = btn.dataset.title || '';
        metaEl.textContent = btn.dataset.meta || '';
    }
    segments.forEach(btn => {
        btn.onclick = () => pick(btn);
        btn.onmouseenter = () => pick(btn);
        btn.onfocus = () => pick(btn);
    });
}
const MODELS = {
    Phi: { ram: '~2.2 GB RAM', speed: 'Fast', use: 'Focus classification & quick notes' },
    Llama: { ram: '~2.0 GB RAM', speed: 'Fast', use: 'Everyday coaching & daily check-ins' },
    Qwen: { ram: '~4.7 GB RAM', speed: 'Balanced', use: 'Structured planning & task breakdown' },
    Gemma: { ram: '~5.4 GB RAM', speed: 'Thoughtful', use: 'Deep session & week reflections' },
    Mistral: { ram: '~4.1 GB RAM', speed: 'Balanced', use: 'General summaries & lecture Q&A' },
};
export function initWork() {
    lecture();
    quickAdd();
    workspace();
    dayRecap();
    const model = get('#model');
    const updateModel = () => {
        const info = MODELS[model.value] ?? MODELS.Phi;
        get('#model-state').textContent = model.value + ' runs on this device with Ollama.';
        get('#spec-ram').textContent = info.ram;
        get('#spec-speed').textContent = info.speed;
        get('#spec-use').textContent = info.use;
    };
    model.onchange = updateModel;
    updateModel();
}
