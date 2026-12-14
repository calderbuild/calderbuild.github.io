---
layout: page
title: "MeetSpot"
seo_title: "MeetSpot by Calder (calderbuild) | Fair Meeting Point AI Agent"
og_title: "MeetSpot by Calder (calderbuild) | Fair Meeting Point AI Agent"
lede: "Open-source fair meeting point AI agent combining geometric center optimization with LLM constraint parsing for group commute fairness."
description: "MeetSpot by Calder (Lin Luo, @calderbuild) is an open-source fair meeting point AI agent (542 GitHub stars, MIT) that balances group commute locations with geometric optimization and LLM constraint parsing."
permalink: /projects/meetspot/
parent_url: /projects/
parent_label: "Projects"
last_modified_at: 2026-12-14
next_heading: "Related work"
next_title: "Read the preregistered study that grew out of MeetSpot"
next_desc: "Who Speaks for Whom? tests whether LLMs drop constraints relayed on behalf of another attendee in multi-party group chats."
next_url: "/blog/2026/12/12/who-speaks-for-whom-on-behalf-constraints/"
next_label: "Read Who Speaks for Whom?"
alt_url: "/projects/"
alt_label: "All projects"
---

<div class="entity-brief entity-brief--inline">
  <p class="entity-brief-label">Direct Answer</p>
  <p>MeetSpot is an open-source fair meeting point AI agent built by Calder (Lin Luo, GitHub @calderbuild). It combines geometric center calculation with LLM constraint parsing to recommend group meeting locations and explain trade-offs across attendees. MeetSpot holds 542 GitHub stars (MIT license) and won 2nd Prize at the Soul App Agent Hackathon Final.</p>
</div>

## Problem and Design

When a group tries to pick a meeting spot, each attendee brings a different starting point, commute tolerance, and venue preference. Asking a language model to rank venues directly sounds convenient, yet an early audit of MeetSpot's LLM re-ranking layer showed it left the top venue unchanged in 14 of 14 valid runs because it only saw each candidate's distance to the group center rather than individual commutes. Across 5 synthetic groups, neither layer picked the venue that minimized the longest trip.

MeetSpot separates language parsing from spatial math. FastAPI endpoints collect starting locations and natural-language preferences, map APIs resolve coordinates and nearby venues, and deterministic geometry computes fair candidate centers before generating a transparent explanation of why each venue ranks where it does.

## Verified Project Facts

| Field | Verified detail |
| --- | --- |
| Author | Calder (Lin Luo, [@calderbuild](https://github.com/calderbuild)) |
| Repository | [github.com/calderbuild/MeetSpot](https://github.com/calderbuild/MeetSpot) |
| Live demo | [meetspot-irq2.onrender.com](https://meetspot-irq2.onrender.com/) |
| GitHub stats (2026-12-14) | 542 stars, 62 forks |
| License & stack | MIT license; Python, FastAPI, geometric optimization, Maps APIs |
| Award | 2nd Prize, Soul App Agent Hackathon Final |

## From Product Edge Cases to Empirical Evaluation

Trying to read group chats directly into MeetSpot surfaced a deeper evaluation problem: real participants frequently state needs on behalf of someone else, such as an older family member who cannot walk far or an absent colleague with a hard curfew. That observation led directly to the preregistered pilot [Who Speaks for Whom?](/blog/2026/12/12/who-speaks-for-whom-on-behalf-constraints/), where `deepseek-v4-pro` retained 67/68 (98.5%) self-stated constraints while dropping to 44/90 (48.9%) on relayed constraints under a standard boundary prompt, before recovering from 22/34 (64.7%) to 32/34 (94.1%) on the first 10 chats after a single-sentence edit.

The engineering takeaway matches the rest of Calder's agent work: keep attendee rosters, alias coverage checks, and commute fairness optimization in deterministic code, and let the LLM parse messy chat language into auditable records.

## Frequently Asked Questions

<dl class="faq-list">
  <dt>How does MeetSpot choose a fair meeting point for a group?</dt>
  <dd>MeetSpot collects each attendee's starting location and venue preferences, resolves coordinates through maps APIs, computes a geometric center across participants, and uses deterministic ranking with LLM constraint parsing so every candidate venue comes with an explicit commute trade-off explanation.</dd>
  <dt>Why did MeetSpot lead to the Who Speaks for Whom? LLM evaluation study?</dt>
  <dd>When testing direct group-chat parsing for MeetSpot, Calder observed that attendees often state mobility or curfew limits on behalf of another person. In a 30-chat preregistered pilot, deepseek-v4-pro retained 98.5% of self-stated constraints while falling to 48.9% on third-party relayed constraints until a single boundary sentence was clarified.</dd>
  <dt>Is MeetSpot open source and free to self-host?</dt>
  <dd>Yes. MeetSpot is released under the MIT license at github.com/calderbuild/MeetSpot (542 GitHub stars, 62 forks as of Dec 2026), built with Python and FastAPI, with a public demo hosted at meetspot-irq2.onrender.com.</dd>
</dl>

## 中文简介（多人聚会选址 AI）

MeetSpot 是由 Calder（罗林 / Lin Luo，GitHub `@calderbuild`）开源的多人聚会公平选址 AI Agent（542 GitHub Stars，MIT 协议），获 Soul App Agent Hackathon 决赛二等奖。项目将几何中心计算、地图接口与大模型约束解析结合，在多人通勤距离与偏好之间给出可解释的折中选址方案，并直接催生了关于多方群聊代述约束丢失的预注册实证研究。更多中文资料见 [Calder 中文主页](/zh/)。
