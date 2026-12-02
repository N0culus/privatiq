/* ============================================================
   Privatiq — Calculateur de prix (page Tarifs)
   Tarifs : hypothèses de travail, prix HT.
   ============================================================ */
(function () {
  'use strict';

  var root = document.getElementById('vms');
  if (!root) return;

  var P = { base: 50, vcpu: 3, ram: 8, stock: 0.12, user: 5, diag: 1300, setup: 650, day: 650 };
  var SIZES = { S: [2, 4, 100], M: [4, 8, 200], L: [8, 16, 400] };
  var $ = function (id) { return document.getElementById(id); };
  var eur = function (n) {
    return n.toLocaleString('fr-FR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
  };
  // Bornes : toute saisie est ramenée dans ces limites (pas de négatif,
  // d'infini ou de valeur absurde).
  var LIMITS = {
    vcpu:  { min: 1,  max: 64,    step: 1 },
    ram:   { min: 1,  max: 512,   step: 1 },
    stock: { min: 10, max: 20000, step: 1 },
    users: { min: 0,  max: 1000,  step: 1 },
    days:  { min: 0,  max: 120,   step: 0.5 }
  };
  var MAX_VMS = 10;
  var num = function (v, key) {
    var l = LIMITS[key];
    var n = parseFloat(String(v).replace(',', '.'));
    if (!isFinite(n)) n = l.min;
    n = Math.round(n / l.step) * l.step;
    return Math.min(l.max, Math.max(l.min, n));
  };
  var field = function (k, i, label, value, unit) {
    var l = LIMITS[k];
    return '<div><label for="' + k + i + '">' + label + '</label><input id="' + k + i + '" type="number" min="' + l.min +
      '" max="' + l.max + '" step="' + (k === 'stock' ? 10 : l.step) + '" data-k="' + k + '" value="' + Number(value) +
      '" inputmode="numeric"><div class="unit">' + unit + '</div></div>';
  };
  var vmPrice = function (v) { return P.base + P.vcpu * v.vcpu + P.ram * v.ram + P.stock * v.stock; };
  var sizeOf = function (v) {
    for (var k in SIZES) {
      if (SIZES[k][0] === v.vcpu && SIZES[k][1] === v.ram && SIZES[k][2] === v.stock) return k;
    }
    return null;
  };
  var row = function (label, value, cls) {
    return '<tr class="' + (cls || '') + '"><td>' + label + '</td><td>' + value + '</td></tr>';
  };

  var vms = [];
  var summary = '';

  function renderVms() {
    root.innerHTML = '';
    vms.forEach(function (v, i) {
      var size = sizeOf(v);
      var el = document.createElement('div');
      el.className = 'vm';
      el.innerHTML =
        '<div class="vm-head">' +
          '<span class="vm-title">Machine ' + (i + 1) + '</span>' +
          ['S', 'M', 'L'].map(function (s) {
            return '<button type="button" class="chip-btn" data-s="' + s + '" aria-pressed="' + (size === s) + '" aria-label="Taille ' + s + '">' + s + '</button>';
          }).join('') +
          (vms.length > 1 ? '<button type="button" class="chip-btn remove">Retirer</button>' : '') +
        '</div>' +
        '<div class="calc-fields">' +
          field('vcpu', i, 'vCPU', v.vcpu, '3 € chacun, 64 max.') +
          field('ram', i, 'RAM (Go)', v.ram, '8 € le Go, 512 max.') +
          field('stock', i, 'Stockage (Go)', v.stock, '0,12 € le Go, sauvegardes incluses') +
        '</div>' +
        '<p class="vm-price">Cette machine : <b data-price>' + eur(vmPrice(v)) + '</b> par mois</p>';

      el.querySelectorAll('input[data-k]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          var k = inp.getAttribute('data-k');
          v[k] = num(inp.value, k);
          el.querySelector('[data-price]').textContent = eur(vmPrice(v));
          var s = sizeOf(v);
          el.querySelectorAll('[data-s]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-s') === s)); });
          update();
        });
      });
      el.querySelectorAll('input[data-k]').forEach(function (inp) {
        inp.addEventListener('blur', function () { inp.value = v[inp.getAttribute('data-k')]; });
      });
      el.querySelectorAll('[data-s]').forEach(function (b) {
        b.addEventListener('click', function () {
          var s = SIZES[b.getAttribute('data-s')];
          v.vcpu = s[0]; v.ram = s[1]; v.stock = s[2];
          renderVms(); update();
        });
      });
      var rm = el.querySelector('.remove');
      if (rm) rm.addEventListener('click', function () { vms.splice(i, 1); $('addVm').disabled = false; renderVms(); update(); });
      root.appendChild(el);
    });
  }

  function update() {
    var users = num($('users').value, 'users');
    var days = num($('days').value, 'days');
    var monthly = 0;
    var html = '';
    var lines = [];

    vms.forEach(function (v, i) {
      var p = vmPrice(v);
      var s = sizeOf(v);
      monthly += p;
      html += row('Machine ' + (i + 1) + (s ? ' (' + s + ')' : '') +
        ' <span class="dim">50 + ' + v.vcpu + '×3 + ' + v.ram + '×8 + ' + v.stock + '×0,12</span>', eur(p));
      lines.push('- Machine ' + (i + 1) + (s ? ' (' + s + ')' : '') + ' : ' + v.vcpu + ' vCPU, ' + v.ram + ' Go RAM, ' + v.stock + ' Go → ' + eur(p) + '/mois');
    });
    var uCost = users * P.user;
    monthly += uCost;
    html += row(users + ' utilisateur' + (users > 1 ? 's' : '') + ' × 5 €', eur(uCost));
    html += row('Total par mois', eur(monthly), 'total');
    $('detail').innerHTML = html;
    $('total').textContent = monthly.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

    var once = 0, oh = '';
    if ($('diag').checked) { once += P.diag; oh += row('Diagnostic (2 jours)', eur(P.diag)); }
    if ($('setup').checked) { once += P.setup; oh += row('Mise en place (1 jour)', eur(P.setup)); }
    var mig = days * P.day;
    once += mig;
    oh += row('Migration (' + days.toLocaleString('fr-FR') + ' jour' + (days > 1 ? 's' : '') + ' × 650 €)', eur(mig));
    oh += row('Total forfaits', eur(once), 'total');
    $('oneoff').innerHTML = oh;
    $('year1').textContent = eur(monthly * 12 + once);

    summary =
      'Estimation réalisée avec le calculateur :\n' + lines.join('\n') + '\n' +
      '- ' + users + ' utilisateurs → ' + eur(uCost) + '/mois\n' +
      'Abonnement : ' + eur(monthly) + ' HT/mois\n' +
      'Forfaits : ' + eur(once) + ' HT (dont ' + days.toLocaleString('fr-FR') + ' jours de migration)\n' +
      'Première année : ' + eur(monthly * 12 + once) + ' HT';

  }

  function init() {
    vms = [{ vcpu: 2, ram: 4, stock: 100 }, { vcpu: 4, ram: 8, stock: 200 }];
    $('users').value = 10; $('days').value = 7;
    $('diag').checked = true; $('setup').checked = true;
    $('addVm').disabled = false;
    renderVms(); update();
  }

  $('addVm').addEventListener('click', function () {
    if (vms.length >= MAX_VMS) return;
    vms.push({ vcpu: 2, ram: 4, stock: 100 });
    renderVms(); update();
    $('addVm').disabled = vms.length >= MAX_VMS;
  });
  // L'estimation est confiée au navigateur (sessionStorage) le temps
  // d'ouvrir la page Contact, au lieu d'être placée dans l'URL.
  $('quote').addEventListener('click', function () {
    try { sessionStorage.setItem('privatiq-estimation', summary); } catch (err) { /* ignoré */ }
  });
  ['users', 'days'].forEach(function (id) {
    $(id).addEventListener('blur', function () { $(id).value = num($(id).value, id); });
  });
  ['users', 'days', 'diag', 'setup'].forEach(function (id) {
    $(id).addEventListener('input', update);
    $(id).addEventListener('change', update);
  });
  $('print').addEventListener('click', function () { window.print(); });
  $('reset').addEventListener('click', init);
  init();
})();
