import { notifications } from '@mantine/notifications';

/**
 * Copies a request for the user's agent and says what to do with it. The open-source pages start an agent on
 * the user's machine where they can; here the agent is whichever one the user has connected, so they paste it.
 */
export async function handToAgent(request: string, what: string, message = 'Paste it into your agent’s chat.'): Promise<void> {
  try {
    await navigator.clipboard.writeText(request);
    notifications.show({ title: `${what}: request copied`, message, autoClose: 8000 });
  } catch {
    // No clipboard access (an insecure origin, or the permission was refused): show it to copy by hand.
    notifications.show({ title: `${what}: send this to your agent`, message: request, autoClose: false });
  }
}
