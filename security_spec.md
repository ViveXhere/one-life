# Security Specification: ONE BREATH: NO RESPAWN

## 1. Data Invariants
1. **Strict Single-Life Permadeath:** A `players/{uid}` document can only be created by its authenticated, email-verified owner with `status == "ALIVE"`, `maxChapter == 1`, `kills == 0`, and `deathReason == ""`.
2. **Terminal State Lock:** Once `players/{uid}` reaches `status == "DEAD"` or `status == "ESCAPED"`, no non-admin user can mutate any field or revert `status` back to `"ALIVE"`.
3. **Monotonic Progression:** While `"ALIVE"`, normal users may only advance `maxChapter` (`>= existing().maxChapter`) and `kills` (`>= existing().kills`), never regressing stats or altering `uid` or `email`.
4. **PII Isolation:** `players/{uid}` stores `email` and is readable (`get`) only by the document owner or a verified admin (`vivexhere@gmail.com`). Public ranking reads use `/leaderboard/{uid}`, which strictly excludes `email`.
5. **Atomic Mirroring:** Writes to `/players/{uid}` and `/leaderboard/{uid}` are validated together with `getAfter(...)` so a user cannot fabricate leaderboard stats that diverge from their authoritative `/players/{uid}` record.
6. **Verified Admin Override:** Only `request.auth.token.email_verified == true` with `request.auth.token.email == 'vivexhere@gmail.com'` (or `/admins/{uid}`) may reset a `DEAD`/`ESCAPED` player back to `ALIVE` or jump chapters backwards.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Revive Self Attempt (Non-Admin):** User (`status: "DEAD"`) updates `/players/{uid}` with `{ status: "ALIVE" }`.
2. **Ghost / Shadow Field Injection:** User creates `/players/{uid}` with an extra field `{ isAdmin: true }`.
3. **UID Spoofing on Create:** User A writes to `/players/userB` or sets `uid: "userB"`.
4. **Email Spoofing (Unverified Token):** User authenticates with `email: "vivexhere@gmail.com"` and `email_verified: false` to reset a `DEAD` player.
5. **PII Scrape Attempt:** User A calls `getDoc` on `/players/userB` or `getDocs(collection(db, "players"))`.
6. **Leaderboard Fabrication:** User writes `{ maxChapter: 50, status: "ESCAPED", rankScore: 503000999 }` directly to `/leaderboard/{uid}` without a matching `/players/{uid}` state.
7. **RankScore Tampering:** User writes `rankScore` that does not match `maxChapter * 10000000 + statusPriority * 1000000 + kills`.
8. **Type Poisoning:** User sends `{ kills: "9999" }` or `{ maxChapter: 99 }`.
9. **1MB String Exhaustion:** User sends a 200KB string in `displayName` or `deathReason`.
10. **Client Timestamp Forgery:** User sends `{ updatedAt: new Date("2099-01-01") }` instead of `serverTimestamp()`.
11. **Path ID Poisoning:** User attempts to create `/players/invalid$id!with*bad#chars`.
12. **Unauthenticated Write:** Anonymous/unauthenticated request writes to `/leaderboard/anon` or `/players/anon`.
