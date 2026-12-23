import { notifications } from '@mantine/notifications';

/**
 * Copies a request for the user's agent and says what to do with it. The open-source pages start an agent on
 * the user's machine where they can; here the agent is whichever one the user has connected, so they paste it.
 */
export async function handToAgent(request: string, what: string, message = 'Ahora pégalo en el chat de Claude. No pasa nada hasta que lo hagas.'): Promise<void> {
  try {
    await navigator.clipboard.writeText(request);
    // It stays until it is closed: missing it would leave the request unsent with nothing on screen to say so.
    notifications.show({ id: 'hand-to-agent', title: `${what}: pedido copiado`, message, autoClose: false });
  } catch {
    // No clipboard access (an insecure origin, or the permission was refused): show it to copy by hand.
    notifications.show({ id: 'hand-to-agent', title: `${what}: envíale esto a tu agente`, message: request, autoClose: false });
  }
}
