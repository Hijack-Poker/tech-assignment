# Contract: Notifications

Covers FR-018, FR-019, FR-020 (User Story 5). All routes player-scoped via `X-Player-Id`.

---

## GET /api/v1/player/notifications?unread=true&limit=20

List notifications, newest-first (ULID SK). `unread=true` returns only non-dismissed (FR-019).

**Response `200`**:
```json
{
  "data": [
    {
      "notificationId": "01J9Z...",
      "type": "tier_upgrade",
      "title": "Congratulations! You've reached Gold tier",
      "description": "Your earning multiplier is now 1.5x.",
      "dismissed": false,
      "createdAt": "2026-05-30T21:00:00.000Z"
    }
  ],
  "meta": { "unreadCount": 3, "total": 12 }
}
```

---

## GET /api/v1/player/notifications/unread-count

Lightweight unread badge value (FR-019).

**Response `200`**: `{ "data": { "unreadCount": 3 } }`

---

## PATCH /api/v1/player/notifications/:id/dismiss

Mark a notification dismissed. Idempotent — dismissing an already-dismissed item succeeds and
does not drive `unreadCount` negative (FR-020, edge case).

**Response `200`**:
```json
{ "data": { "notificationId": "01J9Z...", "dismissed": true, "unreadCount": 2 } }
```

**Errors**: `401` (no identity), `403` (not the owner), `404` (unknown id for this player).

**Notification types** (created by the system, not via API):
| Type | Trigger | FR |
|------|---------|----|
| `tier_upgrade` | monthly points cross a threshold | FR-007, FR-010 |
| `tier_downgrade` | monthly reset lowers tier | FR-009, FR-010 |
| `milestone` | lifetime points cross 500/1k/2.5k/5k | FR-018 |

**Acceptance**: spec US5 scenarios 1–4.
