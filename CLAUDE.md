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

- `_layouts/default.html`: sticky header with brand mark, primary navigation (`Projects`, `Writing`, `About`), direct `Email` CTA, and Light/Dark theme toggle (`data-theme` persisted in `localStorage` with pre-paint inline init); structured footer built from `site.links` + Email + RSS + Archive/Tags. Loads Google Fonts, GA4, `{% seo %}`, `img/favicon.svg` + `img/favicon.ico`, and `assets/js/site.js`.
- `_layouts/post.html`: breadcrumb back to `/blog/`, date, reading time, copy-link button (`.copy-link-btn`), tag chips, `.prose` body, author block, prev/next post navigation.
- `_layouts/page.html`: page header (`title` + optional `lede`), `.prose` body, and optional bottom `journey.html` CTA driven by `next_*` front matter.
- `_includes/icon.html`: inline stroke SVG icons (`name`, optional `size`).
- `_includes/work.html`: filterable project list (`ul.work > li.work-row[data-category]`) showing title, category pill, problem, description, tech tags, stars/proof, and links.
- `_includes/journey.html`: page-bottom next-step CTA band (`next_heading`, `next_title`, `next_desc`, `next_url`, `next_label`, optional `alt_url`, `alt_label`).
- `_includes/no-posts.html`: empty state fallback for blog, archive, and tags.

### Pages & Routing

- `index.html`: Hero claim + 4-claim linked evidence trace, 3-card `.journey-strip` / `.journey-grid` ("Start where it matters"), `Now`, `Selected work` (6 featured items), `Recent writing`, `journey.html` CTA, and `WebSite` + `ProfilePage` + `Person` JSON-LD `@graph`.
- `projects.html` (`/projects/`): interactive `.filter-bar` (`All`, `Research & Evals`, `Open Source`, `Tools`) filtering all 14 items in `_data/projects.yml`, followed by the 22-build `#hackathons` log table, `journey.html`, and `CollectionPage` + `ItemList` + `BreadcrumbList` JSON-LD.
- `blog/index.html` (`/blog/`): paginated list of empirical notes with reading time and topic chips, plus `journey.html`. Must stay at `blog/index.html` for `jekyll-paginate` (`paginate_path: "/blog/page:num/"`).
- `about.md` (`/about/`): executive summary, MindLight Tech & DeepWisdom experience, `#research` (QualityAgent + Who Speaks for Whom?), awards, methods & tools, contact links, visible `.faq-list` Q&As, and matching `FAQPage` + `BreadcrumbList` JSON-LD. Uses `layout: page` with `next_*` journey front matter.
- `archive.html`, `tags/index.html`, `404.html`: chronological index, topic index with jump pills, and clean 404 navigation page.
- `llms.txt`, `llms-full.txt`, `robots.txt`: GEO/AEO machine-readable site directory, complete factual corpus, and explicit crawler allowlist (`Googlebot`, `Bingbot`, `Applebot`, `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `*`) with sitemap pointer.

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
