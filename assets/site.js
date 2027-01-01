/* Hundeschule Balu: Scroll-Regie ohne externe Bibliotheken.
   Jede Szene bekommt ihren Fortschritt p (0 bis 1) und zeichnet daraus genau ein Bild. */
(() => {
  const root = document.documentElement;
  const motion = root.classList.contains('motion');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const klemme = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const teil = (p, a, b) => klemme((p - a) / (b - a));
  const sanft = t => t * t * (3 - 2 * t);
  const aus = t => 1 - (1 - t) ** 3;
  const setze = (el, transform, opacity) => {
    if (transform != null) el.style.transform = transform;
    if (opacity != null) { el.style.opacity = opacity; el.style.visibility = opacity < .01 ? 'hidden' : ''; }
  };

  let vw = innerWidth, vh = innerHeight;
  const regie = {};

  /* 1. Auftakt: Kamerafahrt in das Auge. Zwei Leinwände, der Titel liegt dazwischen. */
  regie.auftakt = el => {
    const [hinten, vorn] = $$('canvas', el), titel = $('.riesig', el), worte = $('.worte', el), schatten = $('.schatten', el);
    const AUGE = { x: .4672, y: .6091 };
    const NAH = { x: 1680 / 5184, y: 1620 / 3456, w: 1500 / 5184, h: 1000 / 3456 };
    const breit = Math.max(vw, vh * 1.5) * Math.min(devicePixelRatio, 2) > 1500 ? 2880 : 1440;
    const lade = src => { const i = new Image(); i.src = src; i.decode().catch(() => {}).then(() => zeichne(letztes)); return i; };
    const foto = lade(`assets/img/hero-${breit}.webp`), hund = lade(`assets/img/hero-cut-${breit}.webp`), auge = lade('assets/img/eye.webp');
    const kh = hinten.getContext('2d'), kv = vorn.getContext('2d');
    let letztes = 0, start = 0, auftritt = motion ? 0 : 1;

    const zeichne = p => {
      letztes = p;
      const dpr = Math.min(devicePixelRatio || 1, 2), b = el.firstElementChild.clientWidth, h = el.firstElementChild.clientHeight;
      for (const c of [hinten, vorn]) if (c.width !== Math.round(b * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(b * dpr); c.height = Math.round(h * dpr); }
      kh.setTransform(dpr, 0, 0, dpr, 0, 0); kv.setTransform(dpr, 0, 0, dpr, 0, 0);
      kv.clearRect(0, 0, b, h);

      const hoch = b < h || b <= 760;
      const W = Math.max(b, h * 1.5), H = W / 1.5;
      const x0 = (b - W) * (hoch ? .572 : .5), y0 = (h - H) * (hoch ? .5 : .28);
      const fahrt = sanft(teil(p, .06, .8));
      const s = Math.exp(Math.log(8.5) * fahrt) * mix(1.1, 1, aus(auftritt));
      const k = 1 - 1 / s;
      const ax = mix(x0 + AUGE.x * W, b / 2, k), ay = mix(y0 + AUGE.y * H, h / 2, k);
      const x = ax - AUGE.x * W * s, y = ay - AUGE.y * H * s, w = W * s, g = H * s;

      if (foto.complete && foto.naturalWidth) kh.drawImage(foto, x, y, w, g);
      if (hund.complete && hund.naturalWidth) kv.drawImage(hund, x, y, w, g);
      /* Das scharfe Augenbild liegt schon beim Auftritt unsichtbar bereit, damit die Fahrt nicht stockt. */
      if ((s > 1.35 || auftritt < 1) && auge.complete && auge.naturalWidth) {
        kv.globalAlpha = Math.max(.004, teil(s, 1.35, 2.2));
        kv.drawImage(auge, x + NAH.x * w, y + NAH.y * g, NAH.w * w, NAH.h * g);
        kv.globalAlpha = 1;
      }
      /* Die Pupille weitet sich, bis alles schwarz ist. */
      const dunkel = teil(p, .7, .96);
      if (dunkel > 0) {
        const r = Math.max(1, Math.hypot(b, h) * .82 * dunkel ** 2.1);
        const v = kv.createRadialGradient(ax, ay, 0, ax, ay, r);
        v.addColorStop(0, `rgba(0,0,0,${teil(dunkel, 0, .16)})`); v.addColorStop(.72, `rgba(0,0,0,${teil(dunkel, 0, .16)})`); v.addColorStop(1, 'rgba(0,0,0,0)');
        kv.fillStyle = v; kv.fillRect(0, 0, b, h);
        if (dunkel >= 1) { kv.fillStyle = '#000'; kv.fillRect(0, 0, b, h); }
      }
      setze(titel, `translateY(${-fahrt * 34}vh) scale(${mix(1, s, .5)})`, 1 - teil(p, .12, .3));
      setze(worte, `translateY(${-teil(p, 0, .2) * 70}px)`, 1 - teil(p, .03, .16));
      setze(schatten, null, 1 - teil(p, .06, .3));
    };
    if (motion) {
      const lauf = t => { if (!foto.complete) return requestAnimationFrame(lauf); start ||= t; auftritt = klemme((t - start) / 1900); zeichne(letztes); if (auftritt < 1) requestAnimationFrame(lauf); };
      requestAnimationFrame(lauf);
    }
    return { ruhe: 0, zeichne, ton: () => 'dunkel' };
  };

  /* 2. Wörter leuchten nacheinander auf */
  regie.leuchten = el => {
    const worte = [];
    const teile = knoten => [...knoten.childNodes].forEach(n => {
      if (n.nodeType !== 3) return teile(n);
      const f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(w => {
        if (!w.trim()) return f.append(w ? ' ' : '');
        const s = document.createElement('span'); s.className = 'wort'; s.textContent = w; worte.push(s); f.append(s);
      });
      n.replaceWith(f);
    });
    if (motion) teile($('p', el));
    const ton = el.classList.contains('nacht') ? 'dunkel' : 'hell';
    return { ruhe: 1, ton: () => ton, zeichne: p => {
      const q = teil(p, .06, .8) * (worte.length + 5);
      worte.forEach((w, i) => { w.style.opacity = mix(.16, 1, klemme((q - i) / 5)); });
    } };
  };

  /* 3. Zwei Hunde laufen aufeinander zu, dann erscheint der Strand um sie herum */
  regie.begegnung = el => {
    const [links, rechts] = $$('.hund', el), foto = $('.foto', el), see = $('.see', el), schleier = $('.schleier', el), buehne = el.firstElementChild, dunkel = $('.dunkelschrift', el), licht = $('.licht', el);
    let da = 1;
    return { ruhe: 1, ton: () => da > .5 ? 'dunkel' : 'hell', zeichne: p => {
      if (motion) { const r = 40 * (1 - teil(p, 0, .05)); buehne.style.borderRadius = `${r}px ${r}px 0 0`; }
      const n = 1 - aus(teil(p, .02, .56)), schritt = Math.sin(teil(p, .02, .56) * Math.PI * 6) * n * 9;
      links.style.transform = `translate(${-62 * n}vw, ${schritt}px) rotate(${-2.5 * n}deg)`;
      rechts.style.transform = `translate(${62 * n}vw, ${-schritt}px) rotate(${2.5 * n}deg)`;
      da = sanft(teil(p, .54, .76));
      setze(foto, `scale(${mix(1.07, 1, da)})`, da);
      setze(see, null, da); setze(schleier, null, da);
      setze(licht, null, da); setze(dunkel, null, 1 - da);
    } };
  };

  /* 4. Der Rahmen wächst auf volle Größe, dann kommt die Farbe */
  regie.vertrauen = el => {
    const rahmen = $('.rahmen', el), farbe = $('.farbe', el), sw = $('.sw', el), [eins, zwei] = $$('h2 span', el);
    let auf = 1;
    return { ruhe: 1, ton: () => auf > .9 ? 'dunkel' : 'hell', zeichne: p => {
      auf = sanft(teil(p, 0, .36));
      const r = 1 - auf;
      rahmen.style.clipPath = r ? `inset(${15 * r}vh ${(vw > 760 ? 21 : 9) * r}vw round ${44 * r}px)` : 'none';
      const bw = el.firstElementChild.clientWidth, bh = el.firstElementChild.clientHeight, W = Math.max(bw, bh * 4 / 3), H = W * .75;
      const x = (bw - W) * .6 + .66 * W, y = (bh - H) * .6 + .28 * H, f = sanft(teil(p, .42, .84));
      farbe.style.clipPath = f >= 1 ? 'none' : `circle(${f * Math.hypot(bw, bh)}px at ${x}px ${y}px)`;
      const z = `scale(${mix(1.18, 1, aus(teil(p, 0, .84)))})`;
      farbe.style.transform = sw.style.transform = z;
      farbe.style.transformOrigin = sw.style.transformOrigin = `${x}px ${y}px`;
      if (f < 1) farbe.style.clipPath = `circle(${f * Math.hypot(bw, bh)}px at ${x}px ${y}px)`;
      setze(eins, `translateY(${(1 - aus(teil(p, .24, .42))) * 60}px)`, teil(p, .24, .4));
      setze(zwei, `translateY(${(1 - aus(teil(p, .48, .68))) * 60}px)`, teil(p, .48, .66));
    } };
  };

  /* 5. Kurse: jedes Kapitel schiebt sich über das vorige */
  const KMAX = 3.35;
  regie.kurse = el => {
    const kapitel = $$('.kapitel', el).map(k => ({ k, bild: $('.bild', k), img: $('img', k), text: $('.text', k) }));
    const chips = $$('.chips a', el), daumen = $('.chips i', el);
    let aktiv = -1;
    const waehle = i => {
      chips.forEach((c, n) => n === i ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'));
      daumen.style.width = chips[i].offsetWidth + 'px'; daumen.style.transform = `translateX(${chips[i].offsetLeft}px)`;
      aktiv = i;
    };
    chips.forEach((c, i) => c.addEventListener('click', e => {
      e.preventDefault();
      scrollTo({ top: el.getBoundingClientRect().top + scrollY + (i ? i + .12 : 0) / KMAX * (el.offsetHeight - vh), behavior: 'smooth' });
    }));
    return { ruhe: null, ton: () => 'dunkel', neu: () => { aktiv = -1; }, zeichne: p => {
      const x = p * KMAX;
      kapitel.forEach(({ k, bild, img, text }, i) => {
        const rein = i ? sanft(teil(x, i - .62, i)) : 1, raus = i < 3 ? sanft(teil(x, i + .38, i + 1)) : 0;
        k.style.visibility = rein <= 0 || raus >= 1 ? 'hidden' : '';
        if (i) k.style.clipPath = rein >= 1 ? 'none' : `inset(${(1 - rein) * 100}% ${(1 - rein) * 7}% 0 round ${(1 - rein) * 70}px)`;
        bild.style.transform = `scale(${1 - raus * .1})`;
        bild.style.borderRadius = raus ? `${raus * 46}px` : '';
        bild.style.opacity = 1 - raus * .55;
        img.style.transform = `translateY(${(1 - rein) * 22 - raus * 5}%) scale(${mix(1.22, 1.02, rein)})`;
        const an = i ? aus(teil(x, i - .22, i + .04)) : 1, ab = i < 3 ? teil(x, i + .4, i + .62) : 0;
        setze(text, `translateY(${(1 - an) * 90 - ab * 70}px)`, an * (1 - ab));
      });
      const jetzt = klemme(Math.round(x), 0, 3);
      if (jetzt !== aktiv) waehle(jetzt);
    } };
  };

  /* 7. Finale: der Hund taucht vor der Schrift auf */
  regie.finale = el => {
    const hund = $('.hund', el), zeilen = $$('h2 span', el), worte = $('.worte', el);
    return { ruhe: 1, ton: () => 'hell', frueh: true, zeichne: p => {
      const a = aus(teil(p, .1, .8));
      hund.style.transform = `translateY(${(1 - a) * 62}%) scale(${mix(.94, 1, a)})`;
      zeilen.forEach((z, i) => { const t = aus(teil(p, .12 + i * .1, .55 + i * .1)); setze(z, `translateY(${(1 - t) * 90}px)`, t); });
      setze(worte, `translateY(${(1 - aus(teil(p, .55, .85))) * 50}px)`, teil(p, .55, .8));
    } };
  };

  /* Über mich: der Titel sinkt wie die Sonne hinter den Hund */
  regie.meer = el => {
    const rahmen = $('.rahmen', el), [hinten, vorn] = $$('img', el), titel = $('h1', el), worte = $('.worte', el);
    let klein = 0;
    return { ruhe: 0, ton: () => klein > .5 ? 'hell' : 'dunkel', zeichne: p => {
      const t = sanft(teil(p, 0, .72));
      hinten.style.transform = `scale(${mix(1, 1.06, t)})`;
      vorn.style.transform = `scale(${mix(1, 1.34, t)})`;
      setze(titel, `translateY(${t * 46}vh) scale(${mix(1, .9, t)})`, 1 - teil(p, .5, .72));
      setze(worte, `translateY(${-teil(p, 0, .2) * 60}px)`, 1 - teil(p, .03, .16));
      klein = sanft(teil(p, .66, 1));
      rahmen.style.clipPath = klein ? `inset(${klein * 15}vh ${klein * (vw > 760 ? 14 : 7)}vw round ${klein * 44}px)` : 'none';
    } };
  };

  regie.philosophie = el => {
    const hund = $('.hund', el), titel = $('h2', el), punkte = $$('li', el);
    return { ruhe: 1, ton: () => 'hell', frueh: true, zeichne: p => {
      const a = aus(teil(p, .08, .5));
      hund.style.transform = `translateX(${(1 - a) * -70}%)`;
      setze(titel, `translateY(${(1 - aus(teil(p, .22, .46))) * 60}px)`, teil(p, .22, .42));
      punkte.forEach((l, i) => { const t = teil(p, .42 + i * .13, .56 + i * .13); setze(l, `translateY(${(1 - aus(t)) * 40}px)`, t); });
    } };
  };

  regie.pfoten = el => {
    const hund = $('.hund', el), titel = $('h2', el), rest = $$('.links, .rechts', el), boden = $('.boden', el);
    return { ruhe: 1, ton: () => 'hell', frueh: true, zeichne: p => {
      const t = aus(teil(p, .1, .5)), a = aus(teil(p, .3, .78));
      setze(titel, `translateY(${(1 - t) * 30}vh) scale(${mix(.86, 1, t)})`, t);
      hund.style.transform = `translateY(${(1 - a) * 130}%)`;
      setze(boden, `scale(${mix(.4, 1, teil(p, .6, .8))})`, teil(p, .6, .8));
      rest.forEach(r => setze(r, `translateY(${(1 - aus(teil(p, .66, .9))) * 40}px)`, teil(p, .66, .86)));
    } };
  };

  /* Szenen einsammeln */
  const szenen = $$('[data-szene]').map(el => ({ el, ...regie[el.dataset.szene](el) }));
  const kopf = $('.kopf');
  const flaechen = $$('[data-ton]');
  const schweber = motion ? $$('[data-schweben]').map(el => ({ el, eltern: el.parentElement })) : [];
  const kacheln = motion ? $$('.kachel') : [];
  const zahlen = motion ? $$('[data-zahl]').map(el => ({ el, ziel: +el.dataset.zahl, nach: el.dataset.nach || '' })) : [];

  let weich = scrollY, zeit = 0, laeuft = false;

  const miss = () => {
    vw = innerWidth; vh = innerHeight;
    const o = scrollY, lage = el => { const r = el.getBoundingClientRect(); return [r.top + o, r.height]; };
    szenen.forEach(s => { [s.top, s.h] = lage(s.el); s.neu?.(); s.p = null; });
    flaechen.forEach(f => { f.lage = lage(f); });
    schweber.forEach(s => { [s.top, s.h] = lage(s.eltern); });
    kacheln.forEach(k => { k.style.transform = ''; });
    kacheln.forEach(k => { k.lage = lage(k); });
    zahlen.forEach(z => { [z.top, z.h] = lage(z.el); });
  };

  const bild = y => {
    let ton = null;
    const linie = y + 42;
    for (const s of szenen) {
      if (motion) {
        /* „frueh“: die Szene beginnt schon, während sie von unten hereinkommt */
        const an = s.frueh ? s.top - vh * .75 : s.top, p = klemme((y - an) / (s.top + s.h - vh - an));
        if (p !== s.p && s.top < y + vh * 1.6 && s.top + s.h > y - vh * .6 || s.p == null) s.zeichne(p);
        s.p = p;
      } else if (s.p == null && s.ruhe != null) { s.zeichne(s.ruhe); s.p = s.ruhe; }
      if (linie >= s.top && linie < s.top + s.h) ton = s.ton();
    }
    for (const f of flaechen) if (linie >= f.lage[0] && linie < f.lage[0] + f.lage[1]) ton = f.dataset.ton;
    kopf.classList.toggle('dunkel', ton === 'dunkel');

    for (const s of schweber) if (s.top < y + vh && s.top + s.h > y) s.el.style.transform = `translateY(${mix(-7, 7, klemme((y + vh - s.top) / (vh + s.h)))}%)`;
    for (const k of kacheln) {
      const t = aus(klemme((y + vh - k.lage[0]) / (vh * .46)));
      k.style.transform = t < 1 ? `translateY(${(1 - t) * 110}px) rotateX(${(t - 1) * 26}deg) scale(${mix(.9, 1, t)})` : '';
    }
    for (const z of zahlen) {
      const t = aus(klemme((y + vh * .98 - z.top) / (vh * .34))), n = Math.round(z.ziel * t);
      if (n !== z.n) { z.el.textContent = n + z.nach; z.n = n; }
    }
  };

  const takt = t => {
    const dt = Math.min(64, t - zeit || 16); zeit = t;
    const ziel = scrollY, rest = ziel - weich;
    weich = motion && Math.abs(rest) > .3 ? weich + rest * (1 - Math.exp(-dt / 95)) : ziel;
    bild(weich);
    if (weich !== ziel) requestAnimationFrame(takt); else laeuft = false;
  };
  const los = () => { if (!laeuft) { laeuft = true; zeit = performance.now(); requestAnimationFrame(takt); } };

  addEventListener('scroll', los, { passive: true });
  let breite = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== breite || innerHeight > vh || innerWidth > 760) { breite = innerWidth; miss(); los(); } });
  addEventListener('load', () => { miss(); weich = scrollY; los(); });
  new ResizeObserver(() => { miss(); los(); }).observe(document.body);
  miss(); bild(weich);

  /* Fotos fertig entpacken, bevor sie ins Bild kommen: so ruckelt nichts */
  const vor = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { vor.unobserve(e.target); $$('img', e.target).forEach(i => { i.loading = 'eager'; i.decode().catch(() => {}); }); } }), { rootMargin: '220% 0px' });
  $$('main section').forEach(e => vor.observe(e));

  /* Sanftes Einblenden */
  if (motion) {
    const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('da'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.sanft').forEach(e => io.observe(e));
  }

  /* Menü auf dem Handy */
  const knopf = $('.menue');
  const menue = auf => { kopf.classList.toggle('offen', auf); knopf.setAttribute('aria-expanded', auf); knopf.setAttribute('aria-label', auf ? 'Menü schließen' : 'Menü öffnen'); };
  knopf.addEventListener('click', () => menue(!kopf.classList.contains('offen')));
  $$('.wege a').forEach(a => a.addEventListener('click', () => menue(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') menue(false); });

  $$('[data-jahr]').forEach(e => { e.textContent = new Date().getFullYear(); });
})();
