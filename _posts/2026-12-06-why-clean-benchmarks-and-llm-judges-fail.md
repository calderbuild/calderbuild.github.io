---
layout: post
title: "Why I Stopped Trusting Clean Benchmarks and LLM-as-Judge Alone"
subtitle: "Three concrete evaluation failures from an IEEE IRAI 2026 paper and production multi-agent work, and the four checks I run now."
description: "Empirical lessons from QualityAgent (IEEE IRAI 2026) and production agent auditing: why fixed lookups beat LLMs, why human ranking agreement can hide kappa = -0.004 collapse, and why clean benchmarks flatter brittle systems."
date: 2026-12-06 10:00:00 +0800
updated: 2027-01-01 10:00:00 +0800
author: "Calder (Lin Luo)"
tags:
  - Empirical Evaluation
  - Guardrails
  - QualityAgent
---

Clean benchmarks and automated LLM judges make brittle agent systems look ready for production. Over the past year, both my academic research ([QualityAgent](/about/#research), IEEE IRAI 2026) and my production evaluation work exposed the same gap: an agent can score near the top of a clean rubric while failing deterministic lookups, collapsing on messy real inputs, or disagreeing with human reviewers at the item level.

Here are the three concrete failures that forced me to change how I evaluate agents, followed by the four rules I now build into every harness.

## 1. Fixed standards tables beat LLM generation (66% error to 100% accuracy)

In **QualityAgent** (with A. Matharaarachchi at La Trobe University, presented at IEEE IRAI 2026 in Melbourne), I built a three-agent LangGraph pipeline (`Vision`, `Root Cause`, `Documentation`) grounded in a 219-entry standards knowledge base to turn industrial defect images into ISO 9001 CAPA and AIAG-VDA PFMEA reports.

Two numbers from our experiments mattered more than any demo screenshot:

1. On a paired ablation over MVTec AD (15 classes, N=29 paired samples), running the exact same 29 defect images with and without retrieval showed that RAG was the sole statistically significant driver of root-cause accuracy (Cliff's delta = 0.31, p = 0.005). Adding extra agent turns without standards grounding did not carry the gain.
2. In AIAG-VDA PFMEA, Action Priority (`High`, `Medium`, `Low`) is a fixed function of Severity, Occurrence, and Detection. Spot checks caught the LLM getting 66% of those lookups wrong while sounding completely confident. Moving that mapping into deterministic code (`fix_deterministic_fields`) brought accuracy to 100%.

Whenever an output field follows a closed table, formula, or schema rule, asking a language model to guess it is unforced error. You can run the same check on your own rows with the [PFMEA Action Priority lookup](/tools/pfmea-ap/), which compares LLM answers against the 2019 table.

## 2. System-level ranking agreement can hide item-level judge collapse

During QualityAgent evaluation, we paired automated metrics and LLM-as-judge scoring with an N=20 blind human review.

At the system ranking level, human reviewers backed the core conclusion: the full RAG pipeline beat the no-RAG baseline on root-cause accuracy (mean 4.9/5 vs. 3.7/5). Looking only at those averages, LLM-as-judge appeared aligned.

Looking inside the item-level scores told a different story. Because most outputs clustered in the 4-to-5 range (scale compression) and human reviewers applied stricter standards on completeness and actionability than the judge prompt did, our internal cross-dimension exact agreement fell to **Cohen's kappa = -0.004** (while `root cause` alone was 0.419 and `consistency` was 0.375, `completeness` dropped to -0.017 and `actionability` to -0.154).

| Check layer | What it showed | How we used it |
|---|---|---|
| Paired ablation (N=29) | RAG sole significant driver (Cliff's delta = 0.31, p = 0.005) | Kept retrieval grounding; dropped extra agent complexity |
| Deterministic field audit | LLM missed 66% of fixed AIAG-VDA Action Priority lookups | Replaced LLM lookup with deterministic code (100%) |
| Blind human review (N=20) | Full 4.9/5 > w/o RAG 3.7/5 on root cause, 4-5 scale compression | Directional corroboration of system ranking |
| Internal cross-dimension audit | Exact agreement Cohen's kappa = -0.004 across dimensions | Downgraded LLM-as-judge to a screening layer only |

The lesson is simple: never treat an LLM judge as an independent oracle, especially when scores compress near the ceiling of a 5-point scale. The [LLM judge kappa calculator](/tools/llm-judge-kappa/) reports kappa per dimension and flags that compression on your own ratings.

## 3. Clean benchmarks flatter production reliability

In production B2B agent work (results anonymized), I ran into the same measurement problem from the engineering side. Auditing internal evaluation reports led me to halt three inflated metrics before they drove product decisions:

1. An AI-generated test set being reported as a human "golden set".
2. The same model family generating outputs and grading its own work (self-grading bias).
3. Upstream transcription errors (22%) sitting unmeasured inside an end-to-end accuracy score.

The sharpest contrast came from OCR. A local OCR stack scored **82.5%** on a clean generic benchmark, then dropped to **43.8%** across 660 fields from messy real business invoices. Anyone making deployment decisions off the generic number would have shipped a broken pipeline.

## Four rules I build into every harness now

After those failures, I stopped treating evaluation as a notebook you run the night before a release. Four habits now sit in every system I build:

1. Enforce `Model xor Harness` single-variable isolation. Never swap a model and edit prompts or tools in the same run. In the badcase evaluation console I built at work (184 passing regression tests), each run locks either the model or the harness so score changes have a clear cause.
2. Count timeouts in the denominator. Skipping timed-out API calls inflates pass rates on the hardest inputs. Non-zero timeout accounting forces every failure to stay visible.
3. Put deterministic gates in front of generation. On a customer-support workflow, a four-layer safety guard (BM25 coverage check, intent redlines, honesty-reading injection, and deterministic numeric provenance against upstream source fields) lifted accuracy on 55 golden cases from 65% to 100% with 100% safety-escalation recall. On 12 enterprise procurement workflows (1,750+ formal drafts, 99.0% post-write read-back), a three-stage abstention gate cut daily LLM calls to 3 to 18 by keeping routine decisions in deterministic code.
4. Test system contracts offline at zero API cost. In [AgentCut](https://github.com/calderbuild/agentcut), my six-agent video pipeline, an offline contract test suite runs real `FFmpeg` and `ffprobe` checks on timelines, streams, and encoding without spending a cent on model APIs. That separates media-engineering bugs from model stochasticity before a live run starts.

Good evaluations rarely make a system look smarter on day one. Usually they lower your headline numbers first, and that is how you know they are starting to measure reality.
