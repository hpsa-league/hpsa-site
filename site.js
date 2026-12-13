/* ==========================================================================
   HPSA site code. You normally don't need to edit this file -
   everyday changes are made in config.js and in your Google Sheets.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.HPSA;
  var SAMPLE = window.HPSA_SAMPLE || {};
  var TZ = 'America/Toronto';

  /* ---------------- tiny helpers ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'class') node.className = attrs[k];
      else if (k === 'text') node.textContent = attrs[k];
      else node.setAttribute(k, attrs[k]);
    });
    for (var i = 2; i < arguments.length; i++) {
      var kid = arguments[i];
      if (kid == null) continue;
      node.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return node;
  }

  function slugify(name) {
    return String(name).toLowerCase()
      .replace(/[‘’'`]/g, '')
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function isNum(v) { return /^-?(\d+\.?\d*|\.\d+)$/.test(String(v).trim()); }

  /* ---------------- CSV loading ---------------- */
  function parseCSV(text) {
    text = String(text).replace(/^﻿/, '');
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cur); cur = ''; rows.push(row); row = [];
      } else cur += c;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }

    rows = rows.map(function (r) { return r.map(function (c) { return c.trim(); }); })
               .filter(function (r) { return r.some(function (c) { return c !== ''; }); });
    if (!rows.length) return { headers: [], rows: [] };

    var head = rows[0], body = rows.slice(1);
    // drop columns that have no heading and no data
    var keepIdx = [];
    head.forEach(function (h, i) {
      if (h !== '' || body.some(function (r) { return (r[i] || '') !== ''; })) keepIdx.push(i);
    });
    return {
      headers: keepIdx.map(function (i) { return head[i]; }),
      rows: body.map(function (r) { return keepIdx.map(function (i) { return r[i] || ''; }); })
    };
  }

  function loadTable(url, sampleCsv) {
    if (!url) {
      return Promise.resolve({ table: parseCSV(sampleCsv || ''), sample: true });
    }
    var sep = url.indexOf('?') === -1 ? '?' : '&';
    return fetch(url + sep + '_=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
      .then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); return res.text(); })
      .then(function (txt) { return { table: parseCSV(txt), sample: false }; });
  }

  /* ---------------- header, menu, footer ---------------- */
  function currentFile() {
    var f = location.pathname.split('/').pop();
    return f === '' ? 'index.html' : f;
  }

  function buildHeader() {
    var host = $('#site-header');
    if (!host) return;
    var cur = currentFile();

    var logo = el('img', { class: 'brand-logo', src: 'assets/logo.png', alt: '' });
    var brandText = el('span', { class: 'brand-text', text: CFG.siteName });
    logo.addEventListener('load', function () { logo.style.display = 'block'; brandText.style.display = 'none'; });
    logo.addEventListener('error', function () { logo.remove(); });
    var brand = el('a', { class: 'brand', href: 'index.html', 'aria-label': CFG.fullName + ' home' }, logo, brandText);

    var list = el('ul', { class: 'nav-list' });
    CFG.nav.forEach(function (item) {
      var li = el('li', { class: 'nav-item' + (item.children ? ' has-sub' : '') });
      if (item.children) {
        var active = item.children.some(function (c) { return c.href === cur; });
        var btn = el('button', { class: 'nav-link nav-toggle' + (active ? ' is-active' : ''), type: 'button', 'aria-expanded': 'false', 'aria-haspopup': 'true' }, item.label);
        var sub = el('ul', { class: 'subnav' });
        item.children.forEach(function (c) {
          var a = el('a', { href: c.href }, c.label);
          if (c.href === cur) a.setAttribute('aria-current', 'page');
          var teams = c.division ? teamsOf(c.division) : [];
          var li2 = el('li', { class: 'sub-item' });
          if (teams.length) {
            li2.classList.add('has-teams');
            var tg = el('button', { class: 'sub-toggle', type: 'button', 'aria-expanded': 'false', 'aria-label': 'Show ' + c.label + ' teams' });
            tg.addEventListener('click', function (e) {
              e.stopPropagation();
              var o = li2.classList.toggle('open');
              tg.setAttribute('aria-expanded', o ? 'true' : 'false');
            });
            var subsub = el('ul', { class: 'subsub' });
            teams.forEach(function (tm) { subsub.append(el('li', {}, el('a', { href: 'team.html#' + tm.slug }, tm.name))); });
            li2.append(el('div', { class: 'sub-row' }, a, tg), subsub);
          } else li2.append(a);
          sub.append(li2);
        });
        btn.addEventListener('click', function () {
          var open = li.classList.toggle('open');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        li.append(btn, sub);
      } else {
        var link = el('a', { class: 'nav-link', href: item.href }, item.label);
        if (item.href === cur) link.setAttribute('aria-current', 'page');
        li.append(link);
      }
      list.append(li);
    });

    var nav = el('nav', { class: 'nav', id: 'site-nav', 'aria-label': 'Main' }, list);
    var burger = el('button', { class: 'nav-burger', type: 'button', 'aria-controls': 'site-nav', 'aria-expanded': 'false' }, 'Menu');
    var header = el('header', { class: 'site-header' }, el('div', { class: 'bar' }, brand, burger, nav));

    burger.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.textContent = open ? 'Close' : 'Menu';
    });
    document.addEventListener('click', function (e) {
      if (!header.contains(e.target)) {
        header.classList.remove('nav-open');
        burger.setAttribute('aria-expanded', 'false'); burger.textContent = 'Menu';
        header.querySelectorAll('.has-sub.open, .sub-item.open').forEach(function (n) { n.classList.remove('open'); });
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') header.querySelectorAll('.has-sub.open, .sub-item.open').forEach(function (n) { n.classList.remove('open'); });
    });

    var banner = el('a', { class: 'top-banner', href: 'index.html', 'aria-label': CFG.fullName + ' home' },
      el('img', { src: 'assets/banner.png', alt: CFG.fullName, width: '2400', height: '296' }));
    host.replaceWith(el('div', {}, el('a', { class: 'skip', href: '#main' }, 'Skip to content'), banner, header));
  }

  function buildFooter() {
    var host = $('#site-footer');
    if (!host) return;
    host.replaceWith(el('footer', { class: 'site-footer' }, el('div', { class: 'wrap' },
      el('a', { class: 'foot-logo', href: 'index.html', 'aria-label': CFG.fullName + ' home' },
        el('img', { src: 'assets/footer-logo.png', alt: 'HPSA', width: '400', height: '343' })),
      el('p', { class: 'foot-text' }, '© ' + new Date().getFullYear() + ' Hendon Park Softball Association'),
      el('p', { class: 'foot-link' }, el('a', { href: 'contact.html' }, 'Contact us'))
    )));
  }

  /* ---------------- team logos ---------------- */
  function initials(name) {
    var words = String(name).replace(/[^A-Za-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
    var sig = words.filter(function (w) { return !/^the$/i.test(w); });
    if (!sig.length) sig = words;
    if (sig.length === 1) return sig[0].slice(0, 2).toUpperCase();
    return (sig[0][0] + sig[1][0]).toUpperCase();
  }

  function teamLogo(name) {
    var wrap = el('span', { class: 'team-logo', 'aria-hidden': 'true' });
    var srcs = [];
    var custom = (CFG.logos || {})[name];
    if (custom) srcs.push(custom);
    var slug = slugify(name);
    (CFG.logoExtensions || ['png']).forEach(function (ext) { srcs.push('logos/' + slug + '.' + ext); });

    var n = 0, img = new Image();
    img.alt = ''; img.decoding = 'async';
    img.onerror = function () {
      n++;
      if (n < srcs.length) { img.src = srcs[n]; return; }
      var h = 0; for (var i = 0; i < name.length; i++) h = (h + name.charCodeAt(i)) % 3;
      wrap.textContent = '';
      wrap.className = 'team-logo is-badge badge-' + h;
      wrap.append(initials(name));
    };
    img.src = srcs[0];
    wrap.append(img);
    return wrap;
  }

  function teamCell(name) {
    var slug = slugify(name);
    if ((CFG.teams || {})[slug]) {
      return el('a', { class: 'team-cell team-link', href: 'team.html#' + slug }, teamLogo(name), el('span', { text: name }));
    }
    return el('span', { class: 'team-cell' }, teamLogo(name), el('span', { text: name }));
  }

  /* ---------------- sortable table ---------------- */
  function findColIn(hs, re) { for (var k = 0; k < hs.length; k++) if (re.test(hs[k].trim())) return k; return -1; }
  function buildTable(host, data, opts) {
    var headers = data.headers, rows = data.rows;
    var lower = (CFG.lowerIsBetter || []).map(function (s) { return s.toUpperCase(); });
    var rankI = -1, nameI = -1, teamI = -1, strkI = -1;
    headers.forEach(function (h, i) {
      var t = h.trim();
      if (rankI < 0 && /^(rank|pos|#)$/i.test(t)) rankI = i;
      if (nameI < 0 && /^(player(\s*name)?|name)$/i.test(t)) nameI = i;
      if (teamI < 0 && /^team$/i.test(t)) teamI = i;
      if (/^(strk|streak)$/i.test(t)) strkI = i;
    });
    var mainI = nameI >= 0 ? nameI : teamI;               // column that stays visible when scrolling
    var cols = headers.map(function (_, i) { return i; });
    if (opts.computedRank && rankI >= 0) cols = cols.filter(function (i) { return i !== rankI; });

    var numeric = headers.map(function (_, i) {
      var vals = rows.map(function (r) { return r[i]; });
      return vals.some(function (v) { return v !== ''; }) && vals.every(function (v) { return v === '' || isNum(v); });
    });

    var items = rows.map(function (r, n) { return { r: r, n: n }; });
    var sort = { i: -1, dir: 1 }, query = '', showAll = false;
    // Player stats tables start sorted by batting average, best first (third click on a header returns to the sheet's order).
    var avgI = findColIn(headers, /^avg$/i);
    if (nameI >= 0 && avgI >= 0 && numeric[avgI]) sort = { i: avgI, dir: -1 };

    var wrap = el('div', { class: 'table-wrap split' });
    var note = el('p', { class: 'table-note', 'aria-live': 'polite' });
    var tools = el('div', { class: 'table-tools' });
    var search, toggle;

    if (opts.search) {
      search = el('input', { class: 'search', type: 'search', placeholder: 'Search players or teams', 'aria-label': 'Search players or teams' });
      search.addEventListener('input', function () { query = search.value.trim().toLowerCase(); render(); });
      tools.append(search);
    }
    if (opts.limit) {
      toggle = el('button', { class: 'btn-quiet', type: 'button' });
      toggle.addEventListener('click', function () { showAll = !showAll; render(); });
      tools.append(toggle);
    }

    function compare(a, b) {
      var av = a.r[sort.i], bv = b.r[sort.i];
      if (av === '' && bv === '') return a.n - b.n;
      if (av === '') return 1;                 // blanks always last
      if (bv === '') return -1;
      var d = numeric[sort.i] ? parseFloat(av) - parseFloat(bv)
                              : av.localeCompare(bv, undefined, { numeric: true, sensitivity: 'base' });
      return d !== 0 ? d * sort.dir : a.n - b.n;
    }

    // First click: biggest first for numbers (smallest first for ERA etc.), A to Z for text.
    function firstDir(i) {
      return numeric[i] && lower.indexOf(headers[i].toUpperCase()) === -1 ? -1 : 1;
    }

    function clickHeader(i) {
      if (sort.i !== i) sort = { i: i, dir: firstDir(i) };
      else if (sort.dir === firstDir(i)) sort = { i: i, dir: -firstDir(i) };
      else sort = { i: -1, dir: 1 };            // third click: back to the sheet's own order
      render();
    }

    // Left panel (never scrolls): the rank number and the name. Right panel: every other column, scrolls sideways.
    var frozenComputed = !!opts.computedRank;
    var frozenIdx = [];
    if (rankI >= 0 && !opts.computedRank) frozenIdx.push(rankI);
    if (mainI >= 0 && frozenIdx.indexOf(mainI) === -1) frozenIdx.push(mainI);
    var scrollIdx = cols.filter(function (i) { return frozenIdx.indexOf(i) === -1; });
    var hasFrozen = frozenComputed || frozenIdx.length > 0;

    function classFor(i) {
      var c = [];
      if (i === rankI) c.push('col-rank');
      else if (i === mainI || i === teamI || !numeric[i]) c.push('t-left');
      if (i === sort.i) c.push('is-sorted');
      return c.join(' ');
    }

    function headCell(i) {
      var th = el('th', { scope: 'col', class: classFor(i) });
      th.setAttribute('aria-sort', i === sort.i ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none');
      if (i === rankI) {
        th.textContent = headers[i];
      } else {
        var btn = el('button', { class: 'sort-btn', type: 'button', title: 'Sort by ' + headers[i] },
          headers[i], el('span', { class: 'sort-ind', 'aria-hidden': 'true', text: i === sort.i ? (sort.dir === 1 ? '▲' : '▼') : '⇅' }));
        btn.addEventListener('click', function () { clickHeader(i); });
        th.append(btn);
      }
      return th;
    }

    function bodyCell(it, i) {
      var td = el('td', { class: classFor(i) });
      var v = it.r[i];
      if (i === teamI && v) td.append(teamCell(v));
      else if (/^(avg|obp|slg)$/i.test(headers[i].trim()) && isNum(v)) td.textContent = rate3(parseFloat(v));
      else if (i === strkI && /^[WLT]/i.test(v)) td.append(el('span', { class: /^W/i.test(v) ? 'strk-w' : /^L/i.test(v) ? 'strk-l' : '', text: v }));
      else td.textContent = v;
      return td;
    }

    function buildPane(list, withComputed, paneClass, view) {
      var table = el('table', { class: 'data ' + paneClass });
      var tr = el('tr');
      if (withComputed) tr.append(el('th', { scope: 'col', class: 'col-rank', text: '#' }));
      list.forEach(function (i) { tr.append(headCell(i)); });
      table.append(el('thead', {}, tr));
      var tbody = el('tbody');
      view.forEach(function (it) {
        var row = el('tr');
        if (withComputed) row.append(el('td', { class: 'col-rank', text: it.rank }));
        list.forEach(function (i) { row.append(bodyCell(it, i)); });
        tbody.append(row);
      });
      table.append(tbody);
      if (opts.footer) {
        var ftr = el('tr', { class: 'foot-row' });
        if (withComputed) ftr.append(el('td', { class: 'col-rank', text: '' }));
        list.forEach(function (i) {
          var fv = opts.footer[i] || '';
          ftr.append(el('td', { class: classFor(i), text: /^(avg|obp|slg)$/i.test(headers[i].trim()) && isNum(fv) ? rate3(parseFloat(fv)) : fv }));
        });
        table.append(el('tfoot', {}, ftr));
      }
      return table;
    }

    // Keep each row the same height in both panels (names can wrap onto several lines).
    function syncRows() {
      var l = wrap.querySelector('.pane-frozen'), r = wrap.querySelector('.pane-scroll');
      if (!l || !r) return;
      var lr = l.rows, rr = r.rows, k, n = Math.min(lr.length, rr.length);
      for (k = 0; k < n; k++) { lr[k].style.height = ''; rr[k].style.height = ''; }
      var hs = [];
      for (k = 0; k < n; k++) hs.push(Math.max(lr[k].getBoundingClientRect().height, rr[k].getBoundingClientRect().height));
      for (k = 0; k < n; k++) { lr[k].style.height = rr[k].style.height = hs[k] + 'px'; }
    }

    function linkHover() {
      var l = wrap.querySelector('.pane-frozen'), r = wrap.querySelector('.pane-scroll');
      if (!l || !r) return;
      for (var k = 1; k < Math.min(l.rows.length, r.rows.length); k++) {
        (function (a, b) {
          [a, b].forEach(function (row) {
            row.addEventListener('mouseenter', function () { a.classList.add('is-hover'); b.classList.add('is-hover'); });
            row.addEventListener('mouseleave', function () { a.classList.remove('is-hover'); b.classList.remove('is-hover'); });
          });
        })(l.rows[k], r.rows[k]);
      }
    }

    function render() {
      var view = items.slice();
      if (sort.i >= 0) view.sort(compare);
      view.forEach(function (it, pos) { it.rank = pos + 1; });

      if (query) {
        view = view.filter(function (it) { return it.r.join(' ').toLowerCase().indexOf(query) !== -1; });
      }
      var total = view.length;
      var limited = opts.limit && !showAll && !query && total > opts.limit;
      if (limited) view = view.slice(0, opts.limit);

      var oldScroller = wrap.querySelector('.pane-scroll-wrap');
      var keepLeft = oldScroller ? oldScroller.scrollLeft : 0;

      wrap.textContent = '';
      if (hasFrozen) {
        wrap.append(el('div', { class: 'pane-fixed' }, buildPane(frozenIdx, frozenComputed, 'pane-frozen', view)));
      }
      var scroller = el('div', { class: 'pane-scroll-wrap', tabindex: '0', role: 'region', 'aria-label': 'Scroll sideways for more stats' },
        buildPane(scrollIdx, false, 'pane-scroll', view));
      wrap.append(scroller);
      scroller.scrollLeft = keepLeft;
      syncRows();
      linkHover();

      if (!total) {
        note.textContent = query ? 'No matches for “' + search.value.trim() + '”.' : '';
      } else {
        note.textContent = limited ? 'Showing the top ' + view.length + ' of ' + total + '.'
                         : (query ? total + ' match' + (total === 1 ? '' : 'es') + '.' : '');
      }
      if (toggle) {
        var tooFew = rows.length <= opts.limit;
        toggle.hidden = tooFew || !!query;
        toggle.textContent = showAll ? 'Show top ' + opts.limit : 'Show all ' + rows.length;
      }
    }

    window.addEventListener('resize', syncRows);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(syncRows);

    host.textContent = '';
    if (tools.children.length) host.append(tools);
    host.append(wrap, note);
    render();
  }

  /* ---------------- division page ---------------- */
  function initDivisionPage() {
    var key = document.body.getAttribute('data-division');
    var div = key && CFG.divisions[key];
    if (!div) return;

    var usedSample = false;
    function section(sel, url, sampleCsv, opts, label) {
      var host = $(sel);
      return loadTable(url, sampleCsv).then(function (res) {
        if (res.sample) usedSample = true;
        if (!res.table.headers.length) throw new Error('empty');
        buildTable(host, res.table, opts);
      }).catch(function () {
        host.textContent = '';
        host.append(el('p', { class: 'empty', text: label + ' can’t be shown right now. Check that the sheet tab is still published and the link in config.js is correct.' }));
      });
    }

    var sched = $('#schedule-table');
    var jumpNav = $('#jump-nav'), divTeams = teamsOf(key);
    if (jumpNav && divTeams.length) {
      var sel = el('select', { id: 'team-jump', 'aria-label': 'Go to a team page' }, el('option', { value: '', text: 'Go to a team…' }));
      divTeams.forEach(function (tm) { sel.append(el('option', { value: tm.slug, text: tm.name })); });
      sel.addEventListener('change', function () { if (sel.value) location.href = 'team.html#' + sel.value; });
      jumpNav.append(sel);
    }
    // No sheet links yet (Tuesday/Wednesday for now): show "coming soon" instead of sample data
    var comingSoon = !div.standingsUrl && !div.leadersUrl;
    if (comingSoon) {
      var jn = $('#jump-nav'); if (jn) jn.hidden = true;
      ['#standings-table', '#leaders-table'].forEach(function (sel) {
        var h = $(sel), sec = h && h.closest('section');
        if (sec) sec.hidden = true;
      });
      var first = $('#standings-table'), anchor = first && first.closest('section');
      if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(el('div', { class: 'coming-soon' },
          el('h2', { text: 'Standings and stats coming soon' }),
          el('p', { text: 'Teams, standings, schedule and player stats for this division will be posted here once the season is set.' })), anchor);
      }
    }
    var schedP = !sched ? Promise.resolve() : loadSchedule(key).then(function (res) {
      if (res.sample) usedSample = true;
      if (comingSoon && !res.games.length) { var s0 = sched.closest('section'); if (s0) s0.hidden = true; return; }
      renderSchedule(sched, res.games, { teamFilter: true });
    }).catch(function () {
      if (comingSoon) { var s1 = sched.closest('section'); if (s1) s1.hidden = true; return; }
      problem(sched, 'The schedule can’t be shown right now. Check that the schedule tab is published and the link in config.js is correct.');
    });
    Promise.all([
      schedP,
      comingSoon ? null : section('#standings-table', div.standingsUrl, '', { computedRank: false }, 'Standings'),
      comingSoon ? null : section('#leaders-table', div.leadersUrl, '', { computedRank: true, search: true, limit: CFG.leadersToShow || 10 }, 'Leaders')
    ]).then(function () {
      var note = $('#sample-note');
      if (note && usedSample) note.hidden = false;
    });
  }

  /* ---------------- home page: who is in first ---------------- */
  function initHomeCards() {
    document.querySelectorAll('[data-division-card]').forEach(function (card) {
      var key = card.getAttribute('data-division-card');
      var div = CFG.divisions[key];
      if (!div) return;
      var line = $('.div-first', card);
      if (!div.standingsUrl) line.textContent = 'Under construction';
      else loadTable(div.standingsUrl, '').then(function (res) {
        var t = res.table, ti = t.headers.findIndex(function (h) { return /^team$/i.test(h); });
        if (ti >= 0 && t.rows[0] && t.rows[0][ti]) line.textContent = 'In first place: ' + t.rows[0][ti];
      }).catch(function () { /* leave the line blank */ });
      var nextLine = $('.div-next', card);
      if (nextLine) loadSchedule(key).then(function (res) {
        var today = new Date(); today.setHours(0, 0, 0, 0);
        var next = res.games.filter(function (g) { return !g.played && !isNaN(g.ts) && g.ts >= today.getTime(); });
        if (!next.length) return;
        var same = next.filter(function (g) { return g.ts === next[0].ts; }).length;
        nextLine.textContent = 'Next games: ' + longDay(next[0]) + ' (' + same + (same === 1 ? ' game)' : ' games)');
      }).catch(function () { /* leave the line blank */ });
    });
  }

  /* ---------------- countdown ---------------- */
  function tzOffsetMs(ts) {
    var dtf = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    var p = {};
    dtf.formatToParts(new Date(ts)).forEach(function (x) { p[x.type] = x.value; });
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - ts;
  }

  function torontoToTs(y, mo, d, h, mi) {
    var guess = Date.UTC(y, mo - 1, d, h, mi);
    var ts = guess - tzOffsetMs(guess);
    return guess - tzOffsetMs(ts);
  }

  function parseWhen(s) {
    s = String(s || '').trim();
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (m) return torontoToTs(+m[1], +m[2], +m[3], +(m[4] || 0), +(m[5] || 0));
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?)?/);   // 5/3/2027 6:30 PM
    if (m) {
      var h = +(m[4] || 0);
      if (m[6]) { var pm = /p/i.test(m[6]); if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
      return torontoToTs(+m[3], +m[1], +m[2], h, +(m[5] || 0));
    }
    var t = Date.parse(s);
    return isNaN(t) ? NaN : t;
  }

  function whenText(ts) {
    var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
      .formatToParts(new Date(ts)).forEach(function (x) { p[x.type] = x.value; });
    var thisYear = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric' }).format(new Date()) === p.year;
    return p.weekday + ', ' + p.month + ' ' + p.day + (thisYear ? '' : ', ' + p.year) + ' at ' + p.hour + ':' + p.minute + ' ' + (p.dayPeriod || '');
  }

  function initCountdown() {
    var host = $('#countdown');
    if (!host) return;
    var cd = CFG.countdown || {};

    var getEvents = cd.sheetUrl
      ? loadTable(cd.sheetUrl).then(function (res) {
          var h = res.table.headers.map(function (x) { return x.toLowerCase(); });
          var li = h.findIndex(function (x) { return /^(label|event|title|name)$/.test(x); });
          var di = h.findIndex(function (x) { return /^(date|when|datetime|start)$/.test(x); });
          if (li < 0 || di < 0) throw new Error('columns');
          return res.table.rows.map(function (r) { return { label: r[li], date: r[di] }; });
        }).catch(function () { return cd.events || []; })
      : Promise.resolve(cd.events || []);

    getEvents.then(function (events) {
      var list = events.map(function (e) { return { label: e.label, ts: parseWhen(e.date) }; })
                       .filter(function (e) { return e.label && !isNaN(e.ts); })
                       .sort(function (a, b) { return a.ts - b.ts; });

      var title = el('h1', { class: 'cd-title' });
      var when = el('p', { class: 'cd-when' });
      var tiles = {};
      var board = el('div', { class: 'cd-board', role: 'timer' });
      [['d', 'Days'], ['h', 'Hours'], ['m', 'Minutes'], ['s', 'Seconds']].forEach(function (u) {
        var num = el('span', { class: 'cd-num', text: '00' });
        tiles[u[0]] = num;
        board.append(el('div', { class: 'cd-tile' }, num, el('span', { class: 'cd-unit', text: u[1] })));
      });
      var after = el('p', { class: 'cd-after', text: cd.afterMessage || '' });

      host.textContent = '';
      host.append(title, when, board, after);

      var shown = null, timer = null;
      function pad(n) { return String(n).padStart(2, '0'); }

      function tick() {
        var now = Date.now();
        var next = list.find(function (e) { return e.ts > now; });
        if (!next) {
          board.hidden = true; when.hidden = true; after.hidden = false;
          title.textContent = list.length ? list[list.length - 1].label + ' is here' : CFG.fullName;
          if (!list.length) after.textContent = 'Check back soon for the next date.';
          clearInterval(timer);
          return;
        }
        if (next !== shown) {
          shown = next;
          title.textContent = next.label;
          when.textContent = whenText(next.ts);
          board.hidden = false; when.hidden = false; after.hidden = true;
        }
        var diff = Math.floor((next.ts - now) / 1000);
        tiles.d.textContent = pad(Math.floor(diff / 86400));
        tiles.h.textContent = pad(Math.floor(diff % 86400 / 3600));
        tiles.m.textContent = pad(Math.floor(diff % 3600 / 60));
        tiles.s.textContent = pad(diff % 60);
      }
      tick();
      timer = setInterval(tick, 1000);
    });
  }

  /* ---------------- team and game pages ---------------- */
  var RATE_RE = /^(avg|obp|slg)$/i;
  var NAME_RE = /^(player(\s*name)?|name)$/i;

  function findCol(headers, re) {
    for (var i = 0; i < headers.length; i++) if (re.test(headers[i].trim())) return i;
    return -1;
  }

  // .810, .000 and 1.810 - baseball style
  function rate3(n) {
    if (!isFinite(n)) return '';
    var t = n.toFixed(3);
    return n < 1 ? t.replace(/^0/, '') : t;
  }

  // The combined tab has one row per player per game and a "Game" column.
  // Optional extra columns: Opponent, Date, Result.
  function groupGames(table) {
    var h = table.headers;
    var gi = findCol(h, /^game$/i), oi = findCol(h, /^(opponent|opp|vs)$/i),
        di = findCol(h, /^date$/i), ri = findCol(h, /^(result|score|final)$/i);
    if (gi < 0) return null;
    var meta = [gi, oi, di, ri];
    var keep = h.map(function (_, i) { return i; }).filter(function (i) { return meta.indexOf(i) === -1; });
    var order = [], map = {};
    table.rows.forEach(function (r) {
      var label = r[gi];
      if (!label) return;
      var G = map[label];
      if (!G) { G = map[label] = { label: label, slug: slugify(label), rows: [], opp: '', date: '', result: '' }; order.push(G); }
      if (oi >= 0 && !G.opp) G.opp = r[oi];
      if (di >= 0 && !G.date) G.date = r[di];
      if (ri >= 0 && !G.result) G.result = r[ri];
      G.rows.push(keep.map(function (i) { return r[i]; }));
    });
    // Show "Jun 3 vs Vendetta" when the date and opponent are filled in; otherwise fall back to "Game 3".
    order.forEach(function (G) {
      G.title = G.date && G.opp ? G.date + ' vs ' + G.opp : G.opp ? 'vs ' + G.opp : G.date ? G.date : G.label;
    });
    return { headers: keep.map(function (i) { return h[i]; }), games: order };
  }

  // A player who has no stats in a game (blank or all zeros) is left out of that game.
  function activeRow(headers, row, nameI) {
    return headers.some(function (hd, i) {
      return i !== nameI && !RATE_RE.test(hd.trim()) && isNum(row[i]) && parseFloat(row[i]) !== 0;
    });
  }

  // Team totals for one game: counting stats are added up, AVG/OBP/SLG are worked out from the totals.
  function totalsRow(headers, rows, nameI) {
    var sums = headers.map(function (hd, i) {
      if (i === nameI) return 'Team totals';
      if (RATE_RE.test(hd.trim())) return '';
      var any = false, tot = 0;
      rows.forEach(function (r) { if (isNum(r[i])) { any = true; tot += parseFloat(r[i]); } });
      return any ? String(tot) : '';
    });
    function S(re) { var i = findCol(headers, re); return i < 0 || sums[i] === '' ? NaN : parseFloat(sums[i]); }
    function put(re, val) { var i = findCol(headers, re); if (i >= 0) sums[i] = val; }
    var ab = S(/^(at bats|ab)$/i), hits = S(/^(hits|h)$/i), bb = S(/^(bb|walks)$/i), sf = S(/^sf$/i);
    var b1 = S(/^1b$/i), b2 = S(/^2b$/i), b3 = S(/^3b$/i), hr = S(/^hr$/i);
    if (isNaN(b1) && isFinite(hits + b2 + b3 + hr)) b1 = hits - b2 - b3 - hr;
    if (ab > 0 && isFinite(hits)) put(/^avg$/i, rate3(hits / ab));
    if (isFinite(ab + hits + bb)) {
      var pa = ab + bb + (isFinite(sf) ? sf : 0);
      if (pa > 0) put(/^obp$/i, rate3((hits + bb) / pa));
    }
    if (ab > 0 && isFinite(b1 + b2 + b3 + hr)) put(/^slg$/i, rate3((b1 + 2 * b2 + 3 * b3 + 4 * hr) / ab));
    return sums;
  }

  function loadGames(slug, playoff) {
    var t = CFG.teams[slug], smp = (SAMPLE.teams || {})[slug] || {};
    return loadTable(playoff ? (t.playoffGamesUrl || '') : t.gamesUrl, playoff ? '' : smp.games).then(function (res) {
      var g = groupGames(res.table);
      if (!g) throw new Error('no Game column');
      g.nameI = findCol(g.headers, NAME_RE);
      g.games = g.games.map(function (G) {
        G.rows = G.rows.filter(function (r) { return r[g.nameI] && activeRow(g.headers, r, g.nameI); });
        return G;
      }).filter(function (G) { return G.rows.length; });
      return { grouped: g, sample: res.sample };
    });
  }

  function gameHref(slug, G, playoff) { return 'game.html#' + slug + '--' + G.slug + (playoff ? '--playoffs' : ''); }
  function teamsOf(divKey) {
    return Object.keys(CFG.teams || {}).filter(function (k) { return CFG.teams[k].division === divKey; })
      .map(function (k) { return { slug: k, name: CFG.teams[k].name }; })
      .sort(function (x, y) { return x.name.localeCompare(y.name); });
  }
  // "W 7-5" -> a coloured badge
  function resultBadge(text) {
    var t = String(text || '').trim();
    // A 0-0 "tie" is a game that was not played (rain out): show that instead of a T.
    if (/^T\s*0\s*[-\u2013]\s*0$/i.test(t)) t = 'Rained out';
    var m = t.match(/^([WLT])\b/i);
    var off = !m && /rain|postpon|ppd|cancel/i.test(t);
    return el('span', { class: 'result-badge' + (m ? ' is-' + m[1].toLowerCase() : off ? ' is-off' : ''), text: t });
  }
  function showSampleNote(used) { var n = $('#sample-note'); if (n && used) n.hidden = false; }
  function problem(host, text) { host.textContent = ''; host.append(el('p', { class: 'empty', text: text })); }

  function setMeta(desc) {
    var m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'description'); document.head.append(m); }
    m.setAttribute('content', desc);
  }

  function gameGrid(slug, list, playoff) {
    var ul = el('ul', { class: 'game-grid' });
    list.forEach(function (G) {
      var a = el('a', { class: 'game-link', href: gameHref(slug, G, playoff) }, el('span', { class: 'game-name', text: G.title }));
      if (G.title !== G.label) a.append(el('span', { class: 'game-detail', text: G.label }));
      a.append(G.result ? resultBadge(G.result) : el('span', { class: 'game-detail', text: 'Result to come' }));
      ul.append(el('li', {}, a));
    });
    return ul;
  }

  function initTeamPage() {
    var host = $('#team-view');
    if (!host || document.body.getAttribute('data-page') !== 'team') return;
    var slug = decodeURIComponent(location.hash.replace(/^#/, ''));
    // Choosing another team from the menu only changes the #part of the address, so load the new team.
    window.addEventListener('hashchange', function () {
      if (decodeURIComponent(location.hash.replace(/^#/, '')) !== slug) location.reload();
    });
    var t = (CFG.teams || {})[slug];
    if (!t) { problem(host, 'We could not find that team. Open a division and choose the team from the standings.'); return; }

    var div = CFG.divisions[t.division], smp = (SAMPLE.teams || {})[slug] || {};
    document.title = t.name + ' | HPSA';
    setMeta(t.name + ' softball team in the HPSA league at Hendon Park, Toronto and Scarborough: schedule, scores, season stats and game-by-game player stats.');
    $('#team-name').textContent = t.name;
    $('#team-logo').append(teamLogo(t.name));
    if (div) $('#team-sub').append(el('a', { href: t.division + '.html' }, div.name));

    var used = false;
    var season = loadTable(t.seasonUrl || (div && div.leadersUrl) || '', smp.season).then(function (res) {
      if (res.sample) used = true;
      if (!res.table.headers.length) throw new Error('empty');
      buildTable($('#team-season'), res.table, { computedRank: true, search: false });
    }).catch(function () {
      problem($('#team-season'), 'Season totals can’t be shown right now. Check that the sheet tab is still published and the link in config.js is correct.');
    });

    var schedBox = $('#team-schedule');
    var schedule = !schedBox ? Promise.resolve() : (div ? loadSchedule(t.division) : Promise.reject()).then(function (res) {
      if (res.sample) used = true;
      var mine = res.games.filter(function (g) { return slugify(g.home) === slug || slugify(g.away) === slug; });
      if (!mine.length) { problem(schedBox, 'No games for this team are on the schedule yet.'); return; }
      renderSchedule(schedBox, mine, { team: slug });
      var cal = el('div', { class: 'cal-box' },
        el('button', { class: "btn-quiet cal-btn", type: 'button', text: 'Add to my calendar' }),
        el('p', { class: 'section-hint', text: 'Downloads every game with its date, time and diamond. Open the file to add it to Google Calendar, Apple Calendar or Outlook. If the schedule changes, download it again.' }));
      cal.querySelector('button').addEventListener('click', function () { downloadIcs(mine, slug, t.name); });
      schedBox.parentNode.insertBefore(cal, schedBox);
    }).catch(function () {
      problem(schedBox, 'The schedule can’t be shown right now. Check that the schedule tab is published and the link in config.js is correct.');
    });

    var games = loadGames(slug).then(function (res) {
      if (res.sample) used = true;
      var box = $('#team-games');
      var list = res.grouped.games;
      if (!list.length) { problem(box, 'No games have been played yet.'); return; }
      box.textContent = '';
      box.append(gameGrid(slug, list, false));
    }).catch(function () {
      problem($('#team-games'), 'Game-by-game stats can’t be shown right now. Check that the combined games tab is published and its link is in config.js.');
    });

    // Roster: its own tab (Name, #, Position) published from the team's workbook; link goes in config.js as rosterUrl
    var rosterSec = $('#roster');
    var roster = Promise.resolve();
    if (rosterSec && t.rosterUrl) {
      rosterSec.hidden = false;
      roster = loadTable(t.rosterUrl, '').then(function (res) {
        if (!res.table.headers.length || !res.table.rows.length) throw new Error('empty');
        buildTable($('#team-roster'), res.table, { computedRank: false, search: false });
      }).catch(function () {
        problem($('#team-roster'), 'The roster can’t be shown right now. Check that the Roster tab is published and its link is in config.js.');
      });
    }

    // Playoff stats: a separate "playoff master stats" tab and playoff games from the same workbook
    var poSec = $('#playoff-stats');
    var playoffs = Promise.resolve();
    if (poSec && (t.playoffSeasonUrl || t.playoffGamesUrl)) {
      poSec.hidden = false;
      var pt = !t.playoffSeasonUrl ? Promise.resolve() : loadTable(t.playoffSeasonUrl, '').then(function (res) {
        if (!res.table.headers.length || !res.table.rows.length) throw new Error('empty');
        buildTable($('#team-playoff-totals'), res.table, { computedRank: true, search: false });
      }).catch(function () {
        problem($('#team-playoff-totals'), 'Playoff totals will appear here once playoff stats are entered.');
      });
      var pg = !t.playoffGamesUrl ? Promise.resolve() : loadGames(slug, true).then(function (res) {
        var pl = res.grouped.games;
        if (!pl.length) return;
        var pb = $('#team-playoff-games');
        pb.textContent = '';
        pb.append(el('h3', { class: 'sub-title', text: 'Playoff games' }), gameGrid(slug, pl, true));
      }).catch(function () { /* no playoff games yet */ });
      playoffs = Promise.all([pt, pg]);
    }

    // jump links only for the sections that are showing
    document.querySelectorAll('.jump-nav a[data-sec]').forEach(function (a) {
      var sec = document.getElementById(a.getAttribute('data-sec'));
      if (sec && sec.hidden) a.hidden = true;
    });

    Promise.all([season, schedule, games, roster, playoffs]).then(function () { showSampleNote(used); });
  }

  function initGamePage() {
    var host = $('#game-view');
    if (!host || document.body.getAttribute('data-page') !== 'game') return;

    function render() {
      var parts = decodeURIComponent(location.hash.replace(/^#/, '')).split('--');
      var slug = parts[0], gslug = parts[1] || '', po = parts[2] === 'playoffs';
      var t = (CFG.teams || {})[slug];
      host.textContent = '';
      window.scrollTo(0, 0);
      if (!t) { problem(host, 'We could not find that team. Open a division and choose the team from the standings.'); return; }

      var back = el('p', { class: 'crumbs' }, el('a', { href: 'team.html#' + slug }, 'Back to ' + t.name));
      host.append(back, el('p', { class: 'empty', text: 'Loading game…' }));

      loadGames(slug, po).then(function (res) {
        var g = res.grouped, list = g.games;
        var at = -1;
        list.forEach(function (G, i) { if (G.slug === gslug) at = i; });
        host.textContent = '';
        host.append(back);
        if (at < 0) {
          host.append(el('p', { class: 'empty', text: 'We could not find that game. Go back to the team page and choose a game from the list.' }));
          return;
        }
        var G = list[at];
        document.title = G.title + ' | ' + t.name + ' | HPSA';
        $('#game-title').textContent = G.title;
        var bits = [t.name];
        var extra = [po ? 'Playoffs' : '', G.title !== G.label ? G.label : ''].filter(Boolean);
        var subEl = $('#game-sub');
        subEl.textContent = extra.length ? t.name + ' · ' + extra.join(' · ') : t.name;
        if (G.result) subEl.append(' ', resultBadge(G.result));
        showSampleNote(res.sample);

        host.append(el('p', { class: 'section-hint', text: 'Select any stat to rank the players by it. Select it again to flip the order.' }));
        var box = el('div', {});
        host.append(box);
        buildTable(box, { headers: g.headers, rows: G.rows }, { computedRank: false, search: false, footer: totalsRow(g.headers, G.rows, g.nameI) });

        var pager = el('div', { class: 'pager' });
        pager.append(at > 0 ? el('a', { href: gameHref(slug, list[at - 1], po) }, 'Previous: ' + list[at - 1].title) : el('span', {}));
        pager.append(at < list.length - 1 ? el('a', { href: gameHref(slug, list[at + 1], po) }, 'Next: ' + list[at + 1].title) : el('span', {}));
        host.append(pager);
      }).catch(function () {
        host.textContent = '';
        host.append(back);
        host.append(el('p', { class: 'empty', text: 'Game stats can’t be shown right now. Check that the combined games tab is published and its link is in config.js.' }));
      });
    }

    window.addEventListener('hashchange', render);
    render();
  }


  /* ---------------- schedule ---------------- */
  var DAY_FMT = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  function parseDay(str) {
    str = String(str || '').trim();
    if (!str) return NaN;
    var m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3], 12).getTime();
    m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (m) { var y = +m[3]; if (y < 100) y += 2000; return new Date(y, +m[1] - 1, +m[2], 12).getTime(); }
    var t = Date.parse(/\d{4}/.test(str) ? str : str + ' ' + new Date().getFullYear());
    return isNaN(t) ? NaN : new Date(new Date(t).getFullYear(), new Date(t).getMonth(), new Date(t).getDate(), 12).getTime();
  }

  // "Monday" or "Division 5" -> the division key in config.js (name or aliases, any capitals)
  function divisionKey(text) {
    text = String(text || '').trim().toLowerCase();
    if (!text) return '';
    var found = '';
    Object.keys(CFG.divisions).forEach(function (k) {
      var d = CFG.divisions[k];
      [d.name].concat(d.aliases || []).forEach(function (n) { if (n && String(n).toLowerCase() === text) found = k; });
    });
    return found;
  }

  // Reads a schedule tab: Date, Home Team, Away Team, Home Score, Away Score, Status
  // (optional: Time, Field, Week). Other columns are ignored.
  function parseSchedule(table, division) {
    var h = table.headers;
    var c = {
      date: findCol(h, /^date$/i),
      home: findCol(h, /^home(\s*team)?$/i),
      away: findCol(h, /^(away|visitor|visiting)(\s*team)?$/i),
      hs: findCol(h, /^home\s*score$/i),
      as: findCol(h, /^(away|visitor|visiting)\s*score$/i),
      status: findCol(h, /^status$/i),
      time: findCol(h, /^(time|start(\s*time)?)$/i),
      field: findCol(h, /^(field|diamond|location|park)$/i),
      week: findCol(h, /^(week|round)$/i),
      day: findCol(h, /^day$/i),
      div: findCol(h, /^division$/i)
    };
    if (c.home < 0 || c.away < 0) return null;
    function get(r, i) { return i < 0 ? '' : (r[i] || ''); }
    var games = [];
    table.rows.forEach(function (r, idx) {
      var home = get(r, c.home), away = get(r, c.away);
      if (!home || !away) return;
      var status = get(r, c.status);
      games.push({
        idx: idx, division: division || divisionKey(get(r, c.day)) || divisionKey(get(r, c.div)),
        day: get(r, c.day), divText: get(r, c.div),
        ts: parseDay(get(r, c.date)), rawDate: get(r, c.date),
        time: get(r, c.time), field: get(r, c.field), week: get(r, c.week),
        home: home, away: away,
        hs: get(r, c.hs), as: get(r, c.as),
        played: c.hs >= 0 && c.as >= 0 && isNum(get(r, c.hs)) && isNum(get(r, c.as)),
        note: status && !/^(played( normally)?|final|completed?|scheduled|upcoming)$/i.test(status) ? status : ''
      });
    });
    games.sort(function (a, b) {
      var x = isNaN(a.ts) ? Infinity : a.ts, y = isNaN(b.ts) ? Infinity : b.ts;
      return x === y ? a.idx - b.idx : x - y;
    });
    return games;
  }

  var leaguePromise = null;
  function loadLeagueSchedule() {
    if (!leaguePromise) {
      leaguePromise = loadTable(CFG.scheduleUrl, '').then(function (res) {
        var g = parseSchedule(res.table, '');
        if (!g) throw new Error('no schedule columns');
        return { games: g, sample: false };
      });
    }
    return leaguePromise;
  }

  function loadSchedule(key) {
    if (CFG.scheduleUrl) {
      return loadLeagueSchedule().then(function (res) {
        return { games: res.games.filter(function (g) { return g.division === key; }), sample: false };
      });
    }
    var div = CFG.divisions[key];
    return loadTable(div.scheduleUrl || '', '').then(function (res) {
      var g = parseSchedule(res.table, key);
      if (!g) throw new Error('no schedule columns');
      return { games: g, sample: res.sample };
    });
  }

  function dayText(g) { return isNaN(g.ts) ? g.rawDate : DAY_FMT.format(new Date(g.ts)); }
  var WEEKDAY_FMT = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
  var LONGDAY_FMT = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  // "Monday May 4" (no year, no comma)
  function longDay(g) {
    return isNaN(g.ts) ? (g.day ? g.day + ' ' : '') + g.rawDate : LONGDAY_FMT.format(new Date(g.ts)).replace(',', '');
  }
  // What the heading of each game shows. config.js: scheduleDisplay { date, week, status } (false hides it)
  function showing(what) { return (CFG.scheduleDisplay || {})[what] !== false; }
  function headText(g) {
    if (showing('date')) return longDay(g);
    return g.day || (isNaN(g.ts) ? g.rawDate : WEEKDAY_FMT.format(new Date(g.ts)));
  }

  function chipGroup(items, current, onPick) {
    var box = el('div', { class: 'chips' });
    items.forEach(function (it) {
      var b = el('button', { class: 'chip', type: 'button', 'aria-pressed': it.value === current ? 'true' : 'false', text: it.label });
      b.addEventListener('click', function () {
        onPick(it.value);
        box.querySelectorAll('.chip').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
      box.append(b);
    });
    return box;
  }

  /* ---------------- calendar download (.ics) ---------------- */
  function parseClock(str) {
    var m = String(str || '').trim().match(/^(\d{1,2})(?::(\d{2}))?(?::\d{2})?\s*([ap])?\.?m?\.?$/i);
    if (!m) return null;
    var h = +m[1], min = +(m[2] || 0), ap = (m[3] || '').toLowerCase();
    if (ap === 'p' && h < 12) h += 12;
    if (ap === 'a' && h === 12) h = 0;
    return h > 23 || min > 59 ? null : { h: h, m: min };
  }
  function icsText(t) { return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsFold(line) {
    var out = [];
    while (line.length > 73) { out.push(line.slice(0, 73)); line = ' ' + line.slice(73); }
    out.push(line);
    return out.join('\r\n');
  }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function buildIcs(games, teamSlug, teamName) {
    var now = new Date();
    var stamp = now.getUTCFullYear() + p2(now.getUTCMonth() + 1) + p2(now.getUTCDate()) + 'T' + p2(now.getUTCHours()) + p2(now.getUTCMinutes()) + p2(now.getUTCSeconds()) + 'Z';
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HPSA//Schedule//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'X-WR-CALNAME:' + icsText(teamName + ' (HPSA)')];
    var count = 0;
    games.forEach(function (g, i) {
      if (isNaN(g.ts)) return;
      var d = new Date(g.ts), day = '' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate());
      var mine = slugify(g.home) === teamSlug, opp = mine ? g.away : g.home;
      var clock = parseClock(g.time), start, end;
      if (clock) {
        var s0 = new Date(d.getFullYear(), d.getMonth(), d.getDate(), clock.h, clock.m), e0 = new Date(s0.getTime() + 90 * 60000);
        var f = function (x) { return '' + x.getFullYear() + p2(x.getMonth() + 1) + p2(x.getDate()) + 'T' + p2(x.getHours()) + p2(x.getMinutes()) + '00'; };
        start = 'DTSTART:' + f(s0); end = 'DTEND:' + f(e0);
      } else {
        var nx = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
        start = 'DTSTART;VALUE=DATE:' + day; end = 'DTEND;VALUE=DATE:' + nx.getFullYear() + p2(nx.getMonth() + 1) + p2(nx.getDate());
      }
      var div = CFG.divisions[g.division];
      var desc = (div ? div.name + ' division. ' : '') + (g.field ? 'Diamond: ' + g.field + '. ' : '') + 'Schedule and scores: ' + new URL('team.html#' + teamSlug, location.href).href;
      lines.push('BEGIN:VEVENT', 'UID:' + teamSlug + '-' + day + '-' + i + '@hpsa.ca', 'DTSTAMP:' + stamp, start, end,
        icsFold('SUMMARY:' + icsText(teamName + (mine ? ' vs ' : ' at ') + opp)),
        icsFold('DESCRIPTION:' + icsText(desc)), 'END:VEVENT');
      if (g.field) lines.splice(lines.length - 2, 0, icsFold('LOCATION:' + icsText(g.field)));
      count++;
    });
    lines.push('END:VCALENDAR');
    return count ? lines.join('\r\n') + '\r\n' : '';
  }
  function downloadIcs(games, teamSlug, teamName) {
    var text = buildIcs(games, teamSlug, teamName);
    if (!text) return false;
    var blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = teamSlug + '-schedule.ics';
    document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    return true;
  }

  // opts.team (slug): show one team's schedule.  opts.showDivision: label each game with its division.
  // opts.divisions: [{value,label}] adds division buttons.  opts.teamFilter: adds a team drop-down.
  function renderSchedule(host, games, opts) {
    opts = opts || {};
    var f = { status: 'all', division: 'all', team: 'all' };
    if (opts.initialDivision && (opts.divisions || []).some(function (d) { return d.value === opts.initialDivision; })) f.division = opts.initialDivision;
    host.textContent = '';
    var tools = el('div', { class: 'sched-tools' });
    var list = el('div', { class: 'sched-body' });

    if (opts.divisions && opts.divisions.length > 1) {
      tools.append(chipGroup([{ value: 'all', label: 'All divisions' }].concat(opts.divisions), f.division, function (v) { f.division = v; draw(); }));
    }
    tools.append(chipGroup([{ value: 'all', label: 'All games' }, { value: 'upcoming', label: 'Upcoming' }, { value: 'results', label: 'Results' }], 'all', function (v) { f.status = v; draw(); }));
    if (opts.teamFilter) {
      var names = {};
      games.forEach(function (g) { names[g.home] = 1; names[g.away] = 1; });
      var sel = el('select', { class: 'select', 'aria-label': 'Show one team' }, el('option', { value: 'all', text: 'All teams' }));
      Object.keys(names).sort(function (a, b) { return a.localeCompare(b); }).forEach(function (n) { sel.append(el('option', { value: slugify(n), text: n })); });
      sel.addEventListener('change', function () { f.team = sel.value; draw(); });
      tools.append(sel);
    }
    host.append(tools, list);

    function sideRow(name, score, win, isHome) {
      return el('div', { class: 'sched-side' + (win ? ' is-win' : '') },
        el('span', { class: 'sched-name' }, teamCell(name), isHome ? el('small', { class: 'sched-home', text: 'Home' }) : null),
        el('span', { class: 'sched-score' }, score !== '' ? el('b', { text: score }) : null));
    }

    function whenBlock(g) {
      var w = el('div', { class: 'sched-when' }, el('strong', { text: headText(g) }));
      if (g.time) w.append(el('span', { text: g.time }));
      if (g.field) w.append(el('span', { text: g.field }));
      var dv = g.divText || (opts.showDivision && g.division && CFG.divisions[g.division] ? CFG.divisions[g.division].name : '');
      if (dv) w.append(el('span', { class: 'sched-div', text: dv }));
      return w;
    }

    function gameRow(g) {
      var li = el('li', { class: 'sched-game' + (g.played ? ' is-played' : '') + (opts.team ? ' is-team' : '') });
      li.append(whenBlock(g));
      if (opts.team) {
        var mine = slugify(g.home) === opts.team, opp = mine ? g.away : g.home;
        var my = parseFloat(mine ? g.hs : g.as), their = parseFloat(mine ? g.as : g.hs);
        li.append(el('div', { class: 'sched-opp' }, el('span', { class: 'sched-vs', text: mine ? 'vs' : '@' }), teamCell(opp)));
        var end = el('div', { class: 'sched-end' });
        var off = /rain|postpon|ppd|cancel/i.test(g.note || '') || (g.played && my === 0 && their === 0);
        if (g.played && !off) {
          var r = my > their ? 'W' : my < their ? 'L' : 'T';
          end.append(el('span', { class: 'sched-result res-' + r.toLowerCase(), text: r + ' ' + my + '-' + their }));
        }
        if (off) end.append(el('span', { class: 'sched-badge', text: g.note && /rain|postpon|ppd|cancel/i.test(g.note) ? g.note : 'Rained out' }));
        else if (g.note && showing('status')) end.append(el('span', { class: 'sched-badge', text: g.note }));
        li.append(end);
      } else {
        var offG = /rain|postpon|ppd|cancel/i.test(g.note || '') || (g.played && parseFloat(g.hs) === 0 && parseFloat(g.as) === 0);
        var hw = g.played && !offG && parseFloat(g.hs) > parseFloat(g.as), aw = g.played && !offG && parseFloat(g.as) > parseFloat(g.hs);
        li.append(el('div', { class: 'sched-match' }, sideRow(g.away, g.played && !offG ? g.as : '', aw, false), sideRow(g.home, g.played && !offG ? g.hs : '', hw, true)));
        li.append(el('div', { class: 'sched-end' }, offG ? el('span', { class: 'sched-badge', text: g.note && /rain|postpon|ppd|cancel/i.test(g.note) ? g.note : 'Rained out' }) : g.note && showing('status') ? el('span', { class: 'sched-badge', text: g.note }) : null));
      }
      return li;
    }

    function draw() {
      var shown = games.filter(function (g) {
        if (f.division !== 'all' && g.division !== f.division) return false;
        if (f.status === 'upcoming' && g.played) return false;
        if (f.status === 'results' && !g.played) return false;
        var t = opts.team || (f.team !== 'all' ? f.team : '');
        if (t && slugify(g.home) !== t && slugify(g.away) !== t) return false;
        return true;
      });
      list.textContent = '';
      if (!shown.length) {
        list.append(el('p', { class: 'empty', text: f.status === 'upcoming' ? 'No upcoming games.' : f.status === 'results' ? 'No results yet.' : 'No games found.' }));
        return;
      }
      // Pages: a few game nights (or weeks) at a time. config.js: schedulePageSize (0 = show everything)
      var perPage = opts.team ? 0 : (CFG.schedulePageSize === undefined ? 4 : CFG.schedulePageSize);
      var sig = [f.division, f.status, f.team].join('|');
      if (sig !== f.sig) { f.sig = sig; f.page = null; f.all = false; }
      var makePager = null;
      var pbtn = function (text, cls, off, fn) {
        var b = el('button', { class: cls, type: 'button', text: text });
        if (off) b.disabled = true; else b.addEventListener('click', fn);
        return b;
      };
      if (perPage > 0) {
        var byWeek = shown.some(function (g) { return g.week; }) && showing('week');
        var unit = function (g) { return byWeek ? (g.week || 'Other') : dayText(g); };
        var units = [], pos = {};
        shown.forEach(function (g) { var u = unit(g); if (!(u in pos)) { pos[u] = units.length; units.push(u); } });
        var pageCount = Math.ceil(units.length / perPage);
        if (pageCount > 1) {
          if (f.all) {
            makePager = function () {
              return el('div', { class: 'sched-pager' }, pbtn('Show a few game nights at a time', 'chip', false, function () { f.all = false; draw(); host.scrollIntoView({ block: 'start' }); }));
            };
          } else {
            if (f.page == null) {
              var open = shown.filter(function (g) { return !g.played; })[0];
              f.page = open ? Math.floor(pos[unit(open)] / perPage) : pageCount - 1;
            }
            f.page = Math.max(0, Math.min(pageCount - 1, f.page));
            var keep = units.slice(f.page * perPage, f.page * perPage + perPage);
            shown = shown.filter(function (g) { return keep.indexOf(unit(g)) >= 0; });
            var go = function (n) { f.page = n; draw(); host.scrollIntoView({ block: 'start' }); };
            var cur = f.page;
            makePager = function () {
              return el('div', { class: 'sched-pager' },
                pbtn('‹ Earlier', 'chip', cur === 0, function () { go(cur - 1); }),
                el('span', { class: 'sched-pager-label' }, el('strong', { text: keep[0] + (keep.length > 1 ? ' to ' + keep[keep.length - 1] : '') }), el('small', { text: 'Page ' + (cur + 1) + ' of ' + pageCount })),
                pbtn('Later ›', 'chip', cur === pageCount - 1, function () { go(cur + 1); }),
                pbtn('Show all games', 'chip chip-plain', false, function () { f.all = true; draw(); }));
            };
          }
        }
      }
      if (makePager) list.append(makePager());
      var hasWeek = shown.some(function (g) { return g.week; }) && showing('week');
      var flat = !hasWeek;
      var groups = [], map = {};
      shown.forEach(function (g) {
        var key = flat ? '' : hasWeek ? (g.week || 'Other') : dayText(g);
        var G = map[key];
        if (!G) { G = map[key] = { label: key, games: [] }; groups.push(G); }
        G.games.push(g);
      });
      groups.forEach(function (G) {
        var ul = el('ul', { class: 'sched-list' });
        G.games.forEach(function (g) { ul.append(gameRow(g)); });
        var days = [];
        G.games.forEach(function (g) { var d = dayText(g); if (d && days.indexOf(d) === -1) days.push(d); });
        var small = hasWeek && showing('date') && days.length ? (days.length > 1 ? days[0] + ' to ' + days[days.length - 1] : days[0]) : '';
        list.append(el('section', { class: 'sched-week' + (G.label ? '' : ' is-flat') }, G.label ? el('h3', {}, G.label, small ? el('small', { text: small }) : null) : null, ul));
      });
      if (makePager) list.append(makePager());
    }
    draw();
  }

  /* ---------------- schedule pages ---------------- */
  function initSchedulePage() {
    var host = $('#schedule-view');
    if (!host || document.body.getAttribute('data-page') !== 'schedule') return;
    var keys = Object.keys(CFG.divisions);

    var collected;
    if (CFG.scheduleUrl) {
      collected = loadLeagueSchedule().then(function (res) { return { all: res.games, sample: false }; });
    } else {
      collected = Promise.all(keys.map(function (k) {
        return loadSchedule(k).then(function (res) { return { games: res.games, sample: res.sample }; })
          .catch(function () { return { games: [], sample: false }; });
      })).then(function (parts) {
        var all = [], sample = false;
        parts.forEach(function (p) { all = all.concat(p.games); if (p.sample) sample = true; });
        return { all: all, sample: sample };
      });
    }

    collected.then(function (res) {
      var all = res.all;
      if (!all.length) { problem(host, 'The schedule can’t be shown right now. Check that the schedule tab is published and its link is in config.js.'); return; }
      all.sort(function (a, b) {
        var x = isNaN(a.ts) ? Infinity : a.ts, y = isNaN(b.ts) ? Infinity : b.ts;
        return x === y ? 0 : x - y;
      });
      var divs = [];
      keys.forEach(function (k) {
        if (all.some(function (g) { return g.division === k; })) divs.push({ value: k, label: CFG.divisions[k].name });
      });
      renderSchedule(host, all, { showDivision: true, divisions: divs, teamFilter: true, initialDivision: decodeURIComponent((location.hash || '').replace(/^#/, '')).toLowerCase() });
      showSampleNote(res.sample);
    }).catch(function () {
      problem(host, 'The schedule can’t be shown right now. Check that the schedule tab is published and its link is in config.js.');
    });
  }


  /* ---------------- playoffs ---------------- */
  var PLACEHOLDER_RE = /^(\d+|tbd|tba|bye|winner.*|loser.*|)$/i;

  function roundInfo(text) {
    var t = String(text || '').toLowerCase();
    if (/semi/.test(t)) return { kind: 'semi' };
    if (/champ/.test(t)) return { kind: 'champ' };
    var m = t.match(/game\s*(\d)/);
    if (m || /final/.test(t)) return { kind: 'final', n: m ? +m[1] : 1, ifNeeded: /if\s*(needed|necessary)/.test(t) };
    return { kind: 'other' };
  }

  // Reads the playoffs tab: Date, Time, Diamond, Division (5A, 5B, 3, 4A...), Home, Away, Round,
  // Home Score, Away Score. The Round column may have no heading (it is then found by its contents).
  function parsePlayoffs(table) {
    var h = table.headers;
    var c = {
      date: findCol(h, /^date$/i), time: findCol(h, /^time$/i),
      field: findCol(h, /^(diamond|field|location|park)$/i),
      div: findCol(h, /^(division|bracket)$/i),
      home: findCol(h, /^home(\s*team)?$/i), away: findCol(h, /^(away|visitor|visiting)(\s*team)?$/i),
      round: findCol(h, /^(round|stage|game|series)$/i),
      hs: findCol(h, /^home\s*score$/i), as: findCol(h, /^(away|visitor|visiting)\s*score$/i)
    };
    if (c.home < 0 || c.away < 0 || c.div < 0) return null;
    if (c.round < 0) c.round = findCol(h, /^$/);
    function get(r, i) { return i < 0 ? '' : (r[i] || ''); }
    var groups = {}, order = [];
    table.rows.forEach(function (r) {
      var code = get(r, c.div).replace(/division/i, '').replace(/\s+/g, '');
      var m = code.match(/^(\d+)([A-Za-z])?$/);
      if (!m) return;
      var key = divisionKey('Division ' + m[1]);
      if (!key) return;
      var letter = (m[2] || '').toUpperCase();
      var gk = key + '|' + letter;
      var G = groups[gk];
      if (!G) { G = groups[gk] = { division: key, letter: letter, semis: [], finals: [], champs: [], other: [] }; order.push(G); }
      var info = roundInfo(get(r, c.round));
      var game = {
        date: get(r, c.date), time: get(r, c.time), field: get(r, c.field),
        home: get(r, c.home), away: get(r, c.away), roundText: get(r, c.round),
        hs: get(r, c.hs), as: get(r, c.as), n: info.n || 0, ifNeeded: !!info.ifNeeded,
        played: c.hs >= 0 && c.as >= 0 && isNum(get(r, c.hs)) && isNum(get(r, c.as))
      };
      (info.kind === 'semi' ? G.semis : info.kind === 'final' ? G.finals : info.kind === 'champ' ? G.champs : G.other).push(game);
    });
    var keys = Object.keys(CFG.divisions);
    order.sort(function (a, b) {
      return keys.indexOf(a.division) - keys.indexOf(b.division) || (a.letter < b.letter ? -1 : a.letter > b.letter ? 1 : 0);
    });
    order.forEach(function (G) { G.finals.sort(function (a, b) { return a.n - b.n; }); });
    return order;
  }

  function loadPlayoffs() {
    return loadTable(CFG.playoffsUrl || '', SAMPLE.playoffs).then(function (res) {
      var g = parsePlayoffs(res.table);
      if (!g) throw new Error('no playoff columns');
      return { groups: g, sample: res.sample };
    });
  }

  function winnerOf(g) {
    if (!g.played) return '';
    var a = parseFloat(g.hs), b = parseFloat(g.as);
    return a > b ? g.home : b > a ? g.away : '';
  }

  function renderPlayoffs(host, groups) {
    host.textContent = '';
    var byDiv = {};
    groups.forEach(function (G) { (byDiv[G.division] = byDiv[G.division] || []).push(G); });

    function teamRow(name, score, win, seedLabel) {
      var ph = PLACEHOLDER_RE.test(name);
      var label = ph ? (/^\d+$/.test(name) && seedLabel ? 'Seed ' + name : /^(tbd|tba|)$/i.test(name) ? 'TBD' : /^\d+$/.test(name) ? 'TBD' : name) : name;
      return el('div', { class: 'po-team' + (win ? ' is-win' : '') + (ph ? ' is-ph' : '') },
        ph ? el('span', { class: 'po-ph', text: label }) : teamCell(name),
        el('b', { class: 'po-score', text: score }));
    }

    function card(g, label, isSemi) {
      var w = winnerOf(g);
      var when = [g.date, g.time, g.field].filter(Boolean).join(' · ');
      var c = el('div', { class: 'po-card' + (g.played ? ' is-played' : '') + (g.ifNeeded ? ' is-optional' : '') },
        el('div', { class: 'po-head' }, el('strong', { text: label }), when ? el('span', { text: when }) : null),
        teamRow(g.home, g.played ? g.hs : '', w && w === g.home, isSemi),
        teamRow(g.away, g.played ? g.as : '', w && w === g.away, isSemi));
      return c;
    }

    function seriesInfo(finals) {
      var wins = {}, count = {}, label = {}, order = [];
      finals.forEach(function (g) {
        var w = winnerOf(g); if (w) wins[slugify(w)] = (wins[slugify(w)] || 0) + 1;
        [g.home, g.away].forEach(function (n) {
          if (PLACEHOLDER_RE.test(n)) return;
          var k = slugify(n);
          if (!(k in count)) { count[k] = 0; label[k] = n; order.push(k); }
          count[k] += g.played ? 3 : 1;   // teams in played games count most
        });
      });
      // the two teams in the series = the two most-used names
      order.sort(function (a, b) { return count[b] - count[a]; });
      return { wins: wins, names: order.slice(0, 2).map(function (k) { return label[k]; }) };
    }

    function finalColumn(G) {
      var col = el('div', { class: 'bk-col bk-final' });
      var champion = '';
      if (G.champs.length) {
        G.champs.forEach(function (g) { col.append(card(g, 'Championship', false)); var w = winnerOf(g); if (w) champion = w; });
      }
      if (G.finals.length) {
        var info = seriesInfo(G.finals), nm = info.names;
        var need = G.finals.length >= 3 ? 2 : 1;
        var lead = '';
        if (nm.length === 2) {
          var a = info.wins[slugify(nm[0])] || 0, b = info.wins[slugify(nm[1])] || 0;
          if (a || b) {
            if (a >= need || b >= need) { var top = a > b ? nm[0] : nm[1]; champion = top; lead = top + ' win the series ' + Math.max(a, b) + '-' + Math.min(a, b); }
            else if (a === b) lead = 'Series tied ' + a + '-' + b;
            else lead = (a > b ? nm[0] : nm[1]) + ' lead the series ' + Math.max(a, b) + '-' + Math.min(a, b);
          }
        }
        if (lead) col.append(el('p', { class: 'po-series', text: lead }));
        var decided = champion && G.finals.length >= 3;
        G.finals.forEach(function (g) {
          if (g.ifNeeded && decided && !g.played) {
            col.append(el('div', { class: 'po-card is-skipped' }, el('div', { class: 'po-head' }, el('strong', { text: 'Game ' + g.n }), el('span', { text: 'Not needed' }))));
          } else {
            col.append(card(g, 'Game ' + g.n + (g.ifNeeded ? ' (if needed)' : ''), false));
          }
        });
      }
      if (champion) col.append(el('p', { class: 'po-champ' }, el('span', { text: 'Champion' }), el('strong', { text: champion })));
      return col;
    }

    Object.keys(CFG.divisions).forEach(function (k) {
      var list = byDiv[k];
      if (!list) return;
      var sec = el('section', { class: 'block po-division' }, el('h2', { class: 'section-title', text: CFG.divisions[k].name }));
      list.forEach(function (G) {
        var title = G.letter ? G.letter + ' Bracket' : 'Playoff bracket';
        var wrap = el('div', { class: 'po-bracket' }, el('h3', { class: 'po-title', text: title }));
        var hasFinal = G.finals.length || G.champs.length;
        var heads = el('div', { class: 'bk-grid bk-heads' });
        var body = el('div', { class: 'bk-grid bk-body' + (G.semis.length && hasFinal ? '' : ' is-single') });
        if (G.semis.length) {
          heads.append(el('span', { text: 'Semifinals' }), el('span'));
          var sc = el('div', { class: 'bk-col bk-semis' });
          G.semis.forEach(function (g, i) { sc.append(card(g, 'Semifinal ' + (i + 1), true)); });
          body.append(sc);
          if (hasFinal) body.append(el('div', { class: 'bk-links', 'aria-hidden': 'true' }));
        }
        if (hasFinal) { heads.append(el('span', { text: G.champs.length && !G.finals.length ? 'Championship' : 'Final' })); body.append(finalColumn(G)); }
        if (G.other.length) {
          var oc = el('div', { class: 'bk-col bk-other' });
          G.other.forEach(function (g) { oc.append(card(g, g.roundText || 'Game', false)); });
          body.append(oc);
        }
        wrap.append(heads, body);
        sec.append(wrap);
      });
      host.append(sec);
    });
    if (!host.children.length) problem(host, 'No playoff games are on the sheet yet.');
  }

  function initPlayoffsPage() {
    var host = $('#playoffs-view');
    if (!host || document.body.getAttribute('data-page') !== 'playoffs') return;
    loadPlayoffs().then(function (res) {
      renderPlayoffs(host, res.groups);
      showSampleNote(res.sample);
    }).catch(function () {
      problem(host, 'The playoffs can’t be shown right now. Check that the playoffs tab is published and its link is in config.js.');
    });
  }


  /* ---------------- contact page ---------------- */
  function initContactPage() {
    var host = $('#contact-view');
    if (!host || document.body.getAttribute('data-page') !== 'contact') return;
    var C = CFG.contact || {};
    if (!C.formUrl && !C.email) return;            // nothing set up yet: keep the "coming soon" note
    var soon = $('#contact-soon'); if (soon) soon.hidden = true;
    host.textContent = '';
    if (C.intro) host.append(el('p', { class: 'contact-intro', text: C.intro }));
    if (C.email) {
      host.append(el('p', { class: 'contact-email' }, 'Prefer email? Write to ', el('a', { href: 'mailto:' + C.email, text: C.email }), '.'));
    }
    if (C.formUrl) {
      var u = C.formUrl;
      if (!/embedded=true/.test(u)) u += (u.indexOf('?') > -1 ? '&' : '?') + 'embedded=true';
      host.append(
        el('iframe', { class: 'contact-form', src: u, title: 'Contact form', loading: 'lazy' }, 'Loading form…'),
        el('p', { class: 'section-hint' }, 'Form not showing? ', el('a', { href: C.formUrl.replace(/[?&]embedded=true/, ''), target: '_blank', rel: 'noopener', text: 'Open it in a new tab' }), '.'));
    }
  }

  /* ---------------- history page: champions by year ---------------- */
  function initHistoryPage() {
    var host = $('#history-champions');
    if (!host || document.body.getAttribute('data-page') !== 'history') return;
    loadTable(CFG.historyUrl || '', SAMPLE.history).then(function (res) {
      var t = res.table, h = t.headers;
      var yi = findCol(h, /^year$/i), di = findCol(h, /^(division|league)$/i), ci = findCol(h, /^champions?$/i),
          ri = findCol(h, /^runners?[\s-]*up$/i), ni = findCol(h, /^notes?$/i);
      if (yi < 0 || ci < 0) throw new Error('no champion columns');
      // Player names: one cell of names separated by commas, columns Player 1, Player 2 ..., or one player per row.
      var pcols = [];
      h.forEach(function (x, i) { if (/^(players?|roster)(\s*\d+)?$/i.test(x.trim())) pcols.push(i); });
      function namesOf(r) {
        var out = [];
        pcols.forEach(function (i) { String(r[i] || '').split(/[,;\n]+/).forEach(function (n) { n = n.trim(); if (n) out.push(n); }); });
        return out;
      }
      var years = {}, order = [], byKey = {}, last = null;
      t.rows.forEach(function (r) {
        var y = (r[yi] || '').trim(), champ = (r[ci] || '').trim(), names = namesOf(r);
        if (!y && !champ) {                       // a continuation row: more players for the team above
          if (last) names.forEach(function (n) { if (last.players.indexOf(n) === -1) last.players.push(n); });
          return;
        }
        if (!y || !champ) return;
        var dv = di >= 0 ? (r[di] || '').trim() : '', key = (y + '|' + dv + '|' + champ).toLowerCase();
        var item = byKey[key];
        if (!item) {
          item = byKey[key] = { div: dv, champ: champ, runner: ri >= 0 ? (r[ri] || '') : '', note: ni >= 0 ? (r[ni] || '') : '', players: [] };
          if (!years[y]) { years[y] = []; order.push(y); }
          years[y].push(item);
        }
        names.forEach(function (n) { if (item.players.indexOf(n) === -1) item.players.push(n); });
        last = item;
      });
      order.sort(function (a, b) { return (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0); });
      if (!order.length) { problem(host, 'No champions have been added yet.'); return; }
      host.textContent = '';
      var box = el('input', { class: 'hist-search', type: 'search', placeholder: 'Find a team, a player or a year', 'aria-label': 'Find a team, a player or a year' });
      var none = el('p', { class: 'empty', hidden: true, text: 'No champions match that search.' });
      var list = el('div', { class: 'hist-years' });
      var blocks = [];
      order.forEach(function (y, i) {
        var d = el('details', { class: 'hist-year' }, el('summary', {}, el('span', { text: y }), ' Champions'));
        if (i === 0) d.open = true;
        var ul = el('ul', { class: 'hist-list' });
        var rows = years[y].map(function (x) {
          var li = el('li', {}, el('span', { class: 'hist-div', text: x.div }), el('strong', { class: 'hist-team', text: x.champ }));
          if (x.runner) li.append(el('span', { class: 'hist-note', text: 'Runner-up: ' + x.runner }));
          if (x.note) li.append(el('span', { class: 'hist-note', text: x.note }));
          if (x.players.length) li.append(el('span', { class: 'hist-players', text: x.players.join(', ') }));
          ul.append(li);
          return { li: li, text: (y + ' ' + x.div + ' ' + x.champ + ' ' + x.runner + ' ' + x.players.join(' ')).toLowerCase() };
        });
        d.append(ul); list.append(d);
        blocks.push({ d: d, rows: rows, first: i === 0 });
      });
      box.addEventListener('input', function () {
        var q = box.value.trim().toLowerCase(), shown = 0;
        blocks.forEach(function (b) {
          var n = 0;
          b.rows.forEach(function (r) { var ok = !q || r.text.indexOf(q) > -1; r.li.hidden = !ok; if (ok) n++; });
          b.d.hidden = n === 0; shown += n;
          if (q) b.d.open = n > 0; else b.d.open = b.first;
        });
        none.hidden = shown > 0;
      });
      host.append(box, list, none);
    }).catch(function () {
      problem(host, 'The list of champions can’t be shown right now. Check that the History tab is published and its link is in config.js.');
    });
  }

  /* ---------------- go ---------------- */
  buildHeader();
  buildFooter();
  initCountdown();
  initHomeCards();
  initDivisionPage();
  initTeamPage();
  initGamePage();
  initSchedulePage();
  initPlayoffsPage();
  initContactPage();
  initHistoryPage();

  // Team pages use the address after # for the team name, so the jump links scroll instead of changing the address.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.jump-nav a');
    if (!a || document.body.getAttribute('data-page') !== 'team') return;
    var target = document.getElementById((a.getAttribute('href') || '').replace(/^#/, ''));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Pages with live data reload themselves every few minutes, but only while someone is looking at them
  // and has not touched the page for a little while, so nobody loses their place mid-read.
  (function autoRefresh() {
    var pages = { home: 1, division: 1, schedule: 1, playoffs: 1, team: 1, game: 1 };
    if (!pages[document.body.getAttribute('data-page')]) return;
    var minutes = CFG.autoRefreshMinutes === undefined ? 5 : Number(CFG.autoRefreshMinutes);
    if (!(minutes > 0)) return;
    var every = minutes * 60000, idleNeeded = Math.min(120000, every / 2);
    var loaded = Date.now(), touched = Date.now();
    ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(function (ev) {
      window.addEventListener(ev, function () { touched = Date.now(); }, { passive: true });
    });
    function due() {
      var now = Date.now();
      if (document.visibilityState !== 'visible') return false;
      if (now - loaded < every || now - touched < idleNeeded) return false;
      var f = document.activeElement;
      return !(f && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName));
    }
    function check() { if (due()) location.reload(); }
    setInterval(check, Math.min(30000, every / 2));
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && Date.now() - loaded >= every) location.reload();
    });
  })();

  // exposed for testing only
  window.__hpsa = { parseCSV: parseCSV, parseWhen: parseWhen, slugify: slugify, buildTable: buildTable };
})();
