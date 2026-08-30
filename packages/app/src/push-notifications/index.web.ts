import type { RevokePushNotificationsInput, StartPushNotificationsInput } from "./internal/types";
import { startWebPushSubscription, revokeWebPushSubscription } from "./internal/web-subscription";

export function startPushNotifications(input: StartPushNotificationsInput): () => void {
  return startWebPushSubscription(input);
}

export async function revokePushNotifications(input: RevokePushNotificationsInput): Promise<void> {
  return await revokeWebPushSubscription(input);
}
