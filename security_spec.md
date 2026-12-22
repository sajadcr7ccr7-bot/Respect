# Security Specification — Respect Iraq FiveM Community

## 1. Data Invariants
1. **Authentication & Verification**: Every read and write requires an authenticated user with `email_verified == true`.
2. **PII Isolation**: User emails live exclusively in `/memberPrivate/{userId}` and can only be read (`get`) by the owner or bootstrapped admin. Listing `/memberPrivate` is denied.
3. **Authoritative RBAC**: Roles (`founder`, `moderator`) are strictly derived from `/staffRoles/{uid}` or the verified bootstrapped admin email (`sajadcr7ccr7@gmail.com`). Regular users can never assign or escalate their own role.
4. **Chat Role Integrity**: Every message written to `/chatMessages/{messageId}` must carry `authorRole == getUserRole()`, preventing regular players from impersonating founders or moderators.
5. **Atomic Event RSVP**: Joining/leaving an event requires updating `events/{eventId}.attendeeCount` by exactly `+1`/`-1` atomically with creating/deleting `/events/{eventId}/attendees/{uid}`.
6. **Temporal Integrity**: `createdAt`, `updatedAt`, `joinedAt`, and `seededAt` must equal `request.time`.
7. **Immutable Ownership**: `uid`, `authorId`, `organizerId`, and `createdAt` can never be mutated after creation.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Assigned Founder**: `SET /members/userA` with `{ role: "founder" }` by non-admin.
2. **Shadow Field Injection**: `SET /members/userA` adding `{ isVerified: true }`.
3. **Email Spoofing**: Request claiming `email: "sajadcr7ccr7@gmail.com"` with `email_verified: false`.
4. **Cross-User PII Read**: `GET /memberPrivate/userB` executed by `userA`.
5. **PII Collection Scraping**: `LIST /memberPrivate` executed by any user.
6. **Role Escalation via Profile Update**: `UPDATE /members/userA` changing `{ role: "moderator" }`.
7. **Direct Staff Table Tamper**: `SET /staffRoles/userA` with `{ role: "founder" }` by a regular member or moderator.
8. **Chat Role Spoofing**: `CREATE /chatMessages/m1` with `{ authorRole: "founder" }` by a regular member.
9. **Oversized Message Bomb**: `CREATE /chatMessages/m2` with 2,000-char `text`.
10. **Forged Timestamp**: `CREATE /chatMessages/m3` with client-supplied past timestamp.
11. **Non-Atomic RSVP Counter Inflation**: `UPDATE /events/ev1` changing `attendeeCount` by `+5` or without creating `/events/ev1/attendees/{uid}`.
12. **Member Creating Official Event**: `CREATE /events/ev2` by a non-staff member.
