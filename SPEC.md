# ASoneThoke frontend specification

The Next.js App Router application provides account, seller and administration screens. It uses Next.js 16, React 19, TypeScript, Tailwind CSS 4 and SWR. Laravel owns account permissions, marketplace state and file access. See the [backend specification](../backend/SPEC.md) for the API rules.

## Current screens

| Route | Responsibility |
| --- | --- |
| `/` | Redirect to `/account`. |
| `/register`, `/login` | Create an account and sign in. Registration alone does not issue a session. |
| `/account` | Display the signed-in account and available workspace links. |
| `/seller`, `/seller/profile` | Show store overview, application and review status. |
| `/seller/products`, `/seller/products/new`, `/seller/products/[productId]` | List, create and edit products, manage attachments, publish and archive. |
| `/seller/assets` | Manage the user's private standalone files. This is separate from purchased content. |
| `/admin`, `/admin/users`, `/admin/seller-requests` | Show the overview, manage users and review seller applications. |

The `(signed-in)` directory groups routes without adding a URL segment. Preserve the seller and admin layouts when adding screens. The admin layout checks Laravel's overview endpoint before rendering. A missing or expired session leads to login, denied access returns to the account page, and service failure shows an unavailable state.

## Session and request contract

1. Browser components call same-origin handlers under [app/api](app/api). Server code uses [laravel.ts](app/lib/laravel.ts) to call the configured Laravel API. Keep the Passport token out of client props, browser storage, logs and client-readable responses.
2. POST `/api/auth/login` validates the upstream token and lifetime, sets the HttpOnly `asone_session` cookie and returns 204. The cookie uses SameSite Lax and Secure on HTTPS. Logout clears it when the session is absent, revoked or already invalid.
3. Check the request origin against `FRONTEND_ORIGIN` on mutations. Use `mutationBody` for JSON objects and `checkOrigin` for other bodies. Preserve private response cache controls and handle empty 204 responses without parsing JSON.
4. Seller workspace calls use `/api/workspace/{path}`. The [allowlist](app/lib/seller-workspace-rules.ts) matches both method and path. Add narrowly scoped entries and tests when extending it. The handler currently forwards only validated positive `page` values for GET queries. Admin, authentication and seller profile routes have dedicated handlers.

## Runtime response contracts

Use [Zod schemas](app/lib/api/schemas) at the point where the frontend consumes JSON. Derive domain types with `z.infer`. The [response reader](app/lib/api/response.ts) accepts a schema and returns its parsed output. Unknown object properties are tolerated and stripped. A new required field needs a matching Laravel resource and fixture.

| Browser request | Expected success |
| --- | --- |
| POST `/api/auth/login` | Server validates the Passport token and positive integer lifetime. Browser receives 204 and an HttpOnly cookie. |
| POST `/api/auth/logout` | 204 with cookie removal, including an already expired session |
| POST `/api/auth/register`, GET `/api/auth/me`, PATCH `/api/users/{id}/role` | `resource(user)` with numeric ID, name, email and role |
| GET `/api/seller/profile`, POST `/api/seller/register`, PATCH admin seller status | `resource(sellerProfile)`. Only the profile lookup treats 404 as absence. |
| GET `/api/admin/overview` | `resource(overview)` with admin user and nonnegative integer counts |
| GET admin users and seller profiles | `pageOf(adminUser)` or `pageOf(adminSeller)`. Each seller includes the applicant. |
| PATCH admin user status | Empty 204 |
| Workspace categories | `resource(category.array())` |
| Workspace product list and detail | `pageOf(product)` and `resource(productDetail)`. Detail requires the attachment array. |
| Create, edit, publish or archive a product | `resource(product)` with an embedded category. Description and moderation timestamp can be null. |
| Product attachment POST, PATCH and DELETE | POST and PATCH return `resource(productContent)`. DELETE returns 204. |
| Workspace file list, metadata, completion and deletion | `pageOf(ownedAsset)` for the list. Other operations return `resource(ownedAsset)` including the 202 deletion record. |
| Standalone upload initiation | `uploadTicket` with a pending UUID record and signed HTTP(S) URL, string headers and expiry. Direct PUT has no JSON requirement. |
| File access | Numeric product POST returns `signedLink` directly. Standalone UUID GET returns `resource(signedLink)`. |

Use `requestData(path, schema)` for wrapped records and `adminList(item)` or `workspaceList(item)` as SWR fetchers. Pagination requires an array and metadata with positive current and last page numbers, a nonnegative total and nullable range endpoints. Laravel may also return navigation links. Consumers use the metadata.

[API errors](app/lib/api/errors.ts) retain status, validated field messages and optional Retry-After. Network failures use status 0 locally. Invalid success payloads produce a recoverable 502. Preserve aborts as cancellations. Never render schema diagnostics or raw upstream error bodies. A malformed mutation response can follow a successful write. Reconcile server state before repeating a non-idempotent action.

## UI and state conventions

- Keep route composition in [app](app), feature components in [app/ui](app/ui), reusable controls in [components/ui](components/ui), and API helpers and domain types in [app/lib](app/lib). Follow existing CSS variables and responsive navigation.
- Keep `SignedInCache` in the root layout. Use stable SWR keys such as `accountKey` and refresh affected detail and list data after successful changes. Verify logout and account switching clear private data from view.
- Use `requestData` for wrapped records. Use workspace helpers for paginated results, mutations and file transfers. Treat a missing seller profile as an expected empty state. Keep loading, missing data and request failure distinguishable.
- Handle 401 with the sign-in flow on protected screens. Explain 403 restrictions, surface 422 field errors, refresh stale state on 409 and offer recovery for rate limits or temporary service failures. Avoid duplicate submissions. Preserve editable input after recoverable errors.
- Use labeled controls, keyboard-accessible dialogs, visible focus and announced loading or error states. Check narrow screens, long filenames and empty lists.

### Feature components and hooks

Keep the client entry points in [seller-product-editor](app/ui/seller-product-editor.tsx), [seller-assets](app/ui/seller-assets.tsx), [admin-users](app/ui/admin-users.tsx) and [admin-sellers](app/ui/admin-sellers.tsx). Their imported components inherit the client boundary.

- [Product editor](app/ui/products/product-editor.tsx) composes the form, content controls, publication checklist and confirmation dialog. [useProductEditor](app/ui/products/use-product-editor.ts) polls every five seconds while an attachment is pending. Use the shared product refresh function after draft creation, edits, publication, archival and content changes so lists and details stay consistent.
- [useAssetLibrary](app/ui/assets/use-asset-library.ts) filters the current server page by filename and status, handles deletion and polls every five seconds while a file is pending, validating or deleting. Keep the standalone uploader and viewer shared.
- [useAdminDirectory](app/ui/admin/use-admin-directory.ts) applies trimmed filters, resets pagination on search and refreshes the current directory and overview after changes. Keep user permissions and seller decisions in the respective screen and dialog components. Use [DirectoryResults](app/ui/admin/directory-results.tsx) for loading, error and pagination controls.

## Seller workflows

**Eligibility.** The seller shell loads account and profile separately. Keep profile values `pending`, `active`, `suspend` and `reject` distinct from account status. Gate product management on an active seller profile. An active account can use standalone storage without seller approval. Laravel checks authorization again for every operation.

**Products.** Use numeric product and attachment IDs. Explain publication requirements before submitting. The category must be enabled, the price zero MMK and all attachments ready, including at least one non-preview item. Respect server-side moderation and refresh status after publish or archive.

| Operation | Standalone file | Product attachment |
| --- | --- | --- |
| Upload | POST `assets/initiate`, PUT the raw file to the signed URL with returned headers, then POST `assets/{uuid}/complete` | Send `FormData` via POST `seller/products/{product}/assets` through the workspace handler |
| Open | GET `assets/{uuid}/access` | POST `assets/{id}/access` |
| Recovery | Retry completion after a temporary failure. Request a new upload link after expiry. | Refresh the content list after an interrupted request before uploading again. |

Paths in the table use the workspace prefix except for the signed PUT. Never add a Passport token to signed transfers. Obtain access URLs on demand and discard them after use. Load `GET /api/workspace/upload-rules` through [useUploadRules](app/ui/use-upload-rules.ts). Use the correct MIME map for each form. Build file picker extensions, limit labels and validation from the same rules. Show retry on an invalid initial response. Reserve 64 KiB for multipart fields within the 260 MiB workspace request limit. The standalone signed PUT bypasses this limit.

Send product MP4 as `video` and JPEG, PNG, WebP, MP3, ZIP and PDF as `file`. Use the response MIME to select an icon and viewer. Load inline media from `url` and use the signed `download_url` for product downloads. ZIP and PDF are download-only. Upload progress reaching 100% means the transfer finished. Wait for server confirmation before displaying ready content.

### Cancellation and recovery

[The upload hook](app/ui/use-file-upload.ts) owns the active attempt. [The reducer](app/lib/upload-state.ts) keeps the selected file and retry information in memory. Never persist signed URLs. Ignore late results from replaced attempts.

| Phase | Controls and recovery |
| --- | --- |
| Idle | Validate the selected file or drop before initiation. A new selection clears prior transfer information. |
| Preparing | Cancel aborts the initiation request in the browser. A reservation already created by Laravel may remain until scheduled cleanup. |
| Uploading | Cancel aborts XHR. A retry restarts the PUT with a valid ticket or requests a replacement if expired. |
| Cancelled | Keep the file selected and allow retry or replacement. |
| Completing | Disable cancellation. Retain the asset ID for processing retries, even after the PUT link expires. |
| Failed | Preserve a retryable step. A rejected file requires correction. Honor Retry-After and redirect expired sessions to login. |
| Ready | Confirm the returned ID and ready status, clear the selection and refresh the file list. |

On a completion conflict, read asset metadata. Ready means success, pending or validating permits another completion attempt, rejected requires a corrected file and expired or removed assets need a fresh ticket. Leaving a page stops cancellable work and discards late UI updates. Check the server list on return. A full reload loses the in-memory selection.

Product attachments remain a single multipart POST. An interrupted response can follow a successful server write. Refresh the content list and advise checking it before resubmission.

## Development and verification

1. Run `npm ci`. For local overrides, copy [the environment example](.env.example) to `.env.local`. Set `LARAVEL_API_URL` to the backend base including `/api` and `FRONTEND_ORIGIN` to the exact browser origin, including the port. Start Laravel and run `npm run dev`.
2. Read [AGENTS.md](AGENTS.md) and the installed Next.js guide for the affected API. Update route handlers, types, helpers, components and tests together when a contract changes.
3. Run `npm test`, `npm run test:coverage`, `npm run lint` and `npx tsc --noEmit`. Keep helper and route tests in Vitest, component interactions in React Testing Library and browser journeys in Playwright. Retain existing Node tests.
4. Run `npm run build` and `npm run test:e2e` for browser changes. Playwright starts Next.js and the sibling Laravel backend with disposable SQLite data and test keys. See [test setup, coverage and remaining gaps](TESTCOVERAGE.md) for prerequisites. Add browser cases for changes to protected routes and verify both permitted and denied access.

## Future screens

Public browsing, buyer checkout, order history, seller order review and the purchased library have backend endpoints but no corresponding pages here. When adding checkout, send only `product_id` and a UUID `checkout_key`. Retain the key across retries of the same purchase and handle both 201 and 200 as success. A new order starts as `pending`. Show the buyer that the seller must review it. Confirm access from the buyer library, since a historical `paid` order can have revoked access.

For seller review, use the Laravel `seller/orders` collection and detail routes with the seller session. Add the corresponding workspace allowlist entries and validated responses when building the screen. POST `seller/orders/{order}/approve` or `seller/orders/{order}/reject` only for pending orders. Show `paid` as approved and `cancelled` as rejected for this flow. Refresh a stale order after a 409. Keep routine order decisions out of admin screens.

Paid purchases and reuse of standalone uploads as product attachments require backend changes first.
