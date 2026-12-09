# Holepunch Report

**[hpr.zsapping.net](https://hpr.zsapping.net)**

A daily, plain-language account of what changed across the public repositories of [github.com/holepunchto](https://github.com/holepunchto), written for developers who build apps on Pear, Bare and the Hypercore stack.

This is a community project. It is not affiliated with Holepunch, just fond of it.

## Why this exists

Holepunch ships a lot, and it ships it in the open. There are around 400 public repositories, and on a normal day dozens of them get new commits. The stack is built from small, focused modules, which is a big part of why it's pleasant to work with: one app on Pear or Bare can rely on dozens of them, from `hypercore` and `autobee` to `bare-crypto`, `bare-module-traverse` and the build tools.

The catch is on our side of the screen. Watching 400 repositories is a full-time job, and most of us already have one. Commits are written by the people building the modules, for the people building the modules, which is exactly who they should be written for. If you're one step further out, building an app on top, the question you care about is a different one: *did anything I depend on move this week, and do I need to do something about it?*

Answering that by hand means opening diffs in repositories you've never imported directly, and working out which change in a dependency of a dependency explains why your build started complaining on Tuesday. Holepunch Report does that reading for you, so you can spend the time on your app instead.

Each day it reads the new commits on every active repository and writes up each change in three parts:

- **What** changed.
- **Why** it changed, with a note on where that came from: the commit message, or an educated guess from the code and tests.
- **What it means for your app**, so you know whether you can carry on or should go and look.

Each change also gets a category (breaking, behaviour change, security, feature, fix, internal) and an impact rating. On top of that there's a daily digest with a headline and the few changes worth your coffee, and a weekly view ranked by how much each change matters to app developers.

### Feeds, for people and for agents

Everything on the site is also published as RSS (Atom) and JSON Feed, under `https://hpr.zsapping.net`:

| Feed | Atom | JSON Feed |
| --- | --- | --- |
| Daily digest | [`/feed/daily.xml`](https://hpr.zsapping.net/feed/daily.xml) | [`/feed/daily.json`](https://hpr.zsapping.net/feed/daily.json) |
| Weekly digest | [`/feed/weekly.xml`](https://hpr.zsapping.net/feed/weekly.xml) | [`/feed/weekly.json`](https://hpr.zsapping.net/feed/weekly.json) |
| High-impact changes only | [`/feed/highlights.xml`](https://hpr.zsapping.net/feed/highlights.xml) | [`/feed/highlights.json`](https://hpr.zsapping.net/feed/highlights.json) |
| All changes | [`/feed/all.xml`](https://hpr.zsapping.net/feed/all.xml) | [`/feed/all.json`](https://hpr.zsapping.net/feed/all.json) |
| One repository | `/feed/repo/<name>.xml` | `/feed/repo/<name>.json` |

They work fine in your feed reader of choice. They're also built to be read by machines: items have stable IDs, titles that make sense on their own, and the full what / why / what-it-means-for-your-app breakdown. The feeds are static files that need no key and allow requests from any origin.

That means an agent can subscribe to them. Picture an automation that knows which Holepunch modules your project uses (it's all in `package.json`), follows the feeds for those repositories, and when something relevant lands, does the legwork for you:

- opens a pull request that adapts your code to a breaking or behaviour change,
- suggests an improvement when a new feature would simplify something you built by hand,
- or files an issue saying "heads up, this changed, here's where it touches us".

The report reads the upstream changes and the agent works out what they mean for your code. You review the pull request.

### Who it's for

- **App developers on Pear and Bare** who'd like to know what changed before they upgrade, not after.
- **Module authors in the ecosystem** following the primitives they build on.
- **Agents and automations** that keep projects on the stack up to date.
- **The curious**, who want to see how much is going on and where the work is heading.
- **Holepunch folks themselves**, if they'd enjoy a quick look at what colleagues shipped in other corners of the org.

### Principles

- **GitHub has the final word.** The summaries are written by an AI model, which is clever but not infallible. Every change links to its pull request or commit, and the "why" always says where it came from, so you can check.
- **Read the code, not just the title.** Summaries are based on the actual diff, and the model is asked to point out anything that could change behaviour for existing code.
- **Open data.** Every summary, digest and run is committed to this repository as plain JSON, and published as the feeds above.
- **Open books.** The token usage and list price of every run are published on the site.
- **No tracking.** No analytics, cookies, accounts, or third-party scripts, fonts or images. The site lists repositories and changes, not people.

## How it's built

The project has two parts: a pipeline that writes JSON into `data/`, and a static site built from that JSON.

**Pipeline** (`scripts/pipeline.mjs`, `npm run collect`). One Node script with no dependencies. It asks GitHub's anonymous API which repositories were pushed recently, fetches their new commits with anonymous git, and gives the diffs (minus lockfiles, build output and vendored code) to Claude in headless mode for a structured summary. Commits titled with a version number are recorded as releases. A second pass writes the daily digest. The pipeline remembers where it left off in each repository, and anything that fails is retried on the next run. It needs no GitHub token and no API key.

**Data** (`data/`). One JSON file per summarised change (`changes/<repo>/<sha>.json`), plus releases, daily digests, usage logs for each run and repository metadata. The git history doubles as the archive.

**Site** (`site/`, `lib/`, `npm run build`). Static HTML built with [Eleventy](https://www.11ty.dev/), with Netlify config in `netlify.toml`. It has pages for this week, each day, each repository, the archive, search, feeds and token usage. The design is deliberately quiet: system fonts, one small stylesheet, no JavaScript except for search (which runs in your browser), and coloured labels so breaking and behaviour changes stand out when you skim. It works at phone width and makes no requests to other hosts.

```sh
npm ci
npm run collect   # fetch and summarise new commits (needs a logged-in `claude` CLI)
npm run build     # build the site into _site/
npm start         # serve it locally with live reload
```
