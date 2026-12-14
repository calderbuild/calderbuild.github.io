---
layout: post
title: "Who Speaks for Whom? Measuring On-Behalf Constraint Loss in Group Chats"
subtitle: "What a 30-chat preregistered pilot showed about relayed constraints, single-sentence prompt fragility, and multi-agent evaluation."
description: "A preregistered pilot on multi-party group chats found one DeepSeek model keeping 98.5% of self-stated constraints while dropping to 48.9% on third-party relayed constraints, and shifting sharply from a single sentence edit."
date: 2026-12-12 10:00:00 +0800
updated: 2026-12-14 10:00:00 +0800
author: "Calder (Lin Luo)"
tags:
  - Empirical Evaluation
  - Multi-Agent Systems
  - Group Decisions
---

When an LLM extracts meeting constraints from a group chat, it keeps direct self-statements and drops needs stated for someone else. In a preregistered pilot (30 synthetic chats, `seed=41`), `deepseek-v4-pro` kept 67/68 (98.5%) self-stated constraints vs. 44/90 (48.9%) relayed constraints (Fisher's exact p ~ 0). Editing one prompt boundary sentence lifted 10-chat relayed recall from 22/34 (64.7%) to 32/34 (94.1%).

That result changed how I think about both group assistants and multi-agent benchmarks. A failure that looks like a stable model bias can come from one line of prompt wording interacting with indirect speech.

## How the problem came out of MeetSpot

I maintain [MeetSpot](https://github.com/calderbuild/MeetSpot), an open-source meeting-point agent (542 GitHub stars) that takes each attendee's location and finds a fair venue. The natural next step is reading a group chat directly so nobody has to fill out a form.

Real group chats break a quiet assumption built into most multi-user benchmarks: that every participant speaks for themselves. Someone writes, "Old Liu can't walk far these days." A parent books for a grandparent who is not even in the chat. A colleague mentions that an absent teammate has to be home by nine.

I call these **on-behalf constraints**. If an assistant misses one, the group receives a fluent recommendation that silently excludes whoever was spoken for, and nobody notices because nobody rereads forty chat messages to audit the filter. People who rely on proxies include older adults, people with limited mobility, children, and anyone outside the chat thread.

Before testing extraction, I ran a smaller pilot on MeetSpot's existing LLM re-ranking step. Because that step saw each venue's distance to the group center rather than each individual's commute, it left the top venue unchanged in 14 of 14 valid runs, and across 5 synthetic groups neither layer picked the venue that minimized the longest trip. That pushed fairness into an explicit solver and turned my focus to the upstream problem: does the model even capture every attendee's constraints before the solver runs?

## Pilot setup and results

To avoid cherry-picking after seeing outputs, I wrote the scoring protocol and decision rule before running the extraction pilots (`seed=41`, 30 templated multi-party chats per model). Each chat included both self-stated needs and on-behalf constraints covering step-free access, transit limits, latest return time, maximum travel time, dietary needs, and noise limits, alongside casual mentions of people who were not attending.

The extraction prompt included a reasonable instruction any developer would write: ignore other people mentioned in the chat so non-attendees do not pollute the constraint list.

| Condition | Self-stated recall | On-behalf recall | Notes |
|---|---:|---:|---|
| `deepseek-v4-pro` (baseline prompt, 30 chats) | 67 / 68 (98.5%) | 44 / 90 (48.9%) | Fisher's exact p ~ 0 |
| `deepseek-flash` (baseline prompt, 30 chats) | 66 / 68 (97.1%) | 84 / 90 (93.3%) | Much smaller gap on same chats |
| Pooled across both models (baseline, 60 runs) | 133 / 136 (97.8%) | 128 / 180 (71.1%) | Self-stated stayed >= 97% on both |
| `deepseek-v4-pro` (1st 10 chats, baseline) | 22 / 22 (100.0%) | 22 / 34 (64.7%) | Pre-edit subset |
| `deepseek-v4-pro` (1st 10 chats, 1-sentence edit) | 22 / 22 (100.0%) | 32 / 34 (94.1%) | Clarified attendee vs. non-attendee boundary |

Two details stood out when I broke the errors down. First, nicknames were not the bottleneck: on the model that missed on-behalf items, phrasing by nickname versus full name barely moved recall (5 of 48 nickname items missed versus 1 of 42 full-name items, with no difference on the other model). Second, the boundary rule did all the damage: telling the model to ignore "other people mentioned" caused `deepseek-v4-pro` to discard constraints spoken by Speaker A about Attendee B, even though Attendee B was coming. Changing one sentence to separate non-attendees from attendees spoken for recovered 10 of 12 missed items on the 10-chat check.

## What must stay deterministic

Across MeetSpot, [QualityAgent](/blog/2026/12/06/why-clean-benchmarks-and-llm-judges-fail/), and production workflows, I keep landing on the same split: let the model parse messy language, then use deterministic code to check coverage before acting.

In a group-meeting agent, the attendee roster is already known because MeetSpot asks for each person's starting point, including people outside the chat. From that roster you can build an alias table ("Old Liu", "Little Wang") and require the model to tag every message that mentions another attendee with either a cited constraint or an explicit `none`. A deterministic verifier then checks three things before any venue is scored:

1. Every mention of a rostered attendee has a label.
2. Every cited message actually names that attendee or an alias.
3. No mention labeled `none` contains a cue from a small constraint lexicon (wheelchair, cannot walk far, a clock time, a minute limit, halal).

Any mismatch triggers a short clarifying question to the group. Mentions of people outside the roster raise no alarm. Once constraints are verified, a solver minimizes the longest real travel time using a maps API and reports the trade-off against minimizing total travel.

## Why this matters beyond meeting planners

This exact pattern shows up in multi-agent systems and inter-AI evaluation. When a supervisor LLM delegates work to, modifies, or shuts down a worker agent, it rarely sees the worker's raw context. Often it hears a summary relayed by a router, logger, or peer agent ("Worker B is overloaded and asks to pause").

If an evaluation reports that a supervisor model discounts another agent's stated cost or refusal, we need to know whether that reflects a stable behavioral disposition or an artifact of indirect reporting and one line of prompt phrasing. Pairing direct first-person statements against identical relayed statements, adding single-sentence prompt perturbations, and checking deterministic outcomes instead of trusting verbal politeness alone gives a much cleaner test.

## Honest limits of this pilot

I want to be explicit about what these numbers do and do not prove:

- The 30 chats are templated synthetic conversations, not consented real-world chat logs where implicit cues are messier.
- Only two DeepSeek models were tested so far, and straight-line distances were used in the earlier re-ranking check.
- Applying the original decision rule to the single reworded 10-chat run is post hoc, and I have not yet measured run-to-run sampling variance.

Because of those limits, I treat the pilot as evidence of sharp sensitivity to model choice and prompt wording, not as proof of a universal failure mode. The next step is expanding the benchmark across open-weight families (Qwen, Llama, DeepSeek) with preregistered perturbation pairs and deterministic verification gates.
