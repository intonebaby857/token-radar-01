(function () {
  var R = window.RADAR;
  var countEl = document.getElementById('count');
  if (!R || !Array.isArray(R.rows)) {
    countEl.textContent = 'No radar data loaded.';
    return;
  }

  var params = new URLSearchParams(window.location.search);
  var state = {
    q: params.get('q') || '',
    category: params.get('category') || '',
    chain: params.get('chain') || '',
    minTvl: Number(params.get('minTvl') || 0),
    sort: params.get('sort') || 'rank',
    dir: 1,
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function money(n) {
    if (n == null || !isFinite(n)) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  }
  function pct(x) {
    if (x == null || !isFinite(x)) return '<span>—</span>';
    var v = x.toFixed(1) + '%';
    if (x > 0) return '<span class="up">+' + v + '</span>';
    if (x < 0) return '<span class="down">' + v + '</span>';
    return '<span>' + v + '</span>';
  }
  function ageText(d) {
    if (d == null) return '—';
    if (d < 30) return d + 'd';
    if (d < 365) return Math.round(d / 30) + 'mo';
    return (d / 365).toFixed(1) + 'y';
  }

  // ---- filter controls ----
  var catSel = document.getElementById('category');
  var chainSel = document.getElementById('chain');
  var cats = [];
  var chains = [];
  R.rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category);
    r.chains.forEach(function (c) {
      if (chains.indexOf(c) < 0) chains.push(c);
    });
  });
  cats.sort();
  chains.sort();
  cats.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c;
    o.textContent = c;
    catSel.appendChild(o);
  });
  chains.forEach(function (c) {
    var o = document.createElement('option');
    o.value = c;
    o.textContent = c;
    chainSel.appendChild(o);
  });
  document.getElementById('q').value = state.q;
  catSel.value = state.category;
  chainSel.value = state.chain;
  document.getElementById('minTvl').value = String(state.minTvl);
  document.getElementById('sort').value = state.sort;

  document.getElementById('badges').innerHTML =
    '<span class="badge">Snapshot ' + esc(R.as_of) + '</span>' +
    '<span class="badge">' + R.board_size + ' rows</span>' +
    '<span class="badge">' + R.watchlist_size + ' watchlist</span>' +
    '<span class="badge">model ' + esc(R.model_version) + '</span>';

  document.getElementById('method').textContent =
    'implied value = TVL x ' + R.model.base_multiple + ' x (1 + clamped 7-day change x ' + R.model.growth_weight +
    ') x maturity, where maturity runs ' + R.model.maturity_floor + '–' + (R.model.maturity_floor + R.model.maturity_range) +
    ' over the first ' + R.model.maturity_days + ' days a protocol has run with no token recorded (' +
    R.model.unknown_age_days + ' days when the listing date is unknown). Growth is clamped to ' +
    R.model.growth_floor + '% … ' + R.model.growth_cap + '%.';

  // ---- board ----
  var tbody = document.getElementById('rows');
  var sortKeys = {
    rank: function (r) { return r.rank; },
    name: function (r) { return r.name.toLowerCase(); },
    category: function (r) { return (r.category || '').toLowerCase(); },
    tvl: function (r) { return r.tvl_usd; },
    change: function (r) { return r.change_7d == null ? -Infinity : r.change_7d; },
    age: function (r) { return r.age_days == null ? -1 : r.age_days; },
    implied: function (r) { return r.implied_value_usd; },
  };

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return R.rows.filter(function (r) {
      if (state.category && r.category !== state.category) return false;
      if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
      if (state.minTvl && r.tvl_usd < state.minTvl) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function render() {
    var rows = filtered();
    var key = sortKeys[state.sort] || sortKeys.rank;
    rows.sort(function (a, b) {
      var va = key(a);
      var vb = key(b);
      if (va < vb) return -1 * state.dir;
      if (va > vb) return 1 * state.dir;
      return a.slug < b.slug ? -1 : 1;
    });
    countEl.textContent = 'Showing ' + rows.length + ' of ' + R.rows.length + ' rows · ' +
      rows.filter(function (r) { return r.watchlist; }).length + ' on the watchlist';
    if (rows.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="empty">No protocols match these filters.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(function (r) {
      return '<tr data-slug="' + esc(r.slug) + '">' +
        '<td class="num">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span> <span class="slug">' + esc(r.slug) + '</span>' +
        (r.watchlist ? '<span class="tag">Watchlist</span>' : '') + '</td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td>' + esc(r.chains.join(', ') || '—') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + pct(r.change_7d) + '</td>' +
        '<td class="num">' + ageText(r.age_days) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td>' +
        '</tr>';
    }).join('');
  }

  tbody.addEventListener('click', function (ev) {
    var tr = ev.target.closest('tr[data-slug]');
    if (tr) openDetail(tr.getAttribute('data-slug'), true);
  });

  document.querySelectorAll('#board th[data-sort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var k = th.getAttribute('data-sort');
      if (state.sort === k) {
        state.dir = -state.dir;
      } else {
        state.sort = k;
        state.dir = k === 'rank' ? 1 : -1;
      }
      document.getElementById('sort').value = state.sort;
      render();
    });
  });

  function bind(id, fn) {
    document.getElementById(id).addEventListener('input', function (ev) {
      fn(ev.target.value);
      render();
    });
    document.getElementById(id).addEventListener('change', function (ev) {
      fn(ev.target.value);
      render();
    });
  }
  bind('q', function (v) { state.q = v; });
  bind('category', function (v) { state.category = v; });
  bind('chain', function (v) { state.chain = v; });
  bind('minTvl', function (v) { state.minTvl = Number(v); });
  bind('sort', function (v) {
    state.sort = v;
    state.dir = v === 'rank' ? 1 : -1;
  });

  // ---- detail ----
  var detailEl = document.getElementById('detail');
  function openDetail(slug, scroll) {
    var r = null;
    for (var i = 0; i < R.rows.length; i++) {
      if (R.rows[i].slug === slug) { r = R.rows[i]; break; }
    }
    if (!r) return;
    document.getElementById('detailTitle').textContent = '#' + r.rank + ' · ' + r.name;
    var steps = r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    document.getElementById('detailBody').innerHTML =
      '<div class="kv">' +
      '<span>Category <b>' + esc(r.category || '—') + '</b></span>' +
      '<span>Chains <b>' + esc(r.chains.join(', ') || '—') + '</b></span>' +
      '<span>TVL <b>' + money(r.tvl_usd) + '</b></span>' +
      '<span>7d <b>' + (r.change_7d == null ? '—' : r.change_7d.toFixed(1) + '%') + '</b></span>' +
      '<span>Listed <b>' + esc(r.listed_at || '—') + '</b></span>' +
      '<span>Age <b>' + ageText(r.age_days) + '</b></span>' +
      '<span>Implied value <b>' + money(r.implied_value_usd) + '</b></span>' +
      '<span>Growth x <b>' + r.growth_multiplier + '</b></span>' +
      '<span>Maturity x <b>' + r.maturity_multiplier + '</b></span>' +
      (r.watchlist ? '<span><b>On the watchlist</b></span>' : '') +
      '</div>' +
      '<p class="note">The snapshot records no token for this protocol. That is the record, not proof that no token exists.</p>' +
      '<h3>How to farm it</h3><ol class="steps">' + steps + '</ol>';
    detailEl.hidden = false;
    if (scroll) detailEl.scrollIntoView({ block: 'start' });
  }
  document.getElementById('detailClose').addEventListener('click', function () {
    detailEl.hidden = true;
  });

  // ---- live tokens ----
  document.getElementById('liveRows').innerHTML = R.live.map(function (p) {
    return '<tr><td><span class="name">' + esc(p.name) + '</span> <span class="slug">' + esc(p.slug) + '</span></td>' +
      '<td>' + esc(p.category || '—') + '</td>' +
      '<td>' + esc(p.chains.join(', ') || '—') + '</td>' +
      '<td class="num">' + money(p.tvl_usd) + '</td>' +
      '<td class="num"><b>' + money(p.mcap_usd) + '</b></td>' +
      '<td class="num">' + pct(p.change_7d) + '</td></tr>';
  }).join('');

  render();
  var detailSlug = params.get('detail');
  if (detailSlug) openDetail(detailSlug, true);
})();
