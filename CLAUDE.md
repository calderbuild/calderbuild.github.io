# CLAUDE.md

Guidance for coding agents working in `calderbuild.github.io` (https://calderbuild.github.io).

## Development Commands

```bash
bundle install
bundle exec jekyll serve
JEKYLL_ENV=production bundle exec jekyll build
```

Always run `JEKYLL_ENV=production bundle exec jekyll build` before pushing and verify `/`, `/projects/`, `/blog/`, `/about/`, `/archive/`, `/tags/`, and post pages.

## Architecture

### Layouts & Includes

`default.html` is the root layout. Both `post.html` and `page.html` extend it.

- `_layouts/default.html`: sticky header with brand mark, primary navigation (`Projects`, `Writing`, `About`, `中文` / `English`), direct `Email` CTA, and Light/Dark theme toggle (`data-theme` persisted in `localStorage` with pre-paint inline init); structured footer built from `site.links` + Email + RSS + Chinese/English link + Archive/Tags + `llms.txt`. Loads Google Fonts asynchronously (`rel="preload"` + `<noscript>`), GA4, `_includes/seo-head.html`, `_includes/schema-graph.html`, `img/favicon.svg` + `img/favicon.ico`, and `assets/js/site.js`.
- `_includes/seo-head.html`: deterministic SEO `<title>`, canonical, bidirectional `hreflang` (`en` / `zh-CN` / `x-default`), Open Graph (with `og:locale` / `og:locale:alternate` and article/profile metadata), Twitter Cards (`@CalderBuild` for both `twitter:site` and `twitter:creator`), `rel="me"`, and `llms.txt` / `llms-full.txt` alternates. Replaces `{% seo %}` to eliminate `Organization` publisher collisions and `@Calder` creator bugs.
- `_includes/schema-graph.html`: single unified Schema.org `@graph` per page anchored to `https://calderbuild.github.io/#person` (`Calder (Lin Luo)`, aliases `Calder`, `Lin Luo`, `calderbuild`, `罗林`) and `#website`, plus page-specific `ProfilePage`, `AboutPage`, `CollectionPage`, `FAQPage`, `ScholarlyArticle`, `SoftwareSourceCode`, `["BlogPosting", "TechArticle"]`, and `BreadcrumbList`.
- `_layouts/post.html`: breadcrumb back to `/blog/`, date, reading time, copy-link button (`.copy-link-btn`), tag chips, `.prose` body, author block, prev/next post navigation.
- `_layouts/page.html`: page header (`title` + optional `lede`), `.prose` body, and optional bottom `journey.html` CTA driven by `next_*` front matter.
- `_includes/icon.html`: inline stroke SVG icons (`name`, optional `size`).
- `_includes/work.html`: filterable project list (`ul.work > li.work-row[data-category]`) showing title, category pill, problem, description, tech tags, stars/proof, and links.
- `_includes/journey.html`: page-bottom next-step CTA band (`next_heading`, `next_title`, `next_desc`, `next_url`, `next_label`, optional `alt_url`, `alt_label`).
- `_includes/no-posts.html`: empty state fallback for blog, archive, and tags.

### Pages & Routing

- `index.html`: Hero claim + 4-claim linked evidence trace, 54-word AEO entity brief, 3-card `.journey-strip` / `.journey-grid` ("Start where it matters"), `Now`, `Selected work` (6 featured items), `Recent writing`, and `journey.html` CTA. Paired with `/zh/` via bidirectional `hreflang`.
- `zh/index.md` (`/zh/`): Canonical Chinese entity & portfolio landing page (`lang="zh-CN"`) with direct-answer entity brief, explicit disambiguation, research summaries, open-source project table, engineering experience, and Chinese `.faq-list` matching `FAQPage` JSON-LD.
- `projects.html` (`/projects/`): 56-word AEO portfolio brief, interactive `.filter-bar` (`All`, `Research & Evals`, `Open Source`, `Tools`) filtering all 14 items in `_data/projects.yml`, followed by the 22-build `#hackathons` log table and `journey.html`.
- `projects/meetspot.md`, `projects/vibedoc.md`, `projects/qualityagent.md`, `projects/agentcut.md`: dedicated flagship project and paper landing pages (`/projects/meetspot/`, `/projects/vibedoc/`, `/projects/qualityagent/`, `/projects/agentcut/`) with 50-58 word AEO briefs, `SoftwareSourceCode` / `ScholarlyArticle` + `BreadcrumbList` JSON-LD, and bilingual Chinese summaries.
- `blog/index.html` (`/blog/`): paginated list of empirical notes with reading time and topic chips, plus `journey.html`. Must stay at `blog/index.html` for `jekyll-paginate` (`paginate_path: "/blog/page:num/"`).
- `about.md` (`/about/`): 55-word AEO entity summary, MindLight Tech & DeepWisdom experience, `#research` (QualityAgent + Who Speaks for Whom?), awards, methods & tools, contact links, and visible `.faq-list` Q&As matching `FAQPage` JSON-LD. Uses `layout: page` with `next_*` journey front matter.
- `archive.html`, `tags/index.html`, `404.html`: chronological index, topic index with jump pills, and clean 404 navigation page (`noindex, follow`, no canonical).
- `llms.txt`, `llms-full.txt`, `robots.txt`: GEO/AEO machine-readable site directory, bilingual factual corpus with entity disambiguation, and explicit allowlist for global and Chinese search/AI crawlers with sitemap pointer.

### Data Files

- `_data/projects.yml`: `name`, `category` (`research` | `systems` | `tools`), `category_label`, `problem`, `what`, `proof`, `stars`, `tech`, `url`, `link_label`, `demo`, `writeup`, `featured`.
- `_data/hackathons.yml`: `event`, `project`, `url`, `result`. The homepage counts total builds and awarded/published entries automatically.

Every number on the site must trace to a verified source (`gh repo list calderbuild --source`, paper records, or experiment logs).

### Styling & Progressive Enhancement

- Single stylesheet `css/style.css` (no per-page `<style>` blocks).
- Light palette (`--paper: #F7F6F2`, `--paper-raised: #FFFFFF`, `--paper-tint: #EFECE6`, `--ink: #101828`, `--muted: #475467`, `--rule: #DCE1E7`, `--link: #1D4ED8`, `--marker: #FDE68A`) and matching Dark palette (`--paper: #0C1117`, `--ink: #EDF2F7`, `--link: #60A5FA`), supporting both `prefers-color-scheme` and explicit `[data-theme]` toggle.
- Fonts: Schibsted Grotesk (display), Newsreader (body), IBM Plex Mono (trace, dates, data with `tabular-nums`).
- `assets/js/site.js`: tiny vanilla JS for theme toggle, project category filtering, and copy-link button; every page works cleanly without JS.

### Build Constraints

- `Gemfile` pins `github-pages`. Do not add gems outside the [GitHub Pages dependency list](https://pages.github.com/versions/).
- Local scratch files (`docs/`, `todo.md`, `calderprofile.md`, `AGENTS.md`, `CLAUDE.md`, local PNG screenshots) are excluded via `_config.yml` `exclude:` so they never leak into `_site/`.
- Only verified empirical posts live in `_posts/` (legacy 2025 posts and unused background images have been removed).

## Content & Truthfulness Rules

- Every claim must match `/Users/calder/pre-hackathon/cv-master/facts-master.md`.
- Never claim `LoRA`, `P-Tuning`, `DPO`, fine-tuning, MeetSpot paying users, or unverified metrics.
- Never expose real MindLight client names or contract figures; keep client scope anonymized.
- Never mention school names (`BISTU`) on the public blog; never add CSDN or Juejin links.
- No emojis and no em-dashes anywhere in content, comments, or docs.
- Write English posts and copy conclusion-first in a direct, concrete engineering and research voice.

### Post Front Matter

Posts live in `_posts/YYYY-MM-DD-title.md`:

```yaml
---
layout: post
title: "Post Title"
subtitle: "One-sentence summary"
description: "SEO meta description"
date: YYYY-MM-DD HH:MM:SS +0800
author: "Calder"
tags:
  - Empirical Evaluation
---
```

## Deployment

Pushing to `master` triggers GitHub Actions (`.github/workflows/jekyll.yml`, Ruby 3.1) to deploy GitHub Pages automatically.
