/* =====================================================================
   Testimonials: a card in "Beyond the lab" (under the library) opens a top-bound
   spiral notebook with screenshots of messages about my work (PROFILE.notebook).
   - Pages flip up over the rings (Reduce Motion: a plain crossfade).
   - Arrows / swipe / ← → keys turn pages, Esc closes, a picture opens in the Photos viewer.
   - Built on first open, so nothing loads until someone asks for it.
   ===================================================================== */
(function () {
    const P = window.PROFILE || {}, pages = P.notebook || [];
    const after = document.querySelector('#offbeam .lib-card') || document.querySelector('#offbeam .retro-card') || document.getElementById('hobbies');
    if (!pages.length || !after) return;
    const T = window.T || (s => s);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = matchMedia('(hover: none)').matches;
    const kicker = [...new Set(pages.map(p => (p.from || '').split(' · ')[0]).filter(Boolean))].join(' · ');
    const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/PY-BEMCS/g, 'PY\u2011BEMCS');   // keep the code name on one line

    // ---- the card, same family as the Retro corner and library cards ----
    const card = document.createElement('div');
    card.className = 'play-card nb-card';
    card.innerHTML = `
        <div class="nb-mini" aria-hidden="true"><span class="nb-mini-rings">${'<i></i>'.repeat(6)}</span><span class="nb-mini-page"><b></b><b></b><b></b></span></div>
        <div class="play-text">
            <h3>${esc(T('Testimonials.'))}</h3>
            <p>${esc(T('Messages from AEgIS collaborators and from people using my PY-BEMCS code.'))}</p>
        </div>
        <button type="button" class="btn play-btn nb-read">${esc(T('Read'))} ›</button>`;
    after.insertAdjacentElement('afterend', card);
    const btn = card.querySelector('.nb-read');

    let nb, book, sheets = [], cur = 0, open = false, last = null, busy = false;
    const total = pages.length + 1;            // cover + pages

    function build() {
        nb = document.createElement('div');
        nb.className = 'nb'; nb.hidden = true;
        nb.setAttribute('role', 'dialog'); nb.setAttribute('aria-modal', 'true'); nb.setAttribute('aria-label', T('Testimonials'));
        const hint = T(touch ? 'Tap to enlarge' : 'Click to enlarge');
        nb.innerHTML = `
            <div class="nb-bg"></div>
            <button class="nb-x" type="button" aria-label="${esc(T('Close'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
            <div class="nb-stage">
                <div class="nb-book" tabindex="-1">
                    <div class="nb-rings" aria-hidden="true">${"<i></i>".repeat(18)}</div>
                    <div class="nb-under" aria-hidden="true"></div>
                    <section class="nb-sheet nb-cover">
                        <div class="nb-label">
                            <span class="nb-k">${esc(kicker)}</span>
                            <h3>${esc(T('Testimonials'))}</h3>
                            <span class="nb-who">${esc((P.name || '').replace(/\b([A-Z])([A-Z]+)\b/g, (m, a, b) => a + b.toLowerCase()))}</span>
                        </div>
                        <p class="nb-cnote">${esc(T('Messages from AEgIS collaborators and from people using my PY-BEMCS code.'))}</p>
                        <button class="nb-start" type="button">${esc(T('Open'))} ›</button>
                    </section>
                    ${pages.map((p, i) => `
                    <section class="nb-sheet nb-page">
                        <header><span>${esc(p.from || '')}</span><span>${i + 1}</span></header>
                        <button class="nb-shot" type="button" data-i="${i}" aria-label="${esc(hint)}">
                            <img data-src="${esc(p.img)}" alt="" width="${p.w || ''}" height="${p.h || ''}" decoding="async">
                        </button>
                        <footer>${esc(hint)}</footer>
                    </section>`).join('')}
                </div>
                <div class="nb-ctrl">
                    <button class="nb-prev" type="button" aria-label="${esc(T('Previous page'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
                    <span class="nb-count" aria-live="polite"></span>
                    <button class="nb-next" type="button" aria-label="${esc(T('Next page'))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
                </div>
            </div>`;
        document.body.appendChild(nb);
        book = nb.querySelector('.nb-book');
        sheets = [...nb.querySelectorAll('.nb-sheet')];
        if (reduce) nb.classList.add('nb-still');

        nb.querySelector('.nb-x').addEventListener('click', close);
        nb.querySelector('.nb-bg').addEventListener('click', close);
        nb.querySelector('.nb-prev').addEventListener('click', () => go(cur - 1));
        nb.querySelector('.nb-next').addEventListener('click', () => go(cur + 1));
        nb.querySelector('.nb-start').addEventListener('click', () => go(1));
        nb.querySelector('.nb-cover').addEventListener('click', e => { if (!e.target.closest('button')) go(1); });
        // a picture opens full size in the shared Photos viewer (pinch / zoom there)
        nb.querySelectorAll('.nb-shot').forEach(b => b.addEventListener('click', () => {
            if (!window.cvPhotos) return;
            const list = pages.map(p => ({ src: p.img, title: T('Testimonials'), text: '' }));
            window.cvPhotos.open(list, +b.dataset.i);
        }));
        // swipe: left or up = next page, right or down = previous
        let sx = 0, sy = 0, st = 0;
        book.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
        book.addEventListener('touchend', e => {
            const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
            if (Date.now() - st > 700 || Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
            const fwd = Math.abs(dx) > Math.abs(dy) ? dx < 0 : dy < 0;
            go(cur + (fwd ? 1 : -1));
        }, { passive: true });
    }

    function load(i) {   // load this page's picture and the next one
        [i, i + 1].forEach(k => {
            const im = sheets[k] && sheets[k].querySelector('img[data-src]');
            if (im) { im.src = im.dataset.src; im.removeAttribute('data-src'); }
        });
    }

    function paint() {
        sheets.forEach((s, k) => {
            s.classList.toggle('flipped', k < cur);
            s.classList.toggle('current', k === cur);
            s.style.zIndex = k < cur ? 100 + k : k === cur ? 50 : total - k;   // a page turning away stays on top until it has gone; pages to come stack under the current one
            s.inert = k !== cur;
        });
        nb.querySelector('.nb-count').textContent = cur ? `${cur} / ${pages.length}` : '';
        nb.querySelector('.nb-prev').disabled = cur === 0;
        nb.querySelector('.nb-next').disabled = cur === total - 1;
        nb.classList.toggle('on-cover', cur === 0);
        load(cur);
    }

    function go(i) {
        i = Math.max(0, Math.min(total - 1, i));
        if (i === cur || busy) return;
        busy = true; setTimeout(() => { busy = false; }, reduce ? 200 : 520);
        cur = i; paint();
        window.cvSfx?.click?.();
    }

    function openNb() {
        if (!nb) build();
        last = document.activeElement;
        cur = 0; paint();
        nb.hidden = false; open = true;
        document.documentElement.classList.add('nb-open');
        requestAnimationFrame(() => requestAnimationFrame(() => { nb.classList.add('in'); book.focus({ preventScroll: true }); }));
    }

    function close() {
        if (!open) return;
        open = false; nb.classList.remove('in');
        document.documentElement.classList.remove('nb-open');
        setTimeout(() => { if (!open) nb.hidden = true; }, reduce ? 150 : 420);
        last?.focus?.({ preventScroll: true });
    }

    btn.addEventListener('click', openNb);
    document.addEventListener('keydown', e => {
        if (!open || document.documentElement.classList.contains('pv-open')) return;   // the Photos viewer handles its own keys
        if (e.key === 'Escape') { e.preventDefault(); close(); }
        else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1); }
        else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
        else if (e.key === 'Tab') {   // keep focus inside the notebook
            const f = [...nb.querySelectorAll('button:not([disabled])')].filter(b => !b.closest('[inert]') && b.offsetParent);
            if (!f.length) return;
            const a = f[0], z = f[f.length - 1];
            if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
            else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
        }
    });
    window.cvNotebook = { open: openNb };
})();
