/* ☕ Aerial's Corner — little bits of café life */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Seasons, from the dates in _config.yml (Vietnam time). Yearly ones are MM-DD ranges (a range may
     wrap over New Year); lunar ones (Tết, Mid-Autumn) are lists of YYYY-MM-DD ranges, one per year.
     At most one season at a time: on a day two cover, the first in SEASONS wins.
     ?<param>=1 previews one on any day (it wins); ?<param>=0 turns it off. */
  const html = document.documentElement;
  const params = new URLSearchParams(location.search);
  const vnNow = new Date(Date.now() + 7 * 3600e3);
  const mmdd = `${String(vnNow.getUTCMonth() + 1).padStart(2, '0')}-${String(vnNow.getUTCDate()).padStart(2, '0')}`;
  const yearly = (from = '', to = '') => /^\d\d-\d\d$/.test(from) && /^\d\d-\d\d$/.test(to) &&
    (from <= to ? mmdd >= from && mmdd <= to : mmdd >= from || mmdd <= to);
  const lunar = json => {
    let ranges = [];
    try { ranges = JSON.parse(json || '[]'); } catch { /* no dates */ }
    const today = vnNow.toISOString().slice(0, 10);
    return Array.isArray(ranges) && ranges.some(r => r && today >= String(r.from) && today <= String(r.to));
  };
  const ds = html.dataset;
  const SEASONS = [   // [preview param, class on <html>, in season today?]
    ['tet', 'is-tet', () => lunar(ds.tet)],
    ['newyear', 'is-ny', () => yearly(ds.nyFrom, ds.nyTo)],
    ['birthday', 'is-bday', () => yearly(ds.bdayFrom, ds.bdayTo)],
    ['halloween', 'is-hw', () => yearly(ds.hwFrom, ds.hwTo)],
    ['midautumn', 'is-moon', () => lunar(ds.midautumn)],
    ['xmas', 'is-xmas', () => yearly(ds.xmasFrom, ds.xmasTo)],
    ['autumn', 'is-autumn', () => yearly(ds.autumnFrom, ds.autumnTo)],
  ];
  const forced = SEASONS.find(([p]) => params.get(p) === '1');
  const current = forced || SEASONS.find(([p, , on]) => params.get(p) !== '0' && on());
  for (const [, cls] of SEASONS) html.classList.toggle(cls, !!current && current[1] === cls);
  html.classList.toggle('has-season', !!current);
  const is = p => !!current && current[0] === p;
  const tet = is('tet'), ny = is('newyear'), hw = is('halloween'),
    moon = is('midautumn'), xmas = is('xmas'), autumn = is('autumn');
  const dryWeather = tet || ny || xmas || moon || autumn;   // no rain falling today

  /* The new year, hung in the window one card per digit (previewed late in the year: next year's). */
  const yearSign = document.querySelector('[data-ny-year]');
  if (yearSign && ny) {
    const year = vnNow.getUTCFullYear() + (vnNow.getUTCMonth() >= 6 ? 1 : 0);
    yearSign.replaceChildren(...String(year).split('').map(d => { const s = document.createElement('span'); s.textContent = d; return s; }));
  }

  /* Fireworks over the city, New Year and Tết (Giao thừa) only: a rocket climbs, bursts into sparks
     that slow, fall and fade. Tết fireworks are red and gold. */
  const sky = document.querySelector('[data-fireworks]');
  if (sky && (ny || tet) && !reduce) {
    const ctx = sky.getContext('2d');
    const COLORS = tet ? ['#ffd27a', '#ff4b3e', '#ffb35c', '#fff1c4', '#ff7a5c']
      : ['#ffd27a', '#ff7a8a', '#8fe3ff', '#b9ff9c', '#ffffff', '#ffb35c', '#d7a6ff'];
    let w = 0, h = 0, rockets = [], sparks = [], next = 0;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = sky.clientWidth; h = sky.clientHeight;
      sky.width = w * dpr; sky.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const launch = () => rockets.push({
      x: w * (.12 + Math.random() * .76), y: h + 4, vy: -(h * .018 + Math.random() * h * .006),
      top: h * (.12 + Math.random() * .3), c: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
    const burst = r => {
      const n = 46 + Math.floor(Math.random() * 30), speed = 1.8 + Math.random() * 1.8;
      const second = Math.random() < .35 ? COLORS[Math.floor(Math.random() * COLORS.length)] : r.c;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283 + Math.random() * .1, v = speed * (.6 + Math.random() * .5);
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: .009 + Math.random() * .008, c: i % 2 ? second : r.c });
      }
    };
    const tick = t => {
      ctx.globalCompositeOperation = 'destination-out';   // fade the last frame: leaves short trails
      ctx.fillStyle = 'rgba(0, 0, 0, .22)'; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      if (t > next) { launch(); next = t + 700 + Math.random() * 1500; }
      rockets = rockets.filter(r => {
        r.y += r.vy; r.vy *= .985;
        ctx.fillStyle = '#fff3d6'; ctx.fillRect(r.x - 1, r.y, 2, 5);
        if (r.y > r.top && r.vy < -1) return true;
        burst(r); return false;
      });
      sparks = sparks.filter(s => {
        s.x += s.vx; s.y += s.vy; s.vx *= .975; s.vy = s.vy * .975 + .035; s.life -= s.fade;
        if (s.life <= 0) return false;
        ctx.globalAlpha = s.life; ctx.fillStyle = s.c;
        ctx.beginPath(); ctx.arc(s.x, s.y, 1.3 + s.life, 0, 6.283); ctx.fill();
        return true;
      });
      ctx.globalAlpha = 1;
      if (!document.hidden) requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(tick); });
    addEventListener('resize', resize);
    resize(); requestAnimationFrame(tick);
  }

  /* Rain on the window, unless the season brings other weather (never two at once): snow at
     Christmas, confetti on New Year's Day, blossoms at Tết, fireflies under the Mid-Autumn moon,
     yellow leaves in autumn. Halloween's rain is heavier. */
  const canvas = document.querySelector('[data-rain]');
  if (canvas && !reduce) {
    const ctx = canvas.getContext('2d');
    let drops = [], w = 0, h = 0;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h) / (tet ? 30000 : ny ? 26000 : xmas ? 7000 : moon ? 38000 : autumn ? 24000 : hw ? 5500 : 9000));
      const CONFETTI = ['#ffd27a', '#ff7a8a', '#8fe3ff', '#b9ff9c', '#f4f1ea', '#d7a6ff'];
      const LEAVES = ['#f2c94c', '#e9a23b', '#d9772b', '#c4552a', '#b8862f'];
      drops = Array.from({ length: n }, () => {
        if (moon) return { firefly: true, x: Math.random() * w, y: h * (.25 + Math.random() * .75), l: 1.4 + Math.random() * 1.2,
          p: Math.random() * 6.3, q: Math.random() * 6.3, s: .25 + Math.random() * .35 };
        if (autumn) return { leaf: true, x: Math.random() * w, y: Math.random() * h, l: 5 + Math.random() * 4, v: .45 + Math.random() * .7,
          c: LEAVES[Math.floor(Math.random() * LEAVES.length)], p: Math.random() * 6.3, r: Math.random() * 6.3, s: .6 + Math.random() * .8 };
        if (hw) return { x: Math.random() * w, y: Math.random() * h, l: 12 + Math.random() * 16, v: 9 + Math.random() * 8, a: .22 + Math.random() * .38 };
        if (tet) return { petal: true, x: Math.random() * w, y: Math.random() * h, l: 3.5 + Math.random() * 3, v: .35 + Math.random() * .6,
          c: Math.random() < .78 ? '#ffd23f' : '#ffb3c4', p: Math.random() * 6.3, s: .5 + Math.random() * .7, a: .55 + Math.random() * .4 };
        if (ny) return { confetti: true, x: Math.random() * w, y: Math.random() * h, l: 3 + Math.random() * 4, v: .5 + Math.random() * .9,
          c: CONFETTI[Math.floor(Math.random() * CONFETTI.length)], p: Math.random() * 6.3, r: Math.random() * 6.3, s: .4 + Math.random() * .6 };
        if (!xmas) return { x: Math.random() * w, y: Math.random() * h, l: 8 + Math.random() * 14, v: 6 + Math.random() * 8, a: .15 + Math.random() * .35 };
        const r = .8 + Math.random() * 2.4;   // bigger flakes are nearer: they fall faster and sway wider
        return { snow: true, x: Math.random() * w, y: Math.random() * h, l: r, v: .25 + r * .32, a: .4 + Math.random() * .55,
          p: Math.random() * 6.3, s: .2 + r * .15 };
      });
    };
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1.2;
      for (const d of drops) {
        if (d.firefly) {   // wanders slowly, its glow swelling and fading
          d.p += .012; d.q += .009 + d.s * .01;
          d.x += Math.cos(d.p * 1.3) * d.s; d.y += Math.sin(d.p) * d.s * .6 - .05;
          const glow = .25 + .75 * Math.max(0, Math.sin(d.q * 2.2));
          ctx.globalAlpha = glow * .35; ctx.fillStyle = '#ffe27a';
          ctx.beginPath(); ctx.arc(d.x, d.y, d.l * 3.2, 0, 6.283); ctx.fill();
          ctx.globalAlpha = glow; ctx.fillStyle = '#fff6c2';
          ctx.beginPath(); ctx.arc(d.x, d.y, d.l, 0, 6.283); ctx.fill();
          ctx.globalAlpha = 1;
          if (d.x < -10) d.x = w + 10; if (d.x > w + 10) d.x = -10;
          if (d.y < h * .15) d.y = h; if (d.y > h + 10) d.y = h * .3;
          continue;
        }
        if (d.leaf) {   // a yellow leaf: see-saws side to side and turns as it falls
          d.p += .018; d.r += .025 * d.s; d.y += d.v; d.x += Math.sin(d.p) * d.s - .2;
          ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(Math.sin(d.p) * .9 + d.r * .3); ctx.scale(Math.cos(d.r) * .5 + .7, 1);
          ctx.fillStyle = d.c;
          ctx.beginPath(); ctx.moveTo(0, -d.l); ctx.quadraticCurveTo(d.l * .65, 0, 0, d.l); ctx.quadraticCurveTo(-d.l * .65, 0, 0, -d.l); ctx.fill();
          ctx.strokeStyle = 'rgba(110, 60, 20, .55)'; ctx.lineWidth = .8;
          ctx.beginPath(); ctx.moveTo(0, -d.l); ctx.lineTo(0, d.l * 1.25); ctx.stroke();
          ctx.restore();
          if (d.y > h + 12) { d.y = -12; d.x = Math.random() * (w + 80); }
          if (d.x < -12) d.x = w + 12;
          continue;
        }
        if (d.petal) {   // a hoa mai (now and then hoa đào) blossom: five petals, turning slowly as it drifts
          d.p += .02; d.y += d.v; d.x += Math.sin(d.p) * d.s - .15;
          ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.p); ctx.globalAlpha = d.a; ctx.fillStyle = d.c;
          for (let k = 0; k < 5; k++) { ctx.rotate(1.2566); ctx.beginPath(); ctx.ellipse(0, -d.l * .55, d.l * .32, d.l * .5, 0, 0, 6.283); ctx.fill(); }
          ctx.fillStyle = '#c0601c'; ctx.beginPath(); ctx.arc(0, 0, d.l * .2, 0, 6.283); ctx.fill();
          ctx.restore();
          if (d.y > h + 8) { d.y = -8; d.x = Math.random() * (w + 60); }
          if (d.x < -8) d.x = w + 8;
          continue;
        }
        if (d.confetti) {   // a scrap of paper: tumbles (its width flips) and flutters as it falls
          d.p += .03; d.r += .06 * d.s; d.y += d.v; d.x += Math.sin(d.p) * d.s;
          ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.p * .7);
          ctx.fillStyle = d.c; ctx.fillRect(-d.l / 2 * Math.cos(d.r), -d.l * .3, d.l * Math.cos(d.r), d.l * .6);
          ctx.restore();
          if (d.y > h + 6) { d.y = -6; d.x = Math.random() * w; }
          continue;
        }
        if (d.snow) {   // a flake: slow, drifting side to side
          ctx.fillStyle = `rgba(240, 246, 255, ${d.a})`;
          ctx.beginPath(); ctx.arc(d.x, d.y, d.l, 0, 6.283); ctx.fill();
          d.p += .015 + d.l * .004; d.y += d.v; d.x += Math.sin(d.p) * d.s - .12;
          if (d.y > h + 4) { d.y = -4; d.x = Math.random() * (w + 60); }
          if (d.x < -6) d.x = w + 6;
          continue;
        }
        ctx.strokeStyle = `rgba(174, 194, 224, ${d.a})`;
        ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.l * .18, d.y + d.l); ctx.stroke();
        d.y += d.v; d.x -= d.v * .18;
        if (d.y > h) { d.y = -d.l; d.x = Math.random() * (w + 60); }
      }
      if (!document.hidden) requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) requestAnimationFrame(tick); });
    addEventListener('resize', resize);
    resize(); requestAnimationFrame(tick);
  }

  /* Wall clock + OPEN sign (opening hours: 08:00–20:00, Vietnam time GMT+7) */
  const clock = document.querySelector('[data-clock]');
  const sign = document.querySelector('[data-open-sign]');
  const update = () => {
    const now = new Date();
    if (clock) clock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    if (sign) {
      const hr = new Date(now.getTime() + 7 * 3600e3).getUTCHours();   // hour in GMT+7, whatever the visitor's zone
      const open = hr >= 8 && hr < 20;
      sign.textContent = open ? 'OPEN' : hw ? 'BOO' : 'CLOSED';   // Halloween night: the sign has a sense of humour
      sign.classList.toggle('is-closed', !open);
      sign.title = open ? 'Open 8:00–20:00 (GMT+7). Come on in.' : 'Closed — opens 8:00 (GMT+7). The door is never locked for readers, though.';
    }
  };
  update(); setInterval(update, 15000);

  /* Staff door: tap the sign 5 times within 2 seconds */
  if (sign && sign.dataset.door) {
    let taps = [];
    sign.addEventListener('click', () => {
      const now = Date.now();
      taps = taps.filter(t => now - t < 2000);
      taps.push(now);
      if (taps.length >= 5) location.href = sign.dataset.door;
    });
  }

  /* Fresh pages: GitHub Pages lets browsers keep pages for 10 minutes, so right after a story is
     published or edited a visitor could still see the old copy. Every public page carries the time
     its build ran; /freshness.json (fetched uncached) says when the newest build ran. If this copy is
     older, replace it once with a fresh one. */
  const fresh = document.querySelector('[data-freshness]');
  if (fresh && window.fetch) {
    const url = `${fresh.dataset.src}?t=${Date.now()}`;   // unique URL: skips browser and CDN caches
    fetch(url, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(async data => {
      if (!data) return;
      const shown = +fresh.dataset.built || 0, live = +data.built || 0;
      if (!live || live <= shown) return;
      const key = 'cafe.refreshed:' + location.pathname;
      // reload at most once per newer build, even if the CDN still hands back an old copy
      try { if (sessionStorage.getItem(key) === String(live)) return; sessionStorage.setItem(key, String(live)); } catch { return; }
      await fetch(location.href, { cache: 'reload' }).catch(() => {});   // replace the cached copy
      location.reload();
    }).catch(() => {});
  }

  /* Chalkboard pages: show the menu N stories at a time (?page=2). Without JS every story is listed. */
  const list = document.querySelector('[data-paginate]');
  const pager = document.querySelector('[data-chalk-pages]');
  if (list && pager) {
    const per = Math.max(1, +list.dataset.paginate || 10);
    const items = [...list.children];
    const pages = Math.ceil(items.length / per);
    if (pages > 1) {
      const link = (n, text, label) => {
        const a = document.createElement('a');
        a.href = n === 1 ? location.pathname : `?page=${n}`;
        a.textContent = text; a.dataset.page = n;
        if (label) a.setAttribute('aria-label', label);
        return a;
      };
      const off = text => Object.assign(document.createElement('span'), { textContent: text, className: 'is-off' });
      const show = (n, scroll) => {
        n = Math.min(pages, Math.max(1, n || 1));
        items.forEach((li, i) => { li.hidden = Math.floor(i / per) + 1 !== n; });
        pager.replaceChildren(n > 1 ? link(n - 1, '← Prev', 'Previous page') : off('← Prev'));
        for (let p = 1; p <= pages; p++) {
          const a = link(p, String(p), `Page ${p}`);
          if (p === n) a.setAttribute('aria-current', 'page');
          pager.append(a);
        }
        pager.append(n < pages ? link(n + 1, 'Next →', 'Next page') : off('Next →'));
        if (scroll) list.closest('.chalkboard').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        return n;
      };
      const fromUrl = () => +new URLSearchParams(location.search).get('page') || 1;
      pager.hidden = false;
      show(fromUrl(), false);
      pager.addEventListener('click', e => {
        const a = e.target.closest('a[data-page]');
        if (!a) return;
        e.preventDefault();
        const n = show(+a.dataset.page, true);
        history.pushState({ page: n }, '', n === 1 ? location.pathname : `?page=${n}`);
      });
      addEventListener('popstate', () => show(fromUrl(), false));
    }
  }

  /* Barista dialogue: a fresh line on every visit, picked from _data/barista.yml.
     Lines for the current time in Vietnam (morning / afternoon / evening / closed) come up more
     often; the last few lines shown are skipped so returning visitors hear something new.
     Clicking the box only skips the typing; a new line comes on the next visit or refresh. */
  const tw = document.querySelector('[data-typewriter]');
  if (tw) {
    const box = tw.closest('.dialogue');
    let data = {};
    try { data = JSON.parse(document.querySelector('[data-barista-lines]').textContent) || {}; } catch { /* keep the line in the HTML */ }
    const vnHour = new Date(Date.now() + 7 * 3600e3).getUTCHours();
    const period = vnHour >= 8 && vnHour < 11 ? 'morning' : vnHour >= 11 && vnHour < 17 ? 'afternoon' : vnHour >= 17 && vnHour < 20 ? 'evening' : 'closed';
    // when no rain is falling (snow, blossoms, leaves, a clear sky), the barista doesn't talk about rain, umbrellas or puddles
    const dry = list => (dryWeather ? list.filter(l => !/\b(rain|umbrella|puddle)/i.test(l)) : list);
    const anytime = dry(data.anytime || []), timely = dry(data[period] || []);
    // seasonal lines, in season only (the group in _data/barista.yml is named after the preview param)
    const festive = current ? data[current[0] === 'xmas' ? 'christmas' : current[0]] || [] : [];
    const all = [...anytime, ...timely, ...festive];
    const RECENT = 'cafe.barista.recent';
    const recent = (() => { try { return JSON.parse(localStorage.getItem(RECENT)) || []; } catch { return []; } })();
    const pick = () => {
      const fresh = list => list.filter(l => !recent.includes(l));
      const pool = festive.length && Math.random() < 0.45 ? fresh(festive)
        : timely.length && Math.random() < 0.4 ? fresh(timely) : [];
      const from = pool.length ? pool : fresh(all).length ? fresh(all) : all;
      const line = from[Math.floor(Math.random() * from.length)];
      recent.push(line);
      while (recent.length > Math.min(15, Math.floor(all.length / 2))) recent.shift();
      try { localStorage.setItem(RECENT, JSON.stringify(recent)); } catch { /* private mode */ }
      return line;
    };

    // a hidden copy of the longest line reserves the box height, so it never jumps between lines
    const ghost = document.createElement('span'); ghost.className = 'tw-ghost'; ghost.setAttribute('aria-hidden', 'true');
    const live = document.createElement('span'); live.className = 'tw-live'; live.setAttribute('aria-hidden', 'true');
    const sr = document.createElement('span'); sr.className = 'sr-only'; sr.setAttribute('aria-live', 'polite');
    const fallback = tw.textContent.trim();   // the line written in index.html (used if no data)
    ghost.textContent = all.concat(fallback).reduce((a, b) => (b.length > a.length ? b : a), '');
    tw.replaceChildren(ghost, live, sr);

    let full = '', i = 0, timer = null;
    const typing = () => timer !== null;
    const finish = () => { clearTimeout(timer); timer = null; live.textContent = full; live.classList.remove('is-typing'); };
    const step = () => {
      live.textContent = full.slice(0, ++i);
      if (i >= full.length) return finish();
      timer = setTimeout(step, /[.…,?!]/.test(full[i - 1]) ? 220 : 28);
    };
    const say = (line, delay) => {
      full = line; i = 0; sr.textContent = line;
      if (reduce) { live.textContent = line; return; }
      clearTimeout(timer); live.textContent = ''; live.classList.add('is-typing');
      timer = setTimeout(step, delay);
    };
    say(all.length ? pick() : fallback, 500);

    // clicking only skips the typing animation; a new line comes with the next visit/refresh
    if (box) box.addEventListener('click', () => { if (typing()) finish(); });
  }
})();
