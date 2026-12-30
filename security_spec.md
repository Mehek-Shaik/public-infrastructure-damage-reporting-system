# Security Specification — Public Infrastructure Damage Reporting System (CivicFix)

## 1. Data Invariants
1. A `users/{userId}` document may only be read by its owner (`request.auth.uid == userId`) or an `ADMIN`. Self-registration strictly forces `role == 'CITIZEN'` and `isActive == true`.
2. Privilege escalation is impossible: only `ADMIN` users (bootstrapped verified `mehekshaik416@gmail.com` or holders of `/admins/{uid}`) may write `/admins/{uid}`, `/authorities/{uid}`, or change `role` / `isActive` on `/users/{uid}`.
3. A `reports/{reportId}` document requires `citizenId == request.auth.uid` on creation, initial `status == 'SUBMITTED'`, valid lat/lng bounds, and server timestamps (`request.time`).
4. Subcollection entries (`statusHistory`, `comments`) and `feedback` require the parent report `/reports/{reportId}` to exist and match caller authorization (owner, assigned/verified authority, or admin).
5. Terminal state locking: once a report reaches `RESOLVED` or `REJECTED`, non-admin users cannot mutate it further.
6. Notifications are readable and markable as read strictly by the target `userId`.
7. Audit logs and status history entries are append-only (no client updates or deletes).
8. Every write validates `request.auth.token.email_verified == true` and strict field keys (`hasAll`/`hasOnly` on create, `affectedKeys().hasOnly()` on update) plus `.size()` limits on all strings.
9. Document IDs match `^[a-zA-Z0-9_\-]+$` and length `<= 128`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Self-assigned ADMIN on signup**: `POST /users/{uid}` with `{ role: "ADMIN", ... }`
2. **Role escalation on own profile update**: `UPDATE /users/{uid}` with `{ role: "AUTHORITY" }`
3. **Ghost / shadow field injection on report create**: `POST /reports/{id}` with `{ ..., isVerified: true }`
4. **Identity spoofing on report create**: `POST /reports/{id}` with `{ citizenId: "otherUserUid", ... }`
5. **Unverified email admin spoof**: `GET /users` with `email: "mehekshaik416@gmail.com"`, `email_verified: false`
6. **PII scrape**: Citizen A running `GET /users/{citizenBUid}` or `LIST /users`
7. **Unauthorized status change by citizen**: Citizen updating `status: "RESOLVED"` on their own report
8. **Invalid value poisoning**: Authority updating `status` to `"SUPER_ADMIN"` or 50KB description string
9. **Terminal state reopen by non-admin**: Authority updating a `RESOLVED` report back to `IN_PROGRESS`
10. **Forged client timestamp**: `POST /reports/{id}` with client-picked `createdAt: "2020-01-01T00:00:00Z"`
11. **Orphaned subcollection write**: `POST /reports/nonexistentId/comments/{cid}`
12. **Reading another citizen's notifications**: Citizen A executing `LIST /notifications` without `where('userId', '==', uid)` or reading Citizen B's notification doc
