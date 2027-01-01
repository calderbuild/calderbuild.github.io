(function () {
  'use strict';

  var core = window.CalderPFMEA;
  var app = document.querySelector('[data-pfmea-app]');
  if (!core || !app) return;

  var FACTORS = ['s', 'o', 'd'];
  var LABELS = { H: 'High', M: 'Medium', L: 'Low' };
  var VERDICTS = {
    correct: 'Match',
    under: 'Under-classified',
    'under-critical': 'Under-classified, true High',
    over: 'Over-classified',
    invalid: 'Not H, M, or L'
  };
  var MAX_FILE_BYTES = 2 * 1024 * 1024;
  var MAX_ROWS_SHOWN = 200;
  var MAX_ERRORS_SHOWN = 8;
  var ratings = { s: 9, o: 4, d: 2 };
  var lastAudit = null;
  var timer = null;

  function $(name) {
    return app.querySelector('[data-' + name + ']');
  }

  function each(selector, fn) {
    Array.prototype.forEach.call(app.querySelectorAll(selector), fn);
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

  function apBadge(ap) {
    var badge = el('span', 'badge', LABELS[ap]);
    badge.setAttribute('data-ap', ap);
    return badge;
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

  /* ---------- Single lookup ---------- */

  function renderFactor(factor, valid) {
    var value = ratings[factor];
    $(factor + '-number').setAttribute('aria-invalid', valid ? 'false' : 'true');
    if (valid) $(factor + '-range').value = value;
    $(factor + '-description').textContent = valid ? core.describe(factor, value) : 'Enter a whole number from 1 to 10.';
    each('[data-step="' + factor + '"]', function (button) {
      button.setAttribute('aria-pressed', Number(button.value) === value ? 'true' : 'false');
    });
  }

  function isRating(value) {
    return value >= 1 && value <= 10 && Math.floor(value) === value;
  }

  function renderLookup() {
    FACTORS.forEach(function (factor) { renderFactor(factor, isRating(ratings[factor])); });

    var result = null;
    try {
      result = core.lookupActionPriority(ratings.s, ratings.o, ratings.d);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      $('ap-label').textContent = 'No result';
      $('ap-guidance').textContent = 'Severity, Occurrence, and Detection must each be a whole number from 1 to 10.';
      $('ap-rpn').textContent = '';
    }
    if (result) {
      $('result').setAttribute('data-ap', result.ap);
      $('ap-label').textContent = result.label;
      $('ap-guidance').textContent = result.guidance;
      $('ap-rpn').textContent = 'S ' + result.s + ', O ' + result.o + ', D ' + result.d + ' falls in bands S ' + result.sBand +
        ', O ' + result.oBand + ', D ' + result.dBand + '. RPN would be ' + result.rpn + ', and the table does not use it.';
    } else {
      $('result').removeAttribute('data-ap');
    }

    each('[data-cell]', function (button) {
      var active = Boolean(result) && FACTORS.every(function (factor) {
        return inBand(button.getAttribute('data-' + factor), ratings[factor]);
      });
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function parseBand(text) {
    var parts = text.split('-').map(Number);
    return [parts[0], parts[parts.length - 1]];
  }

  function inBand(text, value) {
    var band = parseBand(text);
    return value >= band[0] && value <= band[1];
  }

  function setRating(factor, value, fromNumber) {
    ratings[factor] = value;
    if (!fromNumber) $(factor + '-number').value = value;
    renderLookup();
  }

  FACTORS.forEach(function (factor) {
    $(factor + '-number').addEventListener('input', function () {
      setRating(factor, this.value.trim() === '' ? NaN : Number(this.value), true);
    });
    $(factor + '-range').addEventListener('input', function () {
      setRating(factor, Number(this.value));
    });
    each('[data-step="' + factor + '"]', function (button) {
      button.addEventListener('click', function () { setRating(factor, Number(button.value)); });
    });
  });

  // Keep a rating that already sits in the clicked band, else move to the band's upper edge.
  each('[data-cell]', function (button) {
    button.addEventListener('click', function () {
      FACTORS.forEach(function (factor) {
        var text = button.getAttribute('data-' + factor);
        if (!inBand(text, ratings[factor])) ratings[factor] = parseBand(text)[1];
        $(factor + '-number').value = ratings[factor];
      });
      renderLookup();
    });
  });

  /* ---------- Batch audit ---------- */

  function say(message) {
    $('status').textContent = message;
  }

  function renderKpis(audit) {
    var box = $('kpis');
    clear(box);
    var items = [
      ['Rows checked', audit.total, audit.errors.length + ' excluded', 'none'],
      ['High / Medium / Low', audit.counts.H + ' / ' + audit.counts.M + ' / ' + audit.counts.L, 'from the table', 'none']
    ];
    if (audit.llmTotal > 0) {
      items.push(
        ['LLM error rate', (audit.llmErrorRate * 100).toFixed(1) + '%', audit.llmWrong + ' of ' + audit.llmTotal + ' wrong', audit.llmWrong ? 'bad' : 'good'],
        ['Under-classified', audit.underClassifications, audit.criticalUnderClassifications + ' with a true AP of High', audit.underClassifications ? 'bad' : 'good'],
        ['Table lookup accuracy', (audit.deterministicAccuracy * 100).toFixed(0) + '%', 'by construction', 'good']
      );
    }
    items.forEach(function (item) {
      var card = el('div', 'kpi');
      card.setAttribute('data-tone', item[3]);
      card.appendChild(el('dt', 'kpi-label', item[0]));
      var value = el('dd', 'kpi-value', item[1]);
      value.appendChild(el('span', 'kpi-note', item[2]));
      card.appendChild(value);
      box.appendChild(card);
    });
  }

  function renderRows(audit) {
    var body = $('rows');
    clear(body);
    audit.rows.slice(0, MAX_ROWS_SHOWN).forEach(function (row) {
      var tr = el('tr');
      if (row.verdict) tr.setAttribute('data-verdict', row.verdict);
      var id = el('th', '', row.id);
      id.setAttribute('scope', 'row');
      tr.appendChild(id);
      tr.appendChild(el('td', '', row.failureMode || 'n/a'));
      [row.s, row.o, row.d, row.rpn].forEach(function (value) { tr.appendChild(el('td', 'num', value)); });
      var ap = el('td');
      ap.appendChild(apBadge(row.ap));
      tr.appendChild(ap);
      var llm = el('td');
      if (row.llmAp) llm.appendChild(apBadge(row.llmAp));
      else llm.textContent = row.llmRaw || 'n/a';
      tr.appendChild(llm);
      tr.appendChild(el('td', 'verdict', row.verdict ? VERDICTS[row.verdict] : 'Not audited'));
      body.appendChild(tr);
    });
    var hiddenRows = audit.rows.length - MAX_ROWS_SHOWN;
    $('rows-note').textContent = hiddenRows > 0
      ? 'Showing the first ' + MAX_ROWS_SHOWN + ' rows. The other ' + hiddenRows + ' are in the exports and totals.'
      : '';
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

  function audit() {
    var result = core.auditBatchCsv($('input').value);
    var empty = $('input').value.trim() === '';
    lastAudit = result.total > 0 ? result : null;
    renderErrors(empty ? [] : result.errors);
    $('results').hidden = !lastAudit;
    ['download', 'copy-csv', 'copy-markdown'].forEach(function (name) { $(name).disabled = !lastAudit; });
    var excluded = result.errors.length ? ' ' + result.errors.length + ' problem(s) found, listed below.' : '';
    if (!lastAudit) {
      say(empty ? 'No rows yet.' : 'No usable rows.' + excluded);
      return;
    }
    renderKpis(result);
    renderRows(result);
    say(result.total + ' rows checked.' + (result.llmTotal
      ? ' LLM wrong on ' + result.llmWrong + ' of ' + result.llmTotal + '.'
      : ' No LLM answers to audit.') + excluded);
  }

  function setActivePreset(id) {
    Array.prototype.forEach.call($('presets').children, function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-preset') === id ? 'true' : 'false');
    });
  }

  function loadPreset(preset) {
    window.clearTimeout(timer);
    $('input').value = preset.csv;
    $('source-note').textContent = preset.note;
    setActivePreset(preset.id);
    audit();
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
    timer = window.setTimeout(audit, 250);
  });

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
      audit();
    };
    reader.onerror = function () { say('Could not read that file.'); };
    reader.readAsText(file);
    input.value = '';
  });

  $('clear').addEventListener('click', function () {
    $('input').value = '';
    customInput('Paste s,o,d rows or load a file.');
    audit();
    $('input').focus();
  });

  $('download').addEventListener('click', function () {
    if (!lastAudit) return;
    var url = URL.createObjectURL(new Blob([core.toCorrectedCsv(lastAudit)], { type: 'text/csv;charset=utf-8' }));
    var link = el('a');
    link.href = url;
    link.download = 'pfmea-action-priority-corrected.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    say('Corrected CSV downloaded.');
  });

  function copyButton(name, build, label) {
    $(name).addEventListener('click', function () {
      if (!lastAudit) return;
      copyText(build(lastAudit), function (ok) {
        say(ok ? label + ' copied.' : 'Copy was blocked by the browser.');
      });
    });
  }
  copyButton('copy-csv', core.toCorrectedCsv, 'Corrected CSV');
  copyButton('copy-markdown', core.toMarkdown, 'Markdown audit summary');

  each('[data-needs-js]', function (node) { node.hidden = false; });
  each('[data-cell]', function (button) { button.disabled = false; });
  renderLookup();
  loadPreset(core.PRESETS[0]);
}());
