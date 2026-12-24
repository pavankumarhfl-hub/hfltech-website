(() => {
  "use strict";
  const API = "https://agentmesh-hfltech-api.onrender.com";
  const root = document.querySelector("[data-agentmesh-demo]");
  if (!root) return;
  const form = root.querySelector("[data-agent-form]");
  const input = root.querySelector("[data-agent-input]");
  const messages = root.querySelector("[data-agent-messages]");
  const status = root.querySelector("[data-agent-status]");
  const send = root.querySelector("[data-agent-send]");
  const reset = root.querySelector("[data-agent-reset]");
  const statusDot = root.querySelector("[data-agent-dot]");
  let session = "";
  try { session = sessionStorage.getItem("hfl_agentmesh_session") || ""; } catch (_) {}
  const newSession = () => {
    session = (crypto.randomUUID ? crypto.randomUUID() : "hfl-" + Date.now() + "-" + Math.random().toString(36).slice(2));
    try { sessionStorage.setItem("hfl_agentmesh_session", session); } catch (_) {}
  };
  if (!session) newSession();

  function addMessage(role, text) {
    const item = document.createElement("article");
    item.className = "agent-message agent-message-" + role;
    const label = document.createElement("span");
    label.className = "agent-message-label";
    label.textContent = role === "user" ? "YOU" : "AGENT MESH";
    const body = document.createElement("p");
    body.textContent = text;
    item.append(label, body);
    messages.appendChild(item);
    messages.scrollTop = messages.scrollHeight;
  }
  function setBusy(busy) {
    send.disabled = busy;
    input.disabled = busy;
    send.textContent = busy ? "Thinking…" : "Send";
    root.setAttribute("aria-busy", String(busy));
  }
  async function checkProvider() {
    try {
      const response = await fetch(API + "/v1/providers", { headers: { "Accept": "application/json" } });
      if (!response.ok) throw new Error("Service unavailable");
      const providers = await response.json();
      const ready = Array.isArray(providers) && providers.some(p => p.state === "ready");
      status.textContent = ready ? "AI service connected" : "AI provider needs configuration";
      statusDot.dataset.state = ready ? "ready" : "offline";
      if (!ready) status.textContent += " · Try again later";
    } catch (_) {
      status.textContent = "Connecting to AI service…";
      statusDot.dataset.state = "offline";
    }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const message = input.value.trim();
    if (!message || send.disabled) return;
    addMessage("user", message);
    input.value = "";
    setBusy(true);
    status.textContent = "Agent Mesh is preparing a response…";
    try {
      const response = await fetch(API + "/v1/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Session-ID": session },
        body: JSON.stringify({ message })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.detail || result.message || "The assistant could not respond. Please try again.");
      if (!result.content) throw new Error("The AI service returned an empty response. Please try again.");
      if (result.session_id && result.session_id !== session) {
        session = result.session_id;
        try { sessionStorage.setItem("hfl_agentmesh_session", session); } catch (_) {}
      }
      addMessage("assistant", result.content);
      status.textContent = "Response complete";
    } catch (error) {
      addMessage("assistant", error.message || "Agent Mesh is temporarily unavailable.");
      status.textContent = "Request could not be completed";
    } finally {
      setBusy(false);
      input.focus();
    }
  });
  reset.addEventListener("click", () => {
    messages.replaceChildren();
    newSession();
    addMessage("assistant", "Hello. I'm Agent Mesh by HFL Tech. Ask me a question, or give me something to help you think through.");
    status.textContent = "New conversation";
    input.focus();
  });
  addMessage("assistant", "Hello. I'm Agent Mesh by HFL Tech. Ask me a question, or give me something to help you think through.");
  checkProvider();
})();