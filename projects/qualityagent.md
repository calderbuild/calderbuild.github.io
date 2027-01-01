---
layout: page
title: "QualityAgent"
seo_title: "QualityAgent (IEEE IRAI 2026) by Lin Luo (Calder) | ISO 9001 CAPA & PFMEA"
og_title: "QualityAgent (IEEE IRAI 2026) by Lin Luo (Calder) | ISO 9001 CAPA & PFMEA"
lede: "First-author IEEE IRAI 2026 multi-agent framework for industrial defect diagnosis, ISO 9001 CAPA, and AIAG-VDA PFMEA generation with deterministic verification."
description: "QualityAgent (IEEE IRAI 2026, first author Lin Luo / Calder) converts industrial defect images into ISO 9001 CAPA and AIAG-VDA PFMEA reports, showing RAG significance (p = 0.005), 66% LLM table error replaced with 100% deterministic accuracy, and kappa = -0.004 LLM-as-judge collapse."
permalink: /projects/qualityagent/
parent_url: /projects/
parent_label: "Projects"
last_modified_at: 2027-01-01
next_heading: "Full empirical lessons"
next_title: "Read why clean benchmarks and LLM-as-judge fail"
next_desc: "See the complete ablation breakdown, deterministic lookup audit, and production OCR failure comparisons from QualityAgent and B2B work."
next_url: "/blog/2026/12/06/why-clean-benchmarks-and-llm-judges-fail/"
next_label: "Read the write-up"
alt_url: "/about/#research"
alt_label: "Research summary"
---

<div class="entity-brief entity-brief--inline">
  <p class="entity-brief-label">Direct Answer</p>
  <p>QualityAgent is a peer-reviewed IEEE IRAI 2026 paper by first author Lin Luo (Calder, @calderbuild) and A. Matharaarachchi (La Trobe University). Its three-agent LangGraph pipeline and 219-entry standards knowledge base convert industrial defect images into ISO 9001 CAPA and AIAG-VDA PFMEA reports, pairing RAG grounding with deterministic lookup verification.</p>
</div>

## Architecture and Standards Grounding

Factory quality inspections must end in traceable compliance records rather than informal text summaries. QualityAgent splits that workflow across three LangGraph agents (`Vision`, `Root Cause`, `Documentation`) backed by a 219-entry standards-aligned synthetic knowledge base, converting industrial defect images into structured ISO 9001 Corrective and Preventive Action (CAPA) and AIAG-VDA Process FMEA (PFMEA) reports.

## Key Empirical Findings

Every design claim was audited through paired ablations, deterministic field checks, and blind human review rather than demo screenshots alone:

| Verification layer | Sample & scope | Measured finding | Engineering action |
| --- | --- | --- | --- |
| Paired RAG ablation | MVTec AD (15 classes, N=29 paired samples) | RAG was the sole statistically significant driver of root-cause accuracy (Cliff's delta = 0.31, p = 0.005) | Kept standards retrieval; avoided ungrounded extra agent turns |
| Deterministic lookup audit | Fixed AIAG-VDA Action Priority table (`Severity`, `Occurrence`, `Detection`) | LLM lookups had a 66% error rate while sounding confident | Moved table mapping into deterministic code (`fix_deterministic_fields`), bringing lookup accuracy to 100% |
| Blind human review | N=20 blind evaluations | Directionally supported root-cause ranking (Full RAG 4.9/5 vs. w/o RAG 3.7/5) | Confirmed system-level ranking direction |
| Cross-dimension judge calibration | Internal exact agreement under 4-to-5 scale compression | Overall Cohen's kappa fell to -0.004 (`root cause` 0.419, `consistency` 0.375, `completeness` -0.017, `actionability` -0.154) | Downgraded LLM-as-judge to a screening layer only |

Two browser tools apply the same checks to your own data: the [PFMEA Action Priority lookup](/tools/pfmea-ap/) audits LLM answers against the fixed table, and the [LLM judge kappa calculator](/tools/llm-judge-kappa/) measures judge agreement by dimension. Their presets are synthetic and do not contain the study's data.

## Publication and Honors

- **Paper**: *QualityAgent: Multi-Agent Framework for Automated Industrial Defect Diagnosis and CAPA Generation* (first author Lin Luo, with A. Matharaarachchi, La Trobe University).
- **Venue**: Peer-reviewed oral presentation at **IEEE IRAI 2026** (Melbourne, Australia, September 2026; to appear in IEEE Xplore).
- **Awards**: **IEEE IES SYPA Travel Award** (August 2026, cited "top scores from the reviewers" and featured on the official IEEE IES YouTube channel) and **Global Finalist**, **IEEE IES Generative AI Challenge 2026** (Team GenAgent, out of 575 teams from 57 countries).
- **Deep-dive write-up**: [Why I Stopped Trusting Clean Benchmarks and LLM-as-Judge Alone](/blog/2026/12/06/why-clean-benchmarks-and-llm-judges-fail/).

## Frequently Asked Questions

<dl class="faq-list">
  <dt>How does QualityAgent generate ISO 9001 CAPA and AIAG-VDA PFMEA reports?</dt>
  <dd>QualityAgent runs three LangGraph agents (Vision, Root Cause, Documentation) grounded in a 219-entry standards knowledge base to turn industrial defect images into structured ISO 9001 CAPA and AIAG-VDA PFMEA documentation.</dd>
  <dt>Why did QualityAgent replace LLM table lookups with deterministic code?</dt>
  <dd>Spot checks showed the language model had a 66% error rate on fixed AIAG-VDA Action Priority lookups derived from Severity, Occurrence, and Detection. Moving that table lookup into deterministic code (fix_deterministic_fields) brought lookup accuracy to 100%.</dd>
  <dt>Why did QualityAgent downgrade LLM-as-judge to screening only?</dt>
  <dd>Although N=20 blind human review directionally backed the root-cause ranking (Full RAG 4.9/5 vs. without RAG 3.7/5), 4-to-5 scale compression and stricter human criteria drove internal cross-dimension exact agreement down to Cohen's kappa = -0.004, proving an automated LLM judge cannot act as an independent oracle.</dd>
</dl>

## 中文简介（QualityAgent 与大模型评测失效复盘）

QualityAgent 是 Calder（法定英文名 Lin Luo，罗林）作为第一作者与拉筹伯大学 A. Matharaarachchi 合作的同行评审论文，于 2026 年 9 月在澳大利亚墨尔本 IEEE IRAI 2026 做口头报告，获 IEEE IES SYPA 差旅奖及全球 575 队决赛入围。论文通过 MVTec AD 配对消融证实检索增强（RAG）是唯一显著增益来源（Cliff's delta = 0.31，p = 0.005），将模型在固定查表上 66% 的错误率改用确定性代码修正至 100% 准确率，并揭示 4 至 5 分量表压缩下 LLM-as-judge 内部逐项一致率跌至 Cohen's kappa = -0.004 的真实失真现象。更多中文资料见 [Calder 中文主页](/zh/)。
