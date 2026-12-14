/*!
 * Readwell popup
 * MIT License. Copyright (c) 2026 Aditya Kulkarni
 */
(function () {
  'use strict';

  var tabId = null;
  var state = { open: false, enabled: false, settings: null, reachable: false };

  var el = {
    notice: document.getElementById('notice'),
    toggle: document.getElementById('toggle'),
    modes: document.getElementById('modes'),
    themes: document.getElementById('themes'),
    site: document.getElementById('site'),
    body: document.body
  };

  var sliders = [
    ['fontSize', 'fontSizeOut', function (v) { return Math.round(v) + 'px'; }],
    ['lineHeight', 'lineHeightOut', function (v) { return Number(v).toFixed(2); }],
    ['letterSpacing', 'letterSpacingOut', function (v) { return Number(v).toFixed(2); }],
    ['measure', 'measureOut', function (v) { return Math.round(v) + 'ch'; }]
  ];

  function send(message) {
    return new Promise(function (resolve) {
      if (tabId == null) { resolve(null); return; }
      chrome.tabs.sendMessage(tabId, message, function (reply) {
        void chrome.runtime.lastError;
        resolve(reply || null);
      });
    });
  }

  function defaults() {
    return window.ReadwellDefaults || {
      mode: 'dyslexia', fontSize: 20, lineHeight: 1.85, letterSpacing: 0.05,
      wordSpacing: 0.14, measure: 62, theme: 'paper', ttsRate: 1, dim: true
    };
  }

  function paint(settings) {
    var s = Object.assign(defaults(), settings || {});
    document.querySelectorAll('#modes button').forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.mode === s.mode ? 'true' : 'false');
    });
    document.querySelectorAll('#themes button').forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.theme === s.theme ? 'true' : 'false');
    });
    sliders.forEach(function (row) {
      var input = document.getElementById(row[0]);
      var out = document.getElementById(row[1]);
      input.value = String(s[row[0]]);
      out.textContent = row[2](s[row[0]]);
    });
    el.toggle.textContent = state.open ? 'Turn off for this page' : 'Turn on for this page';
    el.toggle.setAttribute('aria-pressed', state.open ? 'true' : 'false');
    el.site.checked = state.enabled;
  }

  var writeTimer = 0;

  function apply(patch) {
    send({ type: 'readwell:apply', settings: patch });
    chrome.storage.sync.get({ settings: null }, function (res) {
      var next = Object.assign({}, defaults(), res.settings || {}, patch);
      paint(next);
      clearTimeout(writeTimer);
      writeTimer = setTimeout(function () {
        chrome.storage.sync.set({ settings: next });
      }, 500);
    });
  }

  function unavailable(reason) {
    state.reachable = false;
    el.body.classList.add('disabled');
    el.notice.hidden = false;
    el.notice.textContent = reason;
  }

  async function init() {
    var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    var tab = tabs && tabs[0];
    tabId = tab ? tab.id : null;

    var stored = await chrome.storage.sync.get({ settings: null, sites: {} });
    var settings = Object.assign({}, defaults(), stored.settings || {});
    paint(settings);

    var url = '';
    try {
      var parsed = new URL(tab.url);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') url = parsed.hostname;
    } catch (error) { url = ''; }
    if (!url) {
      unavailable('Readwell cannot run on browser pages. Open a normal website to use it.');
      return;
    }

    var reply = await send({ type: 'readwell:status' });
    if (!reply) {
      unavailable('Reload this page once, then open Readwell again.');
      return;
    }
    state.reachable = true;
    state.open = reply.open;
    state.enabled = reply.enabled;
    if (reply.settings) settings = Object.assign(settings, reply.settings);
    paint(settings);
  }

  el.toggle.addEventListener('click', async function () {
    if (!state.reachable) return;
    var reply = await send({ type: 'readwell:toggle' });
    if (reply) { state.open = reply.open; paint(); }
  });

  document.querySelectorAll('#modes button').forEach(function (button) {
    button.addEventListener('click', function () {
      apply({ mode: button.dataset.mode });
      if (state.reachable && !state.open) send({ type: 'readwell:open' }).then(function (reply) {
        if (reply) state.open = reply.open;
      });
    });
  });

  document.querySelectorAll('#themes button').forEach(function (button) {
    button.addEventListener('click', function () { apply({ theme: button.dataset.theme }); });
  });

  sliders.forEach(function (row) {
    var input = document.getElementById(row[0]);
    var out = document.getElementById(row[1]);
    input.addEventListener('input', function () {
      var value = parseFloat(input.value);
      out.textContent = row[2](value);
      var patch = {};
      patch[row[0]] = value;
      apply(patch);
    });
  });

  el.site.addEventListener('change', function () {
    if (!state.reachable) return;
    state.enabled = el.site.checked;
    send({ type: 'readwell:site', enabled: el.site.checked });
  });

  init();
})();
