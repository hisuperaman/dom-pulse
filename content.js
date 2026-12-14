// DOM Pulse content script: event-driven auto-clicker.
// A MutationObserver fires on every DOM change; only the changed parts of the
// page are checked, and matching elements are clicked synchronously.
(() => {
  'use strict';

  let enabled = true;
  let rules = [];          // all stored rules
  let active = [];         // rules matching the current URL
  let activeHref = null;   // URL `active` was computed for
  let observer = null;
  const lastClick = new WeakMap(); // element -> timestamp of last click
  let unreported = 0;
  let reportTimer = 0;

  // "https://site.com/*" style glob -> RegExp. Empty pattern matches all pages.
  function globToRegex(glob) {
    const g = (glob || '').trim();
    if (!g || g === '*') return /^/;
    const esc = g.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return new RegExp('^' + esc + '$', 'i');
  }

  function compileRules() {
    activeHref = location.href;
    active = [];
    if (!enabled) return;
    for (const r of rules) {
      if (!r.enabled || !r.selector || !r.selector.trim()) continue;
      let re;
      try {
        re = globToRegex(r.url);
        document.createDocumentFragment().querySelector(r.selector); // validate selector
      } catch (e) {
        continue;
      }
      if (!re.test(activeHref)) continue;
      active.push({
        selector: r.selector.trim(),
        text: (r.text || '').trim().toLowerCase(),
        cooldown: Math.max(0, Number(r.cooldown) || 0),
      });
    }
  }

  function tryClick(el, rule, now) {
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
    if (rule.text && !el.textContent.toLowerCase().includes(rule.text)) return;
    const last = lastClick.get(el);
    if (last !== undefined && now - last < rule.cooldown) return;
    lastClick.set(el, now);
    el.click();
    unreported++;
  }

  // Check an element itself, its ancestors (closest) and its subtree.
  function scanElement(el, deep, now) {
    for (const rule of active) {
      const hit = el.closest(rule.selector);
      if (hit) tryClick(hit, rule, now);
      if (deep && el.firstElementChild) {
        const list = el.querySelectorAll(rule.selector);
        for (let i = 0; i < list.length; i++) tryClick(list[i], rule, now);
      }
    }
  }

  function fullScan() {
    if (!active.length || !document.documentElement) return;
    scanElement(document.documentElement, true, performance.now());
    report();
  }

  function onMutations(mutations) {
    if (location.href !== activeHref) compileRules(); // SPA navigation
    if (!active.length) return;
    const now = performance.now();
    for (const m of mutations) {
      if (m.type === 'childList') {
        const added = m.addedNodes;
        for (let i = 0; i < added.length; i++) {
          const n = added[i];
          if (n.nodeType === 1) scanElement(n, true, now);
        }
        // Children of a matching element changed (e.g. its label text).
        if (m.target.nodeType === 1) scanElement(m.target, false, now);
      } else {
        // attributes / characterData: target (or its parent) may now match.
        const el = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        if (el) scanElement(el, false, now);
      }
    }
    report();
  }

  function report() {
    if (!unreported || reportTimer) return;
    reportTimer = setTimeout(() => {
      reportTimer = 0;
      const n = unreported;
      unreported = 0;
      try { chrome.runtime.sendMessage({ type: 'clicked', count: n }); } catch (e) {}
    }, 250);
  }

  function start() {
    const anyRule = enabled && rules.some((r) => r.enabled && r.selector);
    if (!anyRule) {
      if (observer) { observer.disconnect(); observer = null; }
      return;
    }
    if (!observer) {
      observer = new MutationObserver(onMutations);
      observer.observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
    }
    fullScan();
  }

  function load(data) {
    enabled = data.enabled !== false;
    rules = Array.isArray(data.rules) ? data.rules : [];
    compileRules();
    start();
  }

  chrome.storage.local.get({ enabled: true, rules: [] }, load);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    chrome.storage.local.get({ enabled: true, rules: [] }, load);
  });
  document.addEventListener('DOMContentLoaded', fullScan);
})();
