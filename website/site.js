(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  root.classList.add('js');

  /* ---- release facts: everything comes from release.json ------------------------------------ */
  // The HTML already holds a baked copy (tools/release/sync-website.mjs) for visitors without JavaScript.
  let iso = null;
  const release = fetch('release.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw r.status; return r.json(); }).then((d) => {
    const all = { ...d, size: (d.iso.bytes / 1e9).toFixed(2) + ' GB', bytesText: d.iso.bytes.toLocaleString('en-US') };
    const get = (k) => k.split('.').reduce((o, p) => o && o[p], all);
    $$('[data-r]').forEach((e) => { const v = get(e.dataset.r); e.textContent = v || ''; if (e.matches('p')) e.hidden = !v; });
    $$('[data-r-href]').forEach((e) => { const v = get(e.dataset.rHref); if (v) e.href = v; });
    $$('[data-r-list]').forEach((ul) => ul.replaceChildren(...(get(ul.dataset.rList) || []).map((x) => {
      const li = document.createElement('li'), b = document.createElement('strong');
      b.textContent = x.title; li.append(b, ' ' + x.text); return li;
    })));
    iso = d.iso;
  }).catch(() => { // opened as a file, or offline: use the baked copy
    iso = { bytes: +$('[data-r=bytesText]').textContent.replace(/\D/g, ''), sha256: $('#digest').textContent.trim() };
  });

  /* ---- ISO checker --------------------------------------------------------------------------- */
  const file = $('#file'), out = $('#verify'), bar = $('.bar'), CHUNK = 8388608;
  const say = (t, c = '') => { out.textContent = t; out.className = c; };
  const hasher = () => window.hashwasm ? Promise.resolve() : new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'sha256.js'; s.onload = ok; s.onerror = no; document.head.append(s);
  });
  file.onchange = async () => {
    const f = file.files[0]; if (!f) return;
    file.disabled = true;
    try {
      await release;
      if (f.size !== iso.bytes) { say(`This is not the complete file. It has ${f.size.toLocaleString('en-US')} bytes, and the real one has ${iso.bytes.toLocaleString('en-US')}. Download it again.`, 'bad'); return; }
      await hasher();
      const h = await hashwasm.createSHA256(); h.init(); bar.hidden = false;
      let shown = -1;
      for (let i = 0; i < f.size; i += CHUNK) {
        h.update(new Uint8Array(await f.slice(i, i + CHUNK).arrayBuffer()));
        const pc = Math.floor(Math.min(1, (i + CHUNK) / f.size) * 100);
        bar.firstElementChild.style.width = pc + '%';
        if (pc >= shown + 5 || shown < 0) { say(`Checking, ${pc}%`); shown = pc; }
      }
      h.digest() === iso.sha256 ? say('It matches. Your download is complete and unchanged.', 'ok')
        : say('It does not match. Don’t use this file. Download it again.', 'bad');
    } catch { say('The file could not be read. Try again, or compare the SHA-256 code below by hand.', 'bad'); }
    finally { bar.hidden = true; file.disabled = false; file.value = ''; }
  };

  /* ---- themes: values copied from RIVEN's own starter files --------------------------------- */
  const RICES = {
    sakura: ['#F07AB0', '#140E14', '#1F161F', '#F4E7EF', '#AD93A5', 20, 'dock', { style: 'glass', size: 48, corners: 24 }],
    moss: ['#6CC48A', '#0E130F', '#161D17', '#E3EDE2', '#8DA08E', 12, 'dock', { style: 'prime', size: 44, autohide: 'on' }],
    ember: ['#E8833A', '#15100C', '#201913', '#F1E6D6', '#A8977F', 6, 'terminal', { theme: '"Gruvbox Dark"' }],
    synthwave: ['#FF4FD8', '#0D0820', '#160F2E', '#F2E9FF', '#9D8DC2', 12, 'wallpaper', { living: 'neon' }],
    paper: ['#2F5BD3', '#F3EFE6', '#FAF7F0', '#24211C', '#6B6457', 6, 'clock', { style: 'minimal' }],
  };
  const yours = $('#yours'), code = $('#rice-code');
  const wear = (name) => {
    const [accent, bg, surface, text, muted, radius, block, extra] = RICES[name];
    Object.entries({ accent, bg, surface, text, muted, radius: radius + 'px' }).forEach(([k, v]) => yours.style.setProperty('--' + k, v));
    yours.style.setProperty('--link', accent);
    const row = (k, v) => `  <i>${k}:</i> <b>${v}</b>;\n`;
    code.innerHTML = ':root {\n' + row('--accent', accent) + row('--bg', bg) + row('--surface', surface) + row('--text', text) + row('--radius', radius)
      + `}\n\n${block} {\n` + Object.entries(extra).map(([k, v]) => row(k, v)).join('') + '}';
    $$('[data-rice]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.rice === name));
  };
  $$('[data-rice]').forEach((b) => { b.onclick = () => wear(b.dataset.rice); });
  wear('sakura');

  /* ---- the rift ------------------------------------------------------------------------------ */
  const rift = $('.rift-frame'), slide = $('.rift input');
  let touched = calm;
  slide.oninput = () => { touched = true; rift.style.setProperty('--x', slide.value); };

  /* ---- story: on wide screens the screenshots share one stage and cut into each other -------- */
  const story = $('#story'), stage = $('.stage'), chapters = $$('.chapter'), shots = chapters.map((c) => $('.shot', c));
  const wide = matchMedia('(min-width: 1000px)');
  const place = () => {
    story.classList.toggle('staged', wide.matches);
    shots.forEach((s, i) => { (wide.matches ? stage : chapters[i]).append(s); s.style.clipPath = ''; });
    // the pictures carry real descriptions, so the stage must be readable by screen readers
    wide.matches ? stage.removeAttribute('aria-hidden') : stage.setAttribute('aria-hidden', 'true');
    onScroll();
  };

  /* ---- hero ----------------------------------------------------------------------------------- */
  const hero = $('.hero'), top = $('.top'); let sea = null, ticking = false;
  const update = () => {
    ticking = false;
    const vh = innerHeight, y = scrollY;
    top.classList.toggle('solid', y > 30);
    if (sea) sea.dive = (y - vh * .12) / Math.max(1, hero.offsetHeight - vh * .55);
    if (!touched) {
      const r = rift.getBoundingClientRect(), p = clamp((vh - r.top) / (vh * .5 + r.height * .5));
      const x = 96 - 46 * p; rift.style.setProperty('--x', x); slide.value = x;
    }
    if (wide.matches) chapters.forEach((c, i) => {
      if (!i) return;
      const t = c.getBoundingClientRect().top;
      let p = clamp((vh * .78 - t) / (vh * .5)); if (calm) p = p > .5 ? 1 : 0;
      const L = 100 - p * 122;
      shots[i].style.clipPath = p >= 1 ? 'none' : `polygon(${L + 22}% 0, 130% 0, 130% 100%, ${L}% 100%)`;
      shots[i].style.visibility = p ? 'visible' : 'hidden';
    }); else shots.forEach((s) => { s.style.visibility = ''; });
  };
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll);
  wide.addEventListener('change', place); place();

  const canvas = $('.sea canvas');
  const canGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
  if (!(navigator.connection && navigator.connection.saveData) && canGL())
    import('./hero.js').then((m) => m.startHero(canvas, { still: calm })).then((s) => { sea = s; root.classList.add('gl'); onScroll(); }).catch(() => {});
})();
