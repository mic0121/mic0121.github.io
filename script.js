/* Michael Demers — scripts du site (refonte 2026) */
(function () {
  var header = document.getElementById('site-header');
  var burger = document.getElementById('burger');
  var ctaMobile = document.getElementById('cta-mobile');
  var hero = document.querySelector('.hero, .page-hero');

  /* En-tête : devient opaque après le haut de page */
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header && !header.classList.contains('toujours-solide')) {
      header.classList.toggle('est-solide', y > 60);
    }
    if (ctaMobile) {
      var seuil = hero ? hero.offsetHeight * 0.6 : 300;
      var pied = document.querySelector('.site-footer');
      var avantPied = pied ? pied.getBoundingClientRect().top > window.innerHeight - 40 : true;
      ctaMobile.classList.toggle('visible', y > seuil && avantPied);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Menu mobile */
  if (burger) {
    burger.addEventListener('click', function () {
      var ouvert = document.body.classList.toggle('menu-ouvert');
      burger.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      burger.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
      document.body.style.overflow = ouvert ? 'hidden' : '';
    });
    document.querySelectorAll('.nav-menu a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('menu-ouvert');
        document.body.style.overflow = '';
        burger.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('menu-ouvert')) burger.click();
    });
  }

  /* HERO : la vidéo joue une fois, puis l'œil s'ouvre sur la photo.
     Dans la même visite, un retour à l'accueil montre directement la photo. */
  var heroVideo = document.querySelector('.hero-video');
  if (heroVideo) {
    var heroEl = document.querySelector('.hero');
    var revoir = document.querySelector('.hero-revoir');
    var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var dejaVu = false;
    try { dejaVu = sessionStorage.getItem('md-hero-vu') === '1'; } catch (e) {}

    function montrerPhoto() {
      heroEl.classList.add('photo-visible');
      try { sessionStorage.setItem('md-hero-vu', '1'); } catch (e) {}
    }
    function chargerVideo() {
      if (heroVideo.dataset.charge) return;
      var mobile = window.matchMedia('(max-width: 760px)').matches;
      heroVideo.src = mobile ? heroVideo.dataset.srcMobile : heroVideo.dataset.src;
      heroVideo.dataset.charge = '1';
    }
    function jouer() {
      chargerVideo();
      heroEl.classList.remove('photo-visible');
      heroVideo.currentTime = 0;
      var p = heroVideo.play();
      if (p && p.catch) p.catch(montrerPhoto);
    }

    if (dejaVu || reduit) {
      heroEl.classList.add('sans-video', 'photo-visible');
    } else {
      jouer();
      /* filet de sécurité si la vidéo ne charge pas */
      setTimeout(function () { if (heroVideo.readyState < 2) montrerPhoto(); }, 6000);
    }
    heroVideo.addEventListener('ended', montrerPhoto);
    heroVideo.addEventListener('error', montrerPhoto);
    if (revoir) revoir.addEventListener('click', function () {
      heroEl.classList.remove('sans-video');
      jouer();
    });
  }

  /* Vidéos YouTube légères : l'iframe ne charge qu'au clic */
  document.querySelectorAll('.yt button[data-id]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.id + '?autoplay=1&rel=0';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.title = b.getAttribute('aria-label') || 'Vidéo YouTube';
      b.parentNode.replaceChild(f, b);
    });
  });

  /* Galerie photo avec visionneuse */
  var galerie = document.querySelectorAll('.galerie button');
  var vis = document.getElementById('visionneuse');
  if (galerie.length && vis) {
    var img = vis.querySelector('img'), idx = 0, dernierFocus;
    function ouvrir(i) {
      idx = (i + galerie.length) % galerie.length;
      var g = galerie[idx].querySelector('img');
      img.src = galerie[idx].dataset.grand || g.src; img.alt = g.alt;
    }
    galerie.forEach(function (b, i) {
      b.addEventListener('click', function () { dernierFocus = b; ouvrir(i); vis.classList.add('ouverte'); vis.querySelector('.fermer').focus(); document.body.style.overflow = 'hidden'; });
    });
    function fermer() { vis.classList.remove('ouverte'); document.body.style.overflow = ''; if (dernierFocus) dernierFocus.focus(); }
    vis.querySelector('.fermer').addEventListener('click', fermer);
    vis.querySelector('.prec').addEventListener('click', function () { ouvrir(idx - 1); });
    vis.querySelector('.suiv').addEventListener('click', function () { ouvrir(idx + 1); });
    vis.addEventListener('click', function (e) { if (e.target === vis) fermer(); });
    document.addEventListener('keydown', function (e) {
      if (!vis.classList.contains('ouverte')) return;
      if (e.key === 'Escape') fermer();
      if (e.key === 'ArrowLeft') ouvrir(idx - 1);
      if (e.key === 'ArrowRight') ouvrir(idx + 1);
    });
  }
})();

/* POP-UP « VÉRIFIEZ VOTRE DATE » (toute l'année)
   S'affiche une seule fois par visite, après 15 secondes ou quand le visiteur
   a défilé la moitié de la page (le premier des deux).
   Pas affiché sur les pages soumission et merci. */
(function () {
  var page = location.pathname.split('/').pop();
  if (['soumission.html', 'merci.html'].indexOf(page) !== -1) return;
  try { if (sessionStorage.getItem('md-popup') === '1') return; } catch (e) {}

  var montre = false;
  function afficher() {
    if (montre || document.body.classList.contains('menu-ouvert')) return;
    montre = true;
    window.removeEventListener('scroll', auDefilement);
    var dernierFocus = document.activeElement;
    var fond = document.createElement('div');
    fond.className = 'popup-fetes';
    fond.innerHTML =
      '<div class="popup-fetes-boite" role="dialog" aria-modal="true" aria-labelledby="popup-titre">' +
        '<button class="popup-fetes-x" type="button" aria-label="Fermer">&times;</button>' +
        '<span class="popup-fetes-etoiles" aria-label="5 étoiles sur 5">★★★★★</span>' +
        '<h2 id="popup-titre">Un événement à l’horizon&nbsp;?</h2>' +
        '<p>Party d’entreprise, gala, congrès ou soirée privée&nbsp;: les vendredis et samedis partent vite. Vérifiez si votre date est encore libre.</p>' +
        '<a class="btn btn-or" href="soumission.html">Vérifier ma date</a>' +
        '<button class="popup-fetes-non" type="button">Plus tard</button>' +
      '</div>';
    document.body.appendChild(fond);
    try { sessionStorage.setItem('md-popup', '1'); } catch (e) {}
    requestAnimationFrame(function () { fond.classList.add('ouvert'); });
    fond.querySelector('.btn').focus({ preventScroll: true });

    function fermer() {
      fond.classList.remove('ouvert');
      document.removeEventListener('keydown', clavier);
      setTimeout(function () { fond.remove(); }, 250);
      if (dernierFocus && dernierFocus.focus) dernierFocus.focus({ preventScroll: true });
    }
    function clavier(e) { if (e.key === 'Escape') fermer(); }
    fond.querySelector('.popup-fetes-x').addEventListener('click', fermer);
    fond.querySelector('.popup-fetes-non').addEventListener('click', fermer);
    fond.addEventListener('click', function (e) { if (e.target === fond) fermer(); });
    document.addEventListener('keydown', clavier);
  }
  function auDefilement() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (h > 0 && window.scrollY / h > 0.5) afficher();
  }
  window.addEventListener('scroll', auDefilement, { passive: true });
  setTimeout(afficher, 15000);
})();

/* =========================================================
   22 nov. 2026 : bannière fermable + animations
   ========================================================= */
(function () {
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Bannière du haut : le visiteur peut la fermer (reste fermée pendant sa visite).
     Pour l'enlever sur tout le site : dans style.css, --annonce-affichage: none; */
  var annonce = document.getElementById('annonce');
  if (annonce) {
    var x = annonce.querySelector('.annonce-x');
    if (x) x.addEventListener('click', function () {
      annonce.classList.add('ferme');
      try { sessionStorage.setItem('md-annonce', '1'); } catch (e) {}
      setTimeout(function () { document.documentElement.classList.add('sans-annonce'); }, 450);
    });
  }

  /* Étoiles : une à une */
  document.querySelectorAll('.etoiles').forEach(function (el) {
    var t = el.textContent.trim();
    if (!/^★+$/.test(t)) return;
    el.innerHTML = t.split('').map(function (c, i) {
      return '<span class="e" aria-hidden="true" style="--i:' + i + '">' + c + '</span>';
    }).join('');
  });

  /* Apparition au défilement */
  var cibles = [
    '.section-tete', '.exp-colonnes > li', '.panneau', '.secrets-vedette', '.avis-vedette',
    '.avis-liste > li', '.avis-pied', '.clients', '.media-vedette', '.cta-final .wrap > *',
    '.formule', '.photo-bande', '.faq > h2', '.faq-liste details', '.experience-tete', '.experience-liste > li',
    '.intro-grille > *', '.fin-page .wrap > *', '.services-liste > li', '.artiste-portrait',
    '.artiste-texte > *', '.yt', '.galerie button', '.contact-infos', '.formulaire', '.texte'
  ].join(',');
  var elements = [];
  document.querySelectorAll(cibles).forEach(function (el) {
    if (el.closest('.hero, .page-hero, .site-header, .reveal')) return;
    el.classList.add('reveal');
    /* petit décalage entre éléments voisins */
    var freres = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); });
    var i = freres.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i, 5) * 0.09 + 's');
    elements.push(el);
  });
  var aSurveiller = elements.concat(
    Array.prototype.slice.call(document.querySelectorAll('.trait, .etoiles'))
  );

  if (!('IntersectionObserver' in window) || reduit) {
    aSurveiller.forEach(function (el) { el.classList.add('vu'); });
  } else {
    var io = new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    aSurveiller.forEach(function (el) { io.observe(el); });
  }

  /* Projecteur qui suit la souris sur les photos d'ouverture (ordinateur seulement) */
  if (!reduit && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.hero, .page-hero:not(.page-hero-simple)').forEach(function (zone) {
      var p = document.createElement('div');
      p.className = 'projecteur';
      p.setAttribute('aria-hidden', 'true');
      (zone.querySelector('.hero-media') || zone).appendChild(p);
      var raf = 0;
      zone.addEventListener('mousemove', function (ev) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          var r = zone.getBoundingClientRect();
          p.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
          p.style.setProperty('--my', (ev.clientY - r.top) + 'px');
          p.classList.add('actif');
          raf = 0;
        });
      });
      zone.addEventListener('mouseleave', function () { p.classList.remove('actif'); });
    });
  }
})();

/* 3 déc. 2026 : titres découpés mot à mot (style patrickkun.com)
   + dernier mot en italique quand le titre n'a pas déjà de mot en italique */
(function () {
  var reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var titres = document.querySelectorAll('.h-section, .page-hero h1, .hero h1, .cta-final h2, .fin-page h2, .faq > h2');

  function italiqueDernierMot(h) {
    if (h.querySelector('em, .trait') || h.classList.contains('display')) return;
    var noeuds = Array.prototype.filter.call(h.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    var t = noeuds[noeuds.length - 1];
    if (!t || h.textContent.trim().split(/\s+/).length < 2) return;
    var m = t.textContent.match(/^([\s\S]*\s)(\S+)(\s*)$/);
    if (!m) return;
    var em = document.createElement('em');
    em.textContent = m[2];
    t.parentNode.insertBefore(document.createTextNode(m[1]), t);
    t.parentNode.insertBefore(em, t);
    if (m[3]) t.parentNode.insertBefore(document.createTextNode(m[3]), t);
    t.parentNode.removeChild(t);
  }

  function decouper(el, compteur) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        n.textContent.split(/( +)/).forEach(function (bout) {
          if (!bout) return;
          if (/^ +$/.test(bout)) { frag.appendChild(document.createTextNode(' ')); return; }
          var m = document.createElement('span'); m.className = 'mot';
          var i = document.createElement('span'); i.className = 'mot-i'; i.style.setProperty('--w', compteur.n++);
          i.textContent = bout; m.appendChild(i); frag.appendChild(m);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1) {
        if (n.matches('.marque, .trait, br')) return;
        if (n.matches('em, strong, a, span')) decouper(n, compteur);
      }
    });
  }

  titres.forEach(function (h) {
    italiqueDernierMot(h);
    if (reduit) return;
    decouper(h, { n: 0 });
    h.classList.add('decoupe');
  });
  if (reduit) return;

  var ouverture = document.querySelectorAll('.hero .decoupe, .page-hero .decoupe');
  setTimeout(function () { ouverture.forEach(function (h) { h.classList.add('vu'); }); }, 150);

  var autres = Array.prototype.filter.call(document.querySelectorAll('.decoupe'), function (h) { return !h.closest('.hero, .page-hero'); });
  if (!('IntersectionObserver' in window)) { autres.forEach(function (h) { h.classList.add('vu'); }); return; }
  var io = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } });
  }, { threshold: 0.2 });
  autres.forEach(function (h) { io.observe(h); });
})();

/* FORMULAIRE DE RÉSERVATION (Web3Forms)
   Envoie la demande à contact@micdemers.com, puis redirige vers merci.html.
   Si la case « infolettre » est cochée, le courriel est aussi ajouté à la liste Brevo
   (même liste que le formulaire d'infolettre de l'accueil).
   Sans JavaScript, le formulaire fonctionne quand même (sans l'ajout à l'infolettre). */
(function () {
  var form = document.getElementById('form-resa');
  if (!form) return;
  var statut = document.getElementById('form-statut');
  var bouton = form.querySelector('button[type="submit"]');
  var BREVO_INFOLETTRE = 'https://32576e57.sibforms.com/serve/MUIFAECYVCJ2LcJBpLlEAFoaHfP8jk5oYb_zzt1dds2iWNUTccKRmxiBGg-Npz5aEV7OJ1nGtKqzxUhFHZPSaqaMjpLCBS2rtwPxRdTrXUy4H2Oy3_tSVPAxqRoyLue9-IIXSO4GhKlpQHfoR124GYJEl-emQzuaWbpmv9QiPKl42MHBirEknoZhFIyTE7kIL4xcvC7yv3J6eJslWA==';

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    bouton.disabled = true;
    bouton.textContent = 'Envoi…';
    statut.textContent = '';

    var donnees = new FormData(form);
    var courriel = donnees.get('email');
    var infolettre = document.getElementById('infolettre-case');
    donnees.set('Infolettre', infolettre && infolettre.checked ? 'Oui' : 'Non');

    var abonnement = Promise.resolve();
    if (infolettre && infolettre.checked) {
      var b = new FormData();
      b.append('EMAIL', courriel);
      b.append('email_address_check', '');
      b.append('locale', 'fr');
      b.append('html_type', 'simple');
      abonnement = fetch(BREVO_INFOLETTRE, { method: 'POST', mode: 'no-cors', body: b }).catch(function () {});
    }

    fetch('https://api.web3forms.com/submit', { method: 'POST', body: donnees, headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.success) throw new Error(res.message || 'Erreur');
        return abonnement.then(function () { location.href = 'merci.html'; });
      })
      .catch(function () {
        bouton.disabled = false;
        bouton.textContent = 'Envoyer';
        statut.innerHTML = 'Oups, le message n\'a pas pu être envoyé. Réessayez ou écrivez à <a href="mailto:contact@micdemers.com">contact@micdemers.com</a>.';
      });
  });
})();


/* 14 déc. 2026 : année du pied de page mise à jour toute seule */
(function () {
  var a = new Date().getFullYear();
  if (a < 2027) a = 2027;
  document.querySelectorAll('.annee').forEach(function (e) { e.textContent = a; });
})();
