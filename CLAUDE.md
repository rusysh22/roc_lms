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
- Reorderable or filtered lists use `Flow` (`src/components/flow.tsx`). Anything fixed or sticky at the bottom carries `data-dock`, so toasts never cover it.
- Every empty field shows an example (`eg` in `src/i18n/cms.ts`, `auth.eg` in `messages.ts`).
- Unfinished learner input goes through `useDraft`, because changing the language reloads the page.
- Tour targets are `data-tour` attributes, texts are `tour.steps`, in the same order. E2E keeps tours closed through `storageState`.
- The footer belongs to the public `(web)` pages only.
- Full access is read only through `hasAccess()` (`src/lib/billing.ts`), never from `premiumAt` alone. Orders are settled through `settleOrder()` (`src/server/orders.ts`), licenses through `src/server/license.ts`.
- Orders are created only through `openOrder()`. Every change to one writes an `OrderEvent`. Words on an invoice come from `invoiceOf()` (`src/server/invoice.ts`), and emails go out through `mailInvoice()`, which never throws.
- Accounts made by the owner go through `createLearner()` (`src/server/new-learner.ts`) and are always learners.
- Studio tables share `SortHead` and `TablePager` (`src/components/cms/table.tsx`) and keep their filters in the address.
- `scripts/demo.ts` (`npm run db:demo`) is for the local database, or a preview site named with `--site`. Never run it on the test database.
- Payment secrets live in server environment variables, never in the CMS or the browser. No answer from Berlanggan never closes access.
- Sidebar seasons: catalogue in `src/content/seasons.ts`, colours under `[data-season]` in `globals.css`, art in `src/components/season.tsx`. The CMS never wears them.
- Lists never grow without end: `Paged` or `ScrollBox` (`src/components/pager.tsx`). Icon actions use `Act`.
- Seasonal piles settle on `data-ledge` elements, one pile per visible frame.
- Practice boards live in `src/lib/lab.ts` and are checked in the browser, so they never give points.
- Shortcut keys live in `src/content/shortcut-keys.ts`, server only. Free limits are in `src/server/access.ts`. Locked rows are sent without keys.
- Every way of saving a course or exercise goes through `src/server/store.ts`.
- Export and import: columns in `src/lib/workbook.ts`, guide and AI prompts in `src/content/data-guide.ts`, xlsx in `src/server/workbook.ts`, writing in `src/server/transfer.ts`. A new content field needs a column there, or the round trip test fails. Column names never change.
- Answers about learners are described in `src/content/about.ts`. Phone numbers are kept only with consent.
- `Site.languages` may hold one language. Never link to a fixed `/en` or `/id`.
- Certificates are issued only by `issueCertificates()` (`src/server/progress.ts`). One shape list in `src/lib/certificate.ts` draws the page and the PDF. Program ids never change.
- Webinars and loose videos are `Talk` rows. Rooms, video codes, and group links reach the browser only through `talkView()` and `channelView()` (`src/server/talks.ts`).
- `Site.data` is edited on several pages. Each one saves only its part through `mergeSite()` in `src/server/cms-actions.ts`.
