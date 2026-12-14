---
layout: page
title: "VibeDoc"
seo_title: "VibeDoc by Calder (calderbuild) | Open-Source AI PRD Generator"
og_title: "VibeDoc by Calder (calderbuild) | Open-Source AI PRD Generator"
lede: "Open-source AI PRD and architecture generator turning rough product ideas into PRDs, system diagrams, and executable coding prompts."
description: "VibeDoc by Calder (Lin Luo, @calderbuild) is an open-source AI PRD generator and architect agent (375 GitHub stars, MIT) converting rough product ideas into PRDs, architecture diagrams, and executable coding prompts."
permalink: /projects/vibedoc/
parent_url: /projects/
parent_label: "Projects"
last_modified_at: 2026-12-14
next_heading: "Next project"
next_title: "Inspect MeetSpot and AgentCut"
next_desc: "See how Calder applies structured pipelines and deterministic checks across multi-party venue selection and six-agent video assembly."
next_url: "/projects/agentcut/"
next_label: "Explore AgentCut"
alt_url: "/projects/"
alt_label: "All projects"
---

<div class="entity-brief entity-brief--inline">
  <p class="entity-brief-label">Direct Answer</p>
  <p>VibeDoc is an open-source AI PRD and architecture specification agent created by Calder (Lin Luo, GitHub @calderbuild). It turns a rough product idea into a structured PRD, system architecture diagrams, and executable coding prompts in 60 to 180 seconds. VibeDoc holds 375 GitHub stars (MIT license) and won the Best Topic Award at the OpenManus Hackathon.</p>
</div>

## Problem and Workflow

Early software ideas are usually too loose to hand straight to a coding agent. Jumping straight into code generation produces inconsistent data models, missing edge cases, and sprawling rewrites once requirements shift.

VibeDoc inserts a structured specification stage before implementation starts. Given a short concept description, its staged prompting pipeline outputs a scoped Product Requirements Document (PRD), architecture diagrams, and modular coding prompts tailored for downstream AI coding tools. Compressing that cold-start specification work into a repeatable 60 to 180 second pass lets solo builders and hackathon teams review system boundaries before writing application code.

## Verified Project Facts

| Field | Verified detail |
| --- | --- |
| Author | Calder (Lin Luo, [@calderbuild](https://github.com/calderbuild)) |
| Repository | [github.com/calderbuild/VibeDoc](https://github.com/calderbuild/VibeDoc) |
| GitHub stats (2026-12-14) | 375 stars, 46 forks |
| License & stack | MIT license; Python, Gradio, Qwen, structured prompt workflows |
| Award | Best Topic Award, OpenManus Hackathon |

## Where It Fits in Calder's Open-Source Stack

VibeDoc focuses on pre-code clarity, while companion open-source projects from `calderbuild` address multi-party coordination ([MeetSpot](/projects/meetspot/)), deterministic compliance generation ([QualityAgent](/projects/qualityagent/)), and offline-tested media orchestration ([AgentCut](/projects/agentcut/)).

## Frequently Asked Questions

<dl class="faq-list">
  <dt>What does VibeDoc generate from a product idea?</dt>
  <dd>VibeDoc takes a short product concept and produces a structured Product Requirements Document (PRD), system architecture diagrams, and modular executable coding prompts in 60 to 180 seconds so developers can review requirements before writing code.</dd>
  <dt>Who built VibeDoc and how is it licensed?</dt>
  <dd>VibeDoc is maintained by Calder (Lin Luo, GitHub @calderbuild) under the MIT license at github.com/calderbuild/VibeDoc. It holds 375 GitHub stars and 46 forks (verified Dec 2026) and won the Best Topic Award at the OpenManus Hackathon.</dd>
  <dt>What stack does VibeDoc run on?</dt>
  <dd>VibeDoc is written in Python using Gradio, Qwen models, and structured multi-stage prompt templates designed to feed directly into AI coding assistants.</dd>
</dl>

## 中文简介（AI 自动生成 PRD 开源工具）

VibeDoc 是 Calder（罗林 / Lin Luo，GitHub `@calderbuild`）开源的 AI 需求与架构规格生成工具（375 GitHub Stars，MIT 协议），获 OpenManus Hackathon 最佳选题奖。输入模糊的产品构想后，VibeDoc 能在 60 至 180 秒内生成结构化 PRD、系统架构图与可直接交给编程助手执行的开发提示词，压缩冷启动阶段的规格梳理成本。更多中文资料见 [Calder 中文主页](/zh/)。
