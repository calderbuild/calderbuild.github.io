---
layout: page
title: About
lede: "Lin Luo (Calder). I build multi-agent systems with deterministic guardrails and run empirical evaluations to test where model behavior splits from headline metrics."
description: "Lin Luo (Calder) builds production AI agents and empirical evaluations. MindLight Tech intern, DeepWisdom alumni, IEEE IRAI 2026 first author, 1,369 GitHub stars."
permalink: /about/
next_heading: "Next step"
next_title: "See the shipped systems and empirical write-ups"
next_desc: "Browse 14 research prototypes, open-source agents, and tools, or read the pilot reports behind the numbers above."
next_url: "/projects/"
next_label: "Explore projects"
alt_url: "/blog/"
alt_label: "Read writing"
---

My work sits at the boundary between what a language model generates and what deterministic code can verify. That shows up in multi-party agents where more than one person has a stake in the outcome ([MeetSpot](https://github.com/calderbuild/MeetSpot), [Who Speaks for Whom?](/blog/2026/12/12/who-speaks-for-whom-on-behalf-constraints/), [Negotiation Arena](https://github.com/calderbuild/negotiation-arena)), accountability tooling ([SafeReceipt](https://github.com/calderbuild/SafeReceipt)), and production evaluation harnesses built for messy real inputs instead of clean demos.

## Experience

<div class="role"><h3>MindLight Tech Inc. (Auxora), AI Engineer / Evaluation &amp; FDE Intern</h3><span class="mono">Apr 2026 to present, remote</span></div>

- Audited internal reporting and halted 3 inflated metrics: AI-generated test sets presented as human golden sets, self-grading bias, and an unmeasured 22% upstream transcription error. Measured local OCR accuracy falling from 82.5% on a generic benchmark to 43.8% across 660 real business invoice fields.
- Built a full-stack badcase evaluation console enforcing single-variable `Model xor Harness` isolation, non-zero timeout accounting, and pre-release regression gating (184 passing tests).
- Designed a 4-layer customer-support safety guard (BM25 coverage gate, intent redlines, honesty-reading injection, deterministic numeric provenance) lifting accuracy from 65% to 100% with 100% safety-escalation recall on 55 golden cases.
- Replaced pure-LLM matching with a 3-stage abstention gate across 12 enterprise procurement workflows without open APIs, cutting daily model calls to 3 to 18 while writing 1,750+ formal ERP drafts (99.0% post-write read-back). Led a 177-table migration to MySQL 8.0 with 5.8 seconds of downtime and zero row diffs, and shipped 4-node self-healing ops checks reducing daily alerts from 18.1 to 6.9.

<div class="role"><h3>DeepWisdom, AI Agent Algorithm Intern</h3><span class="mono">Oct 2025 to Apr 2026, remote</span></div>

- Built an enterprise `SEO / GEO / AEO` multi-agent auditing pipeline pulling from 7+ data sources (including Google Trends and GDELT), running 150+ deterministic technical checks and generating repair code. Target core page SEO scores rose from 60 to 80.
- Built a RAG DeepResearch module combining multi-source retrieval and sentiment analysis into 2,000 to 3,000 word structured research briefs.

## Research

**QualityAgent**, first author (with A. Matharaarachchi, La Trobe University), peer-reviewed oral presentation at **IEEE IRAI 2026** (Melbourne, Sept. 2026; to appear in IEEE Xplore). Three LangGraph agents backed by a 219-entry standards knowledge base turn industrial defect images into ISO 9001 CAPA and AIAG-VDA PFMEA reports. Paired ablations on MVTec AD (15 classes, N=29) showed RAG was the sole statistically significant driver of root-cause accuracy (Cliff's delta = 0.31, p = 0.005). Spot checks exposed a 66% LLM error rate on fixed Action Priority table lookups, which deterministic code fixed to 100%. Blind human review (N=20) supported the root-cause ranking (Full 4.9/5 vs. w/o RAG 3.7/5), but 4-to-5 scale compression pushed internal cross-dimension exact agreement to Cohen's kappa = -0.004 (`root cause` 0.419, `completeness` -0.017, `actionability` -0.154), so LLM-as-judge was downgraded to screening only. Read the [evaluation lessons write-up](/blog/2026/12/06/why-clean-benchmarks-and-llm-judges-fail/).

**Who Speaks for Whom?** (independent preregistered empirical pilot, 2026). Tested whether LLMs drop constraints relayed on behalf of third parties in multi-party group chats (`seed=41`, 30 chats per model). Under a natural instruction to ignore other people mentioned in the chat, `deepseek-v4-pro` retained 67/68 (98.5%) self-stated constraints while falling to 44/90 (48.9%) on relayed constraints (Fisher's exact p ~ 0). Across both tested models, pooled recall was 133/136 (97.8%) self-stated vs. 128/180 (71.1%) relayed (`deepseek-flash`: 66/68 vs. 84/90). Rewording one boundary sentence lifted `deepseek-v4-pro` relayed recall on the first 10 chats from 22/34 (64.7%) to 32/34 (94.1%). Read the [full pilot report](/blog/2026/12/12/who-speaks-for-whom-on-behalf-constraints/).

## Awards

- IEEE IES SYPA Travel Award, Aug. 2026 (cited "top scores from the reviewers", featured on IEEE IES YouTube)
- Global Finalist, IEEE IES Generative AI Challenge 2026 (Team GenAgent, 575 teams from 57 countries)
- 2nd Prize, Soul App Agent Hackathon Final (MeetSpot, 542 GitHub stars)
- Best Topic Award, OpenManus Hackathon (VibeDoc, 375 GitHub stars)
- Excellence Award, 12th Nvidia Sky Hackathon (WeFinance, 130 GitHub stars)
- Star of Tomorrow Special Award, L'Oréal Hackathon

All 22 competition builds are listed in the [hackathon log](/projects/#hackathons).

## Methods & Tools

Preregistered behavioral evaluations, paired ablations, non-parametric statistics (Cliff's delta, Fisher's exact test, Cohen's kappa), judge calibration, and inference-time deterministic guardrails.

Day-to-day stack: Python (FastAPI, LangGraph), TypeScript, React, SQL (MySQL 8.0), FFmpeg, Docker, Linux, Makefile, Git, and REST / Webhook APIs. Teaching Assistant at Datawhale and active contributor to WaytoAGI.

## Contact

Email is fastest: [{{ site.email }}](mailto:{{ site.email }}). I am open to AI evaluation research collaborations, fellowships, agent engineering roles, and open-source work.

- Email: [{{ site.email }}](mailto:{{ site.email }})
- GitHub: [github.com/calderbuild](https://github.com/calderbuild) (76 original public repos, 1,369 stars)
- LinkedIn: [linkedin.com/in/lin-luo-2bb268454](https://www.linkedin.com/in/lin-luo-2bb268454/)
- X: [@CalderBuild](https://x.com/CalderBuild)
- Telegram: [@CalderBuild](https://t.me/CalderBuild)

## Frequently asked

<dl class="faq-list">
  <dt>Who is Lin Luo (Calder)?</dt>
  <dd>Lin Luo (online handle: Calder) is an AI agent and empirical evaluation engineer. He is first author of QualityAgent at IEEE IRAI 2026, an AI Engineer and Evaluation Intern at MindLight Tech Inc. (Auxora), former AI Agent Algorithm Intern at DeepWisdom, and maintainer of 76 original public GitHub repositories totaling 1,369 stars, including MeetSpot (542 stars) and VibeDoc (375 stars).</dd>
  <dt>What did QualityAgent (IEEE IRAI 2026) find?</dt>
  <dd>QualityAgent tested a three-agent LangGraph pipeline backed by a 219-entry standards knowledge base on industrial defect diagnosis and ISO 9001 CAPA / AIAG-VDA PFMEA reporting. Paired ablations on MVTec AD (15 classes, N=29) showed RAG was the sole statistically significant driver of root-cause accuracy (Cliff's delta = 0.31, p = 0.005). Spot checks caught a 66% LLM error rate on fixed Action Priority table lookups, which deterministic code raised to 100%. While N=20 blind human review backed the root-cause ranking (Full 4.9/5 vs. without RAG 3.7/5), 4-to-5 scale compression pushed internal cross-dimension exact agreement to Cohen's kappa = -0.004, so LLM-as-judge was downgraded to screening only.</dd>
  <dt>What did the Who Speaks for Whom? pilot measure?</dt>
  <dd>Who Speaks for Whom? is an independent preregistered pilot (seed=41, 30 synthetic multi-party group chats per model) measuring whether LLMs drop constraints stated on behalf of another attendee. Under a baseline prompt instructing models to ignore other people mentioned in the chat, deepseek-v4-pro retained 67/68 (98.5%) self-stated constraints while falling to 44/90 (48.9%) on relayed third-party constraints (Fisher's exact p ~ 0). Rewording one boundary sentence lifted relayed recall on the first 10 chats from 22/34 (64.7%) to 32/34 (94.1%), showing that apparent behavioral bias can stem from one line of prompt wording interacting with indirect speech.</dd>
  <dt>How can researchers or engineering teams reach Lin Luo?</dt>
  <dd>Email is fastest at johnrobertdestiny@gmail.com. Lin Luo is open to AI evaluation research collaborations, fellowships, agent engineering roles, and open-source work, and also maintains active profiles on GitHub (github.com/calderbuild), LinkedIn (linkedin.com/in/lin-luo-2bb268454), X (@CalderBuild), and Telegram (@CalderBuild).</dd>
</dl>

{::nomarkdown}
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "FAQPage",
      "@id": "https://calderbuild.github.io/about/#faq",
      "url": "https://calderbuild.github.io/about/",
      "inLanguage": "en",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "Who is Lin Luo (Calder)?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Lin Luo (online handle: Calder) is an AI agent and empirical evaluation engineer. He is first author of QualityAgent at IEEE IRAI 2026, an AI Engineer and Evaluation Intern at MindLight Tech Inc. (Auxora), former AI Agent Algorithm Intern at DeepWisdom, and maintainer of 76 original public GitHub repositories totaling 1,369 stars, including MeetSpot (542 stars) and VibeDoc (375 stars)."
          }
        },
        {
          "@type": "Question",
          "name": "What did QualityAgent (IEEE IRAI 2026) find?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "QualityAgent tested a three-agent LangGraph pipeline backed by a 219-entry standards knowledge base on industrial defect diagnosis and ISO 9001 CAPA / AIAG-VDA PFMEA reporting. Paired ablations on MVTec AD (15 classes, N=29) showed RAG was the sole statistically significant driver of root-cause accuracy (Cliff's delta = 0.31, p = 0.005). Spot checks caught a 66% LLM error rate on fixed Action Priority table lookups, which deterministic code raised to 100%. While N=20 blind human review backed the root-cause ranking (Full 4.9/5 vs. without RAG 3.7/5), 4-to-5 scale compression pushed internal cross-dimension exact agreement to Cohen's kappa = -0.004, so LLM-as-judge was downgraded to screening only."
          }
        },
        {
          "@type": "Question",
          "name": "What did the Who Speaks for Whom? pilot measure?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Who Speaks for Whom? is an independent preregistered pilot (seed=41, 30 synthetic multi-party group chats per model) measuring whether LLMs drop constraints stated on behalf of another attendee. Under a baseline prompt instructing models to ignore other people mentioned in the chat, deepseek-v4-pro retained 67/68 (98.5%) self-stated constraints while falling to 44/90 (48.9%) on relayed third-party constraints (Fisher's exact p ~ 0). Rewording one boundary sentence lifted relayed recall on the first 10 chats from 22/34 (64.7%) to 32/34 (94.1%), showing that apparent behavioral bias can stem from one line of prompt wording interacting with indirect speech."
          }
        },
        {
          "@type": "Question",
          "name": "How can researchers or engineering teams reach Lin Luo?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Email is fastest at johnrobertdestiny@gmail.com. Lin Luo is open to AI evaluation research collaborations, fellowships, agent engineering roles, and open-source work, and also maintains active profiles on GitHub (github.com/calderbuild), LinkedIn (linkedin.com/in/lin-luo-2bb268454), X (@CalderBuild), and Telegram (@CalderBuild)."
          }
        }
      ]
    },
    {
      "@type": "BreadcrumbList",
      "@id": "https://calderbuild.github.io/about/#breadcrumb",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://calderbuild.github.io/"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "About",
          "item": "https://calderbuild.github.io/about/"
        }
      ]
    }
  ]
}
</script>
{:/}
