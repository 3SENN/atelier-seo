# OpenSEO and this pack

SEO is adapted from [OpenSEO](https://github.com/every-app/open-seo) (MIT), compared at its commit `67c2238`
(December 2026). OpenSEO is a web app you host or use at openseo.so; this is an Atelier pack that runs on your
computer. This page maps each of OpenSEO's features to where it is here, and lists what works differently and why.

## How the parts map

| OpenSEO | Here |
|---|---|
| A web app with a server and a database (Cloudflare D1 or Postgres) | An Atelier app; everything in IndexedDB in the pack's partition on your computer |
| Sign-up, organisations, teams | None: it's your computer. Projects are yours |
| DataForSEO key on the server, or hosted credits | Your DataForSEO key (or treg token) in Atelier's keychain, added by Atelier to requests to DataForSEO only |
| The MCP server for AI agents | Services your Atelier companion calls (`agent: true`), with the same tool names |
| Sam, the in-app AI chat | Your companion, with **Ask your companion** in the app (`atelier.companion.draft`) |
| The 12 agent skills | The same skills, with this pack's tool names |
| OpenRouter for AI suggestions | Your own model in Atelier (`atelier.ai`) |
| Workers and cron for scheduled checks | Atelier's background job for the pack (`contributes.jobs`), every 15 minutes while Atelier runs |
| Google OAuth through OpenSEO's app | Your own Google Cloud client; Atelier holds the tokens |
| Public report share links | A report exported as one self-contained HTML file |

## Features

| Area | OpenSEO | Here |
|---|---|---|
| **Projects** | Projects with a domain and market, website setup, archive and restore | The same, including deleting an archived project for good; plus adding several sites from a list, backup and restore of everything, and export of one project |
| **Context** | Business, goals, positioning, competitors, key pages, writing preferences; edits by the agent | The same; a batch of changes applies all together or not at all |
| **Keyword research** | Ideas, related and suggestions modes, filters, intent, trends, cities and regions | The same, plus wildcard seeds; every lookup is kept, so reopening it is free |
| **Saved keywords** | Saved keywords with tags and refreshes | The same |
| **SERP analysis** | Live results, features, People also ask, AI overview | The same |
| **Domain overview** | Traffic, keywords, top pages, keyword suggestions, SERP competitors | The same |
| **Backlinks** | Overview, links, referring domains, top pages, new and lost | The same |
| **Rank tracking** | Trackers per domain and market, desktop and mobile, schedules, history, movers, notifications | The same, plus tags, competitors' positions read from the same results at no cost, copying to another market, a history tab, and visibility over time |
| **Site audit** | Crawler, issues by type and page, page view, Lighthouse, comparison with the last audit | The same (issues by page with a severity bar and the page's facts, links in and out); plus pages rendered with JavaScript and compared with their HTML, crawls that carry on in the background, and checking one page without a crawl |
| **Local SEO** | Trackers with grids around a business, Maps results, profiles, reviews, posts, check history | The same (any earlier check opens on the map, failed checks say so); plus head-to-head comparison in the app, a reviews view with stats, and a profile audit |
| **Search Console** | Clicks, impressions, CTR and position over time against the period before; queries, pages, countries, devices; what moved; new this week; URL inspection; save to keywords and rank tracking | The same, with more than one Google account; days counted in Pacific time, as Search Console counts them; the dashboard card has the same ranges, numbers, chart and new searches |
| **Analytics** | Landing pages and conversions on the dashboard | Analytics pages of their own |
| **IndexNow** | Submissions | The same; the key file is checked before submitting |
| **AI visibility** | Prompt tracking across ChatGPT, Gemini, Claude, Perplexity, AI Overviews and AI Mode; prompt research; prompt explorer; brand lookup with scopes and product cards | The same, queued (cheaper) or live; plus saved history of explorer questions and brand lookups, AI search volume for saved keywords, and suggested competitors |
| **Reports** | Reports from templates, rank grid and charts in reports, share links | The same, exported as a file instead of a share link |

## What works differently, and why

- **Hosted parts aren't here:** billing, credits, teams, invitations, public share links, embeds, Shopify's signed
  crawler access and Google Sheets export need a server. Reports export as a self-contained file instead.
- **Prices first, never twice.** Every paid action shows its price first and asks above your limit. A paid call is
  never sent again unless DataForSEO said it didn't charge; OpenSEO retries some calls that may already be billed.
- **Kept, not fetched again.** Lookups are kept, so opening one again costs nothing.
- **The first scheduled AI check is queued**, at the queued price the schedule dialog shows, where OpenSEO asks live.
- **Search Console days in Pacific time.** OpenSEO counts them in UTC, which can be a day off from Search Console.
- **Lighthouse keeps a summary** (the four scores, the main metrics and the findings that cost most), not the full
  report with a tab per category.
- **Maps use OpenStreetMap tiles** rather than Google Maps tiles through a server with its own key.
- **Your companion is Sam.** The app's **Ask your companion** buttons put the question in a new chat and never send
  it; the companion uses the same services the app does, with the same price checks.
