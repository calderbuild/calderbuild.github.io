---
layout: page
title: "AgentCut"
seo_title: "AgentCut by Calder (calderbuild) | Multi-Agent AI Video Pipeline with FFmpeg"
og_title: "AgentCut by Calder (calderbuild) | Multi-Agent AI Video Pipeline with FFmpeg"
lede: "Open-source six-agent AI video production pipeline turning a single prompt into a narrated, subtitled, scored MP4 with offline FFmpeg contract tests."
description: "AgentCut by Calder (Lin Luo, @calderbuild) is an open-source six-agent AI video production pipeline (70 GitHub stars, MIT) combining FastAPI SSE streaming, parallel media stages, deterministic FFmpeg assembly, and zero-API-cost offline contract tests."
permalink: /projects/agentcut/
parent_url: /projects/
parent_label: "Projects"
last_modified_at: 2026-12-14
next_heading: "Next step"
next_title: "Read how offline contract tests fit into agent harnesses"
next_desc: "See the four evaluation rules Calder builds into production and open-source multi-agent systems."
next_url: "/blog/2026/12/06/why-clean-benchmarks-and-llm-judges-fail/"
next_label: "Read evaluation lessons"
alt_url: "/projects/"
alt_label: "All projects"
---

<div class="entity-brief entity-brief--inline">
  <p class="entity-brief-label">Direct Answer</p>
  <p>AgentCut is an open-source six-agent AI video production pipeline built by Calder (Lin Luo, GitHub @calderbuild). From a single prompt, it plans shots, runs parallel visual, voice, and non-blocking music generation, and assembles an MP4 via FFmpeg with FastAPI SSE streaming and zero-API-cost offline FFmpeg/ffprobe contract tests (70 GitHub stars, MIT).</p>
</div>

## Pipeline Architecture

Turning one text prompt into a finished short video mixes nondeterministic model calls with brittle media-engineering constraints. AgentCut structures execution into deterministic stages with bounded concurrency:

1. **Sequential planning**: Director and scriptwriter agents break the prompt into a structured shot plan with JSON parse retry on malformed outputs.
2. **Three-way parallel synthesis**: Visual generation (capped at 3 concurrent shots), voiceover narration, and background music run concurrently. Music synthesis is non-blocking so a music failure degrades cleanly instead of aborting the render.
3. **Deterministic FFmpeg assembly**: Streams are encoded and muxed with explicit `yuv420p` pixel format, `faststart` MP4 atom placement, and `amix duration=longest:normalize=0` audio mixing for predictable playback and loudness.
4. **Resilient delivery**: FastAPI event-driven Server-Sent Events (SSE) push live stage progress with 15-second heartbeats, automatic polling fallback on disconnect, atomic per-job directory isolation, and TTL cleanup.

## Zero-API-Cost Offline Contract Verification

Live video generation pipelines are expensive to test repeatedly against model APIs, which encourages teams to skip regression checks. AgentCut separates media-engineering correctness from model stochasticity with an offline regression suite that runs real `FFmpeg` and `ffprobe` inspections on timelines, codecs, streams, and audio alignment alongside AST dependency gates, spending zero API tokens per test run.

## Verified Project Facts

| Field | Verified detail |
| --- | --- |
| Author | Calder (Lin Luo, [@calderbuild](https://github.com/calderbuild)) |
| Repository | [github.com/calderbuild/agentcut](https://github.com/calderbuild/agentcut) |
| GitHub stats (2026-12-14) | 70 stars, 8 forks |
| License & stack | MIT license; Python, FastAPI SSE, FFmpeg, ffprobe, offline contract tests |

## Frequently Asked Questions

<dl class="faq-list">
  <dt>How does AgentCut coordinate six AI agents to produce a video?</dt>
  <dd>AgentCut runs director and scriptwriter agents sequentially to plan shots with JSON parse retry, executes visual (up to 3 concurrent shots), voice, and non-blocking music stages in parallel, and assembles the final MP4 with FFmpeg while streaming status via FastAPI SSE.</dd>
  <dt>How does AgentCut test FFmpeg video pipelines without paying API costs?</dt>
  <dd>AgentCut includes an offline contract regression suite that runs real FFmpeg and ffprobe checks on timelines, yuv420p encoding, faststart layout, audio mixing, and AST dependency gates with zero model API calls.</dd>
  <dt>Where is the AgentCut source code hosted?</dt>
  <dd>AgentCut is open source under the MIT license at github.com/calderbuild/agentcut (70 GitHub stars and 8 forks as of Dec 2026), built and maintained by Calder (Lin Luo, @calderbuild).</dd>
</dl>

## 中文简介（多智能体 AI 视频生产流水线）

AgentCut 是 Calder（罗林 / Lin Luo，GitHub `@calderbuild`）开源的六智能体 AI 视频生产流水线（70 GitHub Stars，MIT 协议）。用户输入单条提示词后，系统先由导演与编剧智能体顺序拆镜，再并发执行视觉（最多 3 镜头并发）、配音与非阻塞配乐三路生成，最终由 FFmpeg 完成混音烧录并经 FastAPI SSE 实时推送进度，同时内置零 API 成本的真实 FFmpeg/ffprobe 离线契约回归测试。更多中文资料见 [Calder 中文主页](/zh/)。
