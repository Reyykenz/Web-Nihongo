(() => {
  const launcher = document.querySelector("#ai-launcher");
  const panel = document.querySelector("#ai-panel");
  const closeButton = document.querySelector("#ai-close");
  const messagesElement = document.querySelector("#ai-messages");
  const suggestions = document.querySelector("#ai-suggestions");
  const form = document.querySelector("#ai-form");
  const input = document.querySelector("#ai-input");
  const sendButton = document.querySelector("#ai-send");
  const status = document.querySelector("#ai-status");
  const conversation = [];
  let isSending = false;

  function setOpen(isOpen) {
    panel.classList.toggle("hidden", !isOpen);
    launcher.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) input.focus();
  }

  function appendMessage(role, text) {
    const message = document.createElement("p");
    message.className = `ai-message ${role}-message`;
    message.textContent = text;
    messagesElement.append(message);
    messagesElement.scrollTop = messagesElement.scrollHeight;
    return message;
  }

  async function sendMessage(text) {
    const content = text.trim();
    if (!content || isSending) return;

    isSending = true;
    conversation.push({ role: "user", content });
    if (conversation.length > 12) conversation.splice(0, conversation.length - 12);
    appendMessage("user", content);
    suggestions.classList.add("hidden");
    input.value = "";
    input.disabled = true;
    sendButton.disabled = true;
    status.textContent = "Sedang menyiapkan jawaban...";
    const pending = appendMessage("assistant", "Sedang berpikir...");

    try {
      const configuredApiUrl = window.NIHONGO_AI_API_URL?.trim();
      const isLocalDevelopment = ["localhost", "127.0.0.1"].includes(window.location.hostname);
      if (!configuredApiUrl && !isLocalDevelopment) {
        throw new Error("URL backend AI belum diatur. Masukkan URL Render di ai-config.js.");
      }
      const endpoint = configuredApiUrl && !isLocalDevelopment
        ? `${configuredApiUrl.replace(/\/+$/, "")}/api/chat`
        : "/api/chat";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Permintaan belum berhasil.");
      if (typeof result.reply !== "string" || !result.reply.trim()) {
        throw new Error("AI belum memberikan jawaban. Coba kirim pertanyaan lagi.");
      }
      conversation.push({ role: "assistant", content: result.reply });
      pending.textContent = result.reply;
      status.textContent = "Fokus bantuan: belajar bahasa Jepang.";
    } catch (error) {
      conversation.pop();
      pending.textContent = error.message || "AI tidak bisa dihubungi. Coba lagi sebentar.";
      pending.classList.add("ai-error");
      status.textContent = "Periksa koneksi dan server AI, lalu coba lagi.";
    } finally {
      isSending = false;
      input.disabled = false;
      sendButton.disabled = false;
      input.focus();
    }
  }

  launcher.addEventListener("click", () => setOpen(panel.classList.contains("hidden")));
  closeButton.addEventListener("click", () => setOpen(false));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(input.value);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  suggestions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-prompt]");
    if (button) sendMessage(button.dataset.prompt);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.classList.contains("hidden")) setOpen(false);
  });
})();
