const kanaRows = [
  [["あ", "a"], ["い", "i"], ["う", "u"], ["え", "e"], ["お", "o"]],
  [["か", "ka"], ["き", "ki"], ["く", "ku"], ["け", "ke"], ["こ", "ko"]],
  [["さ", "sa"], ["し", "shi"], ["す", "su"], ["せ", "se"], ["そ", "so"]],
  [["た", "ta"], ["ち", "chi"], ["つ", "tsu"], ["て", "te"], ["と", "to"]],
  [["な", "na"], ["に", "ni"], ["ぬ", "nu"], ["ね", "ne"], ["の", "no"]],
  [["は", "ha"], ["ひ", "hi"], ["ふ", "fu"], ["へ", "he"], ["ほ", "ho"]],
  [["ま", "ma"], ["み", "mi"], ["む", "mu"], ["め", "me"], ["も", "mo"]],
  [["や", "ya"], null, ["ゆ", "yu"], null, ["よ", "yo"]],
  [["ら", "ra"], ["り", "ri"], ["る", "ru"], ["れ", "re"], ["ろ", "ro"]],
  [["わ", "wa"], null, null, null, ["を", "wo"]],
  [null, null, ["ん", "n"], null, null],
];
const kanaGroups = [
  {
    id: "seion",
    label: "Seion",
    title: "Seion · 46 huruf dasar",
    description: "Hiragana dasar tanpa tanda bunyi.",
    columns: 5,
    rows: kanaRows,
  },
  {
    id: "dakuon",
    label: "Dakuon",
    title: "Dakuon · 20 bunyi bersuara",
    description: "Tambahan tanda dakuten (゛) mengubah bunyi huruf.",
    columns: 5,
    rows: [
      [["が", "ga"], ["ぎ", "gi"], ["ぐ", "gu"], ["げ", "ge"], ["ご", "go"]],
      [["ざ", "za"], ["じ", "ji"], ["ず", "zu"], ["ぜ", "ze"], ["ぞ", "zo"]],
      [["だ", "da"], ["ぢ", "ji"], ["づ", "zu"], ["で", "de"], ["ど", "do"]],
      [["ば", "ba"], ["び", "bi"], ["ぶ", "bu"], ["べ", "be"], ["ぼ", "bo"]],
    ],
  },
  {
    id: "handakuon",
    label: "Handakuon",
    title: "Handakuon · 5 bunyi p",
    description: "Tanda handakuten (゜) mengubah baris は menjadi bunyi p.",
    columns: 5,
    rows: [[["ぱ", "pa"], ["ぴ", "pi"], ["ぷ", "pu"], ["ぺ", "pe"], ["ぽ", "po"]]],
  },
  {
    id: "youon",
    label: "Youon",
    title: "Youon · 33 bunyi gabungan",
    description: "Gabungkan kana berakhiran i dengan ゃ, ゅ, atau ょ kecil.",
    columns: 3,
    rows: [
      [["きゃ", "kya"], ["きゅ", "kyu"], ["きょ", "kyo"]],
      [["しゃ", "sha"], ["しゅ", "shu"], ["しょ", "sho"]],
      [["ちゃ", "cha"], ["ちゅ", "chu"], ["ちょ", "cho"]],
      [["にゃ", "nya"], ["にゅ", "nyu"], ["にょ", "nyo"]],
      [["ひゃ", "hya"], ["ひゅ", "hyu"], ["ひょ", "hyo"]],
      [["みゃ", "mya"], ["みゅ", "myu"], ["みょ", "myo"]],
      [["りゃ", "rya"], ["りゅ", "ryu"], ["りょ", "ryo"]],
      [["ぎゃ", "gya"], ["ぎゅ", "gyu"], ["ぎょ", "gyo"]],
      [["じゃ", "ja"], ["じゅ", "ju"], ["じょ", "jo"]],
      [["びゃ", "bya"], ["びゅ", "byu"], ["びょ", "byo"]],
      [["ぴゃ", "pya"], ["ぴゅ", "pyu"], ["ぴょ", "pyo"]],
    ],
  },
].map((group) => ({
  ...group,
  system: "hiragana",
  items: group.rows.flat().filter(Boolean).map(([kana, romaji]) => ({
    kana,
    romaji,
    system: "hiragana",
    groupId: group.id,
    groupLabel: group.label,
    parts: group.id === "youon"
      ? [
          { kana: kana[0], transform: "translate(2 2) scale(0.72)" },
          { kana: kana[1], transform: "translate(57 50) scale(0.45)" },
        ]
      : null,
  })),
}));
const katakanaGroups = kanaGroups.map((group) => {
  const convertKana = (kana) => [...kana].map((character) =>
    String.fromCodePoint(character.codePointAt(0) + 0x60)).join("");
  const rows = group.rows.map((row) => row.map((entry) =>
    entry ? [convertKana(entry[0]), entry[1]] : null));
  return {
    ...group,
    system: "katakana",
    rows,
    items: group.items.map((item) => ({
      ...item,
      kana: convertKana(item.kana),
      system: "katakana",
      parts: item.parts
        ? item.parts.map((part) => ({ ...part, kana: convertKana(part.kana) }))
        : null,
    })),
  };
});
let activeGroups = kanaGroups;
let allKana = activeGroups.flatMap((group) => group.items);
let activeSystem = "hiragana";
const quizRangeStart = document.querySelector("#quiz-range-start");
const quizRangeEnd = document.querySelector("#quiz-range-end");
const hiraganaStrokeData = window.hiraganaStrokeData;
const views = [...document.querySelectorAll(".view")];
let currentKanaIndex = 0;
let displayedKanaIndex = -1;
let displayedKanaSystem = null;
let quizQuestions = [];
let quizPool = [];
let quizIndex = 0;
let score = 0;
let answered = false;
let quizFinished = false;

function showView(id) {
  views.forEach((view) => view.classList.toggle("active", view.id === id));
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (id === "write-view") {
    if (displayedKanaIndex !== currentKanaIndex || displayedKanaSystem !== activeSystem) {
      updateWritingTarget();
    }
    resizeCanvas();
  }
}

function navigateToView(id) {
  if (!views.some((view) => view.id === id)) return;
  if (document.querySelector(".view.active")?.id === id) return;
  window.history.pushState(
    { nihongoApp: true, view: id, system: activeSystem },
    "",
    window.location.href,
  );
  showView(id);
}

window.history.replaceState(
  { nihongoApp: true, view: "home-view", system: activeSystem },
  "",
  window.location.href,
);
window.addEventListener("popstate", (event) => {
  const state = event.state;
  if (
    !state?.nihongoApp
    || !views.some((view) => view.id === state.view)
    || !["hiragana", "katakana"].includes(state.system)
  ) return;
  if (state.system !== activeSystem) selectKanaSystem(state.system);
  showView(state.view);
});

function selectKanaSystem(system) {
  activeSystem = system;
  activeGroups = system === "katakana" ? katakanaGroups : kanaGroups;
  allKana = activeGroups.flatMap((group) => group.items);
  updateQuizRangeOptions();
  currentKanaIndex = 0;
  document.querySelector("#lesson-name").textContent = `${system}.`;
  document.querySelector("#lesson-description").textContent =
    `Belajar huruf dasar, tanda bunyi, dan kombinasi ${system} dengan cara yang cocok buatmu.`;
  document.querySelectorAll("[data-system-name]").forEach((element) => {
    element.textContent = system;
  });
  const bigKana = document.querySelector("#big-kana");
  bigKana.firstChild.textContent = system === "hiragana" ? "あ" : "ア";
  bigKana.querySelector("span").textContent = system === "hiragana" ? "い" : "イ";
  document.querySelector("#letters-choice-icon").textContent = system === "hiragana" ? "あ" : "ア";
  document.querySelector("#kana-group-tabs").replaceChildren();
  activeGroups.forEach((group, index) => {
    const tab = document.createElement("button");
    tab.className = "kana-group-tab";
    tab.type = "button";
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(index === 0));
    tab.setAttribute("aria-controls", "kana-table");
    tab.innerHTML = `${group.label}<span>${group.items.length}</span>`;
    tab.addEventListener("click", () => renderKanaGroup(group, tab));
    document.querySelector("#kana-group-tabs").append(tab);
  });
  if (system === "hiragana") {
    const rulesTab = document.createElement("button");
    rulesTab.className = "kana-group-tab";
    rulesTab.type = "button";
    rulesTab.setAttribute("role", "tab");
    rulesTab.setAttribute("aria-selected", "false");
    rulesTab.setAttribute("aria-controls", "pronunciation-rules");
    rulesTab.innerHTML = "Aturan ん<span>3</span>";
    rulesTab.addEventListener("click", () => renderPronunciationRules(rulesTab));
    document.querySelector("#kana-group-tabs").append(rulesTab);
  }
  renderKanaGroup(activeGroups[0], document.querySelector(".kana-group-tab"));
}

document.querySelector("#hiragana-card").addEventListener("click", () => {
  selectKanaSystem("hiragana");
  navigateToView("menu-view");
});
document.querySelector("#katakana-card").addEventListener("click", () => {
  selectKanaSystem("katakana");
  navigateToView("menu-view");
});
document.querySelector("#home-button").addEventListener("click", () => navigateToView("home-view"));
document.querySelector("#home-link").addEventListener("click", (event) => {
  event.preventDefault();
  navigateToView("home-view");
});
document.querySelectorAll(".back-link").forEach((button) => {
  button.addEventListener("click", () => window.history.back());
});
document.querySelectorAll("[data-view]:not(.back-link)").forEach((button) => {
  button.addEventListener("click", () => {
    const destination = button.dataset.view;
    if (destination === "quiz-view") showQuizSetup();
    navigateToView(destination);
  });
});

const table = document.querySelector("#kana-table");
const detailKana = document.querySelector("#detail-kana");
const detailRomaji = document.querySelector("#detail-romaji");
const detailHint = document.querySelector("#detail-hint");
const groupTabs = document.querySelector("#kana-group-tabs");
const pronunciationRules = document.querySelector("#pronunciation-rules");
const kanaTableNote = document.querySelector("#kana-table-note");

function renderKanaGroup(group, selectedTab) {
  groupTabs.querySelectorAll(".kana-group-tab").forEach((tab) => tab.setAttribute("aria-selected", String(tab === selectedTab)));
  document.querySelector("#kana-detail").classList.remove("hidden");
  pronunciationRules.classList.add("hidden");
  kanaTableNote.classList.remove("hidden");
  table.classList.remove("hidden");
  document.querySelector("#kana-group-title").textContent = group.title;
  document.querySelector("#kana-group-description").textContent = activeSystem === "katakana"
    ? group.description.replace(/Hiragana/g, "Katakana").replace("は", "ハ")
      .replace("ゃ", "ャ").replace("ゅ", "ュ").replace("ょ", "ョ")
    : group.description;
  document.querySelector("#kana-count").textContent = `${group.items.length} ${group.id === "youon" ? "BUNYI" : "HURUF"}`;
  table.style.gridTemplateColumns = `repeat(${group.columns}, minmax(75px, 1fr))`;
  table.style.minWidth = group.columns === 3 ? "280px" : "580px";
  table.replaceChildren();

  group.rows.forEach((row) => row.forEach((entry) => {
    if (!entry) {
      const empty = document.createElement("span");
      empty.className = "kana-cell empty";
      table.append(empty);
      return;
    }
    const [kana, romaji] = entry;
    const cell = document.createElement("button");
    cell.className = "kana-cell";
    cell.type = "button";
    cell.setAttribute("aria-label", `${kana}, ${romaji}`);
    cell.innerHTML = `<span class="kana">${kana}</span><span class="romaji">${romaji}</span>`;
    cell.addEventListener("click", () => {
      table.querySelectorAll(".kana-cell").forEach((item) => item.classList.remove("selected"));
      cell.classList.add("selected");
      detailKana.textContent = kana;
      detailRomaji.textContent = romaji;
      detailHint.textContent = `${activeSystem === "hiragana" ? "Hiragana" : "Katakana"} ${romaji} · ucapkan “${romaji}”`;
    });
    table.append(cell);
  }));

  const firstKana = group.items[0];
  table.querySelector(".kana-cell:not(.empty)").classList.add("selected");
  detailKana.textContent = firstKana.kana;
  detailRomaji.textContent = firstKana.romaji;
  detailHint.textContent = `${activeSystem === "hiragana" ? "Hiragana" : "Katakana"} ${firstKana.romaji} · ucapkan “${firstKana.romaji}”`;
}

function renderPronunciationRules(selectedTab) {
  groupTabs.querySelectorAll(".kana-group-tab").forEach((tab) => tab.setAttribute("aria-selected", String(tab === selectedTab)));
  document.querySelector("#kana-detail").classList.add("hidden");
  table.classList.add("hidden");
  pronunciationRules.classList.remove("hidden");
  kanaTableNote.classList.add("hidden");
  document.querySelector("#kana-group-title").textContent = "Aturan pengucapan ん";
  document.querySelector("#kana-group-description").textContent = "Tiga bunyi ん yang menyesuaikan suara setelahnya.";
  document.querySelector("#kana-count").textContent = "3 ATURAN";
}

selectKanaSystem("hiragana");

function speakJapanese(text, statusElement) {
  if (!("speechSynthesis" in window)) {
    if (statusElement) statusElement.textContent = "Fitur audio tidak tersedia di browser ini.";
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.rate = 0.75;
  if (statusElement && statusElement.id === "pronunciation-audio-status") {
    const message = `Memutar contoh ${text}...`;
    statusElement.textContent = message;
    utterance.onend = () => {
      if (statusElement.textContent === message) statusElement.textContent = "";
    };
    utterance.onerror = () => {
      if (statusElement.textContent === message) statusElement.textContent = "Audio tidak dapat diputar.";
    };
  }
  window.speechSynthesis.speak(utterance);
}

document.querySelector("#speak-button").addEventListener("click", () => {
  speakJapanese(detailKana.textContent, detailHint);
});
document.querySelectorAll(".pronunciation-example").forEach((button) => {
  button.addEventListener("click", () => {
    speakJapanese(button.dataset.speak, document.querySelector("#pronunciation-audio-status"));
  });
});

const quizSetup = document.querySelector("#quiz-setup");
const quizCard = document.querySelector("#quiz-card");
const quizScore = document.querySelector("#quiz-score");
const quizQuestionCount = document.querySelector("#quiz-question-count");

function updateQuizRangeOptions() {
  if (!quizRangeStart || !quizRangeEnd) return;
  const hadStart = quizRangeStart.value !== "";
  const hadEnd = quizRangeEnd.value !== "";
  const previousStart = Number(quizRangeStart.value);
  const previousEnd = Number(quizRangeEnd.value);
  [quizRangeStart, quizRangeEnd].forEach((select) => {
    select.replaceChildren(...allKana.map((item, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = `${index + 1}. ${item.kana} (${item.romaji})`;
      return option;
    }));
  });
  const start = hadStart && Number.isInteger(previousStart) && previousStart < allKana.length ? previousStart : 0;
  const end = hadEnd && Number.isInteger(previousEnd) && previousEnd < allKana.length
    ? Math.max(start, previousEnd)
    : Math.min(start + 9, allKana.length - 1);
  quizRangeStart.value = String(start);
  quizRangeEnd.value = String(end);
}

quizRangeStart.addEventListener("change", () => {
  if (Number(quizRangeStart.value) > Number(quizRangeEnd.value)) {
    quizRangeEnd.value = quizRangeStart.value;
  }
});
quizRangeEnd.addEventListener("change", () => {
  if (Number(quizRangeEnd.value) < Number(quizRangeStart.value)) {
    quizRangeStart.value = quizRangeEnd.value;
  }
});

function showQuizSetup() {
  quizSetup.classList.remove("hidden");
  quizCard.classList.add("hidden");
  quizScore.classList.add("hidden");
  document.querySelector("#quiz-counter").classList.add("hidden");
}

function startQuiz() {
  const start = Number(quizRangeStart.value);
  const end = Number(quizRangeEnd.value);
  const count = Number(quizQuestionCount.value);
  quizPool = allKana.slice(start, end + 1);
  if (!quizPool.length || !quizSetup.reportValidity()) return;
  if (start > end) {
    quizRangeEnd.value = String(start);
    return;
  }

  quizQuestions = [];
  let remaining = [];
  let previousKana = null;
  let previousType = Math.random() < 0.5 ? "kana-to-romaji" : "romaji-to-kana";
  for (let index = 0; index < count; index += 1) {
    if (!remaining.length) {
      remaining = [...quizPool]
        .filter((item) => quizPool.length === 1 || item !== previousKana)
        .sort(() => Math.random() - 0.5);
    }
    const kana = remaining.pop();
    const type = previousType === "kana-to-romaji" ? "romaji-to-kana" : "kana-to-romaji";
    quizQuestions.push({ kana, type });
    previousKana = kana;
    previousType = type;
  }
  quizIndex = 0;
  score = 0;
  quizFinished = false;
  document.querySelector("#score").textContent = score;
  quizSetup.classList.add("hidden");
  quizCard.classList.remove("hidden");
  quizScore.classList.remove("hidden");
  document.querySelector("#quiz-counter").classList.remove("hidden");
  renderQuestion();
}

quizSetup.addEventListener("submit", (event) => {
  event.preventDefault();
  startQuiz();
});

function renderQuestion() {
  answered = false;
  const question = quizQuestions[quizIndex];
  const isKanaPrompt = question.type === "kana-to-romaji";
  document.querySelector("#quiz-counter").textContent = `SOAL ${quizIndex + 1} / ${quizQuestions.length}`;
  document.querySelector("#quiz-progress").style.width = `${((quizIndex + 1) / quizQuestions.length) * 100}%`;
  const prompt = document.querySelector("#quiz-kana");
  prompt.textContent = isKanaPrompt ? question.kana.kana : question.kana.romaji;
  prompt.classList.toggle("romaji-prompt", !isKanaPrompt);
  document.querySelector("#quiz-prompt").textContent = isKanaPrompt
    ? "Pilih romaji yang sesuai dengan huruf ini."
    : "Pilih huruf Jepang yang sesuai dengan romaji ini.";
  document.querySelector("#quiz-feedback").textContent = "";
  document.querySelector("#quiz-feedback").className = "quiz-feedback";
  const nextButton = document.querySelector("#next-question");
  nextButton.classList.add("hidden");
  nextButton.textContent = quizIndex === quizQuestions.length - 1 ? "Lihat hasil" : "Lanjut →";

  const correctChoices = isKanaPrompt
    ? [question.kana]
    : quizPool.filter((item) => item.romaji === question.kana.romaji);
  const correctKana = new Set(correctChoices.map((item) => item.kana));
  const distractorPool = quizPool
    .filter((item) => !correctKana.has(item.kana))
    .filter((item, index, items) =>
      isKanaPrompt ? items.findIndex((candidate) => candidate.romaji === item.romaji) === index : true);
  const distractors = distractorPool
    .sort(() => Math.random() - 0.5)
    .slice(0, 4 - correctChoices.length);
  const choices = [...correctChoices, ...distractors].sort(() => Math.random() - 0.5);
  const answerGrid = document.querySelector("#answer-grid");
  answerGrid.replaceChildren();
  choices.forEach((choice) => {
    const button = document.createElement("button");
    button.className = "answer-button";
    button.type = "button";
    button.textContent = isKanaPrompt ? choice.romaji : choice.kana;
    button.dataset.correct = String(choice.romaji === question.kana.romaji);
    button.addEventListener("click", () => selectAnswer(button, choice, question));
    answerGrid.append(button);
  });
}

function selectAnswer(button, choice, question) {
  if (answered) return;
  answered = true;
  const isCorrect = choice.romaji === question.kana.romaji;
  document.querySelectorAll(".answer-button").forEach((answer) => {
    answer.disabled = true;
    if (answer.dataset.correct === "true") answer.classList.add("correct");
  });
  const feedback = document.querySelector("#quiz-feedback");
  if (isCorrect) {
    score += 1;
    button.classList.add("correct");
    feedback.textContent = "Betul! Wah, makin hafal nih.";
    feedback.classList.add("good");
  } else {
    button.classList.add("incorrect");
    feedback.textContent = `Belum tepat. ${question.kana.kana} dibaca “${question.kana.romaji}”.`;
    feedback.classList.add("bad");
  }
  document.querySelector("#score").textContent = score;
  document.querySelector("#next-question").classList.remove("hidden");
}

document.querySelector("#next-question").addEventListener("click", () => {
  if (quizFinished) {
    startQuiz();
    return;
  }
  if (quizIndex < quizQuestions.length - 1) {
    quizIndex += 1;
    renderQuestion();
    return;
  }
  quizFinished = true;
  document.querySelector("#quiz-kana").textContent = score === quizQuestions.length ? "やった！" : `${score}/${quizQuestions.length}`;
  document.querySelector("#quiz-kana").classList.remove("romaji-prompt");
  document.querySelector("#quiz-prompt").textContent = score === quizQuestions.length ? "Sempurna! Semua jawabanmu benar." : "Latihan selesai. Coba lagi untuk makin hafal!";
  document.querySelector("#answer-grid").replaceChildren();
  document.querySelector("#quiz-feedback").textContent = "Setiap latihan bikin kamu selangkah lebih dekat.";
  document.querySelector("#quiz-feedback").className = "quiz-feedback good";
  document.querySelector("#next-question").textContent = "Ulangi kuis ↻";
});

const canvas = document.querySelector("#writing-canvas");
const context = canvas.getContext("2d");
let isDrawing = false;
let canvasHasInk = false;
let currentStrokeIndex = 0;
let strokePlaybackTimer = null;
let strokeIsPlaying = false;

function resizeCanvas() {
  if (!canvas) return;
  const bounds = canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  const ratio = window.devicePixelRatio || 1;
  const previous = canvasHasInk ? canvas.toDataURL() : null;
  canvas.width = Math.round(bounds.width * ratio);
  canvas.height = Math.round(bounds.height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.lineWidth = 5;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "#526d5b";
  if (previous) {
    const image = new Image();
    image.onload = () => context.drawImage(image, 0, 0, bounds.width, bounds.height);
    image.src = previous;
  }
}

function updateWritingTarget() {
  const item = allKana[currentKanaIndex];
  displayedKanaIndex = currentKanaIndex;
  displayedKanaSystem = activeSystem;
  document.querySelector("#writing-target").textContent = item.kana;
  document.querySelector("#writing-romaji").textContent = item.romaji;
  document.querySelector("#writing-family").value = item.groupId;
  document.querySelector("#writing-count").textContent = `${currentKanaIndex + 1} / ${allKana.length}`;
  stopStrokePlayback();
  currentStrokeIndex = 0;
  clearCanvas();
  renderStrokeOrder();
}

function clearCanvas() {
  const bounds = canvas.getBoundingClientRect();
  context.clearRect(0, 0, bounds.width, bounds.height);
  canvasHasInk = false;
}

function pointerPosition(event) {
  const bounds = canvas.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

function getKanaStrokes(item) {
  if (item.system !== "hiragana") return [];
  if (!item.parts) return hiraganaStrokeData[item.kana];
  let number = 0;
  return item.parts.flatMap((part) => hiraganaStrokeData[part.kana].map((stroke) => ({
    ...stroke,
    number: ++number,
    transform: part.transform,
  })));
}

function renderStrokeOrder() {
  const item = allKana[currentKanaIndex];
  const strokes = getKanaStrokes(item);
  const guide = document.querySelector("#stroke-order-guide");
  const hasStrokeGuide = strokes.length > 0;
  guide.replaceChildren();
  guide.setAttribute("aria-label", hasStrokeGuide
    ? `Urutan ${strokes.length} guratan untuk ${item.kana}`
    : `Panduan guratan belum tersedia untuk ${item.kana}`);
  document.querySelector(".canvas-guide").textContent = hasStrokeGuide ? "URUTAN GURATAN" : "AREA MENULIS";
  document.querySelector(".canvas-tip").textContent = hasStrokeGuide
    ? "Ikuti angka dan garis yang menyala, lalu coba tulis."
    : "Latihan menulis bebas—tulis katakana langsung di kotak.";
  document.querySelector(".stroke-attribution").classList.toggle("hidden", !hasStrokeGuide);
  canvas.setAttribute("aria-label", `Area untuk menulis ${activeSystem} ${item.kana}`);
  const svgNamespace = "http://www.w3.org/2000/svg";

  strokes.forEach((stroke, index) => {
    const path = document.createElementNS(svgNamespace, "path");
    path.setAttribute("d", stroke.path);
    if (stroke.transform) path.setAttribute("transform", stroke.transform);
    path.classList.add("stroke-order-path");
    if (index < currentStrokeIndex) path.classList.add("complete");
    if (index === currentStrokeIndex) {
      path.classList.add("current");
      const length = path.getTotalLength();
      path.style.setProperty("--stroke-length", `${length}`);
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = `${length}`;
      requestAnimationFrame(() => path.classList.add("is-drawing"));
    }
    guide.append(path);

    const marker = document.createElementNS(svgNamespace, "g");
    marker.classList.add("stroke-marker");
    if (index < currentStrokeIndex) marker.classList.add("complete");
    if (index === currentStrokeIndex) marker.classList.add("current");
    marker.setAttribute("transform", `${stroke.transform || ""} translate(${stroke.start[0]} ${stroke.start[1]})`);
    const circle = document.createElementNS(svgNamespace, "circle");
    circle.setAttribute("r", "4.5");
    const number = document.createElementNS(svgNamespace, "text");
    number.setAttribute("y", "0.5");
    number.textContent = String(stroke.number);
    marker.append(circle, number);
    guide.append(marker);
  });

  document.querySelector("#stroke-status").textContent = strokes.length
    ? `Garis ${currentStrokeIndex + 1} dari ${strokes.length}`
    : `Panduan guratan belum tersedia untuk ${activeSystem}.`;
  document.querySelector("#stroke-play").textContent = strokeIsPlaying ? "Ⅱ Jeda" : "▶ Putar urutan";
  document.querySelector("#stroke-play").disabled = strokes.length === 0;
  document.querySelector("#stroke-previous").disabled = strokes.length === 0 || currentStrokeIndex === 0;
  document.querySelector("#stroke-next").disabled = strokes.length === 0 || currentStrokeIndex === strokes.length - 1;
  document.querySelector("#stroke-reset").disabled = strokes.length === 0;
}

function stopStrokePlayback() {
  if (strokePlaybackTimer !== null) {
    window.clearInterval(strokePlaybackTimer);
    strokePlaybackTimer = null;
  }
  strokeIsPlaying = false;
}

function advanceStrokeOrder(step) {
  if (!getKanaStrokes(allKana[currentKanaIndex]).length) return;
  const lastStroke = getKanaStrokes(allKana[currentKanaIndex]).length - 1;
  currentStrokeIndex = Math.max(0, Math.min(lastStroke, currentStrokeIndex + step));
  renderStrokeOrder();
}

function playStrokeOrder() {
  if (!getKanaStrokes(allKana[currentKanaIndex]).length) return;
  if (strokeIsPlaying) {
    stopStrokePlayback();
    renderStrokeOrder();
    return;
  }
  const lastStroke = getKanaStrokes(allKana[currentKanaIndex]).length - 1;
  if (currentStrokeIndex === lastStroke) currentStrokeIndex = 0;
  strokeIsPlaying = true;
  renderStrokeOrder();
  strokePlaybackTimer = window.setInterval(() => {
    if (currentStrokeIndex >= lastStroke) {
      stopStrokePlayback();
      renderStrokeOrder();
      return;
    }
    currentStrokeIndex += 1;
    renderStrokeOrder();
  }, 1100);
}

canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  const point = pointerPosition(event);
  context.beginPath();
  context.moveTo(point.x, point.y);
  context.lineTo(point.x + 0.1, point.y + 0.1);
  context.stroke();
  isDrawing = true;
  canvasHasInk = true;
});
canvas.addEventListener("pointermove", (event) => {
  if (!isDrawing) return;
  const point = pointerPosition(event);
  context.lineTo(point.x, point.y);
  context.stroke();
});
function stopDrawing() { isDrawing = false; }
canvas.addEventListener("pointerup", stopDrawing);
canvas.addEventListener("pointercancel", stopDrawing);
document.querySelector("#clear-canvas").addEventListener("click", () => {
  clearCanvas();
});
document.querySelector("#stroke-previous").addEventListener("click", () => advanceStrokeOrder(-1));
document.querySelector("#stroke-next").addEventListener("click", () => advanceStrokeOrder(1));
document.querySelector("#stroke-play").addEventListener("click", playStrokeOrder);
document.querySelector("#stroke-reset").addEventListener("click", () => {
  stopStrokePlayback();
  currentStrokeIndex = 0;
  renderStrokeOrder();
});
document.querySelector("#writing-family").addEventListener("change", (event) => {
  const firstInGroup = allKana.findIndex((item) => item.groupId === event.target.value);
  if (firstInGroup < 0) return;
  currentKanaIndex = firstInGroup;
  updateWritingTarget();
});
document.querySelector("#previous-kana").addEventListener("click", () => {
  currentKanaIndex = (currentKanaIndex - 1 + allKana.length) % allKana.length;
  updateWritingTarget();
});
document.querySelector("#next-kana").addEventListener("click", () => {
  currentKanaIndex = (currentKanaIndex + 1) % allKana.length;
  updateWritingTarget();
});
window.addEventListener("resize", resizeCanvas);
renderStrokeOrder();
