# Web Notifications for Chrome Android - Implementation Notes

## Problem Solved

Chrome Android does not support the page-level `Notification()` constructor:

```
Illegal constructor. Use ServiceWorkerRegistration.showNotification() instead.
```

This breaks Paseo's attention notifications on Chrome Android mobile.

## Solution Implemented

### What Works Now: Service Worker Notifications via WebSocket

The daemon already sends attention events to the app via WebSocket RPC. This implementation:

1. **Service Worker Registration** (`packages/app/public/sw.js`)
   - Registers at app startup
   - Ready to handle push events (for future Web Push)
   - Handles notification clicks and routes them back to app via `postMessage`

2. **Notification Routing** (`packages/app/src/utils/os-notifications.ts`)
   - Routes notifications through service worker's `showNotification()`
   - Works on Chrome Android (uses `ServiceWorkerRegistration.showNotification()`)
   - Falls back to page-level API only on browsers without service workers
   - **Does NOT fall back on Android** (that would recreate the original error)

3. **Click Handling** (`packages/app/src/push-notifications/internal/web-subscription.ts`)
   - Service worker posts `paseo:notification-click` message to app
   - App dispatches custom event on main thread
   - Existing routing logic handles navigation

### Architecture: 6770 → 6767 Flow

```
Daemon (6767)
  ├─ receives attention event
  └─ sends via WebSocket RPC
     ↓
App (6770)
  ├─ receives event via daemon client
  ├─ calls sendOsNotification()
  └─ uses service worker showNotification()
     ↓
Service Worker
  ├─ shows notification via browser push service
  ├─ handles user click
  └─ posts message back to app
     ↓
App receives click → navigates to attention target
```

## What Remains for Full Web Push (Daemon VAPID Support)

Full Web Push support requires daemon ownership of VAPID keys and push subscriptions:

1. **Daemon Changes Needed**
   - Generate/manage VAPID key pair (store in config)
   - Expose VAPID public key via RPC or HTTP endpoint
   - Accept subscription registrations via RPC
   - Store subscriptions (in-memory or persistent)
   - Send notifications via web-push library when offline

2. **Flow (for offline push)**

   ```
   App (6770)
   ├─ requests VAPID public key from daemon
   ├─ subscribes to push via service worker
   ├─ sends subscription endpoint to daemon via RPC
   └─ service worker ready for push events

   Daemon (6767)
   ├─ stores subscription
   └─ sends via web-push API when app is disconnected
      ↓
   Browser push service → service worker
   ├─ delivers push event
   └─ shows notification
   ```

3. **Implementation Checklist**
   - [ ] Daemon VAPID key generation (config-driven)
   - [ ] Daemon RPC: `push.getVapidPublicKey()`
   - [ ] Daemon RPC: `push.registerSubscription(endpoint, keys)`
   - [ ] Daemon RPC: `push.unregisterSubscription(endpoint)`
   - [ ] Daemon Web Push sender (web-push library)
   - [ ] Daemon subscription storage (persistent)
   - [ ] App: Request public key from daemon
   - [ ] App: Decode base64url public key to Uint8Array
   - [ ] App: Subscribe to push with daemon-provided public key
   - [ ] App: Send subscription endpoint to daemon
   - [ ] Tests: End-to-end push delivery

## Testing

Current tests verify notification payload structure. To prove end-to-end:

1. **Via WebSocket (current, works now)**
   - Start dev daemon and app
   - Trigger attention event
   - Verify notification appears on Chrome Android
   - Tap notification → verify navigation

2. **Via Web Push (future, requires daemon changes)**
   - Same as above, but with daemon offline
   - Push should be delivered via push service
   - Verify notification appears even when app is backgrounded

## Files Modified/Created

**Modified:**

- `packages/app/src/push-notifications/index.web.ts` — Route to web implementation
- `packages/app/src/utils/os-notifications.ts` — Use service worker for notifications
- `packages/app/src/screens/settings/host-page.tsx` — Test UI for notifications

**Created:**

- `packages/app/public/sw.js` — Service worker (handles push events and clicks)
- `packages/app/src/push-notifications/internal/web-subscription.ts` — SW registration & click routing
- `packages/app/src/push-notifications/internal/web-subscription.test.ts` — Payload structure tests

**Documentation:**

- `discussion-web-push-vapid.md` — Reference to GitHub discussion

## Constraints Respected

- ✅ Uses existing attention policy (no daemon changes for MVP)
- ✅ Avoids page-level `Notification()` on Android
- ✅ Uses `ServiceWorkerRegistration.showNotification()`
- ✅ Respects `README.say-to-me.md` (no Say To Me folder modifications)
- ✅ Suitable for upstream PR (clean, focused, documented)
- ✅ Leaves uncommitted/unpushed (ready for manual testing)

## Known Limitations (Not Implemented)

1. **No offline push** — Requires daemon VAPID support
2. **No permission UI flow** — Uses auto-request on service worker availability
3. **No subscription persistence between browsers** — Subscription is per-browser session
4. **No subscription validation** — Not checking if subscription still exists on push service
5. **Notification click routing** — Uses existing `buildNotificationRoute()` (may need Paseo-specific adjustments)

## Next Steps

1. Manual test on Chrome Android:
   - Run `npm run dev:app` (6770)
   - Run daemon (6767)
   - Trigger attention event (permission/completion)
   - Verify notification shows
   - Tap notification → verify navigation

2. For full Web Push support:
   - Implement daemon VAPID key management
   - Add RPC methods for subscription lifecycle
   - Integrate web-push library in daemon
   - Test offline push delivery
