# Frontend test coverage

Verified on 2026-12-16 with Node 26.15.0, PHP 8.5 and SQLite. See the [maintainability review](FEATURE_ANALYZE.md) and [frontend specification](SPEC.md).

## Test inventory

All 261 distinct cases passed. The 17 browser cases ran twice with 34 successful executions. ESLint, TypeScript and the Next.js production build also passed.

| Runner and suite | Cases | Behavior exercised |
| --- | ---: | --- |
| Node [workspace rules](tests/seller-workspace.test.mjs) | 3 | Allowed routes, unsupported paths, filename, size checks and multipart overhead |
| Vitest [authentication handlers](tests/integration/auth.test.ts) | 33 | Login, registration, logout, current account, origin checks, cookie flags, expiry, invalid responses and failures |
| Vitest [workspace proxy](tests/integration/workspace.test.ts) | 21 | Session and route restrictions, pagination, JSON edits, multipart forwarding, declared and streamed size limits, 204 and upstream failures |
| Vitest [client requests](tests/unit/client-api.test.ts) | 9 | Data envelopes, optional profiles, mutation encoding and error propagation |
| React Testing Library [session components](tests/components/session.test.tsx) | 20 | Accessible errors, pending submissions, retry, role changes, navigation and seller approval |
| Playwright [Chromium workflows](tests/e2e/authentication.spec.ts) | 9 | Registration through logout, refresh, guest redirects, admin permissions, seller eligibility, account switching and Back navigation |
| Vitest [upload state](tests/unit/upload-state.test.ts) | 10 | Completion outcomes, selection, retry delays and stale progress |
| React Testing Library [file uploader](tests/components/file-uploader.test.tsx) | 21 | Cancellation, stale requests, retries, conflict recovery, expiry, rejection, unmount and progress |
| Vitest [upload transport](tests/integration/upload-cancellation.test.ts) | 4 | Abort propagation, XHR cancellation, listener cleanup and Retry-After |
| Playwright [upload workflows](tests/e2e/upload.spec.ts) | 6 | Signed PUT cancellation and retry, processing retry without another PUT and multipart interruption after Laravel saves the file, image display, MP3 playback and byte-identical PNG, MP3 and ZIP downloads |
| Vitest [pagination](tests/integration/pagination.test.ts) | 20 | Shared admin and seller list validation, invalid metadata, empty pages and additional fields |
| Vitest [response handling](tests/unit/response-validation.test.ts) | 25 | Malformed JSON, unexpected 204, error sanitization, cancellation and network failures |
| Vitest [domain schemas](tests/unit/schemas.test.ts) | 33 | Roles, dates, counts, nullable fields, product variants, UUIDs and upload instructions |
| React Testing Library [API recovery](tests/components/api-error-recovery.test.tsx) | 6 | Retry after malformed responses on account, admin overview, users, seller requests, products and library screens |
| Playwright [admin recovery](tests/e2e/api-recovery.spec.ts) | 2 | Malformed directory response followed by real Laravel data, and injected 401 followed by sign-in redirect |
| React Testing Library [product editor](tests/components/product-editor.test.tsx) | 15 | Slugs, draft navigation, prices, edits, validation, publication checks, confirmation and attachment changes |
| React Testing Library [file library](tests/components/asset-library.test.tsx) | 7 | Page filters, pagination, refresh and deletion |
| React Testing Library [admin directories](tests/components/admin-directories.test.tsx) | 8 | Search, role restrictions, self-protection, moderation decisions and cache refresh |
| React Testing Library [upload rules](tests/components/upload-rules.test.tsx) | 9 | Dynamic formats, byte boundaries, product kinds, rejected uploads and library retry after malformed rules |

## Coverage scope

[Vitest configuration](vitest.config.mts) uses V8 and includes unexecuted TypeScript and TSX files under app, components, hooks and lib, excluding app/lib/*-types.ts. These measurements cover Vitest only. The Node and Playwright runs do not contribute to the percentages.

| Frontend metric | Covered | Total | Percent |
| --- | ---: | ---: | ---: |
| Lines | 842 | 1,099 | 76.61% |
| Statements | 931 | 1,277 | 72.9% |
| Branches | 722 | 1,072 | 67.35% |
| Functions | 273 | 397 | 68.76% |

| Enforced line coverage group | Minimum | Measured |
| --- | ---: | ---: |
| Four authentication route handlers | 90% | 100% |
| client-api and laravel helpers | 90% | 100% |
| Workspace proxy | 85% | 100% |
| Auth form, account controls, account details and sign-in redirect | 80% | 100% |
| Response and error utilities | 95% | 100% |
| Domain and common schemas | 90% | 100% |
| Upload state | 95% | 100% |
| File uploader and upload hook combined | 85% | 96.70% |

A covered line can contain multiple branches. Inspect branch counts in `coverage/index.html` before treating a workflow as fully exercised.

## Running locally

Use Node 24.15+ on the 24 release line or Node 26 and run `npm ci` from the frontend. For browser tests, install the sibling backend's Composer dependencies including development packages and enable PHP SQLite. Install the browser with `npx playwright install chromium --only-shell`.

| Command | Purpose |
| --- | --- |
| `npm test` | Existing Node tests followed by Vitest |
| `npm run test:watch` | Interactive Vitest reruns |
| `npm run test:coverage` | Vitest with thresholds, HTML and JSON summary |
| `npm run lint` and `npx tsc --noEmit --incremental false` | Static checks |
| `npm run build` then `npm run test:e2e` | Production build and Chromium |
| `npm run test:e2e -- --repeat-each=2` | Repeat every browser case against the current build |
| `npm run test:all` | Node, Vitest, production build and Chromium |

[Handler setup](tests/setup/api.ts) substitutes the Next.js cookie reader and intercepts outbound HTTP using MSW. Each React test gets its own SWR cache. Browser tests use real Next.js handlers and Laravel Passport. [Playwright](playwright.config.ts) starts loopback servers on ports 3210 and 8210. Leave both ports free. The [launcher](tests/setup/backend.mjs) creates a temporary SQLite file and ephemeral keys. The [seed script](tests/setup/seed.php) migrates the empty database and creates a personal access client and test accounts. It also creates a draft product for the active seller. Both upload workflows use temporary local storage. The launcher removes the directory on shutdown.

## Remaining coverage gaps

- Verify real provider expiry and CORS with a private development bucket. Browser tests use local signed links and simulate a 503 during completion.
- Cover reconciliation after malformed product creation and moderation responses. Schema line coverage includes declarations and cannot establish every field combination.
- Verify role and moderation mutations end to end.
- Add browser cases for server-side session revocation while a page is open. Chromium with SQLite does not cover other browser engines, PostgreSQL races or remote file storage.
