let state = {
  mode: "classic", // classic | noforbidden | charades
  teamCount: 2,
  teams: [], // { name, score, passesLeft, jokersLeft }
  currentTeamIndex: 0,
  forbiddenCount: 5,
  jokerPerGame: 5,
  passPerGame: 5,
  turnDuration: 60,
  targetScore: 30,
  tabuPenalty: 1,
  timeLeft: 60,
  jokerSelecting: false,
  timerInterval: null,
  deck: [],
  currentCard: null,
  eliminatedIndices: []
};

// Sayfa açıldığında varsayılan 2 takım inputunu oluştur
window.addEventListener("DOMContentLoaded", () => {
  renderTeamInputs();
});

function setTeamCount(count, btn) {
  state.teamCount = count;
  document.querySelectorAll(".count-btn").forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
  renderTeamInputs();
}

function renderTeamInputs() {
  const container = document.getElementById("teams-inputs-container");
  const defaultNames = ["A Takımı", "B Takımı", "C Takımı", "D Takımı", "E Takımı"];
  let html = "";
  for (let i = 0; i < state.teamCount; i++) {
    html += `<input type="text" id="team-input-${i}" value="${defaultNames[i]}" placeholder="${i + 1}. Takım" />`;
  }
  container.innerHTML = html;
}

function selectMode(mode, btn) {
  state.mode = mode;
  document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");

  const isClassic = mode === "classic";
  document.getElementById("forbidden-setting-card").style.opacity = isClassic ? "1" : "0.4";
  document.getElementById("forbidden-range").disabled = !isClassic;

  document.getElementById("joker-setting-card").style.opacity = isClassic ? "1" : "0.4";
  document.getElementById("joker-range").disabled = !isClassic;
}

function updateRange(type, val) {
  const num = Number(val);
  if (type === "forbidden") {
    state.forbiddenCount = num;
    document.getElementById("forbidden-val").textContent = num;
  } else if (type === "joker") {
    state.jokerPerGame = num;
    document.getElementById("joker-val").textContent = num;
  } else if (type === "pass") {
    state.passPerGame = num;
    document.getElementById("pass-val").textContent = num;
  } else if (type === "time") {
    state.turnDuration = num;
    document.getElementById("time-val").textContent = `${num} sn`;
  } else if (type === "target") {
    state.targetScore = num;
    document.getElementById("target-val").textContent = num;
  } else if (type === "penalty") {
    state.tabuPenalty = num;
    document.getElementById("penalty-val").textContent = num === 0 ? "0" : `-${num}`;
  }
}

function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
}

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildDeck() {
  if (state.mode === "charades") {
    state.deck = shuffle(CHARADES_DECK);
  } else if (state.mode === "noforbidden") {
    state.deck = shuffle(SILENT_TABU_DECK);
  } else {
    state.deck = shuffle(CLASSIC_DECK);
  }
}


function startGame() {
  state.teams = [];
  for (let i = 0; i < state.teamCount; i++) {
    const input = document.getElementById(`team-input-${i}`);
    const name = (input && input.value.trim()) ? input.value.trim() : `${i + 1}. Takım`;
    state.teams.push({
      name,
      score: 0,
      passesLeft: state.passPerGame,
      jokersLeft: state.jokerPerGame
    });
  }
  state.currentTeamIndex = 0;
  buildDeck();
  prepareTurnScreen();
}

function renderTeamsStrip(containerId) {
  const el = document.getElementById(containerId);
  el.innerHTML = state.teams.map((t, idx) => `
    <div class="team-chip ${idx === state.currentTeamIndex ? "active-turn" : ""}">
      <span>${t.name}</span>
      <span class="chip-score">${t.score}</span>
    </div>
  `).join("");
}

function prepareTurnScreen() {
  const activeTeam = state.teams[state.currentTeamIndex];
  renderTeamsStrip("turn-scoreboard");
  document.getElementById("next-team-title").textContent = `Sıra: ${activeTeam.name}`;

  const descMap = {
    classic: `Yasaklı kelimeleri kullanmadan anlat! (Kalan Joker: ${activeTeam.jokersLeft} • Kalan Pas: ${activeTeam.passesLeft})`,
    noforbidden: `Sessiz Tabu: Yasaklı kelime yok, sadece hızlıca anlat! (Kalan Pas: ${activeTeam.passesLeft})`,
    charades: `Sessiz Sinema: Film/diziyi konuşmadan sadece hareketlerle anlat! (Kalan Pas: ${activeTeam.passesLeft})`
  };
  document.getElementById("mode-description").textContent = descMap[state.mode];
  showScreen("turn-screen");
}

function beginTurn() {
  const activeTeam = state.teams[state.currentTeamIndex];
  state.timeLeft = state.turnDuration;
  state.jokerSelecting = false;

  document.getElementById("active-team-name").textContent = activeTeam.name;
  renderTeamsStrip("game-teams-strip");

  const penaltyText = state.tabuPenalty === 0 ? "TABU (0)" : `TABU (-${state.tabuPenalty})`;
  document.getElementById("tabu-btn").textContent = penaltyText;

  document.getElementById("joker-bar").style.display =
    state.mode === "classic" && state.jokerPerGame > 0 ? "flex" : "none";

  drawNextCard();
  showScreen("game-screen");
  startTimer();
}

function startTimer() {
  clearInterval(state.timerInterval);
  const timerEl = document.getElementById("timer-display");
  timerEl.textContent = state.timeLeft;
  timerEl.classList.remove("low");

  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    timerEl.textContent = state.timeLeft;
    if (state.timeLeft <= 10) {
      timerEl.classList.add("low");
    }
    if (state.timeLeft <= 0) {
      clearInterval(state.timerInterval);
      endTurn();
    }
  }, 1000);
}

function drawNextCard() {
  if (state.deck.length === 0) {
    buildDeck();
  }
  state.currentCard = state.deck.pop();
  state.eliminatedIndices = [];
  state.jokerSelecting = false;
  renderCard();
}

function renderCard() {
  document.getElementById("main-word").textContent = state.currentCard.word;
  const bodyEl = document.getElementById("card-body");
  const hintEl = document.getElementById("joker-hint");
  const badgeEl = document.getElementById("active-mode-badge");

  hintEl.classList.toggle("visible", state.jokerSelecting);

  if (state.mode === "classic") {
    badgeEl.textContent = "KLASİK TABUX";
    const activeForbidden = state.currentCard.forbidden.slice(0, state.forbiddenCount);
    const twoColClass = activeForbidden.length >= 6 ? "two-col" : "";

    const listHTML = activeForbidden.map((word, idx) => {
      const isEliminated = state.eliminatedIndices.includes(idx);
      const isSelectable = state.jokerSelecting && !isEliminated;
      const classes = [
        "forbidden-item",
        isEliminated ? "eliminated" : "",
        isSelectable ? "selectable" : ""
      ].join(" ");

      const clickAttr = isSelectable ? `onclick="eliminateWord(${idx})"` : "";
      return `<li class="${classes}" ${clickAttr}>${word}</li>`;
    }).join("");

    bodyEl.innerHTML = `<ul class="forbidden-list ${twoColClass}">${listHTML}</ul>`;
  } else if (state.mode === "noforbidden") {
    badgeEl.textContent = "SESSİZ TABU (YASAKSIZ)";
    bodyEl.innerHTML = `
      <div class="special-mode-info">
        <strong>⚡ Yasaklı Kelime Yok!</strong>
        Kelimenin kendisini veya kökünü söylemeden dilediğin gibi anlat.
      </div>
    `;
  } else {
    badgeEl.textContent = `SESSİZ SİNEMA • ${state.currentCard.type}`;
    bodyEl.innerHTML = `
      <div class="special-mode-info">
        <strong>🎬 Konuşmak Yasak!</strong>
        Bu <b>${state.currentCard.type}</b> yapımını sadece beden dili ve mimiklerle anlat.
      </div>
    `;
  }

  updateActionButtons();
}

function updateActionButtons() {
  const activeTeam = state.teams[state.currentTeamIndex];

  const passBtn = document.getElementById("pass-btn");
  passBtn.textContent = `PAS (${activeTeam.passesLeft})`;
  passBtn.disabled = activeTeam.passesLeft <= 0;

  if (state.mode === "classic") {
    const jokerBtn = document.getElementById("joker-btn");
    const activeCount = Math.min(state.forbiddenCount, state.currentCard.forbidden.length);
    const remainingToEliminate = activeCount - state.eliminatedIndices.length;

    jokerBtn.classList.toggle("active-joker", state.jokerSelecting);

    if (state.jokerSelecting) {
      jokerBtn.textContent = "❌ Joker Seçimini İptal Et";
    } else {
      jokerBtn.textContent = `🃏 Yasaklı Kelime Çıkar (${activeTeam.jokersLeft})`;
    }

    jokerBtn.disabled = !state.jokerSelecting && (activeTeam.jokersLeft <= 0 || remainingToEliminate <= 0);
  }
}

function toggleJokerMode() {
  const activeTeam = state.teams[state.currentTeamIndex];
  if (state.mode !== "classic") return;
  if (!state.jokerSelecting && activeTeam.jokersLeft <= 0) return;

  state.jokerSelecting = !state.jokerSelecting;
  renderCard();
}

function eliminateWord(index) {
  const activeTeam = state.teams[state.currentTeamIndex];
  if (!state.jokerSelecting || activeTeam.jokersLeft <= 0) return;
  if (state.eliminatedIndices.includes(index)) return;

  state.eliminatedIndices.push(index);
  activeTeam.jokersLeft--;
  state.jokerSelecting = false;
  renderCard();
}

function addScore(delta) {
  const activeTeam = state.teams[state.currentTeamIndex];
  activeTeam.score = Math.max(0, activeTeam.score + delta);
  renderTeamsStrip("game-teams-strip");
}

function handleCorrect() {
  addScore(1);
  if (checkWinner()) return;
  drawNextCard();
}

function handleTabu() {
  addScore(-state.tabuPenalty);
  drawNextCard();
}

function handlePass() {
  const activeTeam = state.teams[state.currentTeamIndex];
  if (activeTeam.passesLeft <= 0) return;
  activeTeam.passesLeft--;
  drawNextCard();
}

function checkWinner() {
  const activeTeam = state.teams[state.currentTeamIndex];
  if (activeTeam.score >= state.targetScore) {
    clearInterval(state.timerInterval);
    document.getElementById("winner-title").textContent = `Kazanan: ${activeTeam.name}!`;
    renderTeamsStrip("final-scores-strip");
    showScreen("gameover-screen");
    return true;
  }
  return false;
}

function endTurn() {
  // Sırayı hatasız şekilde bir sonraki takıma geçirir (0 -> 1 -> 2 -> ... -> 0)
  state.currentTeamIndex = (state.currentTeamIndex + 1) % state.teams.length;
  prepareTurnScreen();
}

function resetToSetup() {
  clearInterval(state.timerInterval);
  showScreen("setup-screen");
}
