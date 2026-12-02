/**
 * Hand a request to the user's current chat by clipboard.
 */
export async function showAgentRequest(container, prompt, agent) {
  const currentChat = agent
    ? `your current ${agent} chat`
    : "your current chat";
  const message = document.createElement("span");
  message.textContent = `Paste this request into ${currentChat} and send it.`;
  const actions = document.createElement("div");
  const copy = document.createElement("button");
  copy.type = "button";
  copy.textContent = "Copy request";
  actions.append(copy);

  const field = document.createElement("textarea");
  field.setAttribute("aria-label", "Edit request");
  field.readOnly = true;
  field.rows = 3;
  field.value = prompt;
  container.replaceChildren(message, actions, field);
  container.hidden = false;

  async function copyRequest(event) {
    try {
      await navigator.clipboard.writeText(prompt);
      message.textContent = `Copied. Paste the request into ${currentChat} and send it.`;
      field.hidden = true;
    } catch {
      message.textContent = `Copy the text below and paste it into ${currentChat}.`;
      field.hidden = false;
      if (event) field.select();
    }
  }
  copy.addEventListener("click", copyRequest);
  const copying = copyRequest();

  // The desktop app supports prefilling a new local chat. A Work execution ID
  // can refer to a conversation that the desktop app cannot open by ID.
  if (agent === "ChatGPT") {
    try {
      const response = await fetch("/api/whoami");
      const workspace = response.ok && (await response.json()).root;
      if (workspace) {
        const link = document.createElement("a");
        link.href = `codex://threads/new?path=${encodeURIComponent(workspace)}&prompt=${encodeURIComponent(prompt)}`;
        link.textContent = `Open a new ${agent} chat`;
        actions.append(link);
      }
    } catch {
      /* The copied or selectable request still works offline. */
    }
  }
  await copying;
}
