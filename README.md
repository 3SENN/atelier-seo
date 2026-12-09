# SEO for Atelier

Keyword research, rank tracking, site audits, backlinks, local SEO, Search Console and Analytics, and how AI answers
mention you, as an **Atelier pack**: an app in a tab, services your companion can use, and skills that tell it how to
do the common SEO jobs. It runs on your own DataForSEO account, so you pay DataForSEO for what you use and nothing else,
and everything it finds is kept on your computer.

SEO is adapted from [OpenSEO](https://github.com/every-app/open-seo), the open-source SEO platform by Every App:
its features, rules, DataForSEO usage and agent skills, re-written for Atelier. It does what OpenSEO does, and
[docs/parity.md](docs/parity.md) maps each feature to where it is here and lists what works differently. It installs
from Atelier's community index, like every pack, and nothing of it is added until you agree.

Atelier is early, and built in the open with the people who use it: say hi on
[Discord](https://discord.gg/sKUTVCYAZY) or in [Atelier's Discussions](https://github.com/3SENN/atelier/discussions).

## What it does

| Area | What you get |
|---|---|
| **Keyword research** | Ideas around a few seeds (wildcards like `best * for dogs` too), with volume, difficulty, CPC, intent and trends, for a country, region or city. Saved keywords with tags. |
| **SERP analysis** | Google's live results for a keyword: who ranks, the page's features, People also ask, AI overviews. |
| **Domain overview** | A site's estimated traffic and keywords, its top pages, and the keywords competitors rank for that it doesn't. |
| **Backlinks** | A site's links and referring domains, new and lost links, anchors, and its most linked pages. |
| **Rank tracking** | Where your site ranks for its keywords on desktop and mobile, on a schedule, with history, tags, competitors and movers. |
| **Site audit** | Crawls your site like a search engine (robots.txt-aware) and checks every page: broken links, redirects, titles, descriptions, headings, canonicals, indexability, Open Graph, hreflang and more, with Lighthouse scores and a comparison with the last audit. |
| **Local SEO** | Google Maps rankings across a grid around a business, Business Profiles, reviews, posts, competitors head to head. |
| **Search Console and Analytics** | Your own Google data: clicks, impressions, CTR and position over time against the period before; queries, pages, countries and devices; what moved and searches new this week; landing pages and conversions; URL inspection; and IndexNow submissions. More than one Google account if you manage several sites. |
| **AI visibility** | How ChatGPT, Gemini, Claude, Perplexity and Google's AI Overviews and AI Mode answer the questions your customers ask: whether they name you, which pages they cite, and who they name instead. |
| **Reports** | Readable reports your companion writes from the project's data, from templates you can reuse, exported as a self-contained file. |

Every project keeps a shared **context**: your business, goals, competitors, key pages and how you like things
written. The app, the services and your companion all read it, so nobody asks twice.

## Get it

1. In Atelier, open **Packs › Browse › Featured**, choose **SEO**, then **Add**. The pack comes from the
   [community index](https://github.com/3SENN/atelier-packs), and before anything is added, the review lists what it
   may do (see [What it asks for](#what-it-asks-for)); nothing runs until you agree.
2. Open **SEO** from the sidebar, the Packs page or the command bar, and add your website.

Or open [atelierbrowser.eu/add/?pack=seo](https://atelierbrowser.eu/add/?pack=seo): in Atelier, it opens the review
directly.

To try a version before it is in the index, `npm run package` makes a signed `.atelierapp` file (see [Develop](#develop)).

## Set up

- **DataForSEO.** Create an account at [dataforseo.com](https://dataforseo.com), add some balance, and copy the
  “Base64” credential from **API Access**. In Atelier, open **Packs › SEO › Keys** and paste it at
  *DataForSEO API key*. It stays in your system's keychain and only ever goes to `api.dataforseo.com`.
  A [treg](https://treg.to) team token works instead, if you'd rather pay per call from a prepaid balance.
- **Google (optional).** Search Console and Analytics read your own Google data for free. Atelier signs in as your
  own Google Cloud app, which you set up once in about ten minutes; the app walks you through it on its
  *Search Console* page: create a project, turn on the three APIs, publish the app, create a *Desktop app* client,
  and paste its ID and secret under **Packs › SEO › Sign-ins**. Atelier only reads; it never changes anything at Google.
- **Your website.** The app asks before it reads any website, one site at a time. Allowing `example.com` lets the
  pack crawl that site and nothing else; you can take it back under **Packs › SEO**.

## What it asks for

Atelier shows all of this on the review before the pack is added, and on the pack's page afterwards, where each grant
can be taken back.

| Permission | Why |
|---|---|
| Reach `api.dataforseo.com` or `treg.to` | Keyword, SERP, domain, backlink, local and AI data, on your account. |
| Reach Google's Search Console, Analytics and IndexNow APIs | Your own Google data, once you sign in; IndexNow submissions you start. |
| Reach `tile.openstreetmap.org` | The map under local rank grids. |
| Your DataForSEO key or treg token | Kept in the system keychain; Atelier adds it only to requests to that one service. |
| Sign in to Google (one or more accounts) | Read-only scopes for Search Console and Analytics, with your own Google Cloud client. Tokens stay in Atelier; the pack never sees them. |
| Websites you name, one at a time | Crawling your site for the audit and reading your homepage for setup. Never with your cookies or sign-ins, and never addresses on your own network. |
| Render pages | The audit compares a page's HTML with what it shows after JavaScript runs, in a throwaway session with private addresses blocked. |
| A background job every 15 minutes | Scheduled rank, AI visibility and local checks, crawls that carry on, and Google refreshes, while Atelier runs. |
| Your model | Drafting prompts to track and filling in a project's context from your homepage. |
| Notifications, clipboard, files | Telling you when a check finishes, copying results, and saving exports and backups where you choose. |
| Services and skills for your companion | So your companion can do the research for you, with the same rules as the app. |

## What it costs

The pack is free. DataForSEO charges per call, and the app always shows the price before it spends, asks first above
the limit you set in **Settings**, and keeps what it bought: opening a result again costs nothing. Rough prices: a
keyword research run about $0.07 per seed, a domain overview about $0.012, a rank check $0.0012 per keyword and device
for the top 10, a 5×5 local grid $0.03 per keyword, an AI visibility check $0.0012 per answer when queued (about $0.004
asked live). **Settings** shows what you spent this month, by area. [docs/services.md](docs/services.md) lists the price of every call.

## Your data

Projects, keywords, rankings, crawls, reports and everything else live in the pack's own storage on your computer
(IndexedDB in the pack's Atelier partition). Nothing is sent anywhere except the calls you make to DataForSEO, Google,
IndexNow and the websites you allowed. **Settings › Back up and restore** saves everything as one file.

## With your companion

Your companion can use everything the app can, through the pack's services, and the skills tell it how to go about
the common jobs. Ask in your own words, or type the skill's name:

| Skill | For |
|---|---|
| `/seo-coach` | Where you stand and the one next step. |
| `/seo-project-setup` | Filling in a project's context and connecting Google. |
| `/keyword-research`, `/keyword-clustering` | Keywords worth targeting, and which page should target what. |
| `/competitor-analysis`, `/competitive-landscape` | One competitor in depth, or who wins a whole market. |
| `/link-prospecting` | Sites likely to link to you, and outreach drafts. |
| `/seo-audit` | A technical audit with what to fix first. |
| `/local-seo` | Maps rankings, profiles and reviews against nearby competitors. |
| `/ai-prompt-research`, `/ai-visibility-audit` | What people ask AI about your market, and how AI answers treat you. |
| `/seo-report` | A report saved in the project. |

The app's **Ask your companion** buttons start a conversation with the question filled in; nothing is sent until you
press send. [docs/services.md](docs/services.md) lists every service method and what it costs.

## Develop

You need [Node.js](https://nodejs.org) 22 or newer. `npm run validate` and `npm run package` also use an Atelier
checkout: the [atelier](https://github.com/3SENN/atelier) repository next to this one, or `ATELIER_DIR`.

```bash
npm install
npm run check      # validate + docs up to date + typecheck + tests
npm run validate   # the pack against Atelier's own validatePack and this repository's checks
npm run words      # English text without Dutch (CI runs it with --strict)
npm run docs       # rewrite docs/services.md from the pack's services and skills
npm run package -- --key <key.pem>   # dist/seo-<version>.atelierapp, signed (make a key once: -- --new-key <key.pem>)
```

**Layout.** `pack/` is the pack exactly as Atelier loads it; there is no build step.

```
pack/
  atelier-pack.json      the manifest: app, services, job, skills, permissions, keys, Google sign-in
  app/                   the app (Atelier's kit app: plain ES modules, no framework)
    main.js              the shell: sidebar, routes, project switcher
    core/                shared code: DataForSEO client, storage (IndexedDB), UI, tables, charts, words
    features/<area>/     one folder per area: page modules, logic, Dutch words (nl.json)
  svc/<area>.js          the services your companion calls, with <area>.methods.json describing each method
  svc/jobs.js            the background job, taking turns between the areas
  skills/<name>/SKILL.md the skills
  cards/                 the new-tab card
  licenses/              OpenSEO's licence
test/                    unit tests per area, and the pack as a whole (pack.test.ts)
docs/                    how it's built, parity with OpenSEO, the services reference
scripts/                 validate, words, docs, package
```

**Try a change in Atelier.** Remove SEO, then use **Packs › Add › Load a folder…** on `pack/`: Atelier runs it
straight from the folder and picks up your changes. [docs/architecture.md](docs/architecture.md) explains how the
pieces fit.

**Rules the pack lives by** (`npm run check` holds it to them):

- **Readable code under 1 MiB.** Atelier shows a pack's scripts, pages and SVGs in full on its review, and refuses a
  pack with more than 1 MiB of them, or with minified lines. JSON doesn't count, so each area keeps its Dutch words in
  `nl.json`, loaded once with `await wordsFor(import.meta.url)`.
- **Every visible text in English and Dutch.** English text is the key: `t('Rank tracking')`.
- **Money is spent only after a price is shown**, and never twice: a paid DataForSEO call is never sent again
  unless DataForSEO said it didn't charge (`app/core/dfs.js`).
- **Nothing widens silently.** A new permission shows on the review card, and people approve it again on update.

## Publish

This repository is where the pack is made; people get it from Atelier's community index,
[atelier-packs](https://github.com/3SENN/atelier-packs). A new version means:

1. Raise `version` in `pack/atelier-pack.json`, note the change in [CHANGELOG.md](CHANGELOG.md), and run
   `npm run check`.
2. `npm run package -- --key <key>`, with Atelier's packs key. The index pins that key for `seo`, and Atelier refuses
   an update signed by any other. This makes `dist/seo-<version>.atelierapp`.
3. Put the file in atelier-packs' `packs/` in place of the old version, and follow the steps in its README: unpack
   it, rebuild the index, check it and open a pull request.

## Licence

[Mozilla Public License 2.0](LICENSE), like Atelier. Parts are adapted from OpenSEO, which is MIT-licensed:
[pack/licenses/open-seo.txt](pack/licenses/open-seo.txt) has its notice. DataForSEO, Google, Search Console and
OpenStreetMap are their owners' trademarks; this pack isn't made or endorsed by them.
