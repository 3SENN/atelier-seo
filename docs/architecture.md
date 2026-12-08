# How SEO is built

SEO is an Atelier pack with no build step: plain ES modules that Atelier loads as they are, so anyone can read on the
review card exactly what runs. This page is for people changing the pack. Atelier's own documentation covers the APIs
used here: [docs/packs.md](https://github.com/3SENN/atelier/blob/main/docs/packs.md) and
[docs/apps.md](https://github.com/3SENN/atelier/blob/main/docs/apps.md).

## The pieces

| Piece | Where it runs | What it is |
|---|---|---|
| **The app** (`app/`) | an Atelier tab, sandboxed in the pack's own partition | The pages people use: a shell (`main.js`) with the sidebar, the project picker and a hash router (`#/p/<project>/<page>/<rest>?<query>`), and one folder per area in `features/`. A page module loads the first time it opens. |
| **The services** (`svc/`) | Atelier's hidden tool host for the pack, the same partition | What the companion calls: one module per area (`seo-research`, `seo-rank-tracking`, …), each method described in its `*.methods.json` (a JSON Schema for the input, a description the model reads, a timeout). They import the same logic modules as the pages. |
| **The job** (`svc/jobs.js`) | the tool host, about every 15 minutes while Atelier runs | Scheduled rank, AI and local checks, crawls that carry on, Google refreshes. |
| **The skills** (`skills/`) | the companion | How to do the common SEO jobs with the services: OpenSEO's agent skills, with Atelier's tool names. |
| **The card** (`cards/summary.js`) | the new tab page | The last project's key numbers, read from storage; never a paid call. |

The app, the services and the job are one origin in one partition, so they share **one IndexedDB** (`app/core/db.js`):
a page can start a crawl, the job can carry it on with the app closed, and the companion can read the result.

## Core (`app/core/`)

Shared by every area, with no knowledge of SEO in the UI parts:

- `db.js`: one document store for every kind of record (`{ kind, id, projectId?, parentId?, at?, ...data }`), so an area
  adds kinds without a schema change; indexes for "this kind in this project", "under this parent" and "by time"; a
  cache of DataForSEO answers and a ledger of what each call cost. Works in pages and the tool host alike.
- `projects.js`: a project is a site and its market. Every record hangs off one, so removing a project removes all of
  its data; `PROJECT_KINDS` and `CHILD_KINDS` list the kinds.
- `dfs.js`: the DataForSEO client (below).
- `net.js`: reaching the person's own websites (below).
- `markets.js`: countries, languages, and cities and regions for local keyword data.
- `ui.js`, `table.js`, `chart.js`: elements (`h()`), dialogs and the cost check before spending, the data table
  (sort, filter, select, CSV and JSON export, 100 rows at a time), and SVG charts with text summaries.
- `i18n.js`: words keyed by their English text (`t('Rank tracking')`), numbers, money and dates the person's way.
  The words every area shares are in `core/nl.json`, which `i18n.js` loads before any module that imports it runs.
- `jobs.js`: how areas combine their "run again" answers for the job.

## Features (`app/features/<area>/`)

Each area keeps its pages, its logic and its Dutch words together:

- `page.js` and other page modules export `default async function render(root, ctx)` and may return a cleanup.
  `ctx` is `{ project, route, go(path), refresh() }`. `features/index.js` lists the pages and the sidebar groups.
- `logic.js` (and siblings) hold the rules: requests, parsing, scoring, what is due. No DOM, so services, the job and
  the tests use them too. Most are ported from OpenSEO's TypeScript, with its thresholds and wording.
- `nl.json` holds the area's Dutch. Every module of the area that shows text loads it with
  `await wordsFor(import.meta.url)` (once per folder), because another area, a service or the job may import that
  module without the area's page. A text is translated in its own area's `nl.json` or in core's, and one English
  text has one Dutch translation everywhere: all words share one list. `npm run words -- --strict` checks all three.
  JSON doesn't count toward Atelier's 1 MiB of readable code, so words live there rather than in code.

| Area | Folder | Service |
|---|---|---|
| Projects, setup, context | `projects/`, `context/`, `dashboard/`, `settings/` | `seo-projects` |
| Keyword research, saved keywords, SERPs, domains, backlinks | `keywords/`, `domain/`, `backlinks/` | `seo-research` |
| Rank tracking | `rank/` | `seo-rank-tracking` |
| Site audit and Lighthouse | `audit/` | `seo-audit` |
| AI visibility | `ai/` | `seo-ai-visibility` |
| Local SEO | `local/` | `seo-local` |
| Search Console, Analytics, IndexNow | `google/` | `seo-google` |
| Reports | `reports/` | `seo-reports` |

## Money: the DataForSEO client

The person's key never reaches the pack's code. It's an Atelier secret (`DATAFORSEO_KEY`, or `TREG_TOKEN` for treg),
and Atelier adds it only to requests to that one host. In the app's pages a call goes straight to the API (DataForSEO
answers CORS); in the tool host it goes through `atelier.fetch`.

- **Price first.** Every paid action shows its price before it runs, and asks above the limit set in Settings.
  Services take a `maxCostUsd` the person approved and refuse a larger estimate.
- **Never paid twice.** A call is sent again only when that can't be billed twice: free reads (GET) after a passing
  failure, and calls DataForSEO refused (429) or answered with a failure it says cost nothing. A call that ran out of
  time may already be billed, so it never is. Checks that buy answers claim them atomically in IndexedDB first, so the
  app and the job never buy the same answer.
- **Kept.** Answers are cached, so opening a result again costs nothing, and the ledger records every cost for the
  spending overview.

## Reaching websites

Atelier doesn't let a pack connect to arbitrary sites. The pack declares `optionalPermissions.anyHost`, and asks for
each site by name (`atelier.permissions.request({ network: ['example.com'] })`); the person says yes or no, and can
take it back on the pack's page. Requests go through Atelier without the person's cookies or sign-ins, never to this
computer or the local network, and a name that points at a private address is refused when it connects.
`atelier.render` opens a page in a throwaway, sign-in-free session to read it as a browser shows it, which the audit
uses to compare a page's HTML with what JavaScript makes of it.

## The background job

`svc/jobs.js` runs each area's `run…Jobs` in turn, starting with a different area each time so a busy one never takes
the whole run. Each area decides what is due, does a bounded slice of work, keeps its progress in IndexedDB and
answers how soon it wants to run again: `true` for within seconds, or a number of seconds (an AI answer due in 4
minutes, a rank result in an hour). Atelier runs the job then, never later than its 15 minutes. A crawl of 10,000
pages, a check of 5,000 keywords or a 7×7 grid across 50 keywords all finish this way, a slice at a time, with the
app open or closed.

## Google

Search Console, Analytics and IndexNow use the person's own Google account, with their own Google Cloud client
(`auth[].client: "person"`): a client shared by everyone would need Google's app verification for these scopes, and
a person's own client reads only their own data. The pack declares the sign-in and the hosts the token goes to; Atelier keeps the tokens in the system
keychain, adds them to requests to those hosts, refreshes them, and never hands them to the pack's code.

## Tests

`test/<area>.test.ts` tests each area's logic in Node, without a browser: the rules ported from OpenSEO, parsing of
DataForSEO's answers, prices, schedules, the crawler's HTML reading (with linkedom). `test/pack.test.ts` checks the
pack as a whole. Atelier runs the area tests too, as `tests/featuredSeo<Area>.test.ts`, and checks the pack in the
real app in its smoke test: adding it from Featured after its review, every page rendering without errors, the
services, the job, and the website permission flow.
