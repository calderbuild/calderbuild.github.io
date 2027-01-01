(function () {
  'use strict';

  var core = window.CalderKappa;
  var app = document.querySelector('[data-kappa-app]');
  if (!core || !app) return;

  var MAX_FILE_BYTES = 2 * 1024 * 1024;
  var MAX_ERRORS_SHOWN = 8;
  var lastReport = null;
  var timer = null;

  function $(name) {
    return app.querySelector('[data-' + name + ']');
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function header(text, scope) {
    var th = el('th', '', text);
    th.setAttribute('scope', scope || 'col');
    return th;
  }

  function say(message) {
    $('status').textContent = message;
  }

  function copyText(text, done) {
    function fallback() {
      var area = el('textarea', 'tools-offscreen');
      area.value = text;
      area.setAttribute('readonly', '');
      area.setAttribute('aria-hidden', 'true');
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {}
      document.body.removeChild(area);
      done(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
    } else {
      fallback();
    }
  }

  /* ---------- Report rendering ---------- */

  function kappaTone(kappa) {
    if (kappa === null) return 'none';
    if (kappa < 0.2) return 'bad';
    if (kappa < 0.6) return 'mid';
    return 'good';
  }

  function renderKpis(overall) {
    var box = $('kpis');
    clear(box);
    [
      ["Cohen's kappa", core.fixed(overall.kappa, 3), overall.degenerate ? 'undefined (one category)' : overall.interpretation, kappaTone(overall.kappa)],
      ['Linear weighted', core.fixed(overall.linearKappa, 3), 'distance-proportional', kappaTone(overall.linearKappa)],
      ['Quadratic weighted', core.fixed(overall.quadraticKappa, 3), 'large misses cost more', kappaTone(overall.quadraticKappa)],
      ['Exact agreement', core.percent(overall.po), 'observed, Po', 'none'],
      ['Chance agreement', core.percent(overall.pe), 'expected, Pe', 'none'],
      ['Within +/-1 point', core.percent(overall.withinOne), overall.n + ' rated pairs', 'none']
    ].forEach(function (item) {
      var card = el('div', 'kpi');
      card.setAttribute('data-tone', item[3]);
      card.appendChild(el('dt', 'kpi-label', item[0]));
      var value = el('dd', 'kpi-value', item[1]);
      value.appendChild(el('span', 'kpi-note', item[2]));
      card.appendChild(value);
      box.appendChild(card);
    });
  }

  function renderWarnings(warnings) {
    var box = $('warnings');
    clear(box);
    if (!warnings.length) {
      box.appendChild(el('li', 'notice notice--ok', 'No compression, low-kappa, or timeout warnings on this data.'));
      return;
    }
    warnings.forEach(function (warning) {
      box.appendChild(el('li', 'notice notice--' + warning.level, warning.message));
    });
  }

  function renderMatrix(cm) {
    var table = $('matrix');
    clear(table);
    table.appendChild(el('caption', '', 'Rows: human rating. Columns: LLM rating. Outlined cells are exact matches.'));

    var head = el('thead');
    var headRow = el('tr');
    headRow.appendChild(header('Human \\ LLM'));
    cm.labels.forEach(function (label) { headRow.appendChild(header(label)); });
    headRow.appendChild(header('Total'));
    head.appendChild(headRow);
    table.appendChild(head);

    var peak = Math.max.apply(null, cm.matrix.map(function (row) { return Math.max.apply(null, row); }));
    var body = el('tbody');
    cm.matrix.forEach(function (row, i) {
      var tr = el('tr');
      tr.appendChild(header(cm.labels[i], 'row'));
      row.forEach(function (count, j) {
        var level = count === 0 ? 0 : Math.ceil(count / peak * 4);
        tr.appendChild(el('td', 'cm-level-' + level + (i === j ? ' cm-diagonal' : ' cm-off'), count));
      });
      tr.appendChild(el('td', 'cm-total', cm.rowTotals[i]));
      body.appendChild(tr);
    });
    table.appendChild(body);

    var foot = el('tfoot');
    var footRow = el('tr');
    footRow.appendChild(header('Total', 'row'));
    cm.colTotals.forEach(function (count) { footRow.appendChild(el('td', 'cm-total', count)); });
    footRow.appendChild(el('td', 'cm-total', cm.n));
    foot.appendChild(footRow);
    table.appendChild(foot);
  }

  function renderDimensions(dimensions) {
    $('dimensions-panel').hidden = dimensions.length === 0;
    var body = $('dimensions');
    clear(body);
    dimensions.forEach(function (dim) {
      var tr = el('tr');
      tr.appendChild(header(dim.dimension, 'row'));
      [dim.n, core.fixed(dim.kappa, 3), core.fixed(dim.quadraticKappa, 3), core.percent(dim.po)].forEach(function (value) {
        tr.appendChild(el('td', 'num', value));
      });
      var status = el('td');
      var badge = el('span', 'badge', dim.interpretation);
      badge.setAttribute('data-tone', kappaTone(dim.kappa));
      status.appendChild(badge);
      tr.appendChild(status);
      body.appendChild(tr);
    });
  }

  function renderErrors(errors) {
    var box = $('errors');
    clear(box);
    box.hidden = errors.length === 0;
    errors.slice(0, MAX_ERRORS_SHOWN).forEach(function (error) {
      box.appendChild(el('li', '', 'Line ' + error.line + ': ' + error.message));
    });
    if (errors.length > MAX_ERRORS_SHOWN) {
      box.appendChild(el('li', '', 'and ' + (errors.length - MAX_ERRORS_SHOWN) + ' more'));
    }
  }

  function declaredScale() {
    var parts = $('scale').value.split('-');
    return parts.length === 2 ? { min: Number(parts[0]), max: Number(parts[1]) } : null;
  }

  function compute() {
    var report = core.analyze($('input').value, { scale: declaredScale() });
    var empty = $('input').value.trim() === '';
    var rated = report.overall.n > 0;
    lastReport = rated || report.timeout ? report : null;

    renderErrors(empty ? [] : report.errors);
    $('results').hidden = !lastReport;
    $('agreement').hidden = !rated;
    $('copy').disabled = !lastReport;
    if (lastReport) renderWarnings(report.warnings);
    if (rated) {
      renderKpis(report.overall);
      renderMatrix(report.overall.confusion);
      renderDimensions(report.dimensions);
    }
    if (report.timeout) {
      $('sim-passed').value = report.timeout.passed;
      $('sim-failed').value = report.timeout.failed;
      $('sim-timedout').value = report.timeout.timedOut;
      simulate();
    }

    var excluded = report.errors.length ? ' ' + report.errors.length + ' problem(s) found, listed below.' : '';
    if (!lastReport) {
      say(empty ? 'No rows yet.' : 'No usable rows.' + excluded);
    } else if (rated) {
      say(report.overall.n + ' rated pairs. Kappa ' + core.fixed(report.overall.kappa, 3) + ' (' + report.overall.interpretation + ').' + excluded);
    } else {
      say(report.timeout.total + ' runs with a status and no ratings.' + excluded);
    }
  }

  /* ---------- Timeout simulator ---------- */

  function readCount(input) {
    return input.value.trim() === '' ? NaN : Number(input.value);
  }

  function simulate() {
    var message = $('sim-message');
    var result;
    try {
      result = core.computeTimeoutDistortion({
        passed: readCount($('sim-passed')),
        failed: readCount($('sim-failed')),
        timedOut: readCount($('sim-timedout'))
      });
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      message.textContent = 'Use whole numbers of 0 or more in all three fields.';
      result = { truePassRate: null, inflatedPassRate: null, inflationDeltaPP: null };
    }
    [['true', result.truePassRate], ['inflated', result.inflatedPassRate]].forEach(function (pair) {
      $('sim-' + pair[0] + '-bar').value = pair[1] === null ? 0 : pair[1] * 100;
      $('sim-' + pair[0] + '-value').textContent = core.percent(pair[1]);
    });
    if (result.total === undefined) return;
    if (result.inflationDeltaPP === null) {
      message.textContent = result.total === 0 ? 'Enter at least one run.' : 'No run completed, so there is no pass rate once timeouts are dropped.';
    } else {
      message.textContent = 'Dropping ' + result.timedOut + ' of ' + result.total + ' runs adds ' +
        core.fixed(result.inflationDeltaPP, 1) + ' percentage points.';
    }
  }

  /* ---------- Wiring ---------- */

  function setActivePreset(id) {
    Array.prototype.forEach.call($('presets').children, function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-preset') === id ? 'true' : 'false');
    });
  }

  function loadPreset(preset) {
    window.clearTimeout(timer);
    $('input').value = preset.csv;
    $('scale').value = 'auto';
    $('source-note').textContent = preset.note;
    setActivePreset(preset.id);
    compute();
  }

  core.PRESETS.forEach(function (preset) {
    var button = el('button', 'tool-chip', preset.title);
    button.type = 'button';
    button.setAttribute('data-preset', preset.id);
    button.addEventListener('click', function () { loadPreset(preset); });
    $('presets').appendChild(button);
  });

  function customInput(note) {
    setActivePreset(null);
    $('source-note').textContent = note;
  }

  $('input').addEventListener('input', function () {
    customInput('Your data, processed in this tab only.');
    window.clearTimeout(timer);
    timer = window.setTimeout(compute, 250);
  });
  $('scale').addEventListener('change', compute);

  $('file').addEventListener('change', function () {
    var input = this;
    var file = input.files && input.files[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      say('File is larger than 2 MB. Split it and try again.');
      input.value = '';
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      window.clearTimeout(timer);
      $('input').value = String(reader.result);
      customInput('Loaded ' + file.name + ' locally.');
      compute();
    };
    reader.onerror = function () { say('Could not read that file.'); };
    reader.readAsText(file);
    input.value = '';
  });

  $('clear').addEventListener('click', function () {
    $('input').value = '';
    customInput('Paste human,llm rows or load a file.');
    compute();
    $('input').focus();
  });

  $('copy').addEventListener('click', function () {
    if (!lastReport) return;
    copyText(core.toMarkdown(lastReport), function (ok) {
      say(ok ? 'Markdown summary copied.' : 'Copy was blocked by the browser.');
    });
  });

  ['sim-passed', 'sim-failed', 'sim-timedout'].forEach(function (name) {
    $(name).addEventListener('input', simulate);
  });

  $('workbench').hidden = false;
  simulate();
  loadPreset(core.PRESETS[0]);
}());
