/*
 * CalderKappa: agreement statistics for LLM-as-judge audits.
 * Pure functions, no DOM, no network. Works in browsers and in Node.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CalderKappa = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PAGE_URL = 'https://calderbuilder.com/tools/llm-judge-kappa/';
  var COMPRESSION_THRESHOLD = 0.8;
  var NUMERIC = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;

  var HEADER_ALIASES = {
    id: ['id', 'item', 'item_id', 'sample', 'sample_id', 'run_id'],
    dimension: ['dimension', 'dim', 'criterion', 'metric', 'rubric'],
    human: ['human', 'human_score', 'human_label', 'gold', 'reference', 'rater_a'],
    llm: ['llm', 'llm_score', 'llm_label', 'judge', 'model', 'rater_b'],
    status: ['status', 'outcome', 'run_status']
  };

  var STATUS_ALIASES = {
    pass: 'pass', passed: 'pass', success: 'pass', ok: 'pass',
    fail: 'fail', failed: 'fail',
    timeout: 'timeout', timed_out: 'timeout', timedout: 'timeout',
    error: 'error', errored: 'error', crash: 'error'
  };

  /* ---------- Delimited text ---------- */

  function detectDelimiter(src) {
    var lines = src.split(/\r\n|\n|\r/);
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].trim() === '') continue;
      var tabs = lines[i].split('\t').length - 1;
      var commas = lines[i].split(',').length - 1;
      return tabs > 0 && tabs >= commas ? '\t' : ',';
    }
    return ',';
  }

  /*
   * Quoted fields, doubled quotes, CRLF/LF/CR, and quoted newlines.
   * Returns records as { line, fields, error }, skipping blank lines.
   */
  function parseDelimited(text) {
    var src = String(text === null || text === undefined ? '' : text).replace(/^\uFEFF/, '');
    var delimiter = detectDelimiter(src);
    var records = [];
    var fields = [];
    var field = '';
    var state = 'start';
    var problem = null;
    var line = 1;
    var startLine = 1;

    function endField() {
      fields.push(field.trim());
      field = '';
      state = 'start';
    }

    function endRecord() {
      endField();
      var blank = fields.every(function (f) { return f === ''; });
      if (!blank || problem) {
        records.push({ line: startLine, fields: fields, error: problem });
      }
      fields = [];
      problem = null;
    }

    for (var i = 0; i < src.length; i++) {
      var ch = src.charAt(i);
      var isBreak = ch === '\n' || ch === '\r';
      if (ch === '\r' && src.charAt(i + 1) === '\n') {
        i++;
      }

      if (state === 'quoted') {
        if (ch === '"') {
          if (src.charAt(i + 1) === '"') {
            field += '"';
            i++;
          } else {
            state = 'closed';
          }
        } else {
          field += isBreak ? '\n' : ch;
          if (isBreak) line++;
        }
        continue;
      }

      if (isBreak) {
        endRecord();
        line++;
        startLine = line;
      } else if (ch === delimiter) {
        endField();
      } else if (state === 'start' && ch === '"') {
        state = 'quoted';
      } else if (state === 'start' && ch === ' ') {
        continue;
      } else if (state === 'closed') {
        if (ch.trim() !== '') {
          problem = 'Unexpected text after a closing quote';
          field += ch;
        }
      } else {
        state = 'plain';
        field += ch;
      }
    }
    if (state === 'quoted') {
      problem = 'Quoted field is never closed';
    }
    endRecord();
    return { delimiter: delimiter, records: records };
  }

  function normalizeHeader(cell) {
    return cell.toLowerCase().replace(/[\s-]+/g, '_');
  }

  function mapHeader(fields) {
    var columns = {};
    var duplicate = null;
    fields.forEach(function (cell, index) {
      var name = normalizeHeader(cell);
      Object.keys(HEADER_ALIASES).forEach(function (key) {
        if (HEADER_ALIASES[key].indexOf(name) === -1) return;
        if (columns[key] !== undefined) duplicate = key;
        else columns[key] = index;
      });
    });
    return { columns: columns, duplicate: duplicate };
  }

  function positionalColumns(fields) {
    var layouts = {
      2: ['human', 'llm'],
      4: ['id', 'dimension', 'human', 'llm'],
      5: ['id', 'dimension', 'human', 'llm', 'status']
    };
    var layout = layouts[fields.length];
    if (!layout) return null;
    var columns = {};
    layout.forEach(function (key, index) { columns[key] = index; });
    var numeric = NUMERIC.test(fields[columns.human]) && NUMERIC.test(fields[columns.llm]);
    return numeric ? columns : null;
  }

  /*
   * Accepts id,dimension,human,llm,status (any order, any subset that has
   * human + llm, or status alone). Headerless input must use numeric ratings.
   */
  function parseRatings(text) {
    var parsed = parseDelimited(text);
    var out = {
      format: parsed.delimiter === '\t' ? 'tsv' : 'csv',
      columns: {},
      rows: [],
      errors: []
    };
    if (parsed.records.length === 0) {
      out.errors.push({ line: 1, message: 'No data found', raw: '' });
      return out;
    }

    var first = parsed.records[0];
    var header = mapHeader(first.fields);
    var columns = header.columns;
    var dataStart = 1;
    var hasRatings = columns.human !== undefined && columns.llm !== undefined;

    if (header.duplicate) {
      out.errors.push({ line: first.line, message: 'Duplicate "' + header.duplicate + '" column in header', raw: first.fields.join(',') });
      return out;
    }
    if (!hasRatings && columns.status === undefined) {
      columns = positionalColumns(first.fields);
      dataStart = 0;
      if (!columns) {
        out.errors.push({
          line: first.line,
          message: 'Header needs human and llm columns (optional: id, dimension, status)',
          raw: first.fields.join(',')
        });
        return out;
      }
      hasRatings = true;
    }
    if (!hasRatings && (columns.human !== undefined || columns.llm !== undefined)) {
      out.errors.push({ line: first.line, message: 'Header has only one of the human and llm columns', raw: first.fields.join(',') });
      return out;
    }
    out.columns = columns;

    var width = first.fields.length;
    parsed.records.slice(dataStart).forEach(function (record) {
      function fail(message) {
        out.errors.push({ line: record.line, message: message, raw: record.fields.join(',') });
      }
      function cell(key) {
        var index = columns[key];
        return index === undefined || record.fields[index] === undefined ? '' : record.fields[index];
      }

      if (record.error) return fail(record.error);
      if (record.fields.length > width) {
        return fail('Expected at most ' + width + ' fields, found ' + record.fields.length);
      }

      var status = '';
      var rawStatus = cell('status');
      if (rawStatus !== '') {
        var key = normalizeHeader(rawStatus);
        if (!Object.prototype.hasOwnProperty.call(STATUS_ALIASES, key)) {
          return fail('Unknown status "' + rawStatus + '" (use pass, fail, timeout, or error)');
        }
        status = STATUS_ALIASES[key];
      }

      var human = cell('human');
      var llm = cell('llm');
      if ((human === '') !== (llm === '')) {
        return fail(human === '' ? 'Missing human rating' : 'Missing llm rating');
      }
      if (human === '' && status === '') {
        return fail('Row has no ratings and no status');
      }

      out.rows.push({
        line: record.line,
        id: cell('id'),
        dimension: cell('dimension'),
        human: human === '' ? null : human,
        llm: llm === '' ? null : llm,
        status: status || null
      });
    });
    return out;
  }

  /* ---------- Agreement statistics ---------- */

  function sum(values) {
    return values.reduce(function (a, b) { return a + b; }, 0);
  }

  function isNumericLabel(value) {
    return NUMERIC.test(String(value).trim());
  }

  function canonicalLabel(value, numeric) {
    var text = String(value).trim();
    return numeric ? String(Number(text)) : text.toLowerCase();
  }

  function sortLabels(labels, numeric) {
    return labels.slice().sort(function (a, b) {
      if (numeric) return Number(a) - Number(b);
      return a < b ? -1 : a > b ? 1 : 0;
    });
  }

  function confusionMatrix(pairs, labels) {
    var index = {};
    labels.forEach(function (label, i) { index['$' + label] = i; });
    var matrix = labels.map(function () { return labels.map(function () { return 0; }); });
    pairs.forEach(function (pair) {
      matrix[index['$' + pair[0]]][index['$' + pair[1]]]++;
    });
    return {
      labels: labels,
      matrix: matrix,
      rowTotals: matrix.map(sum),
      colTotals: labels.map(function (_, j) {
        return sum(matrix.map(function (row) { return row[j]; }));
      }),
      n: pairs.length
    };
  }

  /*
   * Generic weighted kappa over a confusion matrix. `weight(i, j)` is the
   * agreement credit for a cell: 1 on the diagonal, 0 at maximum distance.
   */
  function kappaFromMatrix(cm, weight) {
    var n = cm.n;
    if (n === 0) {
      return { kappa: null, po: null, pe: null, degenerate: false, reason: 'No rated pairs' };
    }
    var po = 0;
    var pe = 0;
    var chancePairs = 0;
    cm.rowTotals.forEach(function (rowTotal, i) {
      cm.colTotals.forEach(function (colTotal, j) {
        var w = weight(i, j);
        po += w * cm.matrix[i][j];
        pe += w * rowTotal * colTotal;
        if (i === j) chancePairs += rowTotal * colTotal;
      });
    });
    po /= n;
    pe /= n * n;
    // Integer comparison: Pe is exactly 1 only when both raters used one shared category.
    if (chancePairs === n * n) {
      return {
        kappa: null,
        po: 1,
        pe: 1,
        degenerate: true,
        reason: 'Both raters used a single category, so chance agreement is 100% and kappa is undefined'
      };
    }
    return { kappa: (po - pe) / (1 - pe), po: po, pe: pe, degenerate: false, reason: null };
  }

  function exactWeight(i, j) {
    return i === j ? 1 : 0;
  }

  function weightedKappa(cm, scheme) {
    var k = cm.labels.length;
    if (k < 2) {
      return {
        kappa: null,
        po: null,
        pe: null,
        degenerate: cm.n > 0,
        reason: cm.n > 0 ? 'Weighted kappa needs at least two scale levels' : 'No rated pairs'
      };
    }
    return kappaFromMatrix(cm, function (i, j) {
      var distance = Math.abs(i - j) / (k - 1);
      return scheme === 'quadratic' ? 1 - distance * distance : 1 - distance;
    });
  }

  function interpretKappa(kappa) {
    if (kappa === null) return 'undefined';
    if (kappa <= 0) return 'at or below chance';
    if (kappa < 0.2) return 'slight';
    if (kappa < 0.4) return 'fair';
    if (kappa < 0.6) return 'moderate';
    if (kappa < 0.8) return 'substantial';
    return 'almost perfect';
  }

  /*
   * pairs: [[human, llm], ...]. options.labels fixes the category order, which
   * matters for weighted kappa when a subset never uses some scale levels.
   */
  function computeAgreement(pairs, options) {
    var opts = options || {};
    var numeric = pairs.length > 0 && pairs.every(function (pair) {
      return isNumericLabel(pair[0]) && isNumericLabel(pair[1]);
    });
    var clean = pairs.map(function (pair) {
      return [canonicalLabel(pair[0], numeric), canonicalLabel(pair[1], numeric)];
    });

    var seen = {};
    clean.forEach(function (pair) { seen['$' + pair[0]] = true; seen['$' + pair[1]] = true; });
    var observed = sortLabels(Object.keys(seen).map(function (key) { return key.slice(1); }), numeric);
    var labels = observed;
    if (opts.labels) {
      var fixed = opts.labels.map(function (label) { return canonicalLabel(label, numeric); });
      var covers = observed.every(function (label) { return fixed.indexOf(label) !== -1; });
      if (covers) labels = fixed;
    }

    var cm = confusionMatrix(clean, labels);
    var exact = kappaFromMatrix(cm, exactWeight);
    var none = { kappa: null, degenerate: false, reason: 'Weighted kappa needs numeric ratings' };
    var linear = numeric ? weightedKappa(cm, 'linear') : none;
    var quadratic = numeric ? weightedKappa(cm, 'quadratic') : none;
    var withinOne = null;
    if (numeric) {
      withinOne = clean.filter(function (pair) {
        return Math.abs(Number(pair[0]) - Number(pair[1])) <= 1;
      }).length / clean.length;
    }

    return {
      n: cm.n,
      numeric: numeric,
      kappa: exact.kappa,
      po: exact.po,
      pe: exact.pe,
      degenerate: exact.degenerate,
      reason: exact.reason,
      interpretation: interpretKappa(exact.kappa),
      linearKappa: linear.kappa,
      quadraticKappa: quadratic.kappa,
      weightedReason: linear.reason || null,
      withinOne: withinOne,
      observedLabels: observed,
      confusion: cm
    };
  }

  function range(min, max) {
    var out = [];
    for (var v = min; v <= max; v++) out.push(String(v));
    return out;
  }

  /*
   * Scale used for compression checks: the declared one, else 1-5 when integer
   * ratings fit it and reach 4 or 5, else the observed levels.
   */
  function resolveScale(agreement, declared) {
    if (!agreement.numeric) return null;
    var values = agreement.observedLabels.map(Number);
    var integers = values.every(function (v) { return Math.floor(v) === v; });
    var min = values[0];
    var max = values[values.length - 1];
    if (declared) {
      if (integers && min >= declared.min && max <= declared.max) {
        return { source: 'declared', labels: range(declared.min, declared.max) };
      }
      return { source: 'mismatch', labels: agreement.observedLabels };
    }
    if (integers && min >= 1 && max <= 5 && max >= 4) {
      return { source: 'inferred', labels: range(1, 5) };
    }
    return { source: 'observed', labels: agreement.observedLabels };
  }

  function detectCompression(agreement, scale) {
    if (!scale || scale.labels.length < 4 || agreement.n === 0) return null;
    var cm = agreement.confusion;
    function share(labels) {
      var hits = 0;
      cm.labels.forEach(function (label, i) {
        if (labels.indexOf(label) !== -1) hits += cm.rowTotals[i] + cm.colTotals[i];
      });
      return hits / (2 * cm.n);
    }
    var top = scale.labels.slice(-2);
    var bottom = scale.labels.slice(0, 2);
    var topShare = share(top);
    var bottomShare = share(bottom);
    return {
      topLabels: top,
      bottomLabels: bottom,
      topShare: topShare,
      bottomShare: bottomShare,
      ceiling: topShare >= COMPRESSION_THRESHOLD,
      floor: bottomShare >= COMPRESSION_THRESHOLD
    };
  }

  /* ---------- Timeout accounting ---------- */

  function requireCount(name, value) {
    if (typeof value !== 'number' || !isFinite(value) || Math.floor(value) !== value || value < 0) {
      throw new RangeError(name + ' must be a non-negative integer, got ' + String(value));
    }
    return value;
  }

  function computeTimeoutDistortion(input) {
    var passed = requireCount('passed', input.passed);
    var failed = requireCount('failed', input.failed);
    var timedOut = requireCount('timedOut', input.timedOut);
    var accounted = passed + failed + timedOut;
    var total = input.total === undefined ? accounted : requireCount('total', input.total);
    if (total < accounted) {
      throw new RangeError('total (' + total + ') is smaller than passed + failed + timedOut (' + accounted + ')');
    }
    var completed = passed + failed;
    var truePassRate = total === 0 ? null : passed / total;
    var inflatedPassRate = completed === 0 ? null : passed / completed;
    return {
      total: total,
      passed: passed,
      failed: failed,
      timedOut: timedOut,
      unaccounted: total - accounted,
      truePassRate: truePassRate,
      inflatedPassRate: inflatedPassRate,
      inflationDeltaPP: truePassRate === null || inflatedPassRate === null
        ? null
        : (inflatedPassRate - truePassRate) * 100
    };
  }

  function timeoutFromRows(rows) {
    var counts = { pass: 0, fail: 0, timeout: 0, error: 0 };
    rows.forEach(function (row) { if (row.status) counts[row.status]++; });
    var total = counts.pass + counts.fail + counts.timeout + counts.error;
    if (total === 0) return null;
    // Errored runs never returned a verdict, so they sit with timeouts.
    var result = computeTimeoutDistortion({
      total: total,
      passed: counts.pass,
      failed: counts.fail,
      timedOut: counts.timeout + counts.error
    });
    result.timeouts = counts.timeout;
    result.errors = counts.error;
    return result;
  }

  /* ---------- Full report ---------- */

  function fixed(value, digits) {
    if (value === null || value === undefined) return 'n/a';
    var text = value.toFixed(digits);
    return Number(text) === 0 ? text.replace('-', '') : text;
  }

  function percent(value, digits) {
    return value === null || value === undefined ? 'n/a' : fixed(value * 100, digits === undefined ? 1 : digits) + '%';
  }

  function kappaWarning(scope, kappa, dimension) {
    if (kappa === null || kappa >= 0.2) return null;
    var below = kappa <= 0;
    return {
      code: below ? 'at-or-below-chance' : 'low-kappa',
      level: below ? 'critical' : 'caution',
      dimension: dimension,
      message: scope + ' kappa is ' + fixed(kappa, 3) + (below
        ? ', at or below chance. Downgrade this LLM judge to a screening layer and keep humans or deterministic checks on the decision.'
        : ', slight agreement only. Do not use this judge as the sole grader.')
    };
  }

  function buildWarnings(overall, dimensions, scale, compression, timeout) {
    var warnings = [];
    function add(warning) { if (warning) warnings.push(warning); }

    if (compression && (compression.ceiling || compression.floor)) {
      var ceiling = compression.ceiling;
      add({
        code: ceiling ? 'ceiling-compression' : 'floor-compression',
        level: 'caution',
        dimension: null,
        message: percent(ceiling ? compression.topShare : compression.bottomShare) + ' of ratings sit in the ' +
          (ceiling ? 'top' : 'bottom') + ' two levels (' +
          (ceiling ? compression.topLabels : compression.bottomLabels).join(' and ') +
          '). Scale compression raises chance agreement, so percent agreement overstates the judge.'
      });
    }
    if (overall.degenerate) {
      add({ code: 'degenerate', level: 'caution', dimension: null, message: overall.reason + '.' });
    }
    add(kappaWarning('Overall', overall.kappa, null));
    dimensions.forEach(function (dim) {
      if (dim.degenerate) {
        add({ code: 'degenerate', level: 'caution', dimension: dim.dimension, message: dim.dimension + ': ' + dim.reason + '.' });
      }
      add(kappaWarning(dim.dimension, dim.kappa, dim.dimension));
    });
    if (scale && scale.source === 'mismatch') {
      add({ code: 'scale-mismatch', level: 'caution', dimension: null, message: 'Some ratings fall outside the declared scale, so observed levels were used instead.' });
    }
    if (scale && scale.source !== 'declared') {
      var values = overall.observedLabels.map(Number);
      var gap = values.some(function (v, i) { return i > 0 && v - values[i - 1] > 1; });
      if (gap) {
        add({ code: 'scale-gap', level: 'info', dimension: null, message: 'Observed levels skip a point (' + overall.observedLabels.join(', ') + '). Weighted kappa treats neighbors in that list as one step apart. Declare the scale to keep the real distances.' });
      }
    }
    if (overall.n > 0 && !overall.numeric) {
      add({ code: 'nominal', level: 'info', dimension: null, message: 'Ratings include text labels, so they are treated as unordered categories and weighted kappa is not computed.' });
    }
    if (timeout && timeout.inflationDeltaPP > 0) {
      add({ code: 'timeout-inflation', level: 'caution', dimension: null, message: 'Dropping ' + timeout.timedOut + ' timed-out or errored runs lifts the pass rate from ' + percent(timeout.truePassRate) + ' to ' + percent(timeout.inflatedPassRate) + '. Report the lower number.' });
    }
    return warnings;
  }

  /* options.scale: { min, max } declares the full rating scale. */
  function analyze(text, options) {
    var opts = options || {};
    var parsed = parseRatings(text);
    var rated = parsed.rows.filter(function (row) { return row.human !== null; });

    function toPairs(rows) {
      return rows.map(function (row) { return [row.human, row.llm]; });
    }

    var overall = computeAgreement(toPairs(rated));
    var scale = resolveScale(overall, opts.scale);
    if (scale && scale.source === 'declared') {
      overall = computeAgreement(toPairs(rated), { labels: scale.labels });
    }

    var groups = {};
    var order = [];
    rated.forEach(function (row) {
      if (!row.dimension) return;
      var key = '$' + row.dimension;
      if (!groups[key]) {
        groups[key] = [];
        order.push(row.dimension);
      }
      groups[key].push(row);
    });
    var dimensions = order.map(function (name) {
      var result = computeAgreement(toPairs(groups['$' + name]), { labels: overall.confusion.labels });
      result.dimension = name;
      return result;
    });

    var compression = detectCompression(overall, scale);
    var timeout = timeoutFromRows(parsed.rows);
    return {
      format: parsed.format,
      rows: parsed.rows,
      errors: parsed.errors,
      overall: overall,
      dimensions: dimensions,
      scale: scale,
      compression: compression,
      timeout: timeout,
      warnings: buildWarnings(overall, dimensions, scale, compression, timeout)
    };
  }

  function escapeCell(value) {
    return String(value).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\s+/g, ' ');
  }

  function toMarkdown(report) {
    var o = report.overall;
    var lines = ['## LLM judge agreement report', ''];
    if (o.n > 0) {
      lines.push(
        '| Metric | Value |',
        '| --- | --- |',
        '| Rated pairs | ' + o.n + ' |',
        "| Cohen's kappa (unweighted) | " + fixed(o.kappa, 3) + ' (' + o.interpretation + ') |',
        '| Linear weighted kappa | ' + fixed(o.linearKappa, 3) + ' |',
        '| Quadratic weighted kappa | ' + fixed(o.quadraticKappa, 3) + ' |',
        '| Exact agreement | ' + percent(o.po) + ' |',
        '| Expected by chance | ' + percent(o.pe) + ' |',
        '| Within +/-1 point | ' + percent(o.withinOne) + ' |'
      );
    }
    if (report.dimensions.length) {
      lines.push('', '| Dimension | n | Kappa | Quadratic kappa | Exact agreement |', '| --- | --- | --- | --- | --- |');
      report.dimensions.forEach(function (dim) {
        lines.push('| ' + [escapeCell(dim.dimension), dim.n, fixed(dim.kappa, 3), fixed(dim.quadraticKappa, 3), percent(dim.po)].join(' | ') + ' |');
      });
    }
    if (report.timeout) {
      lines.push('', 'Pass rate: ' + percent(report.timeout.truePassRate) + ' with timeouts counted, ' +
        percent(report.timeout.inflatedPassRate) + ' with them dropped (' + fixed(report.timeout.inflationDeltaPP, 1) + ' pp difference).');
    }
    if (report.warnings.length) {
      lines.push('', 'Warnings:', '');
      report.warnings.forEach(function (warning) { lines.push('- ' + escapeCell(warning.message)); });
    }
    if (report.errors.length) {
      lines.push('', report.errors.length + ' malformed row(s) were excluded.');
    }
    lines.push('', 'Computed with ' + PAGE_URL);
    return lines.join('\n') + '\n';
  }

  /* ---------- Presets ---------- */

  // Each pair of digit strings is one dimension: human ratings, then LLM ratings, item by item.
  function ratingsCsv(blocks) {
    var lines = ['id,dimension,human,llm'];
    blocks.forEach(function (block) {
      for (var i = 0; i < block.human.length; i++) {
        lines.push(['item-' + (i < 9 ? '0' : '') + (i + 1), block.dimension, block.human.charAt(i), block.llm.charAt(i)].join(','));
      }
    });
    return lines.join('\n') + '\n';
  }

  function timeoutCsv() {
    var lines = ['id,human,llm,status'];
    for (var i = 1; i <= 40; i++) {
      var status = i % 5 === 0 ? 'timeout' : i % 9 === 0 ? 'fail' : 'pass';
      var human = status === 'timeout' ? '' : status;
      var llm = i === 18 ? 'pass' : human;
      lines.push(['run-' + (i < 10 ? '0' : '') + i, human, llm, status].join(','));
    }
    return lines.join('\n') + '\n';
  }

  var PRESETS = [
    {
      id: 'scale-compression',
      title: 'QualityAgent scale compression',
      note: 'Illustrative synthetic fixture: 20 items x 4 dimensions, built to match the summary kappas published for QualityAgent. These are not the original study ratings.',
      csv: ratingsCsv([
        { dimension: 'root_cause', human: '55545554555555455555', llm: '45445544555455445555' },
        { dimension: 'consistency', human: '55453555535535534555', llm: '54455544455534534555' },
        { dimension: 'completeness', human: '53444344444453434444', llm: '55555535533555555555' },
        { dimension: 'actionability', human: '54443444445343444333', llm: '45555354555435555554' }
      ])
    },
    {
      id: 'timeout-trap',
      title: 'Timeout denominator trap',
      note: 'Synthetic run log: 40 evaluation runs with 28 passes, 4 failures, and 8 timeouts.',
      csv: timeoutCsv()
    },
    {
      id: 'calibrated-judge',
      title: 'Well-calibrated judge',
      note: 'Synthetic contrast case: 30 items spread evenly across a 1-5 scale, with five one-point disagreements.',
      csv: ratingsCsv([
        { dimension: 'overall', human: '355153534533412211314212245244', llm: '355153534534412211324212244143' }
      ])
    }
  ];

  return {
    PAGE_URL: PAGE_URL,
    PRESETS: PRESETS,
    parseDelimited: parseDelimited,
    parseRatings: parseRatings,
    computeAgreement: computeAgreement,
    interpretKappa: interpretKappa,
    computeTimeoutDistortion: computeTimeoutDistortion,
    analyze: analyze,
    toMarkdown: toMarkdown,
    fixed: fixed,
    percent: percent
  };
}));
