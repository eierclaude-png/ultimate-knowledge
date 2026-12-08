const KEY = "uk-retro-v1";
const K = 32;
const RATING = { m: 1200, s: 1500 };
const LIVES = 3;
const BOTS = [
  ["ZORG", 1650], ["PIXELPAUL", 1480], ["NEONNINA", 1350], ["BYTE_BERT", 1220],
  ["ARCADE_AL", 1100], ["MAX_POWER", 950], ["LUCKY_LU", 820]
];

const $ = (id) => document.getElementById(id);
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

let save = { name: "", elo: 1000, best: 0, games: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t === btn));
    $("tab-play").hidden = btn.dataset.tab !== "play";
    $("tab-board").hidden = btn.dataset.tab !== "board";
    if (btn.dataset.tab === "board") renderBoard();
  });
});

const show = (id) => ["menu", "game", "over"].forEach((x) => ($(x).hidden = x !== id));

function renderHud() {
  $("hudElo").textContent = save.elo;
  $("hudBest").textContent = save.best;
}

function renderBoard() {
  const me = { n: save.name || "DU", e: save.elo, me: true };
  const rows = [...BOTS.map(([n, e]) => ({ n: n + " (BOT)", e })), me].sort((a, b) => b.e - a.e);
  const list = $("boardList");
  list.innerHTML = "";
  rows.forEach((r, i) => {
    const li = document.createElement("li");
    li.className = r.me ? "me" : "bot";
    [i + 1, r.n, r.e].forEach((text) => {
      const span = document.createElement("span");
      span.textContent = text;
      li.appendChild(span);
    });
    list.appendChild(li);
  });
  return rows.findIndex((r) => r.me) + 1;
}

let lives, streak, score, deck = [], q, locked;

function draw() {
  if (!deck.length) deck = shuffle(QUESTIONS);
  const [cat, lvl, text, right, ...wrong] = deck.pop();
  return { cat, lvl, text, right, options: shuffle([right, ...wrong]) };
}

function renderStats() {
  $("lives").innerHTML = Array.from({ length: LIVES }, (_, i) =>
    `<span class="${i < lives ? "" : "lost"}">♥</span>`).join("");
  $("score").textContent = score;
  $("streak").textContent = streak;
  renderHud();
}

function nextQuestion() {
  locked = false;
  q = draw();
  $("cat").textContent = q.cat + " / " + (q.lvl === "s" ? "schwer" : "mittel");
  $("question").textContent = q.text;
  $("feedback").textContent = "";
  $("nextBtn").hidden = true;
  const box = $("answers");
  box.innerHTML = "";
  q.options.forEach((text, i) => {
    const b = document.createElement("button");
    b.className = "ans";
    b.dataset.t = text;
    b.textContent = "ABCD"[i] + ": " + text;
    b.addEventListener("click", () => answer(b));
    box.appendChild(b);
  });
}

function answer(clicked) {
  if (locked) return;
  locked = true;
  const ok = clicked.dataset.t === q.right;

  const expected = 1 / (1 + 10 ** ((RATING[q.lvl] - save.elo) / 400));
  const delta = Math.round(K * ((ok ? 1 : 0) - expected));
  save.elo = Math.max(100, save.elo + delta);

  if (ok) { streak++; score += 100 + Math.min(streak, 10) * 10; }
  else { streak = 0; lives--; }

  document.querySelectorAll(".ans").forEach((b) => {
    b.disabled = true;
    if (b.dataset.t === q.right) b.classList.add("right");
    else if (b === clicked) b.classList.add("wrong");
  });
  $("feedback").textContent = (ok ? "RICHTIG! " : "FALSCH! ") + (delta > 0 ? "+" : "") + delta + " ELO";
  $("nextBtn").textContent = lives > 0 ? "WEITER" : "GAME OVER";
  $("nextBtn").hidden = false;
  $("nextBtn").focus();
  renderStats();
  store();
}

function start() {
  save.name = $("name").value.trim().toUpperCase().slice(0, 12) || "SPIELER";
  lives = LIVES; streak = 0; score = 0;
  show("game");
  renderStats();
  nextQuestion();
}

function finish() {
  save.games++;
  save.best = Math.max(save.best, score);
  store();
  renderHud();
  const rank = renderBoard();
  $("overText").textContent =
    `Punkte: ${score}. ELO: ${save.elo}. Du bist Platz ${rank} von ${BOTS.length + 1} in der Rangliste.`;
  show("over");
}

$("startBtn").addEventListener("click", start);
$("againBtn").addEventListener("click", start);
$("nextBtn").addEventListener("click", () => (lives > 0 ? nextQuestion() : finish()));
$("name").value = save.name;
renderHud();