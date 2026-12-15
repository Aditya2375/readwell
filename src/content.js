/*!
 * Readwell content script
 * Mounts the reader on a page, remembers settings, and answers the popup.
 * MIT License. Copyright (c) 2026 Aditya Kulkarni
 */
(function () {
  'use strict';
  if (window.__readwellLoaded) return;
  window.__readwellLoaded = true;

  var instance = null;
  var settings = null;
  var sites = {};
  var toastTimer = 0;
  var lastFocus = null;

  var fonts = {
    regular: chrome.runtime.getURL('fonts/AtkinsonHyperlegible-Regular.woff2'),
    bold: chrome.runtime.getURL('fonts/AtkinsonHyperlegible-Bold.woff2')
  };

  function withState(done) {
    chrome.storage.sync.get({ settings: null, sites: {} }, function (res) {
      settings = Object.assign({}, Readwell.DEFAULTS, res.settings || {});
      sites = res.sites || {};
      done();
    });
  }

  var saveTimer = 0;

  function saveSettings(next) {
    settings = Object.assign({}, settings, next || {});
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      chrome.storage.sync.set({ settings: settings });
    }, 500);
  }

  function toast(message) {
    var box = document.createElement('div');
    box.textContent = message;
    box.style.cssText = [
      'position:fixed', 'left:50%', 'bottom:28px', 'transform:translateX(-50%)',
      'z-index:2147483647', 'background:#1b1c1e', 'color:#fbf8f1',
      'font:500 13px/1.4 system-ui,sans-serif', 'padding:11px 16px',
      'border-radius:10px', 'box-shadow:0 8px 30px rgba(0,0,0,.25)',
      'max-width:min(420px,80vw)', 'text-align:center'
    ].join(';');
    document.documentElement.appendChild(box);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (box.parentNode) box.parentNode.removeChild(box);
    }, 3200);
  }

  function isOpen() {
    return !!instance;
  }

  function open() {
    if (instance) return true;
    var data = Readwell.extract(document);
    if (!data) {
      toast('Readwell could not find an article on this page.');
      return false;
    }
    var scrollX = window.scrollX;
    var scrollY = window.scrollY;
    instance = Readwell.mount({
      doc: document,
      data: data,
      settings: settings,
      variant: 'overlay',
      fonts: fonts,
      onChange: saveSettings,
      onClose: close
    });
    document.documentElement.appendChild(instance.element);
    instance.element.setAttribute('data-readwell', '1');
    instance.element.setAttribute('role', 'dialog');
    instance.element.setAttribute('aria-modal', 'true');
    instance.element.setAttribute('aria-label', 'Readwell reader');
    document.documentElement.style.overflow = 'hidden';
    // Keep the page behind the reader out of the tab order and off the screen reader.
    document.body.inert = true;
    lastFocus = document.activeElement;
    window.__readwellScroll = { x: scrollX, y: scrollY };
    if (instance.focus) instance.focus();
    return true;
  }

  function close() {
    if (!instance) return;
    instance.destroy();
    instance = null;
    document.documentElement.style.overflow = '';
    document.body.inert = false;
    var saved = window.__readwellScroll;
    if (saved) window.scrollTo(saved.x, saved.y);
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (error) { lastFocus.focus(); }
    }
    lastFocus = null;
  }

  function toggle() {
    if (instance) { close(); return false; }
    return open();
  }

  chrome.runtime.onMessage.addListener(function (message, sender, reply) {
    if (!message || !message.type) return;
    switch (message.type) {
      case 'readwell:status':
        reply({ open: isOpen(), enabled: sites[location.hostname] === true, settings: settings });
        return;
      case 'readwell:toggle':
        reply({ open: toggle() });
        return;
      case 'readwell:open':
        reply({ open: open() });
        return;
      case 'readwell:close':
        close();
        reply({ open: false });
        return;
      case 'readwell:apply':
        saveSettings(message.settings);
        if (instance) instance.setSettings(message.settings);
        reply({ ok: true });
        return;
      case 'readwell:site':
        sites[location.hostname] = message.enabled === true;
        chrome.storage.sync.set({ sites: sites });
        reply({ ok: true });
        return;
      default:
        return;
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && instance) {
      event.preventDefault();
      close();
      return;
    }
    if (event.altKey && !event.ctrlKey && !event.metaKey && (event.key === 'r' || event.key === 'R')) {
      event.preventDefault();
      withState(function () { toggle(); });
    }
  }, true);

  withState(function () {
    if (sites[location.hostname] === true) open();
  });
})();
