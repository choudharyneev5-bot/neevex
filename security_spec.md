# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **User Profile & PII Isolation**:
   - Public-safe user metadata lives at `/users/{userId}` containing only `uid`, `displayName`, `createdAt`, `updatedAt`.
   - Private PII (`email`) lives in `/users/{userId}/private/profile` and is readable/writable strictly by `request.auth.uid == userId` or `isAdmin()`.
   - Users can never self-assign `role` or `isAdmin` fields on `/users/{userId}`.
2. **Owner-Scoped Collections (`aiSessions`, `audioPresets`, `jsonExports`, `gameScores`)**:
   - Every document MUST contain `uid == request.auth.uid` on creation.
   - `uid` and `createdAt` are immutable across updates.
   - All writes require `request.auth != null && request.auth.token.email_verified == true`.
   - All `createdAt` (on create) and `updatedAt` (on create/update) fields MUST equal `request.time`.
   - Document IDs in path variables MUST pass `isValidId(id)` (`^[a-zA-Z0-9_\-]+$` and `<= 128` chars) on `get`, `create`, `update`, and `delete`.
   - All `allow list` rules strictly filter by `resource.data.uid == request.auth.uid` (or `isAdmin()`), never delegating filtering to the client.
3. **Admin Bootstrap**:
   - `isAdmin()` checks `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or verified primary owner email (`request.auth.token.email == 'choudharyneev5@gmail.com' && request.auth.token.email_verified == true`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return `PERMISSION_DENIED`)
1. **Shadow Field Injection on `aiSessions` create**: `{ "uid": "u1", "title": "Test", "model": "gemini-4-hydrogen", "useSearch": false, "summary": "ok", "messageCount": 1, "createdAt": "<serverTime>", "updatedAt": "<serverTime>", "isAdmin": true }` -> Blocked by `keys().hasOnly(...)`.
2. **Identity Spoofing on `gameScores` create**: `{ "uid": "victim_uid", "playerName": "Hacker", "score": 999999, "wave": 99, "accuracy": 100, "createdAt": "<serverTime>", "updatedAt": "<serverTime>" }` as `"attacker_uid"` -> Blocked by `incoming().uid == request.auth.uid`.
3. **Unverified Email Write**: Creating `/audioPresets/p1` with `request.auth.token.email_verified == false` -> Blocked by `isVerifiedUser()`.
4. **Oversized String Denial-of-Wallet**: Creating `/aiSessions/s1` with `summary` length `> 4000` -> Blocked by `data.summary.size() <= 4000`.
5. **Path ID Poisoning**: Creating `/gameScores/bad$id..1234` -> Blocked by `isValidId(scoreId)`.
6. **Client Timestamp Forgery**: Creating `/jsonExports/j1` with `createdAt` set to a past timestamp instead of `request.time` -> Blocked by `incoming().createdAt == request.time`.
7. **Immortal Field Tampering**: Updating `/aiSessions/s1` to change `uid` or `createdAt` -> Blocked by immutability checks and `affectedKeys().hasOnly(...)`.
8. **Blanket User Listing**: Calling `list` on `/users` as a regular signed-in user -> Denied (`allow list: if isAdmin()`).
9. **Cross-User PII Read**: Calling `get` on `/users/victim_uid/private/profile` as `"attacker_uid"` -> Denied (`isOwner(userId) || isAdmin()`).
10. **Unscoped List Query on `aiSessions`**: Calling `list` on `/aiSessions` without `.where('uid', '==', auth.uid)` -> Denied by `resource.data.uid == request.auth.uid`.
11. **Value Type Poisoning on Update**: Updating `/audioPresets/p1` with `bpm: "fast"` (string instead of int) -> Blocked by `isValidAudioPreset(incoming())`.
12. **Self-Promotion to `/admins/{uid}`**: Signed-in non-admin trying to write `/admins/attacker_uid` -> Denied (`allow write: if false`).
