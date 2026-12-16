# Frontend maintainability review

Updated 2026-12-16 after adding product media and archive support. See the [coverage report](TESTCOVERAGE.md) and [frontend specification](SPEC.md).

**Next priority — test session revocation and moderation in Chromium.**

## Resolved — standalone upload cancellation

[FileUploader](app/ui/file-uploader.tsx) delegates requests to [useFileUpload](app/ui/use-file-upload.ts) and transitions to the [upload reducer](app/lib/upload-state.ts). Users can abort preparation or transfer. Once the server is processing the file, cancellation is disabled. A temporary completion failure retains only the asset ID for retry. Success requires a matching ready asset.

Two regression tests reproduced the original issues before implementation. Chromium then verified ticket reuse, a completion retry with one PUT and a saved attachment visible after multipart interruption. Aborting an initiation can still leave a pending reservation until Laravel cleanup.

## Resolved — shared API response validation

Fourteen of twenty pagination regression cases failed before migration. Both directory and workspace lists now use the same [typed fetcher](app/lib/client-api.ts). The [schemas](app/lib/api/schemas) cover the fields consumed by the frontend. [Response parsing](app/lib/api/response.ts) handles transport failures, unparseable data and empty responses. [Error handling](app/lib/api/errors.ts) retains safe validation messages and excludes raw server errors.

[UI recovery tests](tests/components/api-error-recovery.test.tsx) verify that six screens recover on retry. Upload tests ensure invalid initiation data stops before a PUT and a malformed completion response retains the current file ID. New endpoints should include valid and malformed response cases and use a distinct schema when list and detail shapes differ.

## Resolved — seller and admin screen responsibilities

The [product editor](app/ui/products/product-editor.tsx) separates draft fields, attachment controls, publication checks and confirmation actions. [useProductEditor](app/ui/products/use-product-editor.ts) centralizes detail loading, polling and cache refresh. [useAssetLibrary](app/ui/assets/use-asset-library.ts) owns library filters, paging and deletion. Both admin directories share [query and refresh logic](app/ui/admin/use-admin-directory.ts) while keeping distinct tables and decision dialogs.

Thirty regression cases passed before and after extraction. Extend the [editor](tests/components/product-editor.test.tsx), [library](tests/components/asset-library.test.tsx) and [directory](tests/components/admin-directories.test.tsx) suites when changing these workflows. Preserve separate multipart attachment and signed PUT upload protocols.

## Resolved — upload rule drift

[Both upload forms](app/ui/use-upload-rules.ts) read separate Laravel rules through the workspace handler. [Validation helpers](app/lib/seller-workspace-rules.ts) derive picker extensions and size messages from the same input. The proxy checks declared and streamed bytes. External reverse proxy limits still need deployment verification.

## Resolved — session regression coverage

[Handler tests](tests/integration/auth.test.ts) cover session cookies, origin checks, upstream failures and logout. [Component tests](tests/components/session.test.tsx) exercise expired sessions, failed sign-out and role-specific controls. [Chromium workflows](tests/e2e/authentication.spec.ts) verify login, reload, logout, access restrictions and switching from an administrator to a buyer before navigating back. All nine workflows passed twice with real Laravel Passport and isolated SQLite data.

Keep the server-only [Laravel helper](app/lib/laravel.ts) and SWR cache clearing in [SignOutButton](app/ui/account-controls.tsx) as shared boundaries. When adding protected screens, include guest, denied and permitted cases. A future browser test should revoke a token while the page is open and verify private content disappears after revalidation.

## Suggested sequence

1. Revoke a session with a protected screen open and check that revalidation clears private content.
2. Verify moderation and role changes end to end, including recovery after malformed responses.
3. Exercise expiry, CORS and range requests against a private development bucket.
