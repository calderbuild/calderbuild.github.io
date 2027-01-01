import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const kappa = require('../assets/js/kappa-core.js');
const pfmea = require('../assets/js/pfmea-core.js');

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const preset = (core, id) => core.PRESETS.find((p) => p.id === id).csv;
const near = (actual, expected, eps = 1e-12) =>
  assert.ok(Math.abs(actual - expected) <= eps, `${actual} is not within ${eps} of ${expected}`);

/* ---------- PFMEA ---------- */

// Written as explicit per-rating rules so it shares no band lookup with the code under test.
function expectedAp(s, o, d) {
  const byDetection = (letters) => letters[d >= 7 ? 0 : d >= 5 ? 1 : d >= 2 ? 2 : 3];
  if (s === 1 || o === 1) return 'L';
  if (s >= 9) {
    if (o >= 6) return 'H';
    return byDetection(o >= 4 ? 'HHHM' : 'HMLL');
  }
  if (s >= 7) {
    if (o >= 8) return 'H';
    if (o >= 6) return byDetection('HHHM');
    return byDetection(o >= 4 ? 'HMMM' : 'MMLL');
  }
  if (s >= 4) {
    if (o >= 8) return byDetection('HHMM');
    if (o >= 6) return byDetection('MMML');
    return o >= 4 ? byDetection('MLLL') : 'L';
  }
  return o >= 8 ? byDetection('MMLL') : 'L';
}

test('AP lookup matches the 2019 band rules on all 1,000 triples', () => {
  let checked = 0;
  for (let s = 1; s <= 10; s++) {
    for (let o = 1; o <= 10; o++) {
      for (let d = 1; d <= 10; d++) {
        const r = pfmea.lookupActionPriority(s, o, d);
        assert.equal(r.ap, expectedAp(s, o, d), `S${s} O${o} D${d}`);
        assert.equal(r.rpn, s * o * d);
        assert.equal(r.label, { H: 'High', M: 'Medium', L: 'Low' }[r.ap]);
        checked++;
      }
    }
  }
  assert.equal(checked, 1000);
});

test('AP never falls when any single rating rises', () => {
  const rank = { L: 1, M: 2, H: 3 };
  const ap = (...args) => rank[pfmea.lookupActionPriority(...args).ap];
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 10; b++) {
      for (let c = 1; c <= 10; c++) {
        assert.ok(ap(a + 1, b, c) >= ap(a, b, c));
        assert.ok(ap(b, a + 1, c) >= ap(b, a, c));
        assert.ok(ap(b, c, a + 1) >= ap(b, c, a));
      }
    }
  }
});

test('AP lookup returns bands and guidance', () => {
  const r = pfmea.lookupActionPriority(9, 4, 2);
  assert.deepEqual([r.sBand, r.oBand, r.dBand], ['9-10', '4-5', '2-4']);
  assert.match(r.guidance, /management review/);
  assert.doesNotMatch(pfmea.lookupActionPriority(7, 8, 2).guidance, /management review/);
});

test('AP lookup rejects invalid ratings in every position', () => {
  for (const bad of [0, 11, -1, 1.5, NaN, Infinity, 'abc', '5', null, undefined]) {
    assert.throws(() => pfmea.lookupActionPriority(bad, 5, 5), RangeError);
    assert.throws(() => pfmea.lookupActionPriority(5, bad, 5), RangeError);
    assert.throws(() => pfmea.lookupActionPriority(5, 5, bad), /Detection must be an integer from 1 to 10/);
  }
});

test('every rating has a description', () => {
  for (const factor of ['s', 'o', 'd']) {
    const texts = Array.from({ length: 10 }, (_, i) => pfmea.describe(factor, i + 1));
    assert.equal(new Set(texts).size, 10);
  }
});

test('the static table on the page matches the core table', () => {
  const page = read('tools/pfmea-ap.html');
  const rows = [...page.matchAll(/- \{ s: "(\d+)-(\d+)",(?: span: \d+,)? o: "(\d+)-(\d+)", ap: "([HML]{4})" \}/g)];
  assert.equal(rows.length, 21);
  const bands = [...page.match(/^d_bands: \[(.+)\]$/m)[1].matchAll(/(\d+)-(\d+)/g)];
  assert.equal(bands.length, 4);
  let covered = 0;
  for (const [, sLow, sHigh, oLow, oHigh, letters] of rows) {
    bands.forEach(([, dLow, dHigh], i) => {
      for (let s = +sLow; s <= +sHigh; s++) {
        for (let o = +oLow; o <= +oHigh; o++) {
          for (let d = +dLow; d <= +dHigh; d++) {
            assert.equal(letters[i], pfmea.lookupActionPriority(s, o, d).ap, `S${s} O${o} D${d}`);
            covered++;
          }
        }
      }
    });
  }
  assert.equal(covered, 1000);
});

test('batch audit normalizes labels and counts misses', () => {
  const csv = [
    'id,failure_mode,severity,occurrence,detection,llm_ap',
    '1,"Crack, left ""A"" side",9,4,2,High', // H, correct
    '2,Burr,9,4,2,m', //                        H, under (critical)
    '3,Burr,9,4,2,LOW', //                      H, under (critical)
    '4,Burr,8,5,4,l', //                        M, under
    '5,Burr,4,3,8,Medium', //                   L, over
    '6,Burr,4,3,8,critical', //                 invalid answer counts as wrong
    '7,Burr,4,3,8,' //                          no answer, not audited
  ].join('\n');
  const a = pfmea.auditBatchCsv(csv);
  assert.equal(a.errors.length, 0);
  assert.equal(a.rows[0].failureMode, 'Crack, left "A" side');
  assert.equal(a.total, 7);
  assert.equal(a.llmTotal, 6);
  assert.equal(a.llmCorrect, 1);
  assert.equal(a.llmWrong, 5);
  assert.equal(a.llmInvalid, 1);
  near(a.llmErrorRate, 5 / 6);
  assert.equal(a.deterministicAccuracy, 1.0);
  assert.equal(a.underClassifications, 3);
  assert.equal(a.criticalUnderClassifications, 2);
  assert.equal(a.overClassifications, 1);
  assert.deepEqual(a.rows.map((r) => r.verdict), ['correct', 'under-critical', 'under-critical', 'under', 'over', 'invalid', null]);
});

test('batch audit accepts minimal, headerless, TSV, CRLF, and blank-line input', () => {
  assert.deepEqual(pfmea.auditBatchCsv('s,o,d\r\n10,2,7\r\n\r\n4,5,7\r\n').rows.map((r) => r.ap), ['H', 'M']);
  assert.equal(pfmea.auditBatchCsv('s,o,d,llm_ap\n10,2,7,H').llmCorrect, 1);
  assert.equal(pfmea.auditBatchCsv('10,2,7,H\n4,5,7,L').llmWrong, 1);
  const tsv = pfmea.auditBatchCsv('failure_mode\tseverity\toccurrence\tdetection\nGap, left\t9\t4\t2');
  assert.equal(tsv.format, 'tsv');
  assert.equal(tsv.rows[0].failureMode, 'Gap, left');
});

test('batch audit reports malformed rows by line and keeps the rest', () => {
  const a = pfmea.auditBatchCsv('s,o,d\n0,5,5\n11,5,5\n5,1.5,5\n5,5,abc\n5,5\n5,5,5,5\n5,"5"x,5\n\n5,5,5\n5,"5,5');
  assert.equal(a.total, 1);
  assert.deepEqual(a.errors.map((e) => e.line), [2, 3, 4, 5, 6, 7, 8, 11]);
  assert.match(a.errors[4].message, /Detection must be .* got blank/);
  assert.equal(pfmea.auditBatchCsv('').errors.length, 1);
  assert.match(pfmea.auditBatchCsv('foo,bar\n1,2').errors[0].message, /Header needs/);
  assert.match(pfmea.auditBatchCsv('s,s,o,d\n1,1,1,1').errors[0].message, /Duplicate/);
});

test('PFMEA preset 1 has exactly 10 of 15 wrong', () => {
  const a = pfmea.auditBatchCsv(preset(pfmea, 'llm-audit'));
  assert.deepEqual([a.total, a.llmTotal, a.llmWrong, a.errors.length], [15, 15, 10, 0]);
  near(a.llmErrorRate, 2 / 3);
  assert.ok(a.criticalUnderClassifications > 0);
  assert.ok(a.rows.some((r) => r.ap === 'H' && r.llmAp === 'L'));
});

test('PFMEA preset 2 pairs equal RPNs with different APs', () => {
  const a = pfmea.auditBatchCsv(preset(pfmea, 'rpn-trap'));
  assert.equal(a.total, 8);
  assert.equal(a.llmErrorRate, null);
  for (let i = 0; i < 8; i += 2) {
    assert.equal(a.rows[i].rpn, a.rows[i + 1].rpn);
    assert.notEqual(a.rows[i].ap, a.rows[i + 1].ap);
  }
  const find = (s, o, d) => a.rows.find((r) => r.s === s && r.o === o && r.d === d);
  assert.deepEqual([find(10, 2, 7).rpn, find(10, 2, 7).ap, find(4, 5, 7).ap], [140, 'H', 'M']);
  assert.deepEqual([find(9, 4, 2).rpn, find(9, 4, 2).ap, find(3, 6, 4).ap], [72, 'H', 'L']);
});

test('PFMEA preset 3 covers every S x O band and all D bands', () => {
  const a = pfmea.auditBatchCsv(preset(pfmea, 'band-matrix'));
  assert.equal(a.total, 25);
  assert.equal(a.errors.length, 0);
  assert.equal(new Set(a.rows.map((r) => `${r.sBand}|${r.oBand}`)).size, 25);
  assert.equal(new Set(a.rows.map((r) => r.dBand)).size, 4);
});

test('corrected CSV round-trips and neutralizes spreadsheet formulas', () => {
  const a = pfmea.auditBatchCsv('id,failure_mode,s,o,d,llm_ap\n1,"=HYPERLINK(""x""), y",9,4,2,L');
  const csv = pfmea.toCorrectedCsv(a);
  assert.match(csv, /"'=HYPERLINK\(""x""\), y"/);
  const fields = pfmea.parseDelimited(csv).records[1].fields;
  assert.deepEqual(fields.slice(2), ['9', '4', '2', '72', 'H', 'L', 'under-critical']);
});

test('PFMEA Markdown summary lists misses and cites the tool', () => {
  const md = pfmea.toMarkdown(pfmea.auditBatchCsv('id,failure_mode,s,o,d,llm_ap\n1,a|b,9,4,2,L'));
  assert.match(md, /LLM wrong \| 1 \(100\.0%\)/);
  assert.match(md, /a\\\|b/);
  assert.ok(md.includes('https://calderbuilder.com/tools/pfmea-ap/'));
});

/* ---------- Kappa ---------- */

test('unweighted kappa matches a hand-worked 2x2 table', () => {
  // 20 yes/yes, 5 yes/no, 10 no/yes, 15 no/no: Po = 0.7, Pe = 0.5, kappa = 0.4
  const pairs = [[20, 'yes', 'yes'], [5, 'yes', 'no'], [10, 'no', 'yes'], [15, 'no', 'no']]
    .flatMap(([n, h, l]) => Array.from({ length: n }, () => [h, l]));
  const r = kappa.computeAgreement(pairs);
  near(r.po, 0.7);
  near(r.pe, 0.5);
  near(r.kappa, 0.4);
  assert.deepEqual(r.confusion, { labels: ['no', 'yes'], matrix: [[15, 10], [5, 20]], rowTotals: [25, 25], colTotals: [20, 30], n: 50 });
  assert.equal(r.linearKappa, null);
  assert.equal(r.withinOne, null);
});

test('weighted kappas match a hand-worked ordinal case', () => {
  // (1,1) (2,2) (3,3) (1,3). Observed disagreement: linear 1/4, quadratic 1/4.
  // Row totals 2,1,1 and column totals 1,1,2 give expected disagreement of
  // 8/16 linear and 6.5/16 quadratic. kappa_w = 1 - observed / expected.
  const r = kappa.computeAgreement([[1, 1], [2, 2], [3, 3], [1, 3]]);
  near(r.linearKappa, 1 - (1 / 4) / (8 / 16));
  near(r.quadraticKappa, 1 - (1 / 4) / (6.5 / 16));
  near(r.kappa, (0.75 - 5 / 16) / (1 - 5 / 16));
  near(r.withinOne, 0.75);
});

test('numeric labels are canonicalized and sorted numerically', () => {
  const r = kappa.computeAgreement([['10', '10.0'], ['9', '9'], ['2', '2']]);
  assert.deepEqual(r.confusion.labels, ['2', '9', '10']);
  assert.equal(r.kappa, 1);
});

test('single-category data is degenerate, never NaN', () => {
  const r = kappa.computeAgreement([[5, 5], [5, 5], [5, 5]]);
  assert.equal(r.kappa, null);
  assert.equal(r.linearKappa, null);
  assert.equal(r.quadraticKappa, null);
  assert.equal(r.degenerate, true);
  assert.equal(r.pe, 1);
  assert.match(r.reason, /single category/);
  const report = kappa.analyze('human,llm\n5,5\n5,5');
  assert.ok(report.warnings.some((w) => w.code === 'degenerate'));
  assert.doesNotMatch(kappa.toMarkdown(report), /NaN|null/);
  const declared = kappa.analyze('human,llm\n5,5\n5,5', { scale: { min: 1, max: 5 } });
  assert.equal(declared.overall.quadraticKappa, null);
});

test('one rater using a single category gives kappa 0, not degenerate', () => {
  const r = kappa.computeAgreement([[4, 5], [5, 5], [3, 5]]);
  assert.equal(r.degenerate, false);
  near(r.kappa, 0);
});

test('disagreement under compression gives negative kappa and a warning', () => {
  const r = kappa.analyze('human,llm\n4,5\n5,4\n4,5\n5,4\n5,5');
  assert.ok(r.overall.kappa < 0);
  const codes = r.warnings.map((w) => w.code);
  assert.ok(codes.includes('ceiling-compression'));
  assert.ok(codes.includes('at-or-below-chance'));
  assert.match(r.warnings.find((w) => w.code === 'at-or-below-chance').message, /screening layer/);
});

test('floor compression and low positive kappa are flagged', () => {
  const r = kappa.analyze('human,llm\n1,1\n1,1\n1,1\n1,2\n1,2\n2,2\n2,2\n2,1\n4,1');
  assert.ok(r.warnings.some((w) => w.code === 'floor-compression'));
  assert.ok(r.overall.kappa > 0 && r.overall.kappa < 0.2);
  assert.ok(r.warnings.some((w) => w.code === 'low-kappa'));
});

test('binary and short scales do not trigger compression warnings', () => {
  for (const csv of ['human,llm\n0,0\n1,1\n1,0', 'human,llm\n1,1\n2,2\n2,1', 'human,llm\n1,1\n2,2\n3,3']) {
    assert.equal(kappa.analyze(csv).compression, null);
  }
});

test('a declared scale restores distances across unused levels', () => {
  const csv = 'human,llm\n1,1\n2,2\n5,5\n2,5';
  const auto = kappa.analyze(csv);
  const declared = kappa.analyze(csv, { scale: { min: 1, max: 5 } });
  assert.ok(auto.warnings.some((w) => w.code === 'scale-gap'));
  assert.ok(!declared.warnings.some((w) => w.code === 'scale-gap'));
  assert.deepEqual(declared.overall.confusion.labels, ['1', '2', '3', '4', '5']);
  assert.notEqual(auto.overall.quadraticKappa, declared.overall.quadraticKappa);
  near(auto.overall.kappa, declared.overall.kappa);
  const wrong = kappa.analyze('human,llm\n1,9\n2,2', { scale: { min: 1, max: 5 } });
  assert.ok(wrong.warnings.some((w) => w.code === 'scale-mismatch'));
});

test('per-dimension breakdown equals separate runs', () => {
  const report = kappa.analyze('id,dimension,human,llm\n1,a,1,1\n2,a,2,3\n3,a,3,3\n1,b,1,3\n2,b,3,1\n3,b,2,2');
  assert.deepEqual(report.dimensions.map((d) => [d.dimension, d.n]), [['a', 3], ['b', 3]]);
  near(report.dimensions[0].kappa, kappa.computeAgreement([[1, 1], [2, 3], [3, 3]]).kappa);
  near(report.dimensions[1].kappa, kappa.computeAgreement([[1, 3], [3, 1], [2, 2]]).kappa);
});

test('ratings parser handles quoting, CRLF, BOM, blanks, TSV, and column order', () => {
  const csv = '\uFEFFid,dimension,human,llm\r\n\r\n"a,1","tone ""warm""",4,5\r\n2,"multi\nline",3,3\r\n';
  const r = kappa.parseRatings(csv);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.rows.map((x) => [x.line, x.id, x.dimension]), [[3, 'a,1', 'tone "warm"'], [4, '2', 'multi\nline']]);
  const tsv = kappa.parseRatings('LLM Score\tHuman Score\tdimension\n5\t4\ta, b');
  assert.equal(tsv.format, 'tsv');
  assert.deepEqual([tsv.rows[0].human, tsv.rows[0].llm, tsv.rows[0].dimension], ['4', '5', 'a, b']);
  assert.equal(kappa.parseRatings('4,5\n3,3').rows.length, 2);
  assert.equal(kappa.parseRatings('1,tone,4,5,pass').rows[0].status, 'pass');
});

test('ratings parser reports malformed rows by line', () => {
  const r = kappa.parseRatings('human,llm,status\n4,,pass\n,5,pass\n4,5,maybe\n4,5,pass,x\n"4"x,5,pass\n4,5,pass\n,,timeout\n4,"5');
  assert.deepEqual(r.errors.map((e) => e.line), [2, 3, 4, 5, 6, 9]);
  assert.ok(r.errors.every((e) => e.message && typeof e.raw === 'string'));
  assert.equal(r.rows.length, 2);
  assert.equal(kappa.parseRatings('').errors.length, 1);
  assert.match(kappa.parseRatings('good,bad\n1,2').errors[0].message, /Header needs/);
  assert.match(kappa.parseRatings('human,status\n1,pass').errors[0].message, /only one/);
});

test('timeout distortion, direct input', () => {
  const r = kappa.computeTimeoutDistortion({ total: 40, passed: 28, failed: 4, timedOut: 8 });
  near(r.truePassRate, 0.7);
  near(r.inflatedPassRate, 0.875);
  near(r.inflationDeltaPP, 17.5, 1e-9);
  const allTimeout = kappa.computeTimeoutDistortion({ total: 3, passed: 0, failed: 0, timedOut: 3 });
  assert.deepEqual([allTimeout.truePassRate, allTimeout.inflatedPassRate, allTimeout.inflationDeltaPP], [0, null, null]);
  assert.equal(kappa.computeTimeoutDistortion({ passed: 0, failed: 0, timedOut: 0 }).truePassRate, null);
  assert.throws(() => kappa.computeTimeoutDistortion({ total: 5, passed: 4, failed: 1, timedOut: 1 }), RangeError);
  for (const bad of [-1, 1.5, NaN, '3']) {
    assert.throws(() => kappa.computeTimeoutDistortion({ passed: bad, failed: 0, timedOut: 0 }), RangeError);
  }
});

test('timeout distortion, from a status column', () => {
  const r = kappa.analyze('id,status\n1,pass\n2,PASSED\n3,fail\n4,timed out\n5,error');
  assert.equal(r.overall.n, 0);
  assert.deepEqual([r.timeout.timeouts, r.timeout.errors, r.timeout.timedOut], [1, 1, 2]);
  near(r.timeout.truePassRate, 0.4);
  near(r.timeout.inflatedPassRate, 2 / 3);
  assert.equal(kappa.analyze('human,llm\n1,1').timeout, null);
});

test('kappa preset 1 reproduces the published summary kappas', () => {
  const r = kappa.analyze(preset(kappa, 'scale-compression'));
  const dim = Object.fromEntries(r.dimensions.map((d) => [d.dimension, d]));
  assert.equal(r.overall.n, 80);
  assert.ok(r.dimensions.every((d) => d.n === 20));
  assert.ok(r.overall.kappa >= -0.015 && r.overall.kappa <= 0.005);
  assert.ok(dim.root_cause.kappa > 0.35);
  assert.ok(dim.consistency.kappa > 0.3);
  assert.ok(dim.completeness.kappa < 0);
  assert.ok(dim.actionability.kappa < -0.1);
  assert.equal(kappa.fixed(r.overall.kappa, 3), '-0.004');
  assert.deepEqual(
    ['root_cause', 'consistency', 'completeness', 'actionability'].map((k) => kappa.fixed(dim[k].kappa, 3)),
    ['0.419', '0.375', '-0.017', '-0.154']
  );
  // Quoted in the page intro.
  near(r.overall.withinOne, 0.875);
  assert.ok(r.compression.ceiling);
  assert.ok(r.warnings.some((w) => w.code === 'ceiling-compression'));
});

test('kappa preset 2 shows 70.0% versus 87.5%', () => {
  const r = kappa.analyze(preset(kappa, 'timeout-trap'));
  assert.deepEqual([r.timeout.total, r.timeout.passed, r.timeout.failed, r.timeout.timedOut], [40, 28, 4, 8]);
  assert.equal(kappa.percent(r.timeout.truePassRate), '70.0%');
  assert.equal(kappa.percent(r.timeout.inflatedPassRate), '87.5%');
  near(r.timeout.inflationDeltaPP, 17.5, 1e-9);
  assert.ok(r.warnings.some((w) => w.code === 'timeout-inflation'));
});

test('kappa preset 3 is a calibrated judge with no warnings', () => {
  const r = kappa.analyze(preset(kappa, 'calibrated-judge'));
  assert.equal(r.overall.n, 30);
  assert.deepEqual(r.overall.confusion.labels, ['1', '2', '3', '4', '5']);
  assert.ok(r.overall.kappa > 0.75);
  assert.ok(r.overall.quadraticKappa > 0.85);
  assert.deepEqual(r.warnings, []);
});

test('kappa Markdown summary cites the tool and escapes table cells', () => {
  const md = kappa.toMarkdown(kappa.analyze('dimension,human,llm\na|b,4,5\na|b,5,5'));
  assert.ok(md.includes('https://calderbuilder.com/tools/llm-judge-kappa/'));
  assert.ok(md.includes('a\\|b'));
});

/* ---------- Source hygiene ---------- */

test('tool scripts avoid inline styles, HTML injection, and network calls', () => {
  for (const file of ['kappa-core', 'kappa-ui', 'pfmea-core', 'pfmea-ui']) {
    const src = read(`assets/js/${file}.js`);
    assert.doesNotMatch(src, /\.style\b|['"]style['"]|innerHTML|outerHTML|insertAdjacentHTML|document\.write|fetch\(|XMLHttpRequest|sendBeacon|WebSocket|eval\(/, file);
  }
});
