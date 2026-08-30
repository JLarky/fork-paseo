import type { RevokePushNotificationsInput, StartPushNotificationsInput } from "./types";

let swRegistration: ServiceWorkerRegistration | null = null;
let messageListenerAttached = false;

async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  if (swRegistration) {
    return swRegistration;
  }

  try {
    swRegistration = await navigator.serviceWorker.register("/sw.js");
    return swRegistration;
  } catch (err) {
    console.error("[ServiceWorker] Registration failed:", err);
    return null;
  }
}

function setupServiceWorkerMessageListener(): void {
  if (messageListenerAttached) {
    return;
  }

  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }

  messageListenerAttached = true;

  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type === "paseo:notification-click") {
      const notificationData = event.data.data;
      const dispatch = (globalThis as { dispatchEvent?: (event: Event) => boolean }).dispatchEvent;
      const CustomEventConstructor = (globalThis as { CustomEvent?: typeof CustomEvent })
        .CustomEvent;

      if (typeof dispatch === "function" && CustomEventConstructor) {
        const clickEvent = new CustomEventConstructor("paseo:web-notification-click", {
          detail: { data: notificationData },
          cancelable: true,
        });
        dispatch(clickEvent);
      }
    }
  });
}

export function startWebPushSubscription(_input: StartPushNotificationsInput): () => void {
  let stopped = false;

  void registerServiceWorker()
    .then((reg) => {
      if (stopped || !reg) {
        console.warn("[ServiceWorker] Registration failed or stopped");
        return undefined;
      }
      setupServiceWorkerMessageListener();
      return undefined;
    })
    .catch((err) => {
      if (!stopped) {
        console.error("[ServiceWorker] Unexpected error:", err);
      }
    });

  return () => {
    stopped = true;
  };
}

export async function revokeWebPushSubscription(
  _input: RevokePushNotificationsInput,
): Promise<void> {
  if (swRegistration) {
    try {
      await swRegistration.unregister();
      swRegistration = null;
    } catch (err) {
      console.warn("[ServiceWorker] Unregister failed:", err);
    }
  }
  messageListenerAttached = false;
}

export async function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (swRegistration) {
    return swRegistration;
  }
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}
