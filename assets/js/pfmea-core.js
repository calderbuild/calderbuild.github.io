/*
 * CalderPFMEA: AIAG-VDA (1st Edition, 2019) Action Priority lookup and batch audit.
 * Pure functions, no DOM, no network. Works in browsers and in Node.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CalderPFMEA = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PAGE_URL = 'https://calderbuilder.com/tools/pfmea-ap/';

  /* Bands run from high to low, in the same order as the published table. */
  var S_BANDS = [[9, 10], [7, 8], [4, 6], [2, 3], [1, 1]];
  var O_BANDS = [[8, 10], [6, 7], [4, 5], [2, 3], [1, 1]];
  var D_BANDS = [[7, 10], [5, 6], [2, 4], [1, 1]];

  /* AP_TABLE[severity band][occurrence band] = one letter per detection band. */
  var AP_TABLE = [
    ['HHHH', 'HHHH', 'HHHM', 'HMLL', 'LLLL'],
    ['HHHH', 'HHHM', 'HMMM', 'MMLL', 'LLLL'],
    ['HHMM', 'MMML', 'MLLL', 'LLLL', 'LLLL'],
    ['MMLL', 'LLLL', 'LLLL', 'LLLL', 'LLLL'],
    ['LLLL', 'LLLL', 'LLLL', 'LLLL', 'LLLL']
  ];

  var LABELS = { H: 'High', M: 'Medium', L: 'Low' };
  var RANK = { H: 3, M: 2, L: 1 };

  var GUIDANCE = {
    H: 'Highest priority for review and action. Identify an action that improves prevention or detection controls, or document why current controls are adequate.',
    M: 'Medium priority for review and action. The team should identify an action that improves controls or, at its discretion, document why current controls are adequate.',
    L: 'Low priority. The team could identify actions that improve prevention or detection controls.'
  };
  var MANAGEMENT_NOTE = ' With severity 9 or 10, have management review the item and any action taken.';

  /* Short paraphrases, index 0 = rating 1. The handbook holds the full criteria. */
  var DESCRIPTIONS = {
    s: [
      'No discernible effect',
      'Slightly objectionable appearance, sound, or feel, noticed by some customers',
      'Moderately objectionable appearance, sound, or feel, noticed by many customers',
      'Very objectionable appearance, sound, or feel, noticed by most customers',
      'Degraded secondary function',
      'Lost secondary function',
      'Degraded primary function',
      'Lost primary function',
      'Noncompliance with regulations',
      'Affects safe operation or the health of people'
    ],
    o: [
      'Failure cannot occur: prevention eliminates the cause',
      'Very low: highly effective prevention, best practice in place',
      'Low: highly effective prevention controls',
      'Moderate, lower end: effective prevention controls',
      'Moderate, upper end: effective prevention controls',
      'High, lower end: prevention controls somewhat effective',
      'High, upper end: prevention controls somewhat effective',
      'Very high, lower end: prevention controls have little effect',
      'Very high, upper end: prevention controls have little effect',
      'Extremely high: no prevention controls'
    ],
    d: [
      'Very high: the failure cannot be produced, or detection is proven to always work',
      'High: proven machine detection of the cause stops the failure from being made',
      'High: proven automated in-station detection stops further processing',
      'High: proven automated downstream detection stops further processing',
      'Moderate: proven machine-assisted inspection or gauging',
      'Moderate: proven human inspection or manual gauging',
      'Low: machine-assisted inspection, method not yet proven',
      'Low: human inspection, method not yet proven',
      'Very low: random or sporadic audits are unlikely to catch it',
      'Very low: no known test or inspection method'
    ]
  };

  function requireRating(name, value) {
    if (typeof value !== 'number' || !isFinite(value) || Math.floor(value) !== value || value < 1 || value > 10) {
      throw new RangeError(name + ' must be an integer from 1 to 10, got ' + String(value));
    }
  }

  function bandIndex(bands, value) {
    for (var i = 0; i < bands.length; i++) {
      if (value >= bands[i][0] && value <= bands[i][1]) return i;
    }
    return -1;
  }

  function bandLabel(band) {
    return band[0] === band[1] ? String(band[0]) : band[0] + '-' + band[1];
  }

  function lookupActionPriority(s, o, d) {
    requireRating('Severity', s);
    requireRating('Occurrence', o);
    requireRating('Detection', d);
    var si = bandIndex(S_BANDS, s);
    var oi = bandIndex(O_BANDS, o);
    var di = bandIndex(D_BANDS, d);
    var ap = AP_TABLE[si][oi].charAt(di);
    return {
      s: s,
      o: o,
      d: d,
      ap: ap,
      label: LABELS[ap],
      rpn: s * o * d,
      sBand: bandLabel(S_BANDS[si]),
      oBand: bandLabel(O_BANDS[oi]),
      dBand: bandLabel(D_BANDS[di]),
      guidance: GUIDANCE[ap] + (s >= 9 && ap !== 'L' ? MANAGEMENT_NOTE : '')
    };
  }

  function describe(factor, rating) {
    requireRating('Rating', rating);
    return DESCRIPTIONS[factor][rating - 1];
  }

  function normalizeAp(value) {
    var text = String(value === null || value === undefined ? '' : value).trim().toLowerCase();
    if (text === 'h' || text === 'high') return 'H';
    if (text === 'm' || text === 'medium' || text === 'med') return 'M';
    if (text === 'l' || text === 'low') return 'L';
    return null;
  }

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

  var HEADER_ALIASES = {
    id: ['id', 'item', 'item_id', 'row_id'],
    failureMode: ['failure_mode', 'failuremode', 'failure', 'mode', 'description'],
    s: ['s', 'sev', 'severity'],
    o: ['o', 'occ', 'occurrence'],
    d: ['d', 'det', 'detection'],
    llmAp: ['llm_ap', 'llm', 'model_ap', 'predicted_ap', 'ap']
  };

  function mapHeader(fields) {
    var columns = {};
    var duplicate = null;
    fields.forEach(function (cell, index) {
      var name = cell.toLowerCase().replace(/[\s-]+/g, '_');
      Object.keys(HEADER_ALIASES).forEach(function (key) {
        if (HEADER_ALIASES[key].indexOf(name) === -1) return;
        if (columns[key] !== undefined) duplicate = key;
        else columns[key] = index;
      });
    });
    return { columns: columns, duplicate: duplicate };
  }

  function parseRating(text) {
    return /^\d+(\.0+)?$/.test(text) ? Number(text) : NaN;
  }

  /*
   * Accepts id,failure_mode,severity,occurrence,detection,llm_ap in any order,
   * minimal s,o,d or s,o,d,llm_ap, and headerless numeric s,o,d[,llm_ap].
   */
  function auditBatchCsv(text) {
    var parsed = parseDelimited(text);
    var result = {
      format: parsed.delimiter === '\t' ? 'tsv' : 'csv',
      rows: [],
      errors: [],
      total: 0,
      counts: { H: 0, M: 0, L: 0 },
      hasLlm: false,
      llmTotal: 0,
      llmCorrect: 0,
      llmWrong: 0,
      llmInvalid: 0,
      llmErrorRate: null,
      deterministicAccuracy: 1.0,
      underClassifications: 0,
      criticalUnderClassifications: 0,
      overClassifications: 0
    };
    function headerError(record, message) {
      result.errors.push({ line: record ? record.line : 1, message: message, raw: record ? record.fields.join(',') : '' });
      return result;
    }

    if (parsed.records.length === 0) return headerError(null, 'No data found');

    var first = parsed.records[0];
    var header = mapHeader(first.fields);
    var columns = header.columns;
    var dataStart = 1;
    if (header.duplicate) return headerError(first, 'Duplicate "' + header.duplicate + '" column in header');
    if (columns.s === undefined || columns.o === undefined || columns.d === undefined) {
      var headerless = (first.fields.length === 3 || first.fields.length === 4) &&
        first.fields.slice(0, 3).every(function (cell) { return /^-?\d+(\.\d+)?$/.test(cell); });
      if (!headerless) {
        return headerError(first, 'Header needs severity, occurrence, and detection columns (or s, o, d)');
      }
      columns = { s: 0, o: 1, d: 2 };
      if (first.fields.length === 4) columns.llmAp = 3;
      dataStart = 0;
    }
    result.hasLlm = columns.llmAp !== undefined;

    var width = first.fields.length;
    parsed.records.slice(dataStart).forEach(function (record) {
      function fail(message) {
        result.errors.push({ line: record.line, message: message, raw: record.fields.join(',') });
      }
      function cell(key) {
        var index = columns[key];
        return index === undefined || record.fields[index] === undefined ? '' : record.fields[index];
      }
      if (record.error) return fail(record.error);
      if (record.fields.length > width) {
        return fail('Expected at most ' + width + ' fields, found ' + record.fields.length);
      }

      var names = { s: 'Severity', o: 'Occurrence', d: 'Detection' };
      var problem = null;
      ['s', 'o', 'd'].forEach(function (key) {
        var value = parseRating(cell(key));
        if (!problem && !(value >= 1 && value <= 10)) {
          problem = names[key] + ' must be an integer from 1 to 10, got ' + (cell(key) === '' ? 'blank' : '"' + cell(key) + '"');
        }
      });
      if (problem) return fail(problem);

      var row = lookupActionPriority(parseRating(cell('s')), parseRating(cell('o')), parseRating(cell('d')));
      row.line = record.line;
      row.id = cell('id') || String(result.rows.length + 1);
      row.failureMode = cell('failureMode');
      row.llmRaw = cell('llmAp');
      row.llmAp = normalizeAp(row.llmRaw);
      row.verdict = null;

      if (row.llmRaw !== '') {
        result.llmTotal++;
        if (row.llmAp === null) {
          // An answer outside H/M/L is still a wrong answer; dropping it would flatter the model.
          row.verdict = 'invalid';
          result.llmInvalid++;
        } else if (row.llmAp === row.ap) {
          row.verdict = 'correct';
          result.llmCorrect++;
        } else if (RANK[row.ap] > RANK[row.llmAp]) {
          row.verdict = row.ap === 'H' ? 'under-critical' : 'under';
          result.underClassifications++;
          if (row.ap === 'H') result.criticalUnderClassifications++;
        } else {
          row.verdict = 'over';
          result.overClassifications++;
        }
      }
      result.counts[row.ap]++;
      result.rows.push(row);
    });

    result.total = result.rows.length;
    result.llmWrong = result.llmTotal - result.llmCorrect;
    result.llmErrorRate = result.llmTotal === 0 ? null : result.llmWrong / result.llmTotal;
    return result;
  }

  /* ---------- Exports ---------- */

  function csvCell(value) {
    var text = String(value);
    // Spreadsheets run text cells that start with these characters as formulas.
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function toCorrectedCsv(audit) {
    var header = ['id', 'failure_mode', 'severity', 'occurrence', 'detection', 'rpn', 'action_priority'];
    if (audit.hasLlm) header.push('llm_ap', 'llm_verdict');
    var lines = [header.join(',')];
    audit.rows.forEach(function (row) {
      var cells = [row.id, row.failureMode, row.s, row.o, row.d, row.rpn, row.ap];
      if (audit.hasLlm) cells.push(row.llmRaw, row.verdict || 'not provided');
      lines.push(cells.map(csvCell).join(','));
    });
    return lines.join('\n') + '\n';
  }

  function escapeCell(value) {
    return String(value).replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\s+/g, ' ');
  }

  function toMarkdown(audit) {
    var lines = [
      '## PFMEA Action Priority audit',
      '',
      '| Metric | Value |',
      '| --- | --- |',
      '| Rows checked | ' + audit.total + ' |',
      '| High / Medium / Low | ' + audit.counts.H + ' / ' + audit.counts.M + ' / ' + audit.counts.L + ' |'
    ];
    if (audit.llmTotal > 0) {
      lines.push(
        '| LLM answers audited | ' + audit.llmTotal + ' |',
        '| LLM wrong | ' + audit.llmWrong + ' (' + (audit.llmErrorRate * 100).toFixed(1) + '%) |',
        '| Under-classified | ' + audit.underClassifications + ' (' + audit.criticalUnderClassifications + ' with a true AP of High) |'
      );
      var wrong = audit.rows.filter(function (row) { return row.verdict && row.verdict !== 'correct'; });
      if (wrong.length) {
        lines.push('', '| ID | Failure mode | S | O | D | RPN | Table AP | LLM AP |', '| --- | --- | --- | --- | --- | --- | --- | --- |');
        wrong.forEach(function (row) {
          lines.push('| ' + [escapeCell(row.id), escapeCell(row.failureMode), row.s, row.o, row.d, row.rpn, row.ap, escapeCell(row.llmRaw)].join(' | ') + ' |');
        });
      }
    }
    if (audit.errors.length) lines.push('', audit.errors.length + ' malformed row(s) were excluded.');
    lines.push('', 'Checked against the AIAG-VDA (2019) Action Priority table with ' + PAGE_URL);
    return lines.join('\n') + '\n';
  }

  /* ---------- Presets ---------- */

  var PRESETS = [
    {
      id: 'llm-audit',
      title: 'LLM lookup audit',
      note: 'Illustrative synthetic dataset: 15 rows with 10 wrong LLM answers (66.7%), echoing the 66% lookup error rate reported for QualityAgent. These are not the original study rows.',
      csv: [
        'id,failure_mode,severity,occurrence,detection,llm_ap',
        'PF-01,Weld porosity at bracket joint,9,4,3,M',
        'PF-02,Missing torque on brake caliper bolt,10,2,7,Medium',
        'PF-03,Surface scratch on visible trim,3,6,4,L',
        'PF-04,Connector pin not fully seated,8,5,4,High',
        'PF-05,"Adhesive bead gap, left flange",7,3,8,L',
        'PF-06,Incorrect label orientation,2,9,7,Low',
        'PF-07,Casting void in pump housing,8,6,2,Low',
        'PF-08,Seal groove burr,6,8,5,Medium',
        'PF-09,Paint thickness below minimum,5,7,3,M',
        'PF-10,Wrong fastener length installed,7,4,9,H',
        'PF-11,Sensor calibration drift,9,3,5,Low',
        'PF-12,Housing crack after press fit,10,6,1,M',
        'PF-13,Packaging foam misplacement,4,5,6,Medium',
        'PF-14,Solder bridge on control board,8,2,3,L',
        'PF-15,Loose cable tie,4,3,8,L'
      ].join('\n') + '\n'
    },
    {
      id: 'rpn-trap',
      title: 'Equal RPN, different AP',
      note: 'Synthetic edge cases: four pairs of rows share one RPN but land on different Action Priorities.',
      csv: [
        'id,failure_mode,severity,occurrence,detection',
        'A1,Steering fastener omitted,10,2,7',
        'A2,Trim clip loose,4,5,7',
        'B1,Airbag connector unlatched,9,4,2',
        'B2,Minor color mismatch,3,6,4',
        'C1,Pump seal leaks under load,7,8,2',
        'C2,Panel gap visible,4,4,7',
        'D1,Brake line kinked,10,5,2',
        'D2,Interlock bypass already designed out,10,1,10'
      ].join('\n') + '\n'
    },
    {
      id: 'band-matrix',
      title: 'Band boundary matrix',
      note: 'Synthetic coverage set: 25 rows, one for every severity band x occurrence band, cycling through all four detection bands.',
      csv: bandMatrixCsv()
    }
  ];

  function bandMatrixCsv() {
    var lines = ['id,failure_mode,severity,occurrence,detection'];
    S_BANDS.forEach(function (sBand, i) {
      O_BANDS.forEach(function (oBand, j) {
        var index = i * O_BANDS.length + j;
        var dBand = D_BANDS[index % D_BANDS.length];
        // Alternate between the lower and upper edge of each band.
        var edge = index % 2;
        lines.push([
          'B' + (index < 9 ? '0' : '') + (index + 1),
          'S ' + bandLabel(sBand) + ' / O ' + bandLabel(oBand) + ' / D ' + bandLabel(dBand),
          sBand[edge], oBand[edge], dBand[edge]
        ].join(','));
      });
    });
    return lines.join('\n') + '\n';
  }

  return {
    PAGE_URL: PAGE_URL,
    PRESETS: PRESETS,
    S_BANDS: S_BANDS,
    O_BANDS: O_BANDS,
    D_BANDS: D_BANDS,
    AP_TABLE: AP_TABLE,
    lookupActionPriority: lookupActionPriority,
    describe: describe,
    normalizeAp: normalizeAp,
    parseDelimited: parseDelimited,
    auditBatchCsv: auditBatchCsv,
    toCorrectedCsv: toCorrectedCsv,
    toMarkdown: toMarkdown
  };
}));
