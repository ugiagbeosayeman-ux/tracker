# Security Specification — Atelier 2027 Personal Vision Planner

## Data Invariants
1. Every document lives strictly beneath `/users/{userId}` and carries an immutable `ownerId` matching both `{userId}` and `request.auth.uid`.
2. Users can only read, list, create, update, and delete their own documents when authenticated with a verified email (`request.auth.token.email_verified == true`).
3. No user PII (such as email or phone) is stored in public or cross-user readable collections; `/users/{userId}` is strictly owner-only.
4. All document IDs are validated with `isValidId(id)` matching `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
5. All string fields have strict `.size()` bounds, all numbers have range checks, and all arrays (`throwOffs`, `achievedTitles`, `missedTitles`) have strict `.size()` caps and first-element type checks when non-empty.
6. All creates require `hasAll` + `hasOnly` exact field allowlists and `createdAt == request.time && updatedAt == request.time`.
7. All updates require `isValid[Entity](incoming())`, preserve immutable fields (`ownerId`, `createdAt`), enforce `updatedAt == request.time`, and restrict changes via `affectedKeys().hasOnly(...)`.
8. Default-deny catch-all closes all unlisted paths.

## Dirty Dozen Test Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/alice/goals/g1`
2. **Cross-user get** by `bob` on `/users/alice/tasks/t1`
3. **Cross-user list** by `bob` on `/users/alice/transactions`
4. **Owner spoofing** on create: `bob` writes `/users/bob/goals/g1` with `ownerId: "alice"`
5. **Shadow field injection** on create: `alice` includes `isAdmin: true` in `/users/alice`
6. **Unverified email write**: `request.auth.token.email_verified == false`
7. **Immutable field tampering**: `alice` changes `ownerId` or `createdAt` on update
8. **Client timestamp forgery**: `alice` sets `createdAt` to a past timestamp instead of `request.time`
9. **Oversized ID poisoning**: `alice` creates `/users/alice/tasks/` with a 300-character ID
10. **Value poisoning**: `alice` updates `Task.estimateMins` to `-500` or `Task.title` to a 5,000-character string
11. **Array overflow**: `alice` writes `UserProfile.throwOffs` with 50 elements (cap is 12)
12. **Invalid enum injection**: `alice` writes `UserProfile.palette = "neon-hack"`
