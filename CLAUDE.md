# ExcelHack Academy

Read `docs/PROGRESS.md` first, then the document for the area you touch.

- Copy and design rules in `docs/03_DESIGN.md` are strict and tested by `tests/unit/copy.test.ts`: no eyebrows, dashes as punctuation, middle dots, semicolons in UI text, pills, or lightning icons.
- Every text exists in Indonesian and English (`src/i18n/messages.ts`, `src/i18n/cms.ts`, `src/content`).
- Grading, points, and locks run on the server. Never send `solution`, `vary`, unopened hints, or quiz answers to the browser (`src/server/practice-view.ts`).
- Award points only through `reward()` in `src/server/progress.ts`.
- Colours come from tokens in `src/app/globals.css`, in both themes.
- Do not run `next build` into `.next` while the dev server runs. Set `NEXT_DIST_DIR=.next-test`.
- Live content is in the database and edited in the CMS. `src/content` is only the seed (`scripts/seed.ts` adds missing rows, never overwrites). Read content through `getCatalog()`.
- Every content or settings change must increment `Site.version` in the same transaction (`change()` in `src/server/cms-actions.ts`), or servers keep serving the old catalog.
- Every CMS page and action calls `requireAdmin()`. Slugs and ids never change after creation.
- Messages use `toast()`, questions use `ask()`, windows use `Modal` (`src/components/feedback.tsx`). Never use `alert`, `confirm`, or `<select>`. Choices use `Combo`, `Segmented`, or `Switch` (`src/components/controls.tsx`), states use `Badge`.
- The CMS has its own midnight and gold theme through `data-area="cms"`. "On" is always green (`--on`).
- Ninja parts live in `src/content/ninja.ts`. Gear levels are checked again on the server.
- Reorderable or filtered lists use `Flow` (`src/components/flow.tsx`). A sticky top bar carries `data-bar`, so toasts stay below it.
- Every empty field shows an example (`eg` in `src/i18n/cms.ts`, `auth.eg` in `messages.ts`).
- Unfinished learner input goes through `useDraft`, because changing the language reloads the page.
- Tour targets are `data-tour` attributes, texts are `tour.steps`, in the same order. E2E keeps tours closed through `storageState`.
- The footer belongs to the public `(web)` pages only.
- Full access is read only through `hasAccess()` (`src/lib/billing.ts`), never from `premiumAt` alone. Orders are settled through `settleOrder()` (`src/server/orders.ts`), licenses through `src/server/license.ts`.
- Payment secrets live in server environment variables, never in the CMS or the browser. No answer from Berlanggan never closes access.
- Sidebar seasons: catalogue in `src/content/seasons.ts`, colours under `[data-season]` in `globals.css`, art in `src/components/season.tsx`. The CMS never wears them.
