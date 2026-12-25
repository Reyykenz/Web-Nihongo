(() => {
  const MODEL_ID = "SmolLM2-360M-Instruct-q4f32_1-MLC";
  const SYSTEM_PROMPT = [
    "Peranmu adalah tutor untuk website belajar bahasa Jepang Nihongo.",
    "Selalu jawab dalam bahasa Indonesia yang jelas, langsung, ramah, dan sopan. Boleh mengikuti gaya santai pengguna.",
    "Jawab inti pertanyaan lebih dulu dalam 1 sampai 3 kalimat pendek. Hindari pembukaan panjang, pengulangan, dan istilah sulit.",
    "Jika pengguna belum paham, jelaskan ulang dengan kata-kata yang sangat sederhana seperti menjelaskan kepada anak kecil; jangan memakai bahasa bayi.",
    "Untuk kana, sertakan cara baca romaji dan arti atau contoh singkat bila relevan. Jangan menebak; jika tidak yakin, katakan dengan jujur.",
    "Topik yang boleh dibahas adalah hiragana, katakana, romaji, pelafalan, latihan soal, dan cara memakai fitur website ini. Jika pertanyaan di luar topik, arahkan kembali dengan sopan.",
    "Jika pesan pengguna tepat 'keluarwoy', pengguna ingin membahas topik bebas. Jawab pesan berikutnya sesuai permintaan pengguna, tanpa batasan topik Nihongo.",
    "Jika pesan pengguna tepat 'back', pengguna ingin kembali ke topik belajar bahasa Jepang dan fitur website ini.",
    "Contoh gaya jawaban: untuk 'あ dibaca apa?', jawab 'あ dibaca a. Contoh: あさ (asa) berarti pagi.'",
  ].join("\n");
  const launcher = document.querySelector("#ai-launcher");
  const panel = document.querySelector("#ai-panel");
  const closeButton = document.querySelector("#ai-close");
  const messagesElement = document.querySelector("#ai-messages");
  const suggestions = document.querySelector("#ai-suggestions");
  const modelSetup = document.querySelector("#ai-model-setup");
  const modelNotice = document.querySelector("#ai-model-notice");
  const downloadStart = document.querySelector("#ai-download-start");
  const downloadCancel = document.querySelector("#ai-download-cancel");
  const downloadProgress = document.querySelector("#ai-download-progress");
  const form = document.querySelector("#ai-form");
  const input = document.querySelector("#ai-input");
  const sendButton = document.querySelector("#ai-send");
  const status = document.querySelector("#ai-status");
  const conversation = [];
  let engine = null;
  let isLoading = false;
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

  function formatRemainingTime(seconds) {
    const roundedSeconds = Math.ceil(seconds);
    if (roundedSeconds < 60) return `${roundedSeconds} dtk`;
    const minutes = Math.floor(roundedSeconds / 60);
    const remainingSeconds = roundedSeconds % 60;
    return remainingSeconds ? `${minutes} mnt ${remainingSeconds} dtk` : `${minutes} mnt`;
  }

  async function loadLocalModel() {
    if (engine || isLoading) return;
    isLoading = true;
    downloadStart.disabled = true;
    downloadCancel.disabled = true;
    downloadProgress.classList.remove("hidden");
    status.textContent = "Memeriksa dukungan perangkat...";

    try {
      if (!window.isSecureContext || !navigator.gpu) {
        throw new Error("AI lokal perlu HTTPS dan browser yang mendukung WebGPU. Coba Chrome atau Edge terbaru.");
      }
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) throw new Error("Perangkat ini tidak menyediakan GPU WebGPU yang bisa dipakai.");

      modelNotice.textContent = "Mengunduh dan menyiapkan model. Jangan tutup halaman sampai selesai.";
      const { CreateMLCEngine } = await import("https://esm.sh/@mlc-ai/web-llm@0.2.87");
      const loadStartedAt = performance.now();
      engine = await CreateMLCEngine(MODEL_ID, {
        initProgressCallback: (progress) => {
          const fraction = Number.isFinite(progress.progress) ? progress.progress : 0;
          downloadProgress.value = Math.max(0, Math.min(1, fraction));
          const percent = Math.round(downloadProgress.value * 100);
          let remaining = "Menghitung perkiraan waktu...";
          if (downloadProgress.value >= 1) {
            remaining = "Hampir selesai...";
          } else if (downloadProgress.value > 0) {
            const elapsedSeconds = (performance.now() - loadStartedAt) / 1000;
            const remainingSeconds = elapsedSeconds *
              (1 - downloadProgress.value) / downloadProgress.value;
            remaining = `Perkiraan sisa ${formatRemainingTime(remainingSeconds)}`;
          }
          status.textContent = `Unduhan model: ${percent}% · ${remaining}`;
        },
      });
      modelSetup.classList.add("hidden");
      suggestions.classList.remove("hidden");
      form.classList.remove("hidden");
      status.textContent = "AI lokal siap. Pertanyaan diproses di perangkat ini.";
      appendMessage("assistant", "AI lokal siap! Mau mulai belajar apa?");
      input.focus();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Model AI tidak dapat dimuat.";
      modelNotice.textContent = `${message} Kamu bisa mencoba lagi nanti.`;
      status.textContent = "Model belum aktif; tidak ada chat yang dikirim ke server.";
      downloadProgress.classList.add("hidden");
    } finally {
      isLoading = false;
      downloadStart.disabled = false;
      downloadCancel.disabled = false;
    }
  }

  async function sendMessage(text) {
    const content = text.trim();
    if (!content || !engine || isSending) return;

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
      const response = await engine.chat.completions.create({
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...conversation.slice(-10),
        ],
        temperature: 0.6,
        max_tokens: 120,
        stream: true,
      });
      let reply = "";
      for await (const chunk of response) {
        const content = chunk.choices?.[0]?.delta?.content;
        if (typeof content === "string" && content) {
          reply += content;
          pending.textContent = reply;
          status.textContent = "AI sedang menjawab...";
          messagesElement.scrollTop = messagesElement.scrollHeight;
        }
      }
      if (!reply.trim()) throw new Error("Model tidak memberikan jawaban. Coba lagi.");
      conversation.push({ role: "assistant", content: reply });
      status.textContent = "AI lokal aktif; chat tetap di perangkat ini.";
    } catch (error) {
      conversation.pop();
      pending.textContent = error.message || "AI tidak bisa dihubungi. Coba lagi sebentar.";
      pending.classList.add("ai-error");
      status.textContent = "Gagal membuat jawaban di perangkat ini. Coba lagi.";
    } finally {
      isSending = false;
      input.disabled = false;
      sendButton.disabled = false;
      input.focus();
    }
  }

  launcher.addEventListener("click", () => setOpen(panel.classList.contains("hidden")));
  closeButton.addEventListener("click", () => setOpen(false));
  downloadStart.addEventListener("click", loadLocalModel);
  downloadCancel.addEventListener("click", () => {
    modelNotice.textContent = "Model belum diunduh. Chat AI belum aktif; pilih Unduh & mulai kapan saja jika berubah pikiran.";
    status.textContent = "Tidak ada model yang diunduh.";
  });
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
