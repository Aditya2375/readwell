/*!
 * Readwell demo page wiring
 * MIT License. Copyright (c) 2026 Aditya Kulkarni
 */
(function () {
  'use strict';

  var frame = document.getElementById('frame');
  var sizeInput = document.getElementById('size');
  var sizeOut = document.getElementById('sizeOut');
  var speakBtn = document.getElementById('speak');
  var modeButtons = Array.prototype.slice.call(document.querySelectorAll('[data-demo-mode]'));

  var instance = null;
  var mode = 'original';
  var fontSize = 19;

  var fonts = {
    regular: 'AtkinsonHyperlegible-Regular.woff2',
    bold: 'AtkinsonHyperlegible-Bold.woff2'
  };

  var MOCK_CSS = [
    'body{margin:0;background:#fff;color:#22262b;font:16px/1.45 Georgia,"Times New Roman",serif}',
    '.cookie{background:#fff6d6;border-bottom:1px solid #e8dba6;padding:10px 18px;font:13px/1.4 system-ui,sans-serif;color:#4a4326;display:flex;gap:12px;align-items:center}',
    '.cookie button{font:600 12px/1 system-ui,sans-serif;padding:7px 12px;border-radius:6px;border:0;background:#22262b;color:#fff}',
    '.top{display:flex;align-items:center;gap:18px;padding:14px 22px;border-bottom:2px solid #22262b}',
    '.brand{font:700 17px/1 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase}',
    '.top nav{display:flex;gap:14px;margin-left:auto;font:12px/1 system-ui,sans-serif;color:#5a6068;text-transform:uppercase;letter-spacing:.08em}',
    '.layout{display:grid;grid-template-columns:1fr 232px;gap:26px;max-width:900px;margin:0 auto;padding:26px 22px 40px}',
    'article h1{font-size:31px;line-height:1.15;margin:0 0 8px;letter-spacing:-.01em}',
    '.byline{font:12px/1.4 system-ui,sans-serif;color:#7a8088;margin:0 0 20px}',
    'article p{margin:0 0 12px;text-align:justify;hyphens:auto}',
    'article blockquote{margin:16px 0;padding:2px 0 2px 14px;border-left:3px solid #cfd4da;color:#3d434a;font-style:italic}',
    'article ul{margin:0 0 14px;padding-left:20px}',
    'article li{margin-bottom:6px;text-align:justify}',
    '.side{border-left:1px solid #e6e9ec;padding-left:18px;font-family:system-ui,sans-serif}',
    '.ad{border:1px dashed #cfd4da;background:#f7f8f9;padding:18px 12px;text-align:center;font:600 10px/1.4 system-ui,sans-serif;letter-spacing:.12em;color:#98a0a8;margin-bottom:20px}',
    '.ad span{display:block;margin-top:8px;font:600 14px/1.3 system-ui,sans-serif;letter-spacing:0;color:#5a6068}',
    '.side h3{font:700 12px/1 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7a8088;margin:0 0 10px}',
    '.side a{display:block;font:13px/1.45 system-ui,sans-serif;color:#2b3138;text-decoration:none;margin-bottom:10px;border-bottom:1px solid #e6e9ec;padding-bottom:10px}',
    '@media(max-width:720px){.layout{grid-template-columns:1fr}.side{display:none}}'
  ].join('');

  var MOCK_BODY = [
    '<div class="cookie">We use cookies to improve your experience and to show you relevant ads. <button>Accept all</button></div>',
    '<header class="top"><div class="brand">The Morning Ledger</div>',
    '<nav><span>World</span><span>Science</span><span>Climate</span><span>Opinion</span><span>Sport</span></nav></header>',
    '<div class="layout"><main><article>',
    '<h1>The forty-day forecast: how the monsoon finds its way north</h1>',
    '<p class="byline">Science desk &middot; 6 June 2026 &middot; 8 min read</p>',
    '<p>Every year, around the first week of June, the rain reaches the Kerala coast within a day or two of the date forecasters gave months earlier. For a system that covers an area the size of a continent, that punctuality is strange. The monsoon is not a single storm that travels north; it is a seasonal reversal of the winds, rebuilt each year from the same ingredients in the same order.</p>',
    '<p>The engine is the difference in temperature between the land and the ocean. Through April and May the subcontinent heats faster than the Indian Ocean, and that difference pulls moist air inland from the sea. The air picks up water over the warm ocean, rises over the Western Ghats, cools, and lets it go as rain.</p>',
    '<blockquote>A monsoon is a wind that changes direction with the seasons. The rain is a consequence of that change, not the other way round.</blockquote>',
    '<p>That is why the arrival dates are stable even though individual days are not. The heating is driven by the angle of the sun, which does not care about the year, and by the heat stored in the ocean, which changes slowly. Forecasters watch a handful of these slow variables: sea surface temperatures in the Arabian Sea, the position of the low level wind jet, and the cloud cover over the Bay of Bengal.</p>',
    '<p>The rain does not fall evenly. A depression that forms over the Bay of Bengal can carry more water than a week of ordinary showers, and where it makes landfall decides whether Bengal floods or the Deccan stays dry. In an average year, about half of the country\'s rainfall arrives in thirty-five days.</p>',
    '<ul><li>Sea surface temperature in the Arabian Sea, updated weekly.</li><li>The position and strength of the low level wind jet.</li><li>Outgoing longwave radiation over the Bay of Bengal.</li></ul>',
    '<p>For farmers the useful number is not the total but the timing. A dry spell in the middle of July, when the kharif crop is flowering, can cost more than a wet August. That is why the forecast that matters is the one for the break, the week when the wind stalls and the rain stops, and why a model that gets the break right is worth more than one that gets the season total right.</p>',
    '<p>None of this makes the monsoon predictable the way a train timetable is predictable. The atmosphere is chaotic at small scales and the ocean is slow at large ones, and a seasonal forecast is a bet placed between the two. But the arrival date has held within a few days for a century of records, which is a long time for a bet to keep winning.</p>',
    '</article></main>',
    '<aside class="side"><div class="ad">ADVERTISEMENT<span>Learn Python in 12 weeks</span></div>',
    '<h3>Related</h3><a>Why the Bay of Bengal heats first</a><a>The year the monsoon failed</a><a>Reading a weather model without a degree</a>',
    '</aside></div>'
  ].join('');

  function mockHtml() {
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><style>' + MOCK_CSS +
      '</style></head><body>' + MOCK_BODY + '</body></html>';
  }

  function settings() {
    return {
      mode: mode === 'original' ? 'dyslexia' : mode,
      fontSize: fontSize,
      lineHeight: 1.85,
      letterSpacing: 0.05,
      wordSpacing: 0.14,
      measure: 60,
      theme: 'paper',
      dim: true
    };
  }

  function paintModes() {
    modeButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.demoMode === mode ? 'true' : 'false');
    });
  }

  function render(next) {
    if (next) mode = next;
    paintModes();
    if (instance) { instance.destroy(); instance = null; }
    if (mode === 'original') {
      frame.srcdoc = mockHtml();
      return;
    }
    frame.srcdoc = mockHtml();
    frame.onload = function () {
      var doc = frame.contentDocument;
      if (!doc) return;
      var data = Readwell.extract(doc);
      if (!data) return;
      doc.body.textContent = '';
      doc.body.style.margin = '0';
      instance = Readwell.mount({
        doc: doc,
        data: data,
        settings: settings(),
        variant: 'inline',
        fonts: fonts
      });
      doc.body.appendChild(instance.element);
      if (sizeOut) sizeOut.textContent = Math.round(fontSize) + 'px';
    };
  }

  modeButtons.forEach(function (button) {
    button.addEventListener('click', function () { render(button.dataset.demoMode); });
  });

  if (sizeInput) {
    sizeInput.value = String(fontSize);
    sizeInput.addEventListener('input', function () {
      fontSize = parseFloat(sizeInput.value);
      if (sizeOut) sizeOut.textContent = Math.round(fontSize) + 'px';
      if (instance) instance.setSettings({ fontSize: fontSize });
    });
  }

  if (speakBtn) {
    speakBtn.addEventListener('click', function () {
      if (!instance) {
        render('dyslexia');
        setTimeout(function () { if (instance) instance.play(); }, 500);
        speakBtn.textContent = 'Stop reading';
        return;
      }
      if (instance.isSpeaking()) {
        instance.pause();
        speakBtn.textContent = 'Read aloud';
      } else {
        instance.play();
        speakBtn.textContent = 'Stop reading';
      }
    });
  }

  render('original');
})();
