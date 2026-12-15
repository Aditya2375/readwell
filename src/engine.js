/*!
 * Readwell engine
 * Turns an article into a page that fits the reader: dyslexia typography,
 * ADHD focus mode, and read-aloud. Shared by the extension and the demo site.
 *
 * MIT License. Copyright (c) 2026 Aditya Kulkarni
 */
(function (global) {
  'use strict';

  var DEFAULTS = {
    mode: 'dyslexia',
    fontSize: 20,
    lineHeight: 1.85,
    letterSpacing: 0.05,
    wordSpacing: 0.14,
    measure: 62,
    theme: 'paper',
    ttsRate: 1,
    dim: true
  };

  var JUNK = 'script,style,noscript,iframe,svg,canvas,video,audio,form,button,select,textarea,' +
    'nav,header,footer,aside,[role="navigation"],[role="banner"],[role="contentinfo"],' +
    '[role="complementary"],[role="search"],[aria-hidden="true"],[hidden]';

  var ABBREV = /(?:^|\s)(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc|e\.g|i\.e|fig|Fig|no|No|vol|Vol|pp|cf|al|approx)\.$/;

  var CSS = [
    ':host{all:initial;--rw-size:20px;--rw-lh:1.85;--rw-ls:.05em;--rw-ws:.14em;--rw-measure:62ch;',
    '--rw-bg:#fbf8f1;--rw-fg:#1b1c1e;--rw-muted:#6b6e75;--rw-accent:#0f6b5c;--rw-line:rgba(27,28,30,.14);',
    '--rw-hl:rgba(255,209,102,.55);--rw-sans:"Readwell Sans","Atkinson Hyperlegible",Verdana,Tahoma,"Segoe UI",system-ui,sans-serif;',
    '--rw-serif:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;--rw-body:var(--rw-sans)}',
    ':host([data-theme="night"]){--rw-bg:#111312;--rw-fg:#e9e6de;--rw-muted:#9a9d97;--rw-accent:#7fd6bd;',
    '--rw-line:rgba(233,230,222,.18);--rw-hl:rgba(127,214,189,.28)}',
    ':host([data-theme="contrast"]){--rw-bg:#000;--rw-fg:#fff;--rw-muted:#cfcfcf;--rw-accent:#ffe14d;',
    '--rw-line:rgba(255,255,255,.35);--rw-hl:rgba(255,225,77,.35)}',
    ':host([data-variant="overlay"]){position:fixed;inset:0;z-index:2147483646;display:block;background:var(--rw-bg);color:var(--rw-fg)}',
    ':host([data-variant="inline"]){position:relative;display:block;background:var(--rw-bg);color:var(--rw-fg);min-height:100%}',
    '*{box-sizing:border-box}',
    '.app{display:flex;flex-direction:column;height:100%;background:var(--rw-bg);color:var(--rw-fg);font-family:var(--rw-sans)}',
    '.bar{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--rw-line);background:var(--rw-bg);flex:0 0 auto}',
    '.brand{font:700 12px/1 var(--rw-sans);letter-spacing:.16em;text-transform:uppercase;color:var(--rw-accent);white-space:nowrap}',
    '.seg{display:flex;gap:3px;background:rgba(127,127,127,.12);padding:3px;border-radius:999px}',
    '.seg button{border:0;background:transparent;color:var(--rw-fg);font:500 13px/1 var(--rw-sans);padding:8px 13px;border-radius:999px;cursor:pointer}',
    '.seg button[aria-pressed="true"]{background:var(--rw-accent);color:var(--rw-bg)}',
    '.seg button:focus-visible,.icon:focus-visible,.panel button:focus-visible{outline:2px solid var(--rw-accent);outline-offset:2px}',
    '.spacer{flex:1 1 auto}',
    '.icon{width:36px;height:36px;display:grid;place-items:center;border:1px solid var(--rw-line);background:transparent;',
    'border-radius:10px;color:var(--rw-fg);cursor:pointer;font:600 13px/1 var(--rw-sans);padding:0}',
    '.icon:hover{border-color:var(--rw-accent)}',
    '.icon[aria-pressed="true"]{background:var(--rw-accent);border-color:var(--rw-accent);color:var(--rw-bg)}',
    '.panel{display:grid;grid-template-columns:repeat(auto-fit,minmax(272px,1fr));gap:12px 26px;padding:14px 18px;',
    'border-bottom:1px solid var(--rw-line);background:var(--rw-bg);flex:0 0 auto}',
    '.panel[hidden]{display:none}',
    '.row{display:flex;align-items:center;gap:10px;font:500 12px/1 var(--rw-sans);color:var(--rw-muted)}',
    '.row span{min-width:96px;white-space:nowrap}',
    '.row input[type=range]{flex:1 1 60px;min-width:0;accent-color:var(--rw-accent);height:18px}',
    '.row output{flex:0 0 auto;min-width:40px;text-align:right;font-variant-numeric:tabular-nums;color:var(--rw-fg);white-space:nowrap}',
    '.row button{white-space:nowrap}',
    '.themes{display:flex;gap:6px}',
    '.themes button{border:1px solid var(--rw-line);background:transparent;color:var(--rw-fg);font:500 12px/1 var(--rw-sans);',
    'padding:7px 10px;border-radius:8px;cursor:pointer}',
    '.themes button[aria-pressed="true"]{background:var(--rw-accent);border-color:var(--rw-accent);color:var(--rw-bg)}',
    '.scroller{flex:1 1 auto;overflow:auto;overflow-x:hidden;position:relative}',
    ':host([data-variant="inline"]) .scroller{overflow:visible;flex:0 0 auto}',
    '.doc{max-width:calc(var(--rw-measure) + 112px);margin:0 auto;padding:44px 56px 120px}',
    '.article{font-family:var(--rw-body);font-size:var(--rw-size);line-height:var(--rw-lh);letter-spacing:var(--rw-ls);',
    'word-spacing:var(--rw-ws);color:var(--rw-fg);text-align:left;hyphens:none;-webkit-hyphens:none;overflow-wrap:break-word}',
    '.article h1,.article h2,.article h3{font-family:var(--rw-serif);font-weight:700;line-height:1.25;letter-spacing:0;word-spacing:normal}',
    '.article h1{font-size:1.62em;margin:0 0 .7em}',
    '.article h2{font-size:1.24em;margin:1.8em 0 .6em}',
    '.article h3{font-size:1.08em;margin:1.6em 0 .5em}',
    '.article .byline{font-size:.78em;color:var(--rw-muted);letter-spacing:0;word-spacing:normal;margin:-.4em 0 2em}',
    '.article p{margin:0 0 1.05em}',
    '.article ul,.article ol{margin:0 0 1.05em;padding-left:1.4em}',
    '.article li{margin:0 0 .5em}',
    '.article blockquote{margin:1.4em 0;padding:.2em 0 .2em 1.1em;border-left:3px solid var(--rw-accent);color:var(--rw-fg)}',
    '.article pre{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.82em;line-height:1.5;letter-spacing:0;',
    'word-spacing:normal;white-space:pre-wrap;background:rgba(127,127,127,.12);padding:14px 16px;border-radius:10px;margin:0 0 1.2em}',
    '.article figure{margin:1.6em 0}',
    '.article img{display:block;max-width:100%;height:auto;border-radius:10px}',
    '.article .cap{font-size:.78em;color:var(--rw-muted);letter-spacing:0;word-spacing:normal;margin:.6em 0 0}',
    '.article:focus{outline:none}',
    '.s{border-radius:4px;padding:.06em 0;margin:0}',
    '.s.is-speaking{background:var(--rw-hl);box-shadow:0 0 0 2px var(--rw-hl)}',
    '.article[data-dim="true"] .blk{opacity:.28;transition:opacity .18s ease}',
    '.article[data-dim="true"] .blk.is-focus{opacity:1}',
    '.article[data-chunked="true"] .blk{margin-bottom:1.5em}',
    '.empty{font:500 14px/1.6 var(--rw-sans);color:var(--rw-muted);padding:40px 24px;text-align:center}',
    '.prog{position:absolute;left:0;right:0;bottom:0;height:3px;background:transparent;pointer-events:none}',
    ':host([data-variant="inline"]) .prog{display:none}',
    '.prog i{display:block;height:100%;width:0;background:var(--rw-accent);transition:width .12s linear}'
  ].join('');

  function buildCss(fonts) {
    var faces = '';
    if (fonts && fonts.regular) {
      faces += "@font-face{font-family:'Readwell Sans';font-style:normal;font-weight:400;font-display:swap;src:url('" +
        fonts.regular + "') format('woff2')}";
    }
    if (fonts && fonts.bold) {
      faces += "@font-face{font-family:'Readwell Sans';font-style:normal;font-weight:700;font-display:swap;src:url('" +
        fonts.bold + "') format('woff2')}";
    }
    return faces + CSS;
  }

  function assign(target) {
    for (var i = 1; i < arguments.length; i++) {
      var src = arguments[i];
      if (!src) continue;
      for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) target[k] = src[k];
    }
    return target;
  }

  function cleanText(node) {
    return (node.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function scoreCandidate(node) {
    var paras = node.querySelectorAll('p');
    var chars = 0, linkChars = 0, i, j;
    for (i = 0; i < paras.length; i++) {
      chars += cleanText(paras[i]).length;
      var anchors = paras[i].querySelectorAll('a');
      for (j = 0; j < anchors.length; j++) linkChars += cleanText(anchors[j]).length;
    }
    if (!chars) return 0;
    var density = Math.min(linkChars / chars, 0.9);
    var bonus = (node.tagName === 'ARTICLE' || node.tagName === 'MAIN') ? 1.3 : 1;
    return chars * bonus * (1 - density);
  }

  function collectBlocks(container) {
    var out = [];
    function push(tag, text, extra) {
      if (!text) return;
      text = text.trim();
      if (!text) return;
      var last = out[out.length - 1];
      if (last && last.tag === tag && last.text === text) return;
      var block = { tag: tag, text: text };
      if (extra) assign(block, extra);
      out.push(block);
    }
    function walk(node) {
      var kids = node.children;
      for (var i = 0; i < kids.length; i++) {
        var child = kids[i];
        var tag = child.tagName.toLowerCase();
        if (tag === 'img') {
          var alt = (child.getAttribute('alt') || '').trim();
          var src = child.currentSrc || child.getAttribute('src') || '';
          if (src && alt) push('img', alt, { src: src });
          continue;
        }
        if (tag === 'pre') { push('pre', child.textContent.replace(/\s+$/, '')); continue; }
        if (tag === 'blockquote') { push('blockquote', cleanText(child)); continue; }
        if (tag === 'figcaption') { push('figcaption', cleanText(child)); continue; }
        if (/^h[1-6]$/.test(tag)) { push(tag, cleanText(child)); continue; }
        if (tag === 'p') { push('p', cleanText(child)); continue; }
        if (tag === 'li') {
          if (child.querySelector('ul,ol')) walk(child);
          else push('li', cleanText(child));
          continue;
        }
        walk(child);
      }
    }
    walk(container);
    return out;
  }

  function extract(doc) {
    doc = doc || global.document;
    if (!doc || !doc.body) return null;
    var clone = doc.body.cloneNode(true);
    var junk = clone.querySelectorAll(JUNK);
    for (var i = junk.length - 1; i >= 0; i--) junk[i].parentNode.removeChild(junk[i]);

    var candidates = clone.querySelectorAll('article, main, [role="main"], section, div, td');
    var best = null, bestScore = 0;
    for (var k = 0; k < candidates.length; k++) {
      var score = scoreCandidate(candidates[k]);
      if (score > bestScore) { bestScore = score; best = candidates[k]; }
    }
    var container = (bestScore >= 200 && best) ? best : clone;
    var blocks = collectBlocks(container);
    if (!blocks.length) return null;

    var chars = 0;
    for (var b = 0; b < blocks.length; b++) chars += (blocks[b].text || '').length;
    if (chars < 80) return null;

    // The headline usually sits inside the article, but a site masthead is also an h1,
    // so look in the article first and only then fall back to the page.
    var title = '';
    var headingIndex = -1;
    for (var h = 0; h < blocks.length && h < 4; h++) {
      if (/^h[1-3]$/.test(blocks[h].tag) && blocks[h].text.length > 12) {
        title = blocks[h].text;
        headingIndex = h;
        break;
      }
    }
    if (!title) {
      var h1 = container.querySelector ? container.querySelector('h1') : null;
      if (!h1) h1 = doc.querySelector('h1');
      if (h1) title = cleanText(h1);
    }
    if (!title && doc.title) title = doc.title.split(/[|\u2013\u2014]/)[0].trim();

    // A kicker or label above the headline reads wrong once the headline is the first block.
    if (headingIndex > 0) blocks.splice(0, 0, blocks.splice(headingIndex, 1)[0]);

    return { title: title, blocks: blocks, chars: chars };
  }

  function splitSentences(text) {
    var out = [];
    var start = 0;
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (ch !== '.' && ch !== '!' && ch !== '?' && ch !== '\u2026') continue;
      var next = text.charAt(i + 1);
      if (next && next !== ' ' && next !== '"' && next !== '\u201d' && next !== "'" && next !== ')') continue;
      var head = text.slice(start, i + 1);
      if (ch === '.' && /\d$/.test(text.charAt(i - 1)) && /^\d/.test(next)) continue;
      if (ch === '.' && ABBREV.test(head)) continue;
      var end = i + 1;
      while (end < text.length && /["'\u201d\u2019)\]]/.test(text.charAt(end))) end++;
      var piece = text.slice(start, end).trim();
      if (piece) out.push(piece);
      start = end;
      i = end - 1;
    }
    var rest = text.slice(start).trim();
    if (rest) out.push(rest);
    return out.length ? out : [text.trim()];
  }

  function chunkSentences(sentences, maxSentences, maxChars) {
    var chunks = [], current = [], length = 0;
    for (var i = 0; i < sentences.length; i++) {
      var s = sentences[i];
      if (current.length && (current.length >= maxSentences || length + s.length > maxChars)) {
        chunks.push(current); current = []; length = 0;
      }
      current.push(s);
      length += s.length + 1;
    }
    if (current.length) chunks.push(current);
    return chunks;
  }

  function make(doc, tag, cls, text) {
    var node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var ICONS = {
    play: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>',
    close: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  function mount(opts) {
    opts = opts || {};
    var doc = opts.doc || global.document;
    var data = opts.data;
    var settings = assign({}, DEFAULTS, opts.settings || {});
    var variant = opts.variant === 'inline' ? 'inline' : 'overlay';
    var fonts = opts.fonts || null;
    var win = doc.defaultView || global;

    var host = make(doc, 'div');
    host.setAttribute('data-variant', variant);
    host.setAttribute('data-theme', settings.theme);
    var shadow = host.attachShadow({ mode: 'open' });
    var style = make(doc, 'style');
    style.textContent = buildCss(fonts);
    shadow.appendChild(style);

    var app = make(doc, 'div', 'app');
    shadow.appendChild(app);

    var bar = make(doc, 'div', 'bar');
    bar.appendChild(make(doc, 'div', 'brand', 'Readwell'));

    var seg = make(doc, 'div', 'seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Reading mode');
    var MODES = [['dyslexia', 'Dyslexia'], ['focus', 'Focus'], ['both', 'Both']];
    var modeButtons = {};
    MODES.forEach(function (pair) {
      var btn = make(doc, 'button', null, pair[1]);
      btn.type = 'button';
      btn.setAttribute('data-mode', pair[0]);
      btn.addEventListener('click', function () { setMode(pair[0]); });
      seg.appendChild(btn);
      modeButtons[pair[0]] = btn;
    });
    bar.appendChild(seg);
    bar.appendChild(make(doc, 'div', 'spacer'));

    var panelBtn = make(doc, 'button', 'icon', 'Aa');
    panelBtn.type = 'button';
    panelBtn.setAttribute('aria-label', 'Text settings');
    panelBtn.setAttribute('aria-expanded', 'false');
    bar.appendChild(panelBtn);

    var speakBtn = make(doc, 'button', 'icon');
    speakBtn.type = 'button';
    speakBtn.setAttribute('aria-label', 'Read aloud');
    speakBtn.innerHTML = ICONS.play;
    bar.appendChild(speakBtn);

    var closeBtn = null;
    if (opts.onClose) {
      closeBtn = make(doc, 'button', 'icon');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', 'Close reader');
      closeBtn.innerHTML = ICONS.close;
      closeBtn.addEventListener('click', function () { opts.onClose(); });
      bar.appendChild(closeBtn);
    }
    app.appendChild(bar);

    var panel = make(doc, 'div', 'panel');
    panel.hidden = true;
    app.appendChild(panel);

    function addSlider(label, key, min, max, step, format) {
      var row = make(doc, 'label', 'row');
      row.appendChild(make(doc, 'span', null, label));
      var input = doc.createElement('input');
      input.type = 'range';
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(settings[key]);
      input.setAttribute('aria-label', label);
      var out = make(doc, 'output', null, format ? format(settings[key]) : String(settings[key]));
      input.addEventListener('input', function () {
        settings[key] = parseFloat(input.value);
        out.textContent = format ? format(settings[key]) : String(settings[key]);
        applySettings();
        persist();
      });
      row.appendChild(input);
      row.appendChild(out);
      panel.appendChild(row);
      return input;
    }

    addSlider('Text size', 'fontSize', 15, 32, 1, function (v) { return Math.round(v) + 'px'; });
    addSlider('Line spacing', 'lineHeight', 1.3, 2.4, 0.05, function (v) { return v.toFixed(2); });
    addSlider('Letter spacing', 'letterSpacing', 0, 0.18, 0.01, function (v) { return v.toFixed(2); });
    addSlider('Line width', 'measure', 40, 96, 1, function (v) { return Math.round(v) + 'ch'; });
    addSlider('Speech rate', 'ttsRate', 0.6, 1.6, 0.05, function (v) { return v.toFixed(2) + 'x'; });

    var themeRow = make(doc, 'div', 'row');
    themeRow.appendChild(make(doc, 'span', null, 'Theme'));
    var themes = make(doc, 'div', 'themes');
    var themeButtons = {};
    [['paper', 'Paper'], ['night', 'Night'], ['contrast', 'High contrast']].forEach(function (pair) {
      var btn = make(doc, 'button', null, pair[1]);
      btn.type = 'button';
      btn.addEventListener('click', function () {
        settings.theme = pair[0];
        host.setAttribute('data-theme', settings.theme);
        syncTheme();
        persist();
      });
      themes.appendChild(btn);
      themeButtons[pair[0]] = btn;
    });
    themeRow.appendChild(themes);
    panel.appendChild(themeRow);

    var dimRow = make(doc, 'div', 'row');
    dimRow.appendChild(make(doc, 'span', null, 'Focus dimming'));
    var dimBtn = make(doc, 'button', null, 'Dim the other paragraphs');
    dimBtn.type = 'button';
    dimBtn.addEventListener('click', function () {
      settings.dim = !settings.dim;
      syncDim();
      persist();
    });
    dimRow.appendChild(dimBtn);
    panel.appendChild(dimRow);

    panelBtn.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      panelBtn.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
    });

    var scroller = make(doc, 'div', 'scroller');
    var docWrap = make(doc, 'div', 'doc');
    var article = make(doc, 'article', 'article');
    article.setAttribute('aria-label', 'Reader view');
    article.tabIndex = -1;
    docWrap.appendChild(article);
    scroller.appendChild(docWrap);
    app.appendChild(scroller);

    var prog = make(doc, 'div', 'prog');
    var progFill = doc.createElement('i');
    prog.appendChild(progFill);
    app.appendChild(prog);

    function syncTheme() {
      Object.keys(themeButtons).forEach(function (key) {
        themeButtons[key].setAttribute('aria-pressed', key === settings.theme ? 'true' : 'false');
      });
    }

    function syncDim() {
      dimBtn.setAttribute('aria-pressed', settings.dim ? 'true' : 'false');
      article.setAttribute('data-dim', settings.dim && settings.mode !== 'dyslexia' ? 'true' : 'false');
    }

    function applySettings() {
      var wide = settings.mode !== 'focus';
      var ls = wide ? settings.letterSpacing : Math.min(settings.letterSpacing, 0.02);
      var ws = wide ? settings.wordSpacing : Math.min(settings.wordSpacing, 0.04);
      host.style.setProperty('--rw-size', settings.fontSize + 'px');
      host.style.setProperty('--rw-lh', String(settings.lineHeight));
      host.style.setProperty('--rw-ls', ls + 'em');
      host.style.setProperty('--rw-ws', ws + 'em');
      host.style.setProperty('--rw-measure', settings.measure + 'ch');
      syncDim();
    }

    function persist() {
      if (opts.onChange) opts.onChange(assign({}, settings));
    }

    var speaking = null, speakQueue = [], speakIndex = -1, speech = win.speechSynthesis || global.speechSynthesis;

    function clearSpeechMarks() {
      var marked = article.querySelectorAll('.s.is-speaking');
      for (var i = 0; i < marked.length; i++) marked[i].classList.remove('is-speaking');
    }

    function stopSpeech() {
      if (speech) speech.cancel();
      speakQueue = [];
      speakIndex = -1;
      speaking = null;
      clearSpeechMarks();
      speakBtn.innerHTML = ICONS.play;
      speakBtn.setAttribute('aria-label', 'Read aloud');
      speakBtn.setAttribute('aria-pressed', 'false');
    }

    function speakNext() {
      if (!speech || speakIndex + 1 >= speakQueue.length) { stopSpeech(); return; }
      speakIndex++;
      var span = speakQueue[speakIndex];
      clearSpeechMarks();
      span.classList.add('is-speaking');
      var utter = new win.SpeechSynthesisUtterance(span.textContent);
      utter.rate = settings.ttsRate;
      utter.lang = doc.documentElement.lang || 'en';
      if (opts.voice) utter.voice = opts.voice;
      utter.onend = function () { if (speaking) speakNext(); };
      utter.onerror = function () { if (speaking) stopSpeech(); };
      speech.speak(utter);
    }

    function toggleSpeech() {
      if (!speech) return;
      if (speaking) {
        speech.pause();
        speaking = null;
        speakBtn.innerHTML = ICONS.play;
        speakBtn.setAttribute('aria-label', 'Resume reading aloud');
        return;
      }
      if (speech.paused && speakIndex >= 0) {
        speaking = 'playing';
        speech.resume();
        speakBtn.innerHTML = ICONS.pause;
        speakBtn.setAttribute('aria-label', 'Pause reading aloud');
        return;
      }
      speakQueue = Array.prototype.slice.call(article.querySelectorAll('.s'));
      if (!speakQueue.length) return;
      speakIndex = -1;
      speaking = 'playing';
      speakBtn.innerHTML = ICONS.pause;
      speakBtn.setAttribute('aria-label', 'Pause reading aloud');
      speakBtn.setAttribute('aria-pressed', 'true');
      speakNext();
    }

    speakBtn.addEventListener('click', toggleSpeech);

    function renderBlock(block) {
      var tag = block.tag;
      if (tag === 'img') {
        var fig = make(doc, 'figure', 'blk');
        var img = doc.createElement('img');
        img.src = block.src;
        img.alt = block.text;
        img.loading = 'lazy';
        fig.appendChild(img);
        return fig;
      }
      if (tag === 'pre') {
        var pre = make(doc, 'pre', 'blk', block.text);
        return pre;
      }
      if (tag === 'blockquote') {
        var quote = make(doc, 'blockquote', 'blk');
        appendSentences(quote, block.text);
        return quote;
      }
      if (tag === 'figcaption') {
        return make(doc, 'p', 'cap blk', block.text);
      }
      if (/^h[1-6]$/.test(tag)) {
        return make(doc, tag, 'blk', block.text);
      }
      var isChunked = settings.mode !== 'dyslexia';
      if (isChunked && tag === 'p') {
        var sentences = splitSentences(block.text);
        if (sentences.length > 1) {
          var frag = doc.createDocumentFragment();
          chunkSentences(sentences, 2, 190).forEach(function (chunk) {
            var p = make(doc, 'p', 'blk');
            appendSentences(p, chunk.join(' '));
            frag.appendChild(p);
          });
          return frag;
        }
      }
      var el = make(doc, tag === 'li' ? 'li' : 'p', 'blk');
      appendSentences(el, block.text);
      return el;
    }

    function appendSentences(parent, text) {
      var parts = splitSentences(text);
      for (var i = 0; i < parts.length; i++) {
        var span = make(doc, 'span', 's', parts[i]);
        parent.appendChild(span);
        if (i < parts.length - 1) parent.appendChild(doc.createTextNode(' '));
      }
    }

    function renderArticle() {
      article.textContent = '';
      article.setAttribute('data-chunked', settings.mode === 'dyslexia' ? 'false' : 'true');
      if (!data || !data.blocks || !data.blocks.length) {
        article.appendChild(make(doc, 'div', 'empty', 'There is no article text on this page to reflow.'));
        return;
      }
      var first = data.blocks[0];
      var hasHeading = first && /^h[1-6]$/.test(first.tag);
      if (!hasHeading && data.title) {
        article.appendChild(make(doc, 'h1', 'blk', data.title));
      }
      var list = null;
      for (var i = 0; i < data.blocks.length; i++) {
        var block = data.blocks[i];
        var node = renderBlock(block);
        if (block.tag === 'li') {
          if (!list) { list = make(doc, 'ul'); article.appendChild(list); }
          list.appendChild(node);
        } else {
          list = null;
          if (node) article.appendChild(node);
        }
      }
    }

    function setMode(mode) {
      if (['dyslexia', 'focus', 'both'].indexOf(mode) < 0) mode = 'dyslexia';
      var wasSpeaking = !!speaking;
      stopSpeech();
      settings.mode = mode;
      host.setAttribute('data-mode', mode);
      Object.keys(modeButtons).forEach(function (key) {
        modeButtons[key].setAttribute('aria-pressed', key === mode ? 'true' : 'false');
      });
      renderArticle();
      applySettings();
      if (wasSpeaking) toggleSpeech();
      persist();
      updateFocus();
    }

    function scrollerTop() {
      return variant === 'inline' ? 0 : scroller.getBoundingClientRect().top;
    }

    function updateFocus() {
      if (settings.mode === 'dyslexia' || !settings.dim) return;
      var blocks = article.querySelectorAll('.blk');
      if (!blocks.length) return;
      var top = scrollerTop();
      var line = variant === 'inline'
        ? Math.max(120, (win.innerHeight || 560) * 0.42)
        : top + Math.max(120, (scroller.clientHeight || win.innerHeight) * 0.38);
      var bestNode = null, bestDist = Infinity;
      for (var i = 0; i < blocks.length; i++) {
        var node = blocks[i];
        if (/^H[1-6]$/.test(node.tagName)) continue;
        if (node.textContent.trim().length < 80) continue;
        var rect = node.getBoundingClientRect();
        if (rect.bottom < top) continue;
        var dist = Math.abs(rect.top - line);
        if (rect.top <= line && rect.bottom >= line) { dist = 0; }
        if (dist < bestDist) { bestDist = dist; bestNode = node; }
      }
      if (!bestNode) {
        for (var j = 0; j < blocks.length; j++) {
          if (/^H[1-6]$/.test(blocks[j].tagName)) continue;
          bestNode = blocks[j];
          break;
        }
      }
      if (!bestNode) return;
      var current = article.querySelector('.blk.is-focus');
      if (current === bestNode) return;
      if (current) current.classList.remove('is-focus');
      bestNode.classList.add('is-focus');
    }

    function updateProgress() {
      var scrollerEl = variant === 'inline' ? doc.documentElement : scroller;
      var scrollTop = variant === 'inline' ? (win.pageYOffset || 0) : scroller.scrollTop;
      var max = variant === 'inline'
        ? (scrollerEl.scrollHeight - win.innerHeight)
        : (scroller.scrollHeight - scroller.clientHeight);
      var ratio = max > 0 ? Math.min(1, Math.max(0, scrollTop / max)) : 0;
      progFill.style.width = (ratio * 100).toFixed(2) + '%';
    }

    var frame = 0;
    function onScroll() {
      if (frame) return;
      frame = win.requestAnimationFrame(function () {
        frame = 0;
        updateFocus();
        updateProgress();
      });
    }

    var scrollTarget = variant === 'inline' ? win : scroller;
    scrollTarget.addEventListener('scroll', onScroll, { passive: true });
    win.addEventListener('resize', onScroll);
    win.addEventListener('load', onScroll);

    function onKey(event) {
      if (event.key === 'Escape' && opts.onClose) { event.preventDefault(); opts.onClose(); return; }
      var target = event.target;
      var typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (typing) return;
      if (event.key === ' ' && event.target === doc.body) { /* let the page keep space */ }
    }
    shadow.addEventListener('keydown', onKey);

    var instance = {
      element: host,
      focus: function () { try { article.focus({ preventScroll: true }); } catch (e) { article.focus(); } },
      setMode: setMode,
      setSettings: function (next) {
        settings = assign(settings, next || {});
        host.setAttribute('data-theme', settings.theme);
        syncTheme();
        applySettings();
      },
      settings: function () { return assign({}, settings); },
      play: function () { if (!speaking) toggleSpeech(); },
      pause: stopSpeech,
      isSpeaking: function () { return !!speaking; },
      destroy: function () {
        stopSpeech();
        scrollTarget.removeEventListener('scroll', onScroll);
        win.removeEventListener('resize', onScroll);
        if (host.parentNode) host.parentNode.removeChild(host);
      }
    };

    syncTheme();
    setMode(settings.mode);
    updateProgress();
    win.requestAnimationFrame(function () { updateFocus(); updateProgress(); });
    if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
      doc.fonts.ready.then(function () { updateFocus(); updateProgress(); });
    }
    return instance;
  }

  global.Readwell = {
    version: '1.0.0',
    DEFAULTS: DEFAULTS,
    css: CSS,
    buildCss: buildCss,
    extract: extract,
    mount: mount,
    splitSentences: splitSentences
  };
})(typeof window !== 'undefined' ? window : this);
