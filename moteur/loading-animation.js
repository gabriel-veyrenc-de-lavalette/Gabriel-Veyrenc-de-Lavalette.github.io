/*!
 * Loading animation — by Alessio Lavigna (https://alessiolavigna.com)
 * MIT License. Please credit the creator in your legal pages with a link to https://alessiolavigna.com
 *
 * Desktop: the word rises letter by letter into masks with liquid ink that also merges with the mask
 *          edges (necks, bumps, pull), does a second round, then the letters fade out and the site appears.
 * Phones:  the text sits on a small rotating circle, then the same fade.
 * Shown once per session; add ?intro to replay it, ?nointro to skip it.
 */
(() => {
  const root = document.documentElement;
  const pre = document.querySelector('.preloader');
  if (!pre || !root.classList.contains('pl')) { pre?.remove(); return; }
  const EASE = { out: 'cubic-bezier(.16,1,.3,1)', in: 'cubic-bezier(.7,0,.84,0)' };
  const P = { letter: 900, stagger: 60, pause: 350, out: 600, wait: 50 };
  
  // Settings: override any value with window.LOADING_ANIMATION = { ink: {...}, ring: {...}, close: 600 }
  const USER = window.LOADING_ANIMATION || {};
  const TEXT = (pre.dataset.text || document.title).trim();
  const INK = { et: .045, dil: .006, blur: .028, st: .26, dt: .35, db: 0, ...USER.ink };
  const RING = { name: (pre.dataset.ring || TEXT + ' · '), kern: -.135, size: 6, radius: 8.5, blur: .028, turn: 9, hold: 1400, ...USER.ring };
  const CLOSE = USER.close || 600;
  const desk = matchMedia('(min-width:701px), (orientation:landscape)').matches;
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
  // Safari (and every browser on iPhone/iPad) skips SVG filters on GPU-animated elements.
  // There letters move with "top" and the rotation is written every frame: no GPU layers,
  // so the ink filter works.
  const ua = navigator.userAgent;
  const WK = /iP(hone|ad|od)/.test(ua) || (/Safari/.test(ua) && !/Chrome|Chromium|Edg|Android|Firefox/.test(ua)) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (WK) root.classList.add('pl-wk');
  // vertical move of a letter: v = fraction of its height (1.15 = 115%)
  const ty = (v, h) => WK ? { top: (v * h).toFixed(2) + 'px' } : { transform: `translateY(${v * 100}%)` };

  // wait for web fonts before measuring the letters (at most 1.5 s)
  const fontReady = Promise.race([document.fonts?.ready || Promise.resolve(), new Promise(r => setTimeout(r, 1500))]);
  fontReady.then(() => desk ? desktop() : mobile());

  // ---------------- Desktop ----------------
  function desktop() {
    const word = pre.querySelector('.preloader__word');
    const chars = [];
    let group = null;
    for (const c of TEXT) {
      if (c === ' ') { word.insertAdjacentHTML('beforeend', '<span class="pl-sp"></span>'); group = null; continue; }
      if (!group) { group = document.createElement('span'); group.className = 'pl-w'; word.append(group); }
      const m = document.createElement('span');
      m.className = 'pl-m';
      m.innerHTML = '<span class="pl-ch"><span class="pl-s"></span><span class="pl-i" aria-hidden="true"></span></span>';
      m.querySelector('.pl-s').textContent = c;
      m.querySelector('.pl-i').textContent = c;
      group.append(m);
      chars.push(m.firstChild);
    }
    const n = chars.length;
    const fs = parseFloat(getComputedStyle(word).fontSize);
    pre.querySelector('#pl-ink feGaussianBlur').setAttribute('stdDeviation', (fs * INK.blur).toFixed(2));

    // Pull near the edges: a displacement map stretches the part of the letter close to the edge towards it.
    // Not reliable in Safari: removed there, the ink stays.
    if (WK) { pre.querySelector('#pl-pull')?.remove(); pre.querySelector('#pl-ink feDisplacementMap')?.remove(); }
    else {
      const h = word.querySelector('.pl-w').offsetHeight, w = 6000;
      const stops = (from, depth, dir) => {
        const out = [];
        for (let k = 0; k <= 8; k++) { const t = k / 8; out.push([(from + dir * t * depth) / h, .5 + dir * .5 * Math.pow(1 - t, 2)]); }
        return out;
      };
      const top = stops(0, INK.dt * fs, 1), bottom = stops(h, INK.db * fs, -1).reverse();
      const all = [...top, [top.at(-1)[0] + .001, .5], [bottom[0][0] - .001, .5], ...bottom];
      const cv = document.createElement('canvas'); cv.width = 2; cv.height = Math.max(2, Math.round(h));
      const cx = cv.getContext('2d'), lg = cx.createLinearGradient(0, 0, 0, cv.height);
      all.forEach(([o, g]) => lg.addColorStop(Math.min(1, Math.max(0, o)), `rgb(128,${Math.round(g * 255)},128)`));
      cx.fillStyle = lg; cx.fillRect(0, 0, 2, cv.height);
      const img = pre.querySelector('#pl-pull');
      img.setAttribute('href', cv.toDataURL('image/png'));
      img.setAttribute('x', 0); img.setAttribute('y', 0); img.setAttribute('width', w); img.setAttribute('height', h);
      pre.querySelector('#pl-ink feDisplacementMap').setAttribute('scale', (2 * INK.st * fs).toFixed(1));
    }

    // 1. letters rise into their masks
    const hc = chars[0].offsetHeight;
    const ENTER = [{ offset: 0, ...ty(1.15, hc), easing: EASE.out }, { offset: 1, ...ty(0, hc) }];
    const EXIT = [{ offset: 0, ...ty(0, hc), easing: EASE.in }, { offset: 1, ...ty(-1.15, hc) }];
    chars.forEach((ch, i) => ch.animate(ENTER, { duration: P.letter, delay: i * P.stagger, fill: 'both' }));
    // 2. second round: each letter leaves at the top and comes back from below
    const second = (n - 1) * P.stagger + P.letter + P.pause;
    const loop = P.out + P.letter, split = P.out / loop;
    const remap = (fr, a, b) => fr.map(f => ({ ...f, offset: a + f.offset * (b - a) }));
    const ROLL = [...remap(EXIT, 0, split), ...remap(ENTER, split, 1)];
    chars.forEach((ch, i) => ch.animate(ROLL, { duration: loop, delay: second + i * P.stagger, fill: 'forwards' }));

    // bumps on the bottom edge: they reach for the incoming letter, hold it, then retract
    const rise = [[0, 0], [.22, 1], [.42, .88], [.82, 0], [1, 0]];
    const bump = (ch, delay) => {
      const mask = ch.parentNode, b = document.createElement('i');
      b.className = 'pl-bump';
      b.style.left = (mask.offsetLeft + mask.offsetWidth / 2) + 'px';
      mask.parentNode.append(b);
      const bh = .06 * fs;
      b.animate(rise.map(([offset, s]) => (WK ? { offset, height: (s * bh).toFixed(2) + 'px' } : { offset, transform: `translateX(-50%) scaleY(${s})` })),
        { duration: 760, delay, easing: 'cubic-bezier(.45,0,.25,1)', fill: 'both' });
    };
    chars.forEach((ch, i) => { bump(ch, i * P.stagger); bump(ch, second + i * P.stagger + P.out); });

    // 3. quick fade: the letters disappear and the site appears
    const fin = second + (n - 1) * P.stagger + loop + P.wait;
    Promise.all([loaded, new Promise(r => setTimeout(r, fin))]).then(close);
  }

  // ---------------- Mobile ----------------
  function mobile() {
    const stage = pre.querySelector('.preloader__stage');
    const wrap = document.createElement('div'); wrap.className = 'pl-ring-wrap'; stage.append(wrap);
    const ring = document.createElement('div'); ring.className = 'pl-ring'; wrap.append(ring);
    const W = innerWidth, Hh = innerHeight;
    const R = W * RING.radius / 100, fs = W * RING.size / 100;
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = `${getComputedStyle(ring).fontWeight} 100px ${getComputedStyle(ring).fontFamily}`;
    const NAME = RING.name, L = NAME.length;
    const one = [...NAME].map(c => (probe.measureText(c).width / 100 + RING.kern) * fs);
    const len = one.reduce((a, b) => a + b, 0), circ = 2 * Math.PI * R;
    // the text repeats to fill the circle; leftover space is shared between repeats
    const reps = Math.max(1, Math.floor(circ / len)), extra = Math.max(0, (circ - reps * len) / reps);
    const squeeze = Math.min(1, circ / (reps * len));
    const f = document.getElementById('pl-ring-ink'), ext = Math.ceil(R + fs * 1.5);
    f.querySelector('feGaussianBlur').setAttribute('stdDeviation', (fs * RING.blur).toFixed(2));
    f.setAttribute('x', -ext); f.setAttribute('y', -ext); f.setAttribute('width', 2 * ext); f.setAttribute('height', 2 * ext);
    const els = [];
    let acc = 0;
    for (let k = 0; k < reps; k++) [...NAME].forEach((c, i) => {
      const mid = acc + one[i] / 2; acc += one[i] + (i === L - 1 ? extra : 0);
      const s = document.createElement('span');
      s.style.fontSize = fs + 'px';
      s.style.width = (one[i] + fs * .5) + 'px';
      s.style.transform = `translate(-50%,-100%) rotate(${(mid * squeeze / Math.max(R, .1)).toFixed(4)}rad) translateY(${-R}px)`;
      s.innerHTML = '<i></i>'; s.firstChild.textContent = c;
      ring.append(s); els.push(s.firstChild);
    });
    const stagger = Math.max(12, 45 * 18 / els.length), hi = els[0].offsetHeight;
    if (WK) {
      // Safari: ink on the still wrapper, rotation written every frame
      const t0 = performance.now();
      const spin = now => { if (!pre.isConnected) return; ring.style.transform = `rotate(${(-(now - t0) / (RING.turn * 1000) * 360) % 360}deg)`; requestAnimationFrame(spin); };
      requestAnimationFrame(spin);
    }
    els.forEach((el, i) => el.animate([ty(1.15, hi), ty(0, hi)],
      { duration: P.letter, delay: i * stagger, easing: EASE.out, fill: 'forwards' }));
    const closeAt = els.length * stagger + P.letter + RING.hold;
    Promise.all([loaded, new Promise(r => setTimeout(r, closeAt))]).then(close);
  }

  // ---------------- Fade out ----------------
  function close() {
    root.classList.add('pl-reveal');
    pre.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CLOSE, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = () => setTimeout(finish, 400);
  }

  function finish() {
    root.classList.remove('pl', 'pl-reveal');
    pre.remove();
    try { sessionStorage.setItem('pl-done', '1'); } catch {}
  }
})();
