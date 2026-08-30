# Discussion draft: reliable web notifications on mobile

## Problem

Paseo's web app currently creates notifications with the page-level `Notification` API. On Chrome on Android this fails with:

```text
Illegal constructor. Use ServiceWorkerRegistration.showNotification() instead.
```

As a result, users can miss agent completions, permission requests, or terminal attention notifications on their phones.

## Proposal

Use standard Web Push with a service worker and VAPID:

- The browser registers a `PushSubscription`.
- The daemon stores subscriptions and sends pushes for eligible unattended attention events.
- The service worker calls `showNotification()` and routes notification taps to the relevant agent or terminal.

Paseo's existing attention policy should remain responsible for deciding when to notify. Native push behavior should remain unchanged.
