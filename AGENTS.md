# starcorn

GitHub stars organizer, live at [starcorn.dev](https://starcorn.dev). It fetches a user's public stars in the browser, sorts them into categories and exports them as Markdown, JSON or CSV. No sign-in and no backend.

Next.js 16 (App Router, static export), TypeScript, Tailwind CSS 4, shadcn/ui, dnd-kit and PostHog. Needs Node 24.

When a decision here changes, update this file.

## Commands

```bash
npm run dev           # Development server
npm run build         # Static export to out/
npm run lint          # ESLint
npm run format:check  # Prettier
```

There are no automated tests. Usernames to check by hand: `sindresorhus` (many stars), `tj` (fewer) and `nonexistent-user-12345` (404). Unauthenticated requests are limited, so use the "try a demo" link for UI work.

## Privacy

`src/app/how-it-works/page.tsx` makes public promises about this. Update it with any change here.

- GitHub is always called from the browser, never through a backend
- Tokens stay in memory. Never store or log them
- Only public repos are shown, even with a token
- Do not add external services. The browser currently contacts only GitHub (API and avatars), PostHog and Google Fonts
- Stars and manual moves are kept in `sessionStorage`, so they survive a refresh and are cleared when the tab closes

### Analytics

- Events live in `src/lib/analytics.ts` and never include usernames, repos or search text
- Session replay and autocapture stay off in `src/components/posthog-provider.tsx`, because they would capture the usernames and repos on screen
- PostHog runs in cookieless mode. "Enable cookieless tracking" must be on in the PostHog project settings, or events are discarded
- It only starts in production builds that have `NEXT_PUBLIC_POSTHOG_KEY` set

## GitHub API

- The `Accept: application/vnd.github.star+json` header adds `starred_at` and nests each repo under `repo`
- The limit is 60 requests an hour per IP address, or 5,000 with a token. Stars come 100 per request
- The first response's `Link` header gives the page count. Ask for a token only when the remaining limit cannot cover the remaining pages
- If a fetch fails partway, keep and show the partial results
- `toPublicRepos` in `src/lib/github.ts` keeps only the fields the app uses, because full responses overflowed `sessionStorage` on large accounts. A new `GitHubRepo` field must be added there and in `src/lib/demo-data.ts`

## Categories

Rules live in `src/lib/categories.ts`.

- Categories describe what a project does, not what it is built with. There is no "Web Frameworks" category, and topics like `react` or `nextjs` are ignored
- Matching is conservative. Uncategorized is better than a wrong category
- Topic beats keyword, keyword beats name pattern, then the category's `priority` breaks ties
- Keywords and name patterns match whole words plus common endings, so "orm" does not match "platform"
- Prefer specific terms (ex. `obsidian-plugin`) over generic ones (ex. `framework`, "data"). The `docker` topic is left out because many projects only use it for deployment
- Categories are sorted alphabetically with Uncategorized last. Empty ones stay visible as drop targets
- Users can move repos between categories, but custom categories and rule editing were left out on purpose
- Repo status uses `pushed_at`, because `updated_at` changes without code changes. Archived wins over inactive (no push in a year)

## UI

- Dark by default and designed for desktop first, but it must work on mobile
- Friendly but professional, not childish. Mascot images use the sticker style with a white border
- Repos are dropped on `DroppableCategoryTile`. `DroppableCategory` is the expanded list and not a drop target, despite its name
- The star counter in `src/components/github-stars.tsx` stays hidden behind `SHOW_STAR_COUNT` until the repo has 20+ stars

## Hosting

GitHub Pages, deployed by GitHub Actions on every push to `main`.

- `USE_CUSTOM_DOMAIN` in `src/config/site.ts` is `true`. If it is set to `false`, the site is served under `/starcorn`, and `CNAME`, `public/robots.txt`, `public/sitemap.xml` and `README.md` need updating by hand
- Keep both setups working: use `getAssetPath` from `src/lib/config.ts` for image paths and the Next.js `Link` component for internal links
- Use a plain `<img>` with an `eslint-disable-next-line @next/next/no-img-element` comment, since a static export has no image optimization

## Code style

- TypeScript strict mode, small focused components, existing shadcn patterns
- No comments that repeat the code
- Never use em dashes, in code or copy

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
