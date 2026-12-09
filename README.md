# Holepunch Report

A daily, plain-language account of what changed across the public repositories of [github.com/holepunchto](https://github.com/holepunchto), written for developers who build apps on Pear, Bare and the Hypercore stack.

This is a community project. It is not affiliated with Holepunch.

## Why this exists

Holepunch builds in the open, and it builds fast. The organisation has around 400 public repositories, and on a normal day dozens of them get commits. The stack is also made of small modules: a single app built on Pear or Bare can pull in tens of them, from `hypercore` and `autobee` to `bare-crypto`, `bare-module-traverse` and the build tools.

That design is good for the code and hard on anyone trying to keep up:

- **Changes that matter to you are spread thin.** A behaviour change in a low-level module can break your app even though you never import that module yourself. You won't find it unless you watch every repository.
- **Commit history isn't written for you.** Commit titles are short, many don't give a reason, and version-bump commits say nothing about what's in the release. To find out what changed you have to read the diff.
- **Breaking changes aren't always marked.** A commit that switches a default or throws on input that used to be accepted can look like a small fix.
- **There's no changelog for the ecosystem as a whole.** Release notes, where they exist, cover one package at a time. Nothing answers the question "what moved in the stack this week, and do I need to do anything?"

Holepunch Report answers that question. Each day it reads every new commit on every active repository and says, for each change:

- **what** changed,
- **why** it changed, and where that reason comes from (the commit message, or inferred from the code and tests),
- **what it means for your app**, so you know whether to act.

Every change gets a category (breaking, behaviour change, security, feature, fix, internal) and an impact rating. On top of that sits a daily digest with one headline and the few changes worth reading, and a weekly view ranked by impact on application developers.

### Who it's for

- **App developers on Pear and Bare** who want to know before upgrading whether a dependency changed under them.
- **Module authors in the ecosystem** who need to follow upstream changes to the primitives they build on.
- **Anyone evaluating the stack** who wants to see how active it is, where the work is going, and how fast it moves.
- **Holepunch contributors** who want a readable view of what their colleagues shipped in other parts of the organisation.

### Principles

- **The source is the authority.** Summaries are written by an AI model and can be wrong. Every change links to its pull request or commit, and reasons are labelled with where they came from instead of being presented as fact.
- **The diff, not the title.** Summaries come from the actual code changes, and the model is told to flag anything that could change behaviour for existing callers, even when the commit title doesn't say so.
- **Open data.** Every summary, digest and run is committed to this repository as JSON. Everything is also published as Atom and JSON Feed, including a feed per repository and a high-impact-only feed, so you can read it in a feed reader, a bot or your own tools.
- **Transparent cost.** The token usage and list price of every run are logged and published on the site.
- **No tracking.** No analytics, cookies, accounts, or third-party scripts, fonts or images. A strict content security policy blocks requests to other hosts. The site shows repositories and changes, not contributor names.

## How it's built

The project has two parts: a collection pipeline that writes JSON into `data/`, and a static site generated from that JSON.

**Pipeline** (`scripts/pipeline.mjs`, `npm run collect`). A single Node script with no dependencies. It lists recently pushed repositories through GitHub's anonymous API, fetches their new commits on the default branch with anonymous git, and sends the diffs (minus lockfiles, build output and vendored code) to Claude in headless mode for a structured summary. Commits whose title is a version number are recorded as releases. A second pass writes the daily digest. The pipeline remembers the last processed commit of each repository in `data/state.json`, and anything that fails is retried on the next run. It needs no GitHub token and no API key.

**Data** (`data/`). One file per summarised change (`changes/<repo>/<sha>.json`), releases per repository, daily digests, per-run usage logs and repository metadata. The data is plain JSON and the git history doubles as an archive.

**Site** (`site/`, `lib/`, `npm run build`). Built with [Eleventy](https://www.11ty.dev/) into static HTML, with Netlify config in `netlify.toml`. Pages: this week, each day, each repository, an archive, search, feeds and token usage. Search runs in the browser over a static index. The design is deliberately quiet: system fonts, one small stylesheet, no JavaScript except for search, and coloured chips that make breaking and behaviour changes easy to spot when you scan a list. It works at phone width and makes no requests to other hosts.

```sh
npm ci
npm run collect   # fetch and summarise new commits (needs a logged-in `claude` CLI)
npm run build     # build the site into _site/
npm start         # serve it locally with live reload
```
