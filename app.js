(function(){
  'use strict';
  var ICON_T = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 10h14M8 20l-2 2M16 20l2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="13.5" r="1.2" fill="currentColor"/><circle cx="15" cy="13.5" r="1.2" fill="currentColor"/></svg>';
  var ICON_CAR = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 13l2-5h12l2 5v5h-2v-2H6v2H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7.5" cy="14.5" r="1.2" fill="currentColor"/><circle cx="16.5" cy="14.5" r="1.2" fill="currentColor"/></svg>';

  // Region quick-pills set the directory region filter without a reload.
  document.querySelectorAll('.region-pills a.pill').forEach(function(a){
    a.addEventListener('click', function(e){
      var sel = document.getElementById('f-region');
      if (!sel) return;
      e.preventDefault();
      var region = new URL(a.href, window.location.href).searchParams.get('region') || '';
      sel.value = region;
      sel.dispatchEvent(new Event('change'));
      var dir = document.getElementById('directory');
      if (dir) dir.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    });
  });

  // Botanical "unfurl" reveals. Elements already in (or above) the viewport stay visible,
  // and nothing is hidden if IntersectionObserver or JS is unavailable.
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce) {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var revealables = document.querySelectorAll('main .card, main .place, main figure, main .month, main .season-box, main .swap-card, main .compare-card, main .checklist li, main .sponsor, main .newsletter, main .strip li');
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting) { en.target.classList.remove('reveal-pending'); en.target.classList.add('reveal-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    revealables.forEach(function(el){
      if (el.getBoundingClientRect().top > vh * 0.92) { el.classList.add('reveal-pending'); io.observe(el); }
    });
    // Animated SVG data bars (bloom calendar, frost timeline)
    var charts = document.querySelectorAll('[data-animate-bars]');
    var bio = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting) { en.target.classList.remove('bars-pending'); en.target.classList.add('bars-in'); bio.unobserve(en.target); }
      });
    }, { threshold: 0.2 });
    charts.forEach(function(el){
      if (el.getBoundingClientRect().top > vh * 0.92) { el.classList.add('bars-pending'); bio.observe(el); }
    });
  }
  // Newsletter stubs: no backend yet, so never send data anywhere.
  document.querySelectorAll('form[data-newsletter]').forEach(function(f){
    f.addEventListener('submit', function(e){
      e.preventDefault();
      var msg = f.parentNode.querySelector('.nl-msg');
      if (msg) msg.textContent = 'Thanks! The newsletter is not live yet. Check back soon for the first issue.';
    });
  });
  // Homepage quick search jumps to the directory with the query applied.
  var jump = document.querySelector('form[data-jump]');
  if (jump) jump.addEventListener('submit', function(e){
    e.preventDefault();
    var q = (jump.querySelector('input') || {}).value || '';
    window.location.href = '/nurseries/' + (q.trim() ? '?q=' + encodeURIComponent(q.trim()) : '');
  });
  var dir = document.getElementById('directory');
  if (!dir) return;
  var data = JSON.parse(document.getElementById('directory-data').textContent);
  var regionNames = {};
  data.regions.forEach(function(r){ regionNames[r.id] = r.label; });
  var kindNames = {'plant-shop':'Plant shop','garden-center':'Garden center','nursery':'Nursery','farm':'Farm stand','florist':'Florist','flower-farm':'Flower farm'};
  var tagNames = {'houseplants':'Houseplants','natives':'Natives','perennials':'Perennials','trees':'Trees & shrubs','succulents':'Succulents','supplies':'Supplies','florists':'Florist','cut-flowers':'Cut flowers','flower-farms':'Flower farm'};
  var els = {
    q: document.getElementById('f-q'), region: document.getElementById('f-region'),
    specialty: document.getElementById('f-specialty'), access: document.getElementById('f-access'),
    kind: document.getElementById('f-kind'), reset: document.getElementById('f-reset'),
    count: document.getElementById('results-count'), list: document.getElementById('results')
  };
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function params(){ return new URLSearchParams(window.location.search); }
  function applyParams(){
    var p = params();
    ['q','region','specialty','access','kind'].forEach(function(k){
      if (p.has(k) && els[k]) els[k].value = p.get(k);
    });
  }
  function matches(p){
    var q = els.q.value.trim().toLowerCase();
    if (q) {
      var hay = [p.name, p.area, regionNames[p.region], p.address, p.note, p.specialties.join(' '), kindNames[p.kind]].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (els.region.value && p.region !== els.region.value) return false;
    if (els.specialty.value && p.specialties.indexOf(els.specialty.value) === -1) return false;
    if (els.kind && els.kind.value && p.kind !== els.kind.value) return false;
    var a = els.access.value;
    if (a === 't' && !(p.transit === 't' || p.transit === 'both')) return false;
    if (a === 'car' && !(p.transit === 'car' || p.transit === 'both')) return false;
    return true;
  }
  function card(p){
    var tags = '<span class="tag tag-kind">' + esc(kindNames[p.kind] || p.kind) + '</span>' + p.specialties.map(function(s){ return '<span class="tag">' + esc(tagNames[s] || s) + '</span>'; }).join('');
    var access = p.transit === 't' ? 'T-friendly' : p.transit === 'both' ? 'T-friendly + parking' : 'Best by car';
    return '<article class="place" data-id="' + esc(p.id) + '">' +
      '<h3>' + esc(p.name) + '</h3>' +
      '<p class="where">' + esc(p.area) + ' &middot; ' + esc(regionNames[p.region]) + '<br>' + esc(p.address) + '</p>' +
      '<div class="tags">' + tags + '</div>' +
      '<p class="note-line">' + esc(p.note) + '</p>' +
      '<p class="transit">' + (p.transit === 'car' ? ICON_CAR : ICON_T) + '<strong>' + access + ':</strong> ' + esc(p.transitNote) + '</p>' +
      '<a class="visit" href="' + esc(p.url) + '" rel="noopener" target="_blank">Visit website &rarr;</a>' +
      '</article>';
  }
  function render(push){
    var res = data.places.filter(matches);
    els.list.innerHTML = res.length ? res.map(card).join('') : '<p>No matches. Try clearing a filter or searching a neighborhood.</p>';
    els.count.textContent = res.length + ' of ' + data.places.length + ' places';
    if (push && window.history && history.replaceState) {
      var p = new URLSearchParams();
      ['q','region','specialty','access','kind'].forEach(function(k){ if (els[k] && els[k].value) p.set(k, els[k].value); });
      var qs = p.toString();
      history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : ''));
    }
  }
  ['q','region','specialty','access','kind'].forEach(function(k){
    if (!els[k]) return;
    els[k].addEventListener(els[k].tagName === 'INPUT' ? 'input' : 'change', function(){ render(true); });
  });
  if (els.reset) els.reset.addEventListener('click', function(){
    ['q','region','specialty','access','kind'].forEach(function(k){ if (els[k]) els[k].value = ''; });
    render(true);
  });
  applyParams();
  render(false);
})();
