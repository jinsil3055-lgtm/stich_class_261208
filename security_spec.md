# Security Specification — 길잡이 학습상담

## 1. Data Invariants
1. Every `/users/{userId}` document belongs strictly to `request.auth.uid == userId`, contains `uid == request.auth.uid`, and cannot be listed or read by any other user.
2. Every `/users/{userId}/messages/{messageId}` document requires the parent `/users/{userId}` document to exist (Master Gate), belongs strictly to `request.auth.uid == userId`, and has immutable `uid` and `createdAt == request.time`.
3. `createdAt` is immutable after creation and must equal `request.time`; `updatedAt` must equal `request.time` on every create/update.
4. All IDs match `^[a-zA-Z0-9_\\-]+$` with max length 128. All strings are bounded by explicit `.size()` constraints.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/user1`
2. Cross-user read of `/users/user2` while signed in as `user1`
3. List query on `/users` collection by any signed-in user
4. Create `/users/user1` with mismatched `uid: "user2"`
5. Create `/users/user1` with shadow field `isAdmin: true`
6. Create `/users/user1` with client-forged `createdAt` not equal to `request.time`
7. Create `/users/user1` with oversized `name` (> 40 chars) or empty `name`
8. Update `/users/user1` mutating immutable `uid` or `createdAt` or `provider`
9. Update `/users/user1` adding unexpected shadow field `role: "admin"`
10. Create `/users/user1/messages/msg1` with invalid `role: "system"` or `text` > 4000 chars
11. Cross-user list/read/delete on `/users/user2/messages` while signed in as `user1`
12. Path ID poisoning with oversized (>128 chars) or invalid characters in `messageId`
