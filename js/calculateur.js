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
  var num = function (v) { return Math.max(0, parseFloat(String(v).replace(',', '.')) || 0); };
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
          '<div><label for="vcpu' + i + '">vCPU</label><input id="vcpu' + i + '" type="number" min="1" step="1" data-k="vcpu" value="' + v.vcpu + '" inputmode="numeric"><div class="unit">3 € chacun</div></div>' +
          '<div><label for="ram' + i + '">RAM (Go)</label><input id="ram' + i + '" type="number" min="1" step="1" data-k="ram" value="' + v.ram + '" inputmode="numeric"><div class="unit">8 € le Go</div></div>' +
          '<div><label for="stock' + i + '">Stockage (Go)</label><input id="stock' + i + '" type="number" min="10" step="10" data-k="stock" value="' + v.stock + '" inputmode="numeric"><div class="unit">0,12 € le Go, sauvegardes incluses</div></div>' +
        '</div>' +
        '<p class="vm-price">Cette machine : <b data-price>' + eur(vmPrice(v)) + '</b> par mois</p>';

      el.querySelectorAll('input[data-k]').forEach(function (inp) {
        inp.addEventListener('input', function () {
          v[inp.getAttribute('data-k')] = num(inp.value);
          el.querySelector('[data-price]').textContent = eur(vmPrice(v));
          var s = sizeOf(v);
          el.querySelectorAll('[data-s]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-s') === s)); });
          update();
        });
      });
      el.querySelectorAll('[data-s]').forEach(function (b) {
        b.addEventListener('click', function () {
          var s = SIZES[b.getAttribute('data-s')];
          v.vcpu = s[0]; v.ram = s[1]; v.stock = s[2];
          renderVms(); update();
        });
      });
      var rm = el.querySelector('.remove');
      if (rm) rm.addEventListener('click', function () { vms.splice(i, 1); renderVms(); update(); });
      root.appendChild(el);
    });
  }

  function update() {
    var users = num($('users').value);
    var days = num($('days').value);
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
    $('quote').href = 'contact.html?sujet=devis&estimation=' + encodeURIComponent(summary);
  }

  function init() {
    vms = [{ vcpu: 2, ram: 4, stock: 100 }, { vcpu: 4, ram: 8, stock: 200 }];
    $('users').value = 10; $('days').value = 7;
    $('diag').checked = true; $('setup').checked = true;
    renderVms(); update();
  }

  $('addVm').addEventListener('click', function () { vms.push({ vcpu: 2, ram: 4, stock: 100 }); renderVms(); update(); });
  ['users', 'days', 'diag', 'setup'].forEach(function (id) {
    $(id).addEventListener('input', update);
    $(id).addEventListener('change', update);
  });
  $('print').addEventListener('click', function () { window.print(); });
  $('reset').addEventListener('click', init);
  init();
})();
