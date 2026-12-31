(function () {
  'use strict';

  var root = document.documentElement;
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function getActiveTheme() {
    var explicit = root.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') {
      return explicit;
    }
    return darkQuery && darkQuery.matches ? 'dark' : 'light';
  }

  function syncThemeButton(btn) {
    if (!btn) return;
    var active = getActiveTheme();
    var isDark = active === 'dark';
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    btn.setAttribute('title', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  function initThemeToggle() {
    var btn = document.querySelector('[data-theme-toggle]');
    if (!btn) return;

    syncThemeButton(btn);

    btn.addEventListener('click', function () {
      var next = getActiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('theme', next);
      } catch (e) {}
      syncThemeButton(btn);
    });

    if (darkQuery && typeof darkQuery.addEventListener === 'function') {
      darkQuery.addEventListener('change', function () {
        var saved = null;
        try {
          saved = localStorage.getItem('theme');
        } catch (e) {}
        if (saved !== 'dark' && saved !== 'light') {
          syncThemeButton(btn);
        }
      });
    }
  }

  function initProjectFilters() {
    var filterBar = document.querySelector('.filter-bar');
    if (!filterBar) return;

    var buttons = Array.prototype.slice.call(filterBar.querySelectorAll('.filter-btn[data-filter]'));
    var rows = Array.prototype.slice.call(document.querySelectorAll('.work-row[data-category]'));
    if (!buttons.length || !rows.length) return;

    var statusEl = document.querySelector('[data-filter-status]');
    var fallbackCountEl = null;
    if (!statusEl) {
      fallbackCountEl = filterBar.querySelector(':scope > [data-filter-count], :scope > .filter-count');
      if (!fallbackCountEl) {
        fallbackCountEl = document.createElement('span');
        fallbackCountEl.className = 'filter-count mono';
        fallbackCountEl.setAttribute('aria-live', 'polite');
        filterBar.appendChild(fallbackCountEl);
      }
    } else {
      statusEl.setAttribute('aria-live', 'polite');
    }
    var countEl = statusEl || fallbackCountEl;

    var workSections = [];
    rows.forEach(function (row) {
      var sec = row.closest('section');
      if (sec && workSections.indexOf(sec) === -1) {
        workSections.push(sec);
      }
    });

    function applyFilter(filterValue) {
      var visibleCount = 0;

      buttons.forEach(function (btn) {
        var isMatch = btn.getAttribute('data-filter') === filterValue;
        btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
        btn.classList.toggle('is-active', isMatch);
      });

      rows.forEach(function (row) {
        var cat = row.getAttribute('data-category') || 'systems';
        var show = filterValue === 'all' || cat === filterValue;
        row.hidden = !show;
        if (show) visibleCount += 1;
      });

      workSections.forEach(function (sec) {
        if (sec.querySelector('#hackathons, .log')) return;
        var sectionRows = sec.querySelectorAll('.work-row[data-category]');
        var visibleInSec = 0;
        for (var i = 0; i < sectionRows.length; i += 1) {
          if (!sectionRows[i].hidden) visibleInSec += 1;
        }
        sec.hidden = visibleInSec === 0;
      });

      var total = rows.length;
      if (filterValue === 'all') {
        countEl.textContent = total + (total === 1 ? ' project' : ' projects');
      } else {
        countEl.textContent = visibleCount + ' of ' + total + ' projects';
      }
    }

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.getAttribute('data-filter') || 'all');
      });
    });

    var initialBtn = buttons.filter(function (b) {
      return b.getAttribute('aria-pressed') === 'true';
    })[0];
    applyFilter(initialBtn ? initialBtn.getAttribute('data-filter') : 'all');
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var input = document.createElement('textarea');
        input.value = text;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(input);
        if (ok) resolve();
        else reject(new Error('copy failed'));
      } catch (err) {
        reject(err);
      }
    });
  }

  function initCopyButtons() {
    var buttons = Array.prototype.slice.call(document.querySelectorAll('.copy-link-btn'));
    if (!buttons.length) return;

    buttons.forEach(function (btn) {
      var timer = null;
      var labelEl = btn.querySelector('.copy-label');
      var defaultLabel = labelEl ? labelEl.textContent : 'Copy link';

      btn.addEventListener('click', function () {
        var url = window.location.protocol === 'file:'
          ? (btn.getAttribute('data-copy-url') || window.location.href)
          : window.location.href;

        copyText(url).then(function () {
          btn.classList.add('is-copied');
          btn.setAttribute('aria-label', 'Link copied');
          if (labelEl) labelEl.textContent = 'Copied';
          if (timer) window.clearTimeout(timer);
          timer = window.setTimeout(function () {
            btn.classList.remove('is-copied');
            btn.setAttribute('aria-label', 'Copy link to this note');
            if (labelEl) labelEl.textContent = defaultLabel;
          }, 2000);
        }).catch(function () {
          if (labelEl) labelEl.textContent = 'Copy failed';
        });
      });
    });
  }

  function initGoogleFonts() {
    var link = document.getElementById('google-fonts-css');
    if (link && link.rel !== 'stylesheet') {
      link.rel = 'stylesheet';
    }
  }

  initGoogleFonts();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initThemeToggle();
      initProjectFilters();
      initCopyButtons();
    });
  } else {
    initThemeToggle();
    initProjectFilters();
    initCopyButtons();
  }
})();
