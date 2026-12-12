import {dailyTotal, dayBounds, roundSize} from "./plan.mjs";
import {dueQueue, dueTime, reviewStats, scheduleAnswer} from "./review.mjs";

const $ = (id) => document.getElementById(id);
const number = new Intl.NumberFormat("zh-CN");
const reviewDate = new Intl.DateTimeFormat("zh-CN", {month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit"});
const storageKey = "shici-worddeck-v1";
let state = {autoplay: false, selected: "cet4", progress: {}, custom: [], random: {}, haptics: true, sound: false};

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) state = {...state, ...JSON.parse(saved)};
  delete state.focusMode;
} catch {
  document.querySelector("footer span").textContent = "当前浏览器无法读取已保存的进度";
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    document.querySelector("footer span").textContent = "当前浏览器无法保存进度";
    return false;
  }
}

const dataset = new Map();
let decks = [];
let deck;
let words = [];
let queue = [];
let current;
let cursor = 0;
let mode = "learn";
let flipped = false;
let history = [];
let status = "loading";
let transitionTimer;
let loadSequence = 0;
let dragging;
let transitioning = false;
let emptyHandler;
let flipMotion;
let audioContext;
let pronunciationIndex;
let pronunciationRequest;
let displayedPronunciation;
let activeRecording;
let reviewTimer;
let lastSchedule;

const goalKey = "shici-daily-goal";
let goal = 20;
let goalSaved = true;
function readGoal() {
  try {
    const value = Number(localStorage.getItem(goalKey));
    goal = Number.isInteger(value) && value >= 1 && value <= 999 ? value : 20;
  } catch {}
}
readGoal();
for (const records of Object.values(state.progress)) {
  for (const record of Object.values(records)) {
    if (record?.first === undefined && record?.card?.[7] === 1) record.first = record.card[1];
  }
}
function renderPlan(done) {
  $("dailyCount").textContent = "今日新词 " + done + " / " + goal;
  $("dailyMeter").max = goal;
  $("dailyMeter").value = Math.min(goal, done);
  $("goalNote").textContent = goalSaved ? (done >= goal ? "今日已达标" : "还差 " + (goal - done) + " 词") + " · 各词库合计，复习另计" : "当前浏览器无法保存目标";
  if (!$("customGoal").hidden) return;
  const menu = $("goal");
  menu.querySelector("[data-extra]")?.remove();
  if (![...menu.options].some(option => option.value === String(goal))) {
    const option = new Option(goal + " 词", String(goal));
    option.dataset.extra = "";
    menu.insertBefore(option, menu.lastElementChild);
  }
  menu.value = String(goal);
}
function setGoal(value) {
  goal = value;
  try { localStorage.setItem(goalKey, String(goal)); goalSaved = true; }
  catch { goalSaved = false; }
  $("customGoal").hidden = true;
  updateHome();
}
$("goal").onchange = event => {
  if (event.target.value !== "custom") return setGoal(Number(event.target.value));
  $("customGoal").hidden = false;
  $("goalValue").value = goal;
  $("goalValue").focus();
  $("goalValue").select();
};
$("customGoal").onsubmit = event => {
  event.preventDefault();
  setGoal($("goalValue").valueAsNumber);
};
$("cancelGoal").onclick = () => {
  $("customGoal").hidden = true;
  updateHome();
};
window.addEventListener("storage", event => {
  if (event.key !== goalKey) return;
  readGoal();
  if (!$("home").hidden) updateHome();
});
let elapsed = 0;
let startedAt;
let quietTimer;

function trackTime() {
  const now = performance.now();
  if (startedAt !== undefined) elapsed += now - startedAt;
  const paused = document.hidden || $("study").hidden || !current || document.querySelector("dialog[open]");
  startedAt = paused ? undefined : now;
}

function wakeControls() {
  clearTimeout(quietTimer);
  document.body.classList.remove("resting");
  if (document.body.classList.contains("focus")) {
    quietTimer = setTimeout(() => document.body.classList.add("resting"), 4000);
  }
}

function applyFocus() {
  document.documentElement.classList.toggle("studying", !$("study").hidden);
  document.body.classList.toggle("focus", !$("study").hidden);
  wakeControls();
  window.scrollTo(0, 0);
}

function renderBatch() {
  const length = queue.length;
  const complete = length > 0 && cursor >= length;
  $("roundName").textContent = deck.tag + (mode === "review" ? " · 复习" : " · 新词");
  const previousRemaining = $("remaining").textContent;
  $("remaining").textContent = length ? "剩 " + Math.max(0, length - cursor) + " 词" : "";
  if (previousRemaining && previousRemaining !== $("remaining").textContent && !reducedMotion.matches) {
    $("remaining").animate?.([{transform: "translateY(-3px)", opacity: .45}, {transform: "none", opacity: 1}], {duration: 180, easing: "ease-out"});
  }
  $("roundProgress").max = length || 1;
  $("roundProgress").value = Math.min(cursor, length);
  $("focusUndo").disabled = !history.length;
  $("summary").hidden = !complete;
  $("endRound").hidden = !complete;
  $("actions").hidden = !current;
  if (!complete) return false;

  const known = history.filter(item => item.mark === 2).length;
  const done = dailyTotal(state.progress);
  $("word").textContent = mode === "learn" && done === goal ? "今日目标达成" : "本轮完成";
  $("roundGoal").textContent = "今日新词 " + done + " / " + goal + (done >= goal ? " · 已达标" : " · 还差 " + (goal - done) + " 词");
  $("word").classList.add("long");
  $("roundStats").textContent = "共 " + length + " 词　记得 " + known + "　忘了 " + (length - known);
  const seconds = Math.floor(elapsed / 1000);
  $("roundTime").textContent = "用时 " + Math.floor(seconds / 60) + " 分 " + seconds % 60 + " 秒";
  const due = reviewStats(progress()).due;
  const unseen = words.some(([word]) => !Object.hasOwn(progress(), word));
  if (due || unseen) {
    const next = due ? "review" : "learn";
    showEmptyAction(due ? "复习到期词 · " + due : done >= goal ? "加练新词" : "继续学习", () => startRound(next));
  } else {
    const time = reviewStats(progress()).nextDue;
    if (Number.isFinite(time)) $("roundTime").textContent += " · 下次到期 " + reviewDate.format(time);
  }
  return true;
}

const symbols = {
  cet4: "4",
  cet6: "6",
  ky: "school",
  ielts: "language",
  toefl: "flight_takeoff",
  daily: "translate"
};

function materialSymbol(name) {
  const glyph = document.createElement("span");
  glyph.className = "mi mi-" + name;
  glyph.setAttribute("aria-hidden", "true");
  return glyph;
}

function progress() {
  return state.progress[deck.id] ??= {};
}

function recordsFor(id) {
  return state.progress[id] ?? {};
}

function nextRefresh(time) {
  clearTimeout(reviewTimer);
  time = Math.min(time, dayBounds()[1]);
  const delay = Math.max(250, Math.min(2_147_483_647, time - Date.now()));
  reviewTimer = setTimeout(refreshAvailability, delay);
}

function refreshAvailability() {
  if (!$("home").hidden) updateHome();
  else if (!transitioning && status === "ready") {
    if (current) refreshDueCount();
    else draw();
  }
}

function listDecks(stats) {
  const focused = document.activeElement?.dataset.deckId;
  $("decks").replaceChildren();
  for (const item of decks) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "deck";
    button.dataset.deckId = item.id;

    const symbol = document.createElement("span");
    symbol.className = "deck-symbol";
    symbol.setAttribute("aria-hidden", "true");
    const glyph = symbols[item.id] ?? "menu_book";
    if (/^\d$/.test(glyph)) symbol.textContent = glyph;
    else symbol.append(materialSymbol(glyph));

    const title = document.createElement("span");
    title.className = "deck-label";
    title.textContent = item.name;

    const count = document.createElement("span");
    count.className = "deck-meta";
    const {known, missed, due} = stats.get(item.id);
    const detail = due ? " · " + number.format(due) + " 词到期" : known || missed ? " · 已练 " + number.format(known + missed) : "";
    count.textContent = number.format(item.count) + " 词" + detail;

    const info = document.createElement("span");
    info.append(title, count);
    button.append(symbol, info);
    button.addEventListener("click", () => enterStudy(item.id));
    $("decks").append(button);
    if (focused === item.id) button.focus({preventScroll: true});
  }
}

function updateHome() {
  const featured = decks.find((item) => item.id === state.selected) ?? decks[0];
  if (!featured) return;
  const now = new Date();
  const stats = new Map(decks.map((item) => [item.id, reviewStats(recordsFor(item.id), now)]));
  const {known, missed} = stats.get(featured.id);
  const reviewDeck = stats.get(featured.id).due ? featured : decks.find((item) => stats.get(item.id).due);
  const due = reviewDeck ? stats.get(reviewDeck.id).due : 0;
  const done = dailyTotal(state.progress, now);
  renderPlan(done);
  $("resume").disabled = false;
  $("resume").textContent = done >= goal ? "加练新词" : known || missed ? "继续学习" : "开始学习";
  $("resume").onclick = () => enterStudy(featured.id);
  $("quickReview").hidden = due === 0;
  $("quickReview").textContent = "到期复习 · " + number.format(due);
  $("quickReview").onclick = reviewDeck ? () => enterStudy(reviewDeck.id, "review") : null;
  if (reviewDeck) $("quickReview").setAttribute("aria-label", reviewDeck.name + "到期复习 " + number.format(due) + " 词");
  const deckProgress = known || missed ? " · 已练 " + number.format(known + missed) + " / " + number.format(featured.count) : " · " + number.format(featured.count) + " 词";
  const earliest = Math.min(...Array.from(stats.values(), (value) => value.nextDue));
  let reviewHint = "";
  if (reviewDeck && reviewDeck !== featured) reviewHint = " · 可复习" + reviewDeck.name;
  if (!reviewDeck && Number.isFinite(earliest)) reviewHint = " · 下次到期 " + reviewDate.format(earliest);
  $("homeStatus").textContent = featured.name + deckProgress + reviewHint;
  nextRefresh(earliest);
  listDecks(stats);
}

async function showHome(focus = false) {
  const study = $("study");
  if (study.classList.contains("leaving")) return;
  const panel = document.querySelector("dialog[open]");
  if (panel) await closePanel(panel);
  if (!study.hidden && focus) {
    stopRecording();
    study.inert = true;
    await exitMotion(study);
    study.inert = false;
    if (location.hash === "#study") return;
  }
  loadSequence++;
  cancelMotion();
  stopRecording();
  $("study").hidden = true;
  $("home").hidden = false;
  applyFocus();
  trackTime();
  updateHome();
  if (focus) {
    window.scrollTo(0, 0);
    $("homeTitle").focus({preventScroll: true});
  }
}

function enterStudy(id, nextMode = "learn", updateHistory = true) {
  if (!decks.some((item) => item.id === id)) return;
  if (updateHistory) window.history.pushState({id, mode: nextMode}, "", "#study");
  $("home").hidden = true;
  $("study").hidden = false;
  applyFocus();
  loadPronunciations();
  selectDeck(id, nextMode);
  window.scrollTo(0, 0);
  $("study").focus({preventScroll: true});
}

async function readData(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error("词库加载失败");
  return response.json();
}

function loadPronunciations() {
  if (pronunciationRequest || pronunciationIndex) return;
  pronunciationRequest = readData("data/pronunciations.json")
    .then((entries) => { pronunciationIndex = entries; })
    .catch(() => {})
    .finally(() => {
      pronunciationRequest = undefined;
      if (!$("study").hidden) renderPronunciation(true);
    });
}

const recordingBase = "https://upload.wikimedia.org/wikipedia/commons/";
const accentLabels = {uk: "英音", us: "美音", other: "录音"};

function stopRecording() {
  if (!activeRecording) return;
  const {audio, button} = activeRecording;
  activeRecording = undefined;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  button.setAttribute("aria-pressed", "false");
}

function renderPronunciation(force = false) {
  const word = current?.[0];
  if (!force && displayedPronunciation === word) return;
  displayedPronunciation = word;
  stopRecording();
  $("audioSource").hidden = true;
  $("audioStatus").textContent = "";
  $("recordings").replaceChildren();
  if (!word) return;
  if (!pronunciationIndex) {
    $("audioStatus").textContent = pronunciationRequest ? "正在载入录音索引" : "录音索引加载失败";
    if (!pronunciationRequest) {
      const retry = document.createElement("button");
      retry.type = "button";
      retry.textContent = "重试";
      retry.onclick = () => { loadPronunciations(); renderPronunciation(true); };
      $("recordings").append(retry);
    }
    return;
  }
  const key = word.toLowerCase();
  const options = Object.hasOwn(pronunciationIndex, key) ? pronunciationIndex[key] : [];
  if (!options.length) {
    $("audioStatus").textContent = "暂无真人录音";
    return;
  }

  for (const option of options) {
    const label = accentLabels[option[0]];
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "播放" + label + "真人录音");
    button.append(materialSymbol("volume_up"), label);
    button.onclick = () => {
      if (activeRecording?.button === button) {
        stopRecording();
        $("audioStatus").textContent = "";
      } else playRecording(option, button);
    };
    $("recordings").append(button);
  }
  if (state.autoplay && !document.hidden && !$("study").hidden && !document.querySelector("dialog[open]")) {
    $("recordings").firstElementChild?.click();
  }
}

function playRecording([accent, mp3, filename, original], button) {
  stopRecording();
  const audio = new Audio();
  activeRecording = {audio, button};
  const label = accentLabels[accent];
  const note = $("audioStatus");
  const source = $("audioSource");
  source.href = "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(filename.replaceAll(" ", "_"));
  source.hidden = false;
  button.setAttribute("aria-pressed", "true");
  note.textContent = "正在载入" + label;
  audio.onplaying = () => {
    if (activeRecording?.audio === audio) note.textContent = "正在播放" + label;
  };
  audio.onended = () => {
    if (activeRecording?.audio !== audio) return;
    stopRecording();
    note.textContent = "";
  };
  let alternative = original && audio.canPlayType("audio/ogg") ? original : "";
  function play(path) {
    audio.src = recordingBase + path;
    audio.play().catch((error) => {
      if (activeRecording?.audio !== audio || error.name === "AbortError") return;
      if (alternative && error.name !== "NotAllowedError") {
        const next = alternative;
        alternative = "";
        play(next);
        return;
      }
      stopRecording();
      note.textContent = error.name === "NotAllowedError" ? "请轻点发音按钮播放" : "录音未能播放，请重试或打开来源";
    });
  }
  play(mp3);
}

async function selectDeck(id, nextMode = "learn") {
  const item = decks.find((entry) => entry.id === id);
  if (!item) return;
  const sequence = ++loadSequence;
  cancelMotion();
  deck = item;
  state.selected = id;
  save();
  words = [];
  queue = [];
  cursor = 0;
  history = [];
  lastSchedule = undefined;
  status = "loading";
  mode = nextMode;
  draw();

  try {
    const entries = item.entries ?? dataset.get(id) ?? await readData("data/" + id + ".json");
    dataset.set(id, entries);
    if (sequence !== loadSequence) return;
    words = entries;
    status = "ready";
    startRound(nextMode);
  } catch {
    if (sequence !== loadSequence) return;
    status = "error";
    draw();
  }
}

function startRound(nextMode) {
  if (status !== "ready") return;
  cancelMotion();
  mode = nextMode;
  if (window.history.state?.id === deck.id) window.history.replaceState({id: deck.id, mode}, "", "#study");
  history = [];
  lastSchedule = undefined;
  elapsed = 0;
  startedAt = undefined;
  $("announce").textContent = "";
  const records = progress();
  queue = mode === "review" ? dueQueue(words, records) : words.filter(([word]) => !Object.hasOwn(records, word));
  if (mode === "learn" && state.random[deck.id]) {
    for (let index = queue.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [queue[index], queue[other]] = [queue[other], queue[index]];
    }
  }
  queue = queue.slice(0, roundSize(mode, goal, dailyTotal(state.progress)));
  cursor = 0;
  flipped = false;
  draw();
}

function refreshDueCount() {
  const {due, nextDue} = reviewStats(recordsFor(deck.id));
  nextRefresh(nextDue);
  return due;
}

function draw() {
  const leftForReview = deck ? refreshDueCount() : 0;
  current = queue[cursor];
  trackTime();
  const active = Boolean(current);
  $("card").classList.toggle("active", active);
  $("card").dataset.back = String(active && flipped);
  $("pronunciation").hidden = !active;
  renderPronunciation();
  $("definition").hidden = !active || !flipped;
  $("emptyAction").hidden = true;
  $("word").classList.remove("long");
  $("cardHint").textContent = "";
  $("word").removeAttribute("lang");
  for (const id of ["forgot", "flip", "known"]) $(id).disabled = !active;
  $("flip").setAttribute("aria-pressed", String(active && flipped));
  $("flipText").textContent = flipped && active ? "看正面" : "翻面";

  if (renderBatch()) return;
  if (active) {
    const [word, phonetic, definition] = current;
    $("word").lang = "en";
    $("word").textContent = word;
    $("word").classList.toggle("long", word.length > 14);
    $("phonetic").textContent = phonetic;
    $("definition").textContent = flipped ? definition : "";
    $("definition").scrollTop = 0;
    $("cardHint").textContent = flipped ? "轻点回到正面" : "轻点查看释义";
    return;
  }

  $("word").classList.add("long");
  if (status === "loading") {
    $("word").textContent = "正在加载词库";
  } else if (status === "error") {
    $("word").textContent = "词库加载失败";
    showEmptyAction("重试", () => selectDeck(deck.id, mode));
  } else if (mode === "review") {
    $("word").textContent = leftForReview ? "还有到期词" : cursor ? "本轮复习完成" : "暂无到期的单词";
    if (leftForReview) showEmptyAction("继续复习", () => startRound("review"));
    else showEmptyAction("学习新词", () => startRound("learn"));
  } else {
    $("word").textContent = "已学完当前词库";
    if (leftForReview) showEmptyAction("到期复习", () => startRound("review"));
  }
}

function showEmptyAction(label, handler) {
  $("emptyAction").hidden = false;
  $("emptyAction").textContent = label;
  emptyHandler = handler;
}

function flipCard() {
  if (!current || transitioning) return;
  flipMotion?.cancel();
  const direction = flipped ? -1 : 1;
  if (!reducedMotion.matches && card.animate) {
    const oldFace = card.cloneNode(true);
    oldFace.removeAttribute("id");
    oldFace.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
    oldFace.inert = true;
    oldFace.style.cssText = "position:absolute;inset:0;z-index:2;pointer-events:none;";
    $("stack").append(oldFace);
    const out = oldFace.animate([
      {transform: "none"},
      {transform: "perspective(1600px) translateZ(-" + (card.offsetWidth / 2) + "px) rotateY(" + direction * 90 + "deg)"}
    ], {duration: 115, easing: "ease-in"});
    out.finished.finally(() => oldFace.remove());
    flipMotion = card.animate([
      {transform: "perspective(1600px) translateZ(-" + (card.offsetWidth / 2) + "px) rotateY(" + -direction * 90 + "deg)"},
      {transform: "none"}
    ], {delay: 115, duration: 140, fill: "backwards", easing: "ease-out"});
  }
  flipped = !flipped;
  draw();
  $("announce").textContent = flipped ? current[2] : current[0];
}

function swipeState(mark, intensity = 0, committed = false) {
  const node = $("stamp");
  node.className = "stamp" + (mark ? mark === 2 ? " good" : " bad" : "");
  node.textContent = mark ? mark === 2 ? "记得" : "不记得" : "";
  node.style.opacity = String(intensity);
  $("stack").style.setProperty("--delivery", String(intensity));
  card.dataset.mark = committed ? String(mark) : "";
  $("study").dataset.swipe = committed ? String(mark) : "";
}

function pulse(duration) {
  if (state.haptics && typeof navigator.vibrate === "function") navigator.vibrate(duration);
}

function playGradeTone(mark) {
  if (!state.sound) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    audioContext ??= new Audio();
    const audio = audioContext;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    const now = audio.currentTime;
    tone.type = "sine";
    tone.frequency.setValueAtTime(mark === 2 ? 530 : 360, now);
    tone.frequency.exponentialRampToValueAtTime(mark === 2 ? 740 : 270, now + .09);
    volume.gain.setValueAtTime(.001, now);
    volume.gain.linearRampToValueAtTime(.10, now + .013);
    volume.gain.exponentialRampToValueAtTime(.001, now + .12);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + .13);
    if (audio.state === "suspended") audio.resume().catch(() => {});
  } catch {
    // Audio can be unavailable even when the browser exposes Web Audio.
  }
}

function cancelMotion() {
  clearTimeout(transitionTimer);
  transitioning = false;
  dragging = undefined;
  flipMotion?.cancel();
  card.classList.remove("dragging", "departing");
  card.style.transform = "";
  card.style.opacity = "";
  swipeState(0);
}

function grade(mark, touch = false) {
  if (!current || transitioning) return;
  const word = current[0];
  const records = progress();
  const previous = Object.hasOwn(records, word) ? records[word] : undefined;
  history.push({word, previous, cursor, lastSchedule, mark});
  const now = new Date();
  records[word] = scheduleAnswer(previous, mark, now);
  if (previous === undefined) records[word].first = now.getTime();
  else records[word].first = previous.first ?? null;
  lastSchedule = {word, time: dueTime(records[word])};
  save();
  stopRecording();
  $("audioStatus").textContent = "";
  if (touch) pulse(19);
  playGradeTone(mark);

  function advance() {
    cancelMotion();
    cursor++;
    flipped = false;
    draw();
    if (!reducedMotion.matches && card.animate) {
      flipMotion = card.animate([{transform: "scale(.985)", opacity: .6}, {transform: "none", opacity: 1}], {duration: 175, easing: "ease-out"});
    }
    $("announce").textContent = "下次复习 " + reviewDate.format(lastSchedule.time) + "。 " + (current?.[0] ?? $("word").textContent);
  }

  if (reducedMotion.matches) {
    advance();
    return;
  }

  flipMotion?.cancel();
  transitioning = true;
  const direction = mark === 2 ? 1 : -1;
  card.classList.remove("dragging");
  card.classList.add("departing");
  swipeState(mark, 1, true);
  const travel = Math.min(226, card.offsetWidth * .51);
  card.style.transform = "translateX(" + direction * travel + "px) rotate(" + direction * 12 + "deg)";
  card.style.opacity = "0";
  transitionTimer = setTimeout(advance, 196);
}

function undo() {
  if (transitioning || !history.length) return;
  const last = history.pop();
  const records = progress();
  if (last.previous === undefined) delete records[last.word];
  else records[last.word] = last.previous;
  lastSchedule = last.lastSchedule;
  cursor = last.cursor;
  flipped = false;
  save();
  draw();
  if (!reducedMotion.matches && card.animate) {
    const direction = last.mark === 2 ? 1 : -1;
    flipMotion = card.animate([
      {transform: "translateX(" + direction * 130 + "px) rotate(" + direction * 8 + "deg)", opacity: .2},
      {transform: "translateX(" + direction * -4 + "px) rotate(" + direction * -.35 + "deg)", opacity: 1, offset: .8},
      {transform: "none", opacity: 1}
    ], {duration: 230, easing: "ease-out"});
  }
  $("announce").textContent = "已撤销，当前单词 " + last.word;
}

const card = $("card");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const swipeLimit = () => Math.max(54, Math.min(86, card.offsetWidth * .19));

card.addEventListener("pointerdown", (event) => {
  if (!event.isPrimary || event.button !== 0 || !current || transitioning || event.target.closest("button, a")) return;
  flipMotion?.cancel();
  const scroller = [event.target.closest(".definition"), event.target.closest(".card-center")]
    .find(node => node && node.scrollHeight > node.clientHeight + 1);
  dragging = {id: event.pointerId, x: event.clientX, y: event.clientY, axis: "", armed: false,
    scroller, initialTop: scroller?.scrollTop};
  card.setPointerCapture(event.pointerId);
});

card.addEventListener("pointermove", (event) => {
  if (dragging?.id !== event.pointerId) return;
  const dx = event.clientX - dragging.x;
  const dy = event.clientY - dragging.y;
  if (!dragging.axis && Math.hypot(dx, dy) >= 10) {
    if (Math.abs(dx) >= Math.abs(dy)) {
      dragging.axis = "x";
      card.classList.add("dragging");
    } else if (dragging.scroller) {
      dragging.axis = "y";
    }
  }
  if (dragging.axis === "y") {
    dragging.scroller.scrollTop = dragging.initialTop - dy;
    return;
  }
  if (dragging.axis !== "x") return;
  const intensity = Math.min(1, Math.abs(dx) / swipeLimit());
  const armed = intensity === 1;
  if (armed && !dragging.armed && event.pointerType === "touch") pulse(9);
  dragging.armed = armed;
  if (!reducedMotion.matches) {
    const shift = Math.sign(dx) * Math.min(175, Math.abs(dx) * .72);
    card.style.transform = "translateX(" + shift + "px) rotate(" + shift / 14 + "deg)";
  }
  swipeState(dx > 0 ? 2 : 1, intensity, armed);
});

card.addEventListener("pointerup", (event) => {
  if (dragging?.id !== event.pointerId) return;
  const dx = event.clientX - dragging.x;
  const dy = event.clientY - dragging.y;
  const horizontal = dragging.axis === "x" || (!dragging.axis && Math.abs(dx) > Math.abs(dy));
  const swipe = horizontal && Math.abs(dx) >= swipeLimit();
  const tap = !dragging.axis && Math.hypot(dx, dy) < 9;
  if (swipe) {
    dragging = undefined;
    grade(dx > 0 ? 2 : 1, event.pointerType === "touch");
  } else {
    cancelMotion();
    if (tap) flipCard();
  }
});

for (const name of ["pointercancel", "lostpointercapture"]) {
  card.addEventListener(name, (event) => {
    if (dragging?.id === event.pointerId) cancelMotion();
  });
}

$("flip").onclick = flipCard;
$("forgot").onclick = (event) => grade(1, event.pointerType === "touch");
$("known").onclick = (event) => grade(2, event.pointerType === "touch");
$("emptyAction").onclick = () => emptyHandler?.();

document.addEventListener("visibilitychange", () => {
  trackTime();
  if (document.hidden) stopRecording();
  else refreshAvailability();
});
$("finish").onclick = $("endRound").onclick = () => {
  if (window.history.state?.id) window.history.back();
  else {
    window.history.replaceState(null, "", location.pathname + location.search);
    showHome(true);
  }
};
window.addEventListener("popstate", (event) => {
  if (location.hash === "#study" && event.state?.id) enterStudy(event.state.id, event.state.mode, false);
  else showHome(true);
});
document.addEventListener("keydown", (event) => {
  if ($("study").hidden || $("study").inert || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.querySelector("dialog[open]")) return;
  if (event.target.closest("input, textarea, select, a, [contenteditable]")) return;
  if (event.key === " " && event.target.closest("button")) return;
  const keyActions = {ArrowLeft: () => grade(1), ArrowRight: () => grade(2), " ": flipCard};
  if (!Object.hasOwn(keyActions, event.key) || !current) return;
  event.preventDefault();
  if (!event.repeat) keyActions[event.key]();
});

$("credits").onclick = $("openSources").onclick = () => $("sources").showModal();
$("importOpen").onclick = () => $("importDialog").showModal();
$("focusSettings").onclick = () => {
  const supported = typeof navigator.vibrate === "function";
  $("haptics").checked = supported && state.haptics;
  $("haptics").disabled = !supported;
  $("hapticsHint").textContent = supported ? "设备支持时，拖过判定线和确认时会有轻震。" : "当前浏览器未提供网页震动，仍会显示拖动和颜色反馈。";
  $("sound").checked = state.sound;
  $("autoplay").checked = state.autoplay;
  $("changeMode").textContent = mode === "review" ? "学习新词" : "到期复习 · " + reviewStats(progress()).due;
  $("changeOrder").hidden = mode !== "learn";
  $("changeOrder").disabled = $("changeMode").disabled = status !== "ready";
  $("changeOrder").textContent = state.random[deck.id] ? "改为顺序" : "改为乱序";
  $("feedback").showModal();
};
$("focusUndo").onclick = undo;
$("changeMode").onclick = async () => {
  if (!await closePanel($("feedback")) || $("study").hidden || location.hash !== "#study") return;
  startRound(mode === "learn" ? "review" : "learn");
};
$("changeOrder").onclick = async () => {
  if (!await closePanel($("feedback")) || $("study").hidden || location.hash !== "#study") return;
  state.random[deck.id] = !state.random[deck.id];
  save();
  startRound(mode);
};
$("autoplay").onchange = (event) => {
  state.autoplay = event.target.checked;
  save();
  if (!state.autoplay) stopRecording();
  else if (!activeRecording) $("recordings").firstElementChild?.click();
};
for (const event of ["pointerdown", "pointermove", "keydown"]) {
  $("study").addEventListener(event, wakeControls, {passive: true});
}
async function exitMotion(element) {
  if (reducedMotion.matches || document.hidden) return;
  element.classList.add("leaving");
  const exit = element.getAnimations?.().find(animation => animation.animationName === "dismiss-panel");
  if (exit) await Promise.race([exit.finished.catch(() => {}), new Promise(resolve => setTimeout(resolve, 240))]);
  element.classList.remove("leaving");
}

async function closePanel(dialog) {
  if (!dialog.open || dialog.classList.contains("leaving")) return false;
  await exitMotion(dialog);
  dialog.close();
  return true;
}

const dialogObserver = new MutationObserver(trackTime);
for (const dialog of document.querySelectorAll("dialog")) {
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    closePanel(dialog);
  });
  dialogObserver.observe(dialog, {attributes: true, attributeFilter: ["open"]});
}
$("haptics").onchange = (event) => {
  state.haptics = event.target.checked;
  save();
  pulse(13);
};
$("sound").onchange = (event) => {
  state.sound = event.target.checked;
  save();
  playGradeTone(2);
};
for (const button of document.querySelectorAll("[data-close]")) {
  button.onclick = () => closePanel(button.closest("dialog"));
}

$("importFile").onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    if (file.size > 1_000_000) throw new Error("文件过大，请使用 1 MB 以内的文本。");
    $("importWords").value = await file.text();
    $("importError").textContent = "";
  } catch (error) {
    $("importError").textContent = error.message;
  }
};

$("importForm").onsubmit = async (event) => {
  event.preventDefault();
  if ($("importDialog").classList.contains("leaving")) return;
  const name = $("importName").value.trim();
  const lines = $("importWords").value.split(/\r?\n/).map((line) => line.trim().replace(/^\ufeff/, "")).filter(Boolean);
  const entries = new Map();
  const field = (value) => value.trim().replace(/^"(.*)"$/, "$1").replace(/""/g, '"');
  try {
    if (!name || !lines.length) throw new Error("请填写词库名称和词条。");
    for (const [index, line] of lines.entries()) {
      const parts = line.match(/^("(?:[^"]|"")*"|[^,，\t]+)[,，\t](.+)$/);
      if (!parts || !field(parts[1]) || !field(parts[2])) throw new Error("第 " + (index + 1) + " 行需要填写单词和释义。");
      const word = field(parts[1]);
      const definition = field(parts[2]);
      if (index === 0 && /^(word|单词)$/i.test(word) && /^(definition|translation|释义|翻译)$/i.test(definition)) continue;
      if (word.length > 100 || definition.length > 1500) throw new Error("第 " + (index + 1) + " 行的单词或释义过长。");
      if (["__proto__", "constructor", "prototype"].includes(word)) throw new Error("第 " + (index + 1) + " 行包含保留名称。");
      if (!entries.has(word.toLowerCase())) entries.set(word.toLowerCase(), [word, "", definition]);
    }
    if (!entries.size || entries.size > 5000) throw new Error("每次可导入 1 至 5,000 个有效词条。");
    const item = {id: "custom-" + crypto.randomUUID(), name, tag: "自定义", description: "自定义词库 · " + number.format(entries.size) + " 词", count: entries.size, entries: [...entries.values()]};
    state.custom.push(item);
    if (!save()) {
      state.custom.pop();
      throw new Error("浏览器存储不可用或空间不足，暂时无法导入。");
    }
    decks.push(item);
    $("importError").textContent = "";
    $("importForm").reset();
    await closePanel($("importDialog"));
    enterStudy(item.id);
  } catch (error) {
    $("importError").textContent = error.message;
  }
};

async function initialize() {
  try {
    decks = [...await readData("data/catalog.json"), ...state.custom];
  } catch {
    $("homeStatus").textContent = "词库加载失败。";
    $("resume").disabled = false;
    $("resume").textContent = "重新加载";
    $("resume").onclick = initialize;
    return;
  }
  if (location.hash === "#study" && window.history.state?.id) {
    enterStudy(window.history.state.id, window.history.state.mode, false);
  } else {
    if (location.hash === "#study") window.history.replaceState(null, "", location.pathname + location.search);
    showHome();
  }
}

initialize();
