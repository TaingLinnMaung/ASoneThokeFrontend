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

## UI and state conventions

- Keep route composition in [app](app), feature components in [app/ui](app/ui), reusable controls in [components/ui](components/ui), and API helpers and domain types in [app/lib](app/lib). Follow existing CSS variables and responsive navigation.
- Keep `SignedInCache` in the root layout. Use stable SWR keys such as `accountKey` and refresh affected detail and list data after successful changes. Verify logout and account switching clear private data from view.
- Use `requestData` for wrapped records. Use workspace helpers for paginated results, mutations and file transfers. Treat a missing seller profile as an expected empty state. Keep loading, missing data and request failure distinguishable.
- Handle 401 with the sign-in flow on protected screens. Explain 403 restrictions, surface 422 field errors, refresh stale state on 409 and offer recovery for rate limits or temporary service failures. Avoid duplicate submissions. Preserve editable input after recoverable errors.
- Use labeled controls, keyboard-accessible dialogs, visible focus and announced loading or error states. Check narrow screens, long filenames and empty lists.

## Seller workflows

**Eligibility.** The seller shell loads account and profile separately. Keep profile values `pending`, `active`, `suspend` and `reject` distinct from account status. Gate product management on an active seller profile. An active account can use standalone storage without seller approval. Laravel checks authorization again for every operation.

**Products.** Use numeric product and attachment IDs. Explain publication requirements before submitting. The category must be enabled, the price zero MMK and all attachments ready, including at least one non-preview item. Respect server-side moderation and refresh status after publish or archive.

| Operation | Standalone file | Product attachment |
| --- | --- | --- |
| Upload | POST `assets/initiate`, PUT the raw file to the signed URL with returned headers, then POST `assets/{uuid}/complete` | Send `FormData` via POST `seller/products/{product}/assets` through the workspace handler |
| Open | GET `assets/{uuid}/access` | POST `assets/{id}/access` |
| Recovery | Retry completion after a temporary failure. Request a new upload link after expiry. | Refresh the content list after an interrupted request before uploading again. |

Paths in the table use the workspace prefix except for the signed PUT. Never add a Passport token to signed transfers. Obtain access URLs on demand and discard them after use. Keep standalone format checks in sync with Laravel's `config/assets.php`. Upload progress reaching 100% means the transfer finished. Wait for server confirmation before displaying ready content.

## Development and verification

1. Run `npm ci`. For local overrides, copy [the environment example](.env.example) to `.env.local`. Set `LARAVEL_API_URL` to the backend base including `/api` and `FRONTEND_ORIGIN` to the exact browser origin, including the port. Start Laravel and run `npm run dev`.
2. Read [AGENTS.md](AGENTS.md) and the installed Next.js guide for the affected API. Update route handlers, types, helpers, components and tests together when a contract changes.
3. Run `node --test tests/*.test.mjs` on Node with TypeScript support, `npm run lint`, `npx tsc --noEmit` and `npm run build`. The current Node tests cover the workspace allowlist and file declarations.
4. Exercise changed flows against Laravel. For authentication, verify logout and a second login as another user. For seller changes, check missing, pending and active profiles, rejected files, cancellation and successful publication. For administration, verify denied access as well as permitted actions.

## Future screens

Public browsing, buyer checkout, order history and the purchased library have backend endpoints but no corresponding pages here. When adding checkout, send only `product_id` and a UUID `checkout_key`. Retain the key across retries of the same purchase and handle both 201 and 200 as success. Confirm access from the buyer library. Paid purchases and reuse of standalone uploads as product attachments require backend changes first.
