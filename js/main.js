/* Les Lunettes de l'Atelier — interactions */
(() => {
  document.documentElement.classList.add('js');

  /* Liens de l'ancien site (#magasin, #services…) vers les nouvelles sections */
  const OLD = { '#magasin': '#boutique', '#services': '#boutique', '#galerie': '#creations', '#contacts': '#contact' };
  if (OLD[location.hash]) {
    const to = OLD[location.hash];
    history.replaceState(null, '', to);
    window.addEventListener('load', () => document.querySelector(to)?.scrollIntoView());
  }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Textes de l'interface, en français ou en anglais selon la page */
  const EN = document.documentElement.lang === 'en';
  const T = EN ? {
    menuOpen: 'Open menu', menuClose: 'Close menu',
    open: 'Open now', closed: 'Closed now', saturday: 'Today: by appointment',
    mapTitle: 'Map to the shop',
    missing: 'Please fill in the highlighted fields.',
    sending: 'Sending…', send: 'Send my request',
    thanks: '<h3>Thank you!</h3><p>Your request has been sent.<br>Harold or Élise will call you back shortly to confirm your appointment.</p>',
    error: 'Sending failed. Please call us on <a href="tel:+33493332715">+33 4 93 33 27 15</a> or write to <a href="mailto:lunettesdelatelier@gmail.com">lunettesdelatelier@gmail.com</a>.',
    see: (k) => `Show item ${k}`,
  } : {
    menuOpen: 'Ouvrir le menu', menuClose: 'Fermer le menu',
    open: 'Ouvert en ce moment', closed: 'Fermé en ce moment', saturday: 'Aujourd\'hui : sur rendez-vous',
    mapTitle: 'Plan d\'accès à la boutique',
    missing: 'Merci de compléter les champs indiqués.',
    sending: 'Envoi en cours…', send: 'Envoyer ma demande',
    thanks: '<h3>Merci !</h3><p>Votre demande est bien partie.<br>Harold ou Élise vous rappelle très vite pour confirmer votre rendez-vous.</p>',
    error: 'L\'envoi n\'a pas fonctionné. Appelez-nous au <a href="tel:+33493332715">04 93 33 27 15</a> ou écrivez à <a href="mailto:lunettesdelatelier@gmail.com">lunettesdelatelier@gmail.com</a>.',
    see: (k) => `Voir l'élément ${k}`,
  };
  const ROOT = EN ? '../' : '';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* En-tête compact + barre mobile */
  const header = $('#header');
  const mobilebar = $('.mobilebar');
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-small', y > 40);
    if (mobilebar) mobilebar.classList.toggle('is-visible', y > window.innerHeight * 0.6);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Menu mobile */
  const burger = $('#burger');
  const nav = $('#nav');
  const closeNav = () => { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', T.menuOpen); };
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? T.menuClose : T.menuOpen);
  });
  $$('a', nav).forEach((a) => a.addEventListener('click', closeNav));

  /* Lien actif selon la section visible */
  const links = $$('.nav a[href^="#"]');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => spy.observe(s));

  /* Apparitions au défilement, en cascade */
  const groups = new Map();
  $$('.reveal').forEach((el) => {
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    groups.set(p, i + 1);
    el.style.setProperty('--d', Math.min(i * 0.08, 0.5) + 's');
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
  // l'accueil apparaît tout de suite, sans attendre le défilement
  requestAnimationFrame(() => $$('.hero .reveal').forEach((el) => el.classList.add('is-in')));

  /* Compteurs */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target;
      const end = +el.dataset.count;
      const pre = el.dataset.prefix || '';
      const suf = el.dataset.suffix || '';
      const start = end > 1000 ? end - 40 : 0;
      if (reduce) return;
      const t0 = performance.now();
      const dur = 1600;
      const step = (t) => {
        const k = Math.min((t - t0) / dur, 1);
        const v = Math.round(start + (end - start) * (1 - Math.pow(1 - k, 3)));
        el.textContent = pre + v + suf;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* Parallaxe légère de la photo d'accueil */
  const par = $('[data-parallax] img');
  if (par && !reduce) {
    const f = parseFloat(par.parentElement.dataset.parallax);
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.2) par.style.transform = `translateY(${-y * f}px)`;
        ticking = false;
      });
    }, { passive: true });
    par.addEventListener('animationend', () => { par.style.animation = 'none'; });
  }

  /* Carrousel des créations : glisser, flèches, barre de progression */
  $$('[data-carousel]').forEach((root) => {
    const track = $('.carousel__track', root);
    const bar = $('.carousel__bar span', root);
    const cardW = () => ($('.card', track)?.getBoundingClientRect().width || 300) + 24;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      const ratio = track.clientWidth / track.scrollWidth;
      bar.style.width = (ratio * 100) + '%';
      bar.style.transform = `translateX(${max > 0 ? (track.scrollLeft / max) * ((1 - ratio) / ratio) * 100 : 0}%)`;
    };
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    $('[data-prev]', root).addEventListener('click', () => track.scrollBy({ left: -cardW(), behavior: 'smooth' }));
    $('[data-next]', root).addEventListener('click', () => track.scrollBy({ left: cardW(), behavior: 'smooth' }));
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: cardW(), behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -cardW(), behavior: 'smooth' }); }
    });
    // glisser à la souris (le tactile défile nativement)
    let down = false, sx = 0, sl = 0, moved = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 4) { moved = true; track.classList.add('is-drag'); }
      track.scrollLeft = sl - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      track.classList.remove('is-drag');
      if (moved) {
        track.dataset.dragged = '1';
        setTimeout(() => { delete track.dataset.dragged; }, 50);
        const w = cardW();
        track.scrollTo({ left: Math.round(track.scrollLeft / w) * w, behavior: 'smooth' });
      }
    });
    // défilement automatique doux tant qu'on n'interagit pas
    if (!reduce) {
      let timer = null;
      const start = () => { stop(); timer = setInterval(() => {
        const max = track.scrollWidth - track.clientWidth - 4;
        track.scrollTo({ left: track.scrollLeft >= max ? 0 : track.scrollLeft + cardW(), behavior: 'smooth' });
      }, 4200); };
      const stop = () => { clearInterval(timer); timer = null; };
      ['pointerenter', 'focusin', 'touchstart'].forEach((ev) => root.addEventListener(ev, stop, { passive: true }));
      root.addEventListener('pointerleave', start);
      new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.3 }).observe(root);
    }
  });

  /* Comparateur avant / après */
  $$('[data-compare]').forEach((c) => {
    const input = $('input', c);
    const set = () => c.style.setProperty('--pos', input.value + '%');
    input.addEventListener('input', set);
    set();
  });

  /* Vidéos : lecture au clic, une seule à la fois */
  const reels = $$('.reel');
  reels.forEach((r) => {
    const v = $('video', r);
    const b = $('.reel__play', r);
    const toggle = () => {
      if (v.paused) {
        reels.forEach((o) => { if (o !== r) { $('video', o).pause(); o.classList.remove('is-playing'); } });
        v.muted = false;
        v.play();
        r.classList.add('is-playing');
      } else {
        v.pause();
        r.classList.remove('is-playing');
      }
    };
    b.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
  });

  /* Carte Google Maps chargée à la demande (pas de cookies tiers avant le clic) */
  const mapBtn = $('.map__load');
  if (mapBtn) mapBtn.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://www.google.com/maps?q=' + encodeURIComponent("Les Lunettes de l'Atelier, 7 avenue de l'Estérel, 06160 Juan-les-Pins") + '&z=16&output=embed';
    f.title = T.mapTitle;
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    $('#map').appendChild(f);
    mapBtn.remove();
  });

  /* Ouvert / fermé en ce moment (heure de Paris) */
  const now = $('#ouvert');
  if (now) {
    try {
      const parts = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
      const get = (t) => parts.find((p) => p.type === t)?.value;
      const day = get('weekday').replace('.', '');
      const m = (+get('hour')) * 60 + (+get('minute'));
      const weekday = ['lun', 'mar', 'mer', 'jeu', 'ven'].includes(day);
      const open = weekday && ((m >= 570 && m < 750) || (m >= 870 && m < 1110));
      now.textContent = open ? T.open : (day === 'sam' ? T.saturday : T.closed);
      if (!open) now.style.setProperty('--dot', '#e6a96b');
      now.hidden = false;
    } catch (e) { /* rien */ }
  }

  /* Formulaire de rendez-vous */
  const form = $('#form-rdv');
  if (form) {
    const status = $('.form__status', form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.className = 'form__status';
      let ok = true;
      $$('[required]', form).forEach((f) => {
        const bad = f.type === 'checkbox' ? !f.checked : !f.value.trim();
        f.classList.toggle('is-invalid', bad);
        if (bad) ok = false;
      });
      const tel = form.telephone.value.replace(/[^\d+]/g, '');
      if (tel && tel.length < 9) { form.telephone.classList.add('is-invalid'); ok = false; }
      if (!ok) { status.textContent = T.missing; status.classList.add('err'); return; }
      const btn = $('button[type=submit]', form);
      btn.disabled = true;
      btn.textContent = T.sending;
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.message || 'Erreur');
        form.classList.add('is-sent');
        form.innerHTML = T.thanks;
      } catch (err) {
        btn.disabled = false;
        btn.textContent = T.send;
        status.innerHTML = T.error;
        status.classList.add('err');
      }
    });
    form.addEventListener('input', (e) => e.target.classList.remove('is-invalid'));
  }

  /* Popup presse : articles, photos et reportages */
  const P = ROOT + 'img/presse/', V = ROOT + 'video/presse/';
  const PRESS = {
    // Chaque texte : [français, anglais]
    elle: { source: ['Presse magazine', 'Magazine'], title: ['ELLE', 'ELLE'], items: [
      { img: P + 'elle-2018-ete.webp', cap: ['ELLE, été 2018 : « Où trouver de belles solaires ? », les Parasol en bonne place. © ELLE', 'ELLE, summer 2018: “Where to find beautiful sunglasses?”, featuring Parasol. © ELLE'] },
      { img: P + 'elle-2018-11-couverture.webp', cap: ['ELLE Côte d\'Azur, novembre 2018. © ELLE', 'ELLE Côte d\'Azur, November 2018. © ELLE'] },
      { img: P + 'elle-2018-11-article.webp', cap: ['ELLE Côte d\'Azur, novembre 2018 : « Un lunetier appliqué », portrait d\'Harold Blot. © ELLE', 'ELLE Côte d\'Azur, November 2018: “A dedicated eyewear maker”, a portrait of Harold Blot. © ELLE'] },
      { img: P + 'elle-2020-07-couverture.webp', cap: ['ELLE Côte d\'Azur, été 2020. © ELLE', 'ELLE Côte d\'Azur, summer 2020. © ELLE'] },
      { img: P + 'elle-2020-07-article.webp', cap: ['ELLE Côte d\'Azur, juillet 2020 : les solaires Parasol dans le « Summer dressing ». © ELLE', 'ELLE Côte d\'Azur, July 2020: Parasol sunglasses in the “Summer dressing” pages. © ELLE'] },
    ] },
    nicematin: { source: ['Presse régionale', 'Regional press'], title: ['Nice-Matin', 'Nice-Matin'], items: [
      { img: P + 'nicematin-2017-cannes.webp', cap: ['Nice-Matin, 22 mai 2017 : « Des lunettes clin d\'œil au Festival de Cannes ». © Nice-Matin', 'Nice-Matin, 22 May 2017: a playful pair of glasses for the Cannes Film Festival. © Nice-Matin'] },
      { img: P + 'nicematin-2018-une.webp', cap: ['Nice-Matin Antibes, 7 avril 2018 : la une consacrée aux Journées des Métiers d\'Art. © Nice-Matin', 'Nice-Matin Antibes, 7 April 2018: front page on the European Craft Days. © Nice-Matin'] },
      { img: P + 'nicematin-2018-dossier.webp', cap: ['Nice-Matin, 9 avril 2018 : le dossier du jour sur les talents antibois, avec Harold Blot. © Nice-Matin', 'Nice-Matin, 9 April 2018: feature on Antibes talents, with Harold Blot. © Nice-Matin'] },
      { img: P + 'nicematin-2018-parasol.webp', cap: ['Nice-Matin, août 2018 : « Le projet Parasol fait appel aux clins d\'œil solidaires ». © Nice-Matin', 'Nice-Matin, August 2018: the Parasol crowdfunding project. © Nice-Matin'] },
      { img: P + 'nicematin-2020-opticiens.webp', cap: ['Nice-Matin, mai 2020 : « Les opticiens azuréens y voient un peu plus clair ». © Nice-Matin', 'Nice-Matin, May 2020: Riviera opticians reopen after lockdown. © Nice-Matin'] },
    ] },
    france3: { source: ['Télévision', 'Television'], title: ['France 3 Côte d\'Azur', 'France 3 Côte d\'Azur'], items: [
      { video: V + 'france3-2019.mp4', cap: ['Reportage du journal de France 3 Côte d\'Azur, avril 2019 (version courte). © France Télévisions', 'France 3 Côte d\'Azur news report, April 2019 (short version, in French). © France Télévisions'] },
    ] },
    azurtv: { source: ['Télévision', 'Television'], title: ['Azur TV', 'Azur TV'], items: [
      { video: V + 'azur-tv.mp4', cap: ['« Rencontre avec » : Harold et son atelier dans l\'émission d\'Azur TV. © Azur TV', '“Rencontre avec”: Harold and his workshop on Azur TV (in French). © Azur TV'] },
    ] },
    cannes: { source: ['70e Festival de Cannes', '70th Cannes Film Festival'], title: ['Une monture sur les marches', 'A frame on the red carpet'], items: [
      { img: P + 'cannes-2017-creation.webp', cap: ['La monture créée pour la 70e édition du Festival : 20 heures de travail, dorée à la main.', 'The frame made for the Festival\'s 70th edition: 20 hours of work, gilded by hand.'] },
      { img: P + 'cannes-2017-marches.webp', cap: ['Sur les marches du Palais des Festivals, le 23 mai 2017.', 'On the steps of the Palais des Festivals, 23 May 2017.'] },
      { img: P + 'cannes-2017-article.webp', cap: ['Nice-Matin, édition de Cannes, 23 mai 2017. © Nice-Matin', 'Nice-Matin, Cannes edition, 23 May 2017. © Nice-Matin'] },
    ] },
    silmo: { source: ['Salon mondial de l\'optique', 'World optics trade fair'], title: ['SILMO Paris', 'SILMO Paris'], items: [
      { img: P + 'silmo-2023.webp', cap: ['SILMO 2023 : Harold expose sur le stand de l\'école des MOF Lunetiers (Design Challenge).', 'SILMO 2023: Harold exhibits on the stand of the MOF eyewear makers\' school (Design Challenge).'] },
      { video: V + 'silmo-2025.mp4', cap: ['Retour en images sur le SILMO 2025.', 'Highlights from SILMO 2025.'] },
    ] },
    jema: { source: ['Atelier ouvert', 'Open workshop'], title: ['Journées Européennes des Métiers d\'Art', 'European Craft Days'], items: [
      { video: V + 'jema-2018.mp4', cap: ['Journées Européennes des Métiers d\'Art 2018 : l\'atelier ouvert au public.', 'European Craft Days 2018: the workshop opens its doors to the public.'] },
      { img: P + 'jema-2018.webp', cap: ['L\'affiche des Journées Européennes des Métiers d\'Art.', 'The European Craft Days poster.'] },
    ] },
  };
  const L = (pair) => (Array.isArray(pair) ? pair[EN ? 1 : 0] : pair);
  const lb = $('#lightbox');
  if (lb && lb.showModal) {
    const media = $('#lb-media'), thumbs = $('#lb-thumbs');
    let set = null, idx = 0;
    const show = (i) => {
      idx = (i + set.items.length) % set.items.length;
      const it = set.items[idx];
      media.classList.remove('is-zoom');
      media.innerHTML = '';
      let el;
      if (it.video) {
        el = document.createElement('video');
        el.src = it.video + '#t=0.3';
        el.controls = true; el.playsInline = true; el.preload = 'metadata';
      } else {
        el = document.createElement('img');
        el.src = it.img; el.alt = it.alt || L(it.cap) || '';
        el.addEventListener('click', () => media.classList.toggle('is-zoom'));
      }
      media.appendChild(el);
      $('#lb-caption').textContent = it.cap ? L(it.cap) : '';
      $('#lb-count').textContent = set.items.length > 1 ? `${idx + 1} / ${set.items.length}` : '';
      $$('button', thumbs).forEach((b, k) => b.classList.toggle('is-current', k === idx));
    };
    // set = { source, title, items: [{ img | video, mini?, cap?, alt? }] }
    const open = (s, start = 0) => {
      if (!s || !s.items.length) return;
      set = s;
      $('#lb-source').textContent = L(set.source);
      $('#lb-titre').textContent = L(set.title);
      const many = set.items.length > 1;
      $$('[data-lb-prev],[data-lb-next]', lb).forEach((b) => { b.hidden = !many; });
      thumbs.innerHTML = many ? set.items.map((it, k) => `<button type="button" data-k="${k}" aria-label="${T.see(k + 1)}" class="${it.video ? 'is-video' : ''}">${it.video ? '▶' : `<img src="${it.mini || it.img}" alt="" loading="lazy">`}</button>`).join('') : '';
      $$('button', thumbs).forEach((b) => b.addEventListener('click', () => show(+b.dataset.k)));
      show(start);
      lb.showModal();
      document.body.classList.add('lb-open');
      $('.is-current', thumbs)?.scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    // Créations et galerie boutique : données générées par outils/build.js
    let DATA = {};
    try { DATA = JSON.parse($('#donnees')?.textContent || '{}'); } catch (e) { /* page sans données */ }
    const asSet = (d) => d && { source: d.s, title: d.t, items: d.p };
    $$('[data-crea]').forEach((b) => b.addEventListener('click', () => {
      if (b.closest('.carousel__track')?.dataset.dragged) return; // c'était un glisser, pas un clic
      open(asSet(DATA.creations?.[b.dataset.crea]));
    }));
    $$('[data-galerie]').forEach((b) => b.addEventListener('click', () => open(asSet(DATA.galerie), +b.dataset.galerie)));
    const close = () => lb.close();
    lb.addEventListener('close', () => {
      if (lb.open) return; // rouvert entre-temps
      media.innerHTML = '';
      document.body.classList.remove('lb-open');
    });
    $$('[data-press]').forEach((b) => b.addEventListener('click', () => open(PRESS[b.dataset.press])));
    $('[data-close]', lb).addEventListener('click', close);
    $('[data-lb-prev]', lb).addEventListener('click', () => show(idx - 1));
    $('[data-lb-next]', lb).addEventListener('click', () => show(idx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    lb.addEventListener('keydown', (e) => {
      if (set.items.length < 2 || e.target.tagName === 'VIDEO') return;
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
    let tx = null;
    media.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    media.addEventListener('touchend', (e) => {
      if (tx === null || set.items.length < 2 || media.classList.contains('is-zoom')) return;
      const dx = e.changedTouches[0].clientX - tx;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      tx = null;
    });
  }

  const year = $('#annee');
  if (year) year.textContent = new Date().getFullYear();
})();
