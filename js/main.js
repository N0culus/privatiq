/* ============================================================
   Privatiq — Scripts du site (aucune dépendance, aucun traceur)
   ============================================================ */
(function () {
  'use strict';

  var CONTACT_EMAIL = 'contact@privatiq.fr';

  /* ── Barre de navigation : fond au défilement ── */
  var navbar = document.querySelector('.navbar');
  if (navbar) {
    var onScroll = function () { navbar.classList.toggle('scrolled', window.scrollY > 10); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ── Menu mobile ── */
  var toggle = document.querySelector('.nav-toggle');
  var mobileNav = document.getElementById('nav-mobile');
  if (toggle && mobileNav) {
    var setMenu = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
      mobileNav.classList.toggle('open', open);
    };
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('click', function (e) {
      if (navbar && !navbar.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    mobileNav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 768) setMenu(false);
    });
  }

  /* ── Apparition progressive au défilement ──
     Les enfants des grilles .stagger reçoivent la classe .reveal AVANT
     l'observation (dans la version précédente ils restaient invisibles). */
  document.querySelectorAll('.stagger').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.classList.add('reveal');
      child.style.transitionDelay = (Math.min(i, 6) * 0.07) + 's';
    });
  });
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  }

  /* ── FAQ (accordéon accessible) ── */
  var faqButtons = document.querySelectorAll('.faq-q');
  var closeFaq = function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.setAttribute('aria-expanded', 'false');
    if (panel) panel.style.height = '0px';
  };
  faqButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      var isOpen = btn.getAttribute('aria-expanded') === 'true';
      faqButtons.forEach(closeFaq);
      if (!isOpen && panel) {
        btn.setAttribute('aria-expanded', 'true');
        panel.style.height = panel.scrollHeight + 'px';
      }
    });
  });

  /* ── Filtres du catalogue de solutions ── */
  var filters = document.querySelectorAll('.filter');
  if (filters.length) {
    var cards = document.querySelectorAll('[data-category]');
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-filter');
        filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        cards.forEach(function (card) {
          var match = cat === 'all' || card.getAttribute('data-category') === cat;
          card.hidden = !match;
          if (match) card.classList.add('visible');
        });
      });
    });
  }

  /* ── Formulaire de contact ──
     Site statique : pas de serveur pour traiter le formulaire. On prépare
     donc un e-mail pré-rempli dans le logiciel de messagerie du visiteur. */
  var form = document.getElementById('contact-form');
  if (form) {
    // Longueurs maximales (doublées par les attributs maxlength du HTML)
    var MAX = { name: 100, company: 120, email: 254, phone: 20, message: 3000 };
    var len = function (v, min, max) { var n = v.trim().length; return n >= min && n <= max; };
    var rules = {
      name:    function (v) { return len(v, 2, MAX.name) && !/[<>{}\\]/.test(v); },
      company: function (v) { return len(v, 1, MAX.company) && !/[<>{}\\]/.test(v); },
      email:   function (v) { return len(v, 6, MAX.email) && /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i.test(v.trim()); },
      phone:   function (v) { return v.trim() === '' || /^[0-9+().\s-]{6,20}$/.test(v.trim()); },
      subject: function (v) { return v !== '' && allowedSubjects.indexOf(v) !== -1; },
      message: function (v) { return len(v, 20, MAX.message); }
    };
    var select = form.querySelector('#subject');
    var allowedSubjects = Array.prototype.map.call(select.options, function (o) { return o.value; })
      .filter(function (v) { return v !== ''; });

    // Supprime les caractères de contrôle invisibles (sauf retours à la ligne)
    var clean = function (s, keepNewlines) {
      s = String(s).replace(keepNewlines ? /[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g
                                         : /[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '');
      return s.trim();
    };
    var check = function (id) {
      var el = form.querySelector('#' + id);
      var err = form.querySelector('#' + id + '-error');
      var ok = rules[id](el.value);
      el.classList.toggle('invalid', !ok);
      el.setAttribute('aria-invalid', String(!ok));
      if (err) err.classList.toggle('visible', !ok);
      return ok;
    };
    Object.keys(rules).forEach(function (id) {
      var el = form.querySelector('#' + id);
      if (!el) return;
      el.addEventListener('blur', function () { check(id); });
      el.addEventListener('input', function () { if (el.classList.contains('invalid')) check(id); });
    });

    // Pré-sélection du sujet via ?sujet=diagnostic : seule une valeur de la
    // liste est acceptée (aucune donnée d'URL n'est injectée dans le DOM).
    var preset = new URLSearchParams(window.location.search).get('sujet');
    if (preset && allowedSubjects.indexOf(preset) !== -1) select.value = preset;

    // Estimation du calculateur : transmise par sessionStorage (même onglet,
    // même site), jamais par l'URL, pour qu'un lien externe ne puisse pas
    // pré-remplir le message.
    var msg = form.querySelector('#message');
    try {
      var estimation = sessionStorage.getItem('privatiq-estimation');
      sessionStorage.removeItem('privatiq-estimation');
      if (estimation && msg && !msg.value && preset === 'devis') {
        msg.value = 'Bonjour,\n\nJe souhaite recevoir un devis sur la base de cette estimation :\n\n' +
          clean(estimation, true).slice(0, 1200) + '\n\nNotre contexte : ';
      }
    } catch (err) { /* stockage indisponible : on ignore */ }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      Object.keys(rules).forEach(function (id) {
        if (!check(id) && !firstInvalid) firstInvalid = form.querySelector('#' + id);
      });
      if (firstInvalid) { firstInvalid.focus(); return; }

      var v = function (id) {
        var el = form.querySelector('#' + id);
        return el ? clean(el.value, id === 'message').slice(0, MAX[id] || 200) : '';
      };
      var subjectLabel = select.options[select.selectedIndex].text;
      var body =
        v('message') + '\n\n' +
        '— \n' +
        v('name') + '\n' +
        v('company') + '\n' +
        v('email') + (v('phone') ? '\n' + v('phone') : '');
      var href = 'mailto:' + CONTACT_EMAIL +
        '?subject=' + encodeURIComponent('[Site] ' + subjectLabel + ' — ' + v('company')) +
        '&body=' + encodeURIComponent(body);

      window.location.href = href;
      var success = document.getElementById('form-success');
      if (success) {
        success.classList.add('visible');
        success.focus();
      }
    });
  }

  /* ── Année courante dans le pied de page ── */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
