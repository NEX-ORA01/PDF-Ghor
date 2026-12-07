/* PDF ঘর — শেয়ার্ড আউটলাইন আইকন (NID প্রিন্ট, ফটো স্টুডিও, ফটো প্রিন্ট)
   স্টাইল: ২৪×২৪ গ্রিড, গোল প্রান্ত, কারেন্ট-কালার স্ট্রোক (সাইডবারের আইকনের মতো)।
   ইমোজি/অক্ষর-চিহ্ন আপনা-আপনি SVG আইকনে বদলে যায়, ডায়নামিক বাটনেও। */
(function () {
  'use strict';
  var P = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    next: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"/>',
    down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    paste: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
    rotl: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    rotr: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo: '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    movh: '<path d="m18 8 4 4-4 4"/><path d="M2 12h20"/><path d="m6 8-4 4 4 4"/>',
    movv: '<path d="M12 2v20"/><path d="m8 18 4 4 4-4"/><path d="m8 6 4-4 4 4"/>',
    copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    warn: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    spark: '<path d="M9.9 15.5A2 2 0 0 0 8.5 14.1l-6.1-1.6a.5.5 0 0 1 0-1l6.1-1.6A2 2 0 0 0 9.9 8.5l1.6-6.1a.5.5 0 0 1 1 0l1.6 6.1a2 2 0 0 0 1.4 1.4l6.1 1.6a.5.5 0 0 1 0 1l-6.1 1.6a2 2 0 0 0-1.4 1.4l-1.6 6.1a.5.5 0 0 1-1 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M9.9 9.9a3 3 0 1 0 4.2 4.2"/><path d="M10.7 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a13 13 0 0 1-1.7 2.7"/><path d="M6.6 6.6A13.5 13.5 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="m2 2 20 20"/>',
    grip: '<circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/>',
    chl: '<path d="m15 18-6-6 6-6"/>',
    chr: '<path d="m9 18 6-6-6-6"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    swap: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>',
    sliders: '<path d="M21 4h-7"/><path d="M10 4H3"/><path d="M21 12h-9"/><path d="M8 12H3"/><path d="M21 20h-5"/><path d="M12 20H3"/><path d="M14 2v4"/><path d="M8 10v4"/><path d="M16 18v4"/>',
    columns: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/>',
    scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><rect x="8" y="8" width="8" height="8" rx="1"/>',
    eraser: '<path d="m7 21-4.3-4.3a1 1 0 0 1 0-1.4l9.6-9.6a1 1 0 0 1 1.4 0l5.6 5.6a1 1 0 0 1 0 1.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16c3.3 0 6-2.7 6-6 0-4.9-4.5-9-10-9z"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>'
  };
  /* অক্ষর/ইমোজি → আইকনের নাম */
  var G = {
    '🖨': 'print', '📁': 'folder', '⬇': 'down', '📋': 'paste', '✂': 'crop', '🗑': 'trash', '📱': 'phone', '🔗': 'link',
    '✨': 'spark', '✦': 'spark', '⚠': 'warn', '👁': 'eye', '⦸': 'eyeoff', '⋮⋮': 'grip',
    '⟲': 'rotl', '↺': 'rotl', '⟳': 'rotr', '↶': 'undo', '↷': 'redo', '↔': 'movh', '↕': 'movv',
    '⧉': 'copy', '▦': 'grid', '✓': 'check', '✕': 'close', '⇄': 'swap'
  };
  /* শুধু বাটন/.ic-এর ভেতরে বদলাবে (সাধারণ লেখায় "Ctrl+V", "A → B" ঠিক থাকবে) */
  var B = { '←': 'back', '→': 'next', '‹': 'chl', '›': 'chr', '＋': 'plus', '－': 'minus', '+': 'plus', '−': 'minus', '×': 'close' };
  /* i.ic[data-i] — নাম থেকে সরাসরি আইকন (ট্যাব/ব্যাকগ্রাউন্ড/এনহ্যান্স ইত্যাদিতেও) */
  var N = {
    undo: 'undo', redo: 'redo', rotl: 'rotl', rotr: 'rotr', add: 'plus', plus: 'plus', minus: 'minus', phone: 'phone', folder: 'folder',
    down: 'down', pdf: 'down', print: 'print', home: 'home', back: 'back', wand: 'spark', check: 'check', reset: 'rotl', resetframe: 'rotl',
    eye: 'eye', eyeoff: 'eyeoff', trash: 'trash', grip: 'grip', close: 'close', link: 'link', chl: 'chl', chr: 'chr', warn: 'warn', joint: 'columns',
    image: 'image', crop: 'crop', bg: 'layers', fx: 'sliders', autocrop: 'scan', eraser: 'eraser', restore: 'undo', palette: 'palette', off: 'ban', text: 'text'
  };

  function svg(name, cls) {
    return '<svg class="pgi' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + P[name] + '</svg>';
  }
  window.PGI = { svg: svg, names: Object.keys(P) };

  var css = 'svg.pgi{width:1.2em;height:1.2em;flex:none;display:inline-block;vertical-align:-.25em;stroke:currentColor;fill:none;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;overflow:visible}' +
    '.btn svg.pgi{width:17px;height:17px;vertical-align:middle}' +
    '.btn.sm svg.pgi{width:16px;height:16px}' +
    'button:not(.btn) svg.pgi,summary svg.pgi,.li svg.pgi{margin-inline-end:.15em}' +
    '.ic{line-height:0;display:inline-flex;align-items:center;justify-content:center}' +
    '.ic svg.pgi{width:1.15em;height:1.15em;vertical-align:middle}' +
    '.ps-hd .btn .ic,.ps-top .btn .ic{font-size:17px}' +
    '.ps-empty .em-ic .ic svg.pgi{width:30px;height:30px;stroke-width:1.5}' +
    '.ps-ly .jl .ic svg.pgi{width:14px;height:14px}' +
    '.ps-ly .gr .ic{letter-spacing:0}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var allRe = new RegExp('(' + Object.keys(G).sort(function (a, b) { return b.length - a.length; }).join('|') + ')\\uFE0F?', 'g');
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var btnRe = new RegExp('(' + Object.keys(G).concat(Object.keys(B)).sort(function (a, b) { return b.length - a.length; }).map(esc).join('|') + ')\\uFE0F?', 'g');

  function inBtn(el) { return !!(el && el.closest && el.closest('button,.btn,.ic,.li,summary')); }

  function convertText(tn) {
    var p = tn.parentNode;
    if (!p || p.nodeType !== 1) return;
    var tag = p.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'OPTION' || tag === 'TITLE' || tag === 'NOSCRIPT') return;
    var txt = tn.nodeValue;
    if (!txt) return;
    var btn = inBtn(p);
    var re = btn ? btnRe : allRe;
    re.lastIndex = 0;
    if (!re.test(txt)) return;
    re.lastIndex = 0;
    var wholeIc = p.classList && p.classList.contains('ic');
    var flex = !!(p.closest && p.closest('.btn')) && !wholeIc;
    var frag = document.createDocumentFragment(), last = 0, m, any = false;
    while ((m = re.exec(txt))) {
      var ch = m[1], name = G[ch] || B[ch];
      if (!name) continue;
      /* ASCII + / − : শুধু একা থাকলে বা শুরুতে "+ " থাকলে আইকন; "Ctrl+V" ইত্যাদি অক্ষত */
      if (ch === '+' || ch === '−' || ch === '×') {
        var before = txt.slice(0, m.index), after = txt.slice(m.index + ch.length);
        var lead = before.trim() === '' && (after === '' || /^\s/.test(after));
        if (!wholeIc && !lead) continue;
      }
      if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
      var holder = document.createElement('span');
      holder.innerHTML = svg(name);
      frag.appendChild(holder.firstChild);
      last = m.index + m[0].length;
      /* .btn ফ্লেক্স gap দেয়, তাই আইকনের পরের স্পেস বাদ */
      if (flex && /^\s+/.test(txt.slice(last))) last += txt.slice(last).match(/^\s+/)[0].length;
      any = true;
    }
    if (!any) return;
    if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
    p.replaceChild(frag, tn);
  }

  function hydrateIc(e) {
    var n = e.getAttribute('data-i');
    var name = N[n];
    if (!name) return;
    var cur = e.firstElementChild;
    if (cur && cur.classList && cur.classList.contains('pgi') && e.getAttribute('data-pgi') === name && e.childNodes.length === 1) return;
    e.setAttribute('data-pgi', name);
    e.innerHTML = svg(name);
  }

  function scan(root) {
    if (!root) return;
    if (root.nodeType === 3) { convertText(root); return; }
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches('i.ic[data-i]')) hydrateIc(root);
    if (root.querySelectorAll) {
      root.querySelectorAll('i.ic[data-i]').forEach(hydrateIc);
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
      while ((n = w.nextNode())) list.push(n);
      list.forEach(convertText);
    }
  }

  var busy = false;
  function run() {
    scan(document.body);
    try {
      new MutationObserver(function (muts) {
        if (busy) return;
        busy = true;
        try {
          muts.forEach(function (m) {
            if (m.type === 'characterData') { scan(m.target); return; }
            m.addedNodes.forEach(scan);
            if (m.type === 'childList' && m.target.matches && m.target.matches('i.ic[data-i]')) hydrateIc(m.target);
          });
        } finally { busy = false; }
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) { }
  }
  if (document.body) run(); else document.addEventListener('DOMContentLoaded', run);
})();
