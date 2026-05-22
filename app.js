const STORAGE_KEY = "key-trainer-offline-state";
const SETTINGS_KEY = "key-trainer-offline-settings";
const CLIENT_KEY = "key-trainer-offline-client-id";
const RACE_PREFS_KEY = "key-trainer-offline-race-prefs";
const RACE_SESSION_KEY = "key-trainer-offline-race-session";
const APP_BUILD = "2026-05-22-game-cannon-aim-3";
const RESTORE_RETRY_MS = 1600;
const DEFAULT_RACE_PLAYER_NAME = "Guest Racer";
const GENERATED_LESSON_ID = "__generated__";
const WORD_FONT_SIZES = [32, 44, 56, 68];
const RANDOM_WORD_REPEATS = [1, 2, 3, 4, 5, 6];
const GAME_MODES = new Set(["classic", "kid"]);
const LETTER_ORDER = "enitrsalodcumpghbyfvkwzxqj".split("");
const VOWELS = new Set(["a", "e", "i", "o", "u"]);
const KID_GAME_LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");
const KID_GAME_WORDS = [
  "am", "an", "as", "at", "be", "by", "do", "go", "he", "hi",
  "if", "in", "is", "it", "me", "my", "no", "of", "on", "or",
  "so", "to", "up", "us", "we", "add", "age", "ago", "air", "all",
  "and", "ant", "any", "ape", "are", "arm", "art", "ash", "ask", "ate",
  "awe", "bad", "bag", "bat", "bay", "bed", "bee", "beg", "bet", "big",
  "bin", "bit", "bob", "box", "boy", "bug", "bun", "bus", "but", "buy",
  "can", "cap", "car", "cat", "cob", "cod", "cow", "cry", "cub", "cup",
  "cut", "dad", "day", "den", "dew", "did", "dig", "dim", "dip", "dog",
  "dot", "dry", "due", "ear", "eat", "egg", "end", "eye", "fan", "far",
  "fat", "fed", "few", "fig", "fin", "fit", "fix", "fly", "fog", "for",
  "fox", "fun", "fur", "gas", "get", "gum", "guy", "had", "ham", "has",
  "hat", "hay", "hen", "her", "hid", "him", "hip", "his", "hit", "hot",
  "how", "hug", "hut", "ice", "ill", "ink", "jam", "jar", "jaw", "jet",
  "job", "jog", "joy", "kid", "kit", "leg", "let", "lie", "lip", "log",
  "lot", "low", "mad", "man", "map", "mat", "may", "men", "met", "mix",
  "mom", "mud", "mug", "nap", "net", "new", "nod", "nor", "not", "now",
  "nut", "oak", "odd", "off", "old", "one", "our", "out", "own", "owl",
  "pan", "paw", "pay", "pen", "pet", "pie", "pig", "pin", "pit", "pop",
  "pot", "pup", "put", "ran", "rat", "raw", "red", "rib", "rid", "rip",
  "rob", "rod", "rot", "row", "rub", "rug", "run", "sad", "saw", "say",
  "sea", "see", "set", "she", "shy", "sip", "sir", "sit", "six", "sky",
  "son", "sun", "tag", "tan", "tap", "tea", "ten", "the", "tie", "tin",
  "tip", "toe", "top", "toy", "try", "tub", "tug", "two", "use", "van",
  "wag", "was", "way", "web", "wet", "who", "why", "win", "won", "yes",
  "yet", "you", "zip", "zoo", "able", "bake", "ball", "bank", "bark", "barn",
  "base", "bath", "bear", "beat", "bell", "belt", "bend", "best", "bike", "bird",
  "bite", "blue", "boat", "body", "bone", "book", "boot", "bowl", "cake", "call",
  "calm", "camp", "card", "care", "cart", "cave", "chat", "chin", "chip", "chop",
  "city", "clap", "clay", "club", "coat", "cold", "comb", "cook", "cool", "corn",
  "crab", "crop", "crow", "cute", "dark", "date", "dawn", "deer", "desk", "dish",
];
const KEYBOARD_ROWS = [
  [
    { label: "~\n`" },
    { label: "!\n1" },
    { label: "@\n2" },
    { label: "#\n3" },
    { label: "$\n4" },
    { label: "%\n5" },
    { label: "^\n6" },
    { label: "&\n7" },
    { label: "*\n8" },
    { label: "(\n9" },
    { label: ")\n0" },
    { label: "_\n-" },
    { label: "+\n=" },
    { label: "Backspace", key: "Backspace", size: "backspace" },
  ],
  [
    { label: "Tab", size: "tab" },
    ...letterKeys("qwertyuiop"),
    { label: "{\n[" },
    { label: "}\n]" },
    { label: "|\n\\" },
  ],
  [
    { label: "Caps Lock", size: "caps" },
    ...letterKeys("asdfghjkl"),
    { label: ":\n;" },
    { label: "\"\n'" },
    { label: "Enter", size: "enter" },
  ],
  [
    { label: "Shift", size: "shift" },
    ...letterKeys("zxcvbnm"),
    { label: "<\n," },
    { label: ">\n." },
    { label: "?\n/" },
    { label: "Shift", size: "shift" },
  ],
  [
    { label: "Ctrl", size: "ctrl" },
    { label: "Alt", size: "ctrl" },
    { label: "Space", key: " ", size: "space" },
    { label: "Alt", size: "ctrl" },
    { label: "Ctrl", size: "ctrl" },
  ],
];

const defaultSettings = {
  soloLessonId: GENERATED_LESSON_ID,
  soloOrder: "sequential",
  randomWordRepeat: 1,
  lessonLength: 160,
  drillStyle: "adaptive",
  wordFontSize: 44,
  gameMode: "classic",
  showKeyboard: true,
  keyboardPosition: null,
  typingAreaPosition: null,
  sound: false,
};

const defaultState = {
  version: 1,
  unlockedCount: 6,
  lessonNumber: 1,
  stats: {
    totalChars: 0,
    correctChars: 0,
    bestWpm: 0,
    bestGameScore: 0,
    lessons: [],
  },
  letters: {},
  lessonProgress: {},
};

const elements = {
  workbench: byId("practice"),
  profilePercent: byId("profilePercent"),
  unlockedSummary: byId("unlockedSummary"),
  letterGrid: byId("letterGrid"),
  lessonTitle: byId("lessonTitle"),
  bestWpm: byId("bestWpm"),
  totalTyped: byId("totalTyped"),
  streakValue: byId("streakValue"),
  liveWpm: byId("liveWpm"),
  liveAccuracy: byId("liveAccuracy"),
  liveErrors: byId("liveErrors"),
  focusKey: byId("focusKey"),
  focusHint: byId("focusHint"),
  lessonProgressBar: byId("lessonProgressBar"),
  typingArea: document.querySelector(".typing-area"),
  typingAreaDragHandle: byId("typingAreaDragHandle"),
  typingStage: byId("typingStage"),
  lessonTranslate: byId("lessonTranslate"),
  lessonCopy: byId("lessonCopy"),
  typingInput: byId("typingInput"),
  keyboardPanel: document.querySelector(".keyboard-panel"),
  keyboardToolbar: byId("keyboardToolbar"),
  keyboard: byId("keyboard"),
  soundToggle: byId("soundToggle"),
  keyboardHideButton: byId("keyboardHideButton"),
  keyboardShowButton: byId("keyboardShowButton"),
  historyChart: byId("historyChart"),
  lessonCountLabel: byId("lessonCountLabel"),
  weakList: byId("weakList"),
  raceForm: byId("raceForm"),
  playerName: byId("playerName"),
  roomCode: byId("roomCode"),
  raceSetupFields: document.querySelectorAll("[data-race-setup]"),
  joinRaceButton: byId("joinRaceButton"),
  raceActions: byId("raceActions"),
  startRaceButton: byId("startRaceButton"),
  disbandRaceButton: byId("disbandRaceButton"),
  leaveRaceButton: byId("leaveRaceButton"),
  raceCurrentUser: byId("raceCurrentUser"),
  raceConnectionStatus: byId("raceConnectionStatus"),
  raceStartOverlay: byId("raceStartOverlay"),
  raceStartNumber: byId("raceStartNumber"),
  raceStartLabel: byId("raceStartLabel"),
  raceLessonPicker: byId("raceLessonPicker"),
  raceLessonSelect: byId("raceLessonSelect"),
  raceTextPicker: byId("raceTextPicker"),
  raceTextTrigger: byId("raceTextTrigger"),
  raceTextPopover: byId("raceTextPopover"),
  raceTextOptions: byId("raceTextOptions"),
  raceTextCloseButton: byId("raceTextCloseButton"),
  raceLeaderboardTools: byId("raceLeaderboardTools"),
  raceLeaderboardSummary: byId("raceLeaderboardSummary"),
  raceLeaderboard: byId("raceLeaderboard"),
  gamePanel: byId("game"),
  gameArena: byId("gameArena"),
  gameTargets: byId("gameTargets"),
  gameEffects: byId("gameEffects"),
  gameShip: document.querySelector(".game-ship"),
  gameScore: byId("gameScore"),
  gameLevel: byId("gameLevel"),
  gameLives: byId("gameLives"),
  gameCombo: byId("gameCombo"),
  gameTyped: byId("gameTyped"),
  gameMessage: byId("gameMessage"),
  gameStartButton: byId("gameStartButton"),
  gameResetButton: byId("gameResetButton"),
  gameClassicModeButton: byId("gameClassicModeButton"),
  gameKidModeButton: byId("gameKidModeButton"),
  gameModeHint: byId("gameModeHint"),
  importText: byId("importText"),
  importFile: byId("importFile"),
  importDataButton: byId("importDataButton"),
  importStatus: byId("importStatus"),
  soloLessonSelect: byId("soloLessonSelect"),
  soloOrderSelect: byId("soloOrderSelect"),
  randomWordRepeat: byId("randomWordRepeat"),
  randomWordRepeatValue: byId("randomWordRepeatValue"),
  decreaseRandomWordRepeat: byId("decreaseRandomWordRepeat"),
  increaseRandomWordRepeat: byId("increaseRandomWordRepeat"),
  drillStyle: byId("drillStyle"),
  wordFontSize: byId("wordFontSize"),
  wordFontSizeValue: byId("wordFontSizeValue"),
  decreaseWordFontSize: byId("decreaseWordFontSize"),
  increaseWordFontSize: byId("increaseWordFontSize"),
  saveSettingsButton: byId("saveSettingsButton"),
  resetButton: byId("resetButton"),
  openSettingsButton: byId("openSettingsButton"),
  closeSettingsButton: byId("closeSettingsButton"),
  settingsPanel: byId("settings"),
  settingsBackdrop: byId("settingsBackdrop"),
  resultDialog: byId("resultDialog"),
  closeResultButton: byId("closeResultButton"),
  continueButton: byId("continueButton"),
  resultTitle: byId("resultTitle"),
  resultWpm: byId("resultWpm"),
  resultAccuracy: byId("resultAccuracy"),
  resultErrors: byId("resultErrors"),
  unlockMessage: byId("unlockMessage"),
};

let state = hydrateState();
let settings = hydrateSettings();
let race = hydrateRacePrefs();
let lessonCatalog = {
  loaded: false,
  loading: false,
  lessons: [],
  lessonCount: 0,
  textCount: 0,
};
let lesson = createLesson();
let activeMode = race.shouldRestore ? "race" : "solo";
let audioContext;
let chartFrame = 0;
let countdownFrame = 0;
let keyboardDragState = null;
let typingAreaDragState = null;
let gameFrame = 0;
let game = createGameState();

init();

function init() {
  syncSettingsControls();
  bindEvents();
  renderAll();
  focusTrainer();
  registerServiceWorker();
  probeServer().then(async () => {
    if (race.available) {
      await loadLessonCatalog({ refreshSolo: true });
    }
    await restoreRaceSession();
  });
}

function byId(id) {
  return document.getElementById(id);
}

function letterKeys(row) {
  return row.split("").map((letter) => ({ label: letter.toUpperCase(), key: letter }));
}

function hydrateState() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return sanitizeState({ ...defaultState, ...parsed });
  } catch {
    return sanitizeState(structuredClone(defaultState));
  }
}

function sanitizeState(nextState) {
  nextState.stats = { ...defaultState.stats, ...(nextState.stats || {}) };
  nextState.stats.lessons = Array.isArray(nextState.stats.lessons) ? nextState.stats.lessons.slice(-120) : [];
  nextState.stats.totalChars = Number(nextState.stats.totalChars) || 0;
  nextState.stats.correctChars = Number(nextState.stats.correctChars) || 0;
  nextState.stats.bestWpm = Number(nextState.stats.bestWpm) || 0;
  nextState.stats.bestGameScore = Number(nextState.stats.bestGameScore) || 0;
  nextState.lessonProgress = nextState.lessonProgress && typeof nextState.lessonProgress === "object" ? nextState.lessonProgress : {};
  nextState.lessonNumber = Math.max(1, Number(nextState.lessonNumber) || 1);
  nextState.unlockedCount = clamp(Number(nextState.unlockedCount) || 6, 1, LETTER_ORDER.length);
  nextState.letters = nextState.letters && typeof nextState.letters === "object" ? nextState.letters : {};

  for (const letter of LETTER_ORDER) {
    const current = nextState.letters[letter] || {};
    nextState.letters[letter] = {
      hits: Number(current.hits) || 0,
      misses: Number(current.misses) || 0,
      latencySum: Number(current.latencySum) || 0,
      latencyCount: Number(current.latencyCount) || 0,
    };
  }

  return nextState;
}

function hydrateSettings() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    return sanitizeSettings({ ...defaultSettings, ...parsed });
  } catch {
    return sanitizeSettings({ ...defaultSettings });
  }
}

function hydrateRacePrefs() {
  let prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem(RACE_PREFS_KEY)) || {};
  } catch {
    prefs = {};
  }
  const session = hydrateRaceSession();
  const playerId = session.playerId || hydrateClientId();
  if (session.playerId) {
    sessionStorage.setItem(CLIENT_KEY, session.playerId);
  }

  return {
    available: false,
    connected: false,
    playerId,
    playerToken: session.playerToken,
    playerName: session.playerName || (typeof prefs.playerName === "string" && prefs.playerName.trim() ? prefs.playerName.slice(0, 28) : DEFAULT_RACE_PLAYER_NAME),
    roomCode: session.roomCode || (typeof prefs.roomCode === "string" ? prefs.roomCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) : ""),
    roleSnapshot: session.role,
    statusSnapshot: session.status,
    eventSource: null,
    room: null,
    shouldRestore: Boolean(session.active && session.playerId && session.roomCode),
    restoreTimer: 0,
    lastProgressSent: 0,
    focusedStartedAt: 0,
    hideTypingUntilNextRace: session.hideTypingUntilNextRace,
    finishedRoundKey: session.finishedRoundKey,
    selectedLessonId: "",
    selectedTextIndexes: [],
    statusMessage: session.active && session.roomCode ? `${session.roomCode}` : "Solo",
    lessonCount: 0,
    textCount: 0,
  };
}

function hydrateRaceSession() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(RACE_SESSION_KEY)) || {};
    const playerId = sanitizeClientId(parsed.playerId);
    const playerToken = sanitizeClientId(parsed.playerToken);
    const roomCode = typeof parsed.roomCode === "string" ? parsed.roomCode.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12) : "";
    const role = ["owner", "member"].includes(parsed.role) ? parsed.role : "";
    const status = ["waiting", "countdown", "running", "finished"].includes(parsed.status) ? parsed.status : "waiting";
    const finishedRoundKey = typeof parsed.finishedRoundKey === "string" ? parsed.finishedRoundKey.replace(/[^A-Z0-9:.-]/gi, "").slice(0, 64) : "";
    return {
      active: parsed.active === true,
      playerId,
      playerToken,
      playerName: sanitizeDisplayName(parsed.playerName || ""),
      roomCode,
      role,
      status,
      hideTypingUntilNextRace: parsed.hideTypingUntilNextRace === true,
      finishedRoundKey,
    };
  } catch {
    return { active: false, playerId: "", playerToken: "", playerName: "", roomCode: "", role: "", status: "waiting", hideTypingUntilNextRace: false, finishedRoundKey: "" };
  }
}

function hydrateClientId() {
  let id = sessionStorage.getItem(CLIENT_KEY);
  if (!id) {
    id = createClientId();
    sessionStorage.setItem(CLIENT_KEY, id);
  }
  return id;
}

function createClientId() {
  return crypto.randomUUID ? crypto.randomUUID() : `client-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function assignFreshRaceClientId() {
  race.playerId = createClientId();
  race.playerToken = "";
  sessionStorage.setItem(CLIENT_KEY, race.playerId);
}

function sanitizeClientId(value) {
  return typeof value === "string" ? value.replace(/[^a-zA-Z0-9:._-]/g, "").slice(0, 80) : "";
}

function sanitizeSettings(nextSettings) {
  const wordFontSize = Number(nextSettings.wordFontSize);
  const soloLessonId = typeof nextSettings.soloLessonId === "string" && nextSettings.soloLessonId ? nextSettings.soloLessonId : GENERATED_LESSON_ID;
  const soloOrder = ["sequential", "random"].includes(nextSettings.soloOrder) ? nextSettings.soloOrder : defaultSettings.soloOrder;
  const randomWordRepeat = Number(nextSettings.randomWordRepeat);
  const gameMode = GAME_MODES.has(nextSettings.gameMode) ? nextSettings.gameMode : defaultSettings.gameMode;
  const keyboardPosition = sanitizeKeyboardPosition(nextSettings.keyboardPosition);
  const typingAreaPosition = sanitizeKeyboardPosition(nextSettings.typingAreaPosition);
  return {
    soloLessonId,
    soloOrder,
    randomWordRepeat: RANDOM_WORD_REPEATS.includes(randomWordRepeat) ? randomWordRepeat : defaultSettings.randomWordRepeat,
    lessonLength: defaultSettings.lessonLength,
    drillStyle: ["adaptive", "balanced", "focus"].includes(nextSettings.drillStyle)
      ? nextSettings.drillStyle
      : defaultSettings.drillStyle,
    wordFontSize: WORD_FONT_SIZES.includes(wordFontSize) ? wordFontSize : defaultSettings.wordFontSize,
    gameMode,
    showKeyboard: nextSettings.showKeyboard !== false,
    keyboardPosition,
    typingAreaPosition,
    sound: Boolean(nextSettings.sound),
  };
}

function sanitizeKeyboardPosition(value) {
  if (!value || typeof value !== "object") {
    return null;
  }
  const x = Number(value.x);
  const y = Number(value.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return null;
  }
  return {
    x: Math.max(0, Math.round(x)),
    y: Math.max(0, Math.round(y)),
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function saveRacePrefs() {
  localStorage.setItem(RACE_PREFS_KEY, JSON.stringify({
    playerName: race.playerName,
    roomCode: race.roomCode,
  }));
}

function saveRaceSession() {
  if (!race.playerId || !race.roomCode) {
    return;
  }
  sessionStorage.setItem(RACE_SESSION_KEY, JSON.stringify({
    active: true,
    playerId: race.playerId,
    playerToken: race.playerToken,
    playerName: race.playerName,
    roomCode: race.roomCode,
    role: getRaceRole(),
    status: race.room?.status || race.statusSnapshot || "waiting",
    hideTypingUntilNextRace: race.hideTypingUntilNextRace,
    finishedRoundKey: race.finishedRoundKey,
  }));
  sessionStorage.setItem(CLIENT_KEY, race.playerId);
}

function clearRaceSession({ rotate = false } = {}) {
  sessionStorage.removeItem(RACE_SESSION_KEY);
  race.shouldRestore = false;
  race.roleSnapshot = "";
  race.statusSnapshot = "waiting";
  race.playerToken = "";
  clearTimeout(race.restoreTimer);
  race.restoreTimer = 0;
  if (rotate) {
    assignFreshRaceClientId();
  }
}

function bindEvents() {
  elements.typingStage.addEventListener("click", focusTrainer);
  elements.typingStage.addEventListener("focus", () => elements.typingStage.classList.add("is-focused"));
  elements.typingStage.addEventListener("blur", () => elements.typingStage.classList.remove("is-focused"));
  elements.typingInput.addEventListener("focus", () => elements.typingStage.classList.add("is-focused"));
  elements.typingInput.addEventListener("blur", () => elements.typingStage.classList.remove("is-focused"));
  elements.typingInput.addEventListener("keydown", handleKeyDown);
  elements.typingInput.addEventListener("input", handleTextInput);
  document.addEventListener("keydown", handleGlobalKeyDown);
  elements.keyboard.addEventListener("click", handleKeyboardClick);
  elements.keyboardToolbar.addEventListener("pointerdown", startKeyboardDrag);
  elements.typingAreaDragHandle.addEventListener("pointerdown", startTypingAreaDrag);
  elements.typingAreaDragHandle.addEventListener("dblclick", resetTypingAreaPosition);
  elements.lessonTranslate.addEventListener("pointerdown", startTypingAreaDrag);
  elements.lessonTranslate.addEventListener("dblclick", resetTypingAreaPosition);
  elements.gameStartButton.addEventListener("click", toggleGame);
  elements.gameResetButton.addEventListener("click", resetGame);
  elements.gameClassicModeButton.addEventListener("click", () => setGameMode("classic"));
  elements.gameKidModeButton.addEventListener("click", () => setGameMode("kid"));
  elements.gameArena.addEventListener("click", focusTrainer);
  elements.saveSettingsButton.addEventListener("click", applySettings);
  elements.resetButton.addEventListener("click", resetProgress);
  elements.soundToggle.addEventListener("click", toggleSound);
  elements.keyboardHideButton.addEventListener("click", () => setKeyboardVisibility(false));
  elements.keyboardShowButton.addEventListener("click", () => setKeyboardVisibility(true));
  elements.soloLessonSelect.addEventListener("change", () => {
    settings.soloLessonId = elements.soloLessonSelect.value || GENERATED_LESSON_ID;
    saveSettings();
  });
  elements.soloOrderSelect.addEventListener("change", () => {
    settings.soloOrder = elements.soloOrderSelect.value;
    saveSettings();
  });
  elements.decreaseRandomWordRepeat.addEventListener("click", () => changeRandomWordRepeat(-1));
  elements.increaseRandomWordRepeat.addEventListener("click", () => changeRandomWordRepeat(1));
  elements.decreaseWordFontSize.addEventListener("click", () => changeWordFontSize(-1));
  elements.increaseWordFontSize.addEventListener("click", () => changeWordFontSize(1));
  elements.openSettingsButton.addEventListener("click", openSettingsDrawer);
  elements.closeSettingsButton.addEventListener("click", closeSettingsDrawer);
  elements.settingsBackdrop.addEventListener("click", closeSettingsDrawer);
  elements.joinRaceButton.addEventListener("click", joinRaceRoom);
  elements.startRaceButton.addEventListener("click", toggleRaceStartStop);
  elements.disbandRaceButton.addEventListener("click", disbandRaceRoom);
  elements.leaveRaceButton.addEventListener("click", leaveRaceRoom);
  elements.raceLessonSelect.addEventListener("change", selectRaceLesson);
  elements.raceTextTrigger.addEventListener("click", toggleRaceTextPopover);
  elements.raceTextCloseButton.addEventListener("click", closeRaceTextPopover);
  elements.raceTextPopover.addEventListener("click", handleRaceTextPopoverClick);
  elements.raceTextOptions.addEventListener("change", selectRaceText);
  elements.importDataButton.addEventListener("click", importTypingData);
  elements.importFile.addEventListener("change", previewImportFile);
  elements.playerName.addEventListener("input", () => {
    race.playerName = sanitizeDisplayName(elements.playerName.value);
    saveRacePrefs();
  });
  elements.roomCode.addEventListener("input", () => {
    elements.roomCode.value = elements.roomCode.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
    race.roomCode = elements.roomCode.value;
    saveRacePrefs();
  });
  elements.closeResultButton.addEventListener("click", () => elements.resultDialog.close());
  elements.continueButton.addEventListener("click", () => {
    elements.resultDialog.close();
    startNewLesson({ ask: false });
  });
  window.addEventListener("resize", () => {
    scheduleChartDraw();
    clampStoredKeyboardPosition();
    clampStoredTypingAreaPosition();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("drawer-open")) {
      event.preventDefault();
      closeSettingsDrawer();
    }
    if (event.key === "Escape" && !elements.raceTextPopover.hidden) {
      event.preventDefault();
      closeRaceTextPopover();
    }
  });

  for (const tab of document.querySelectorAll("[data-mode-tab]")) {
    tab.addEventListener("click", () => switchMode(tab.dataset.modeTab));
  }
}

function handleGlobalKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  if (activeMode === "game") {
    handleGameKeyDown(event);
    return;
  }

  const tagName = document.activeElement?.tagName;
  const isFormField = ["SELECT", "BUTTON", "INPUT", "TEXTAREA"].includes(tagName) && document.activeElement !== elements.typingInput;
  if (isFormField) {
    return;
  }

  if (isTypingKey(event)) {
    focusTrainer();
  }
}

function handleKeyDown(event) {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  if (activeMode === "game") {
    handleGameKeyDown(event);
    return;
  }

  if (event.key === "Backspace") {
    event.preventDefault();
    erasePreviousCharacter();
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    startNewLesson({ ask: true });
    return;
  }

  if (!isTypingKey(event)) {
    return;
  }

  event.preventDefault();
  const char = event.key === " " ? " " : event.key.toLowerCase();
  acceptCharacter(char);
  elements.typingInput.value = "";
}

function handleTextInput() {
  if (activeMode === "game") {
    elements.typingInput.value = "";
    return;
  }

  const value = elements.typingInput.value;
  if (!value) {
    return;
  }

  for (const rawChar of value) {
    const char = rawChar === " " ? " " : rawChar.toLowerCase();
    if (/^[a-z ]$/.test(char)) {
      acceptCharacter(char);
    }
  }
  elements.typingInput.value = "";
}

function handleKeyboardClick(event) {
  const button = event.target.closest(".key");
  if (!button) {
    return;
  }
  const key = button.dataset.key;
  if (key === "Backspace") {
    erasePreviousCharacter();
  } else {
    acceptCharacter(key);
  }
  focusTrainer();
}

function startKeyboardDrag(event) {
  if (event.button !== 0 || event.target.closest("button, input, select, textarea, a")) {
    return;
  }
  if (elements.keyboardPanel.hidden || isKeyboardSuppressed()) {
    return;
  }

  const rect = elements.keyboardPanel.getBoundingClientRect();
  keyboardDragState = {
    pointerId: event.pointerId,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
  };
  elements.keyboardPanel.classList.add("is-dragging");
  elements.keyboardToolbar.setPointerCapture?.(event.pointerId);
  window.addEventListener("pointermove", dragKeyboardPanel);
  window.addEventListener("pointerup", stopKeyboardDrag, { once: true });
  window.addEventListener("pointercancel", stopKeyboardDrag, { once: true });
  event.preventDefault();
}

function dragKeyboardPanel(event) {
  if (!keyboardDragState || event.pointerId !== keyboardDragState.pointerId) {
    return;
  }
  const nextPosition = clampKeyboardPosition(event.clientX - keyboardDragState.offsetX, event.clientY - keyboardDragState.offsetY);
  settings.keyboardPosition = nextPosition;
  applyKeyboardPosition(nextPosition);
}

function stopKeyboardDrag(event) {
  if (!keyboardDragState || event.pointerId !== keyboardDragState.pointerId) {
    return;
  }
  elements.keyboardPanel.classList.remove("is-dragging");
  elements.keyboardToolbar.releasePointerCapture?.(event.pointerId);
  window.removeEventListener("pointermove", dragKeyboardPanel);
  keyboardDragState = null;
  saveSettings();
  focusTrainer();
}

function startTypingAreaDrag(event) {
  const isTypingAreaHandle = event.target.closest(".typing-area-drag-handle");
  if (event.button !== 0 || (event.target.closest("button, input, select, textarea, a") && !isTypingAreaHandle)) {
    return;
  }
  if (elements.typingArea.hidden || activeMode === "game") {
    return;
  }

  if (!prepareTypingAreaForDrag()) {
    return;
  }
  const rect = elements.typingArea.getBoundingClientRect();
  typingAreaDragState = {
    pointerId: event.pointerId,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
  };
  elements.typingArea.classList.add("is-dragging");
  const captureTarget = event.currentTarget || elements.typingAreaDragHandle;
  captureTarget.setPointerCapture?.(event.pointerId);
  window.addEventListener("pointermove", dragTypingArea);
  window.addEventListener("pointerup", stopTypingAreaDrag, { once: true });
  window.addEventListener("pointercancel", stopTypingAreaDrag, { once: true });
  event.preventDefault();
}

function dragTypingArea(event) {
  if (!typingAreaDragState || event.pointerId !== typingAreaDragState.pointerId) {
    return;
  }
  const nextPosition = clampTypingAreaPosition(event.clientX - typingAreaDragState.offsetX, event.clientY - typingAreaDragState.offsetY);
  settings.typingAreaPosition = nextPosition;
  applyTypingAreaPosition(nextPosition);
}

function stopTypingAreaDrag(event) {
  if (!typingAreaDragState || event.pointerId !== typingAreaDragState.pointerId) {
    return;
  }
  elements.typingArea.classList.remove("is-dragging");
  elements.typingAreaDragHandle.releasePointerCapture?.(event.pointerId);
  elements.lessonTranslate.releasePointerCapture?.(event.pointerId);
  window.removeEventListener("pointermove", dragTypingArea);
  typingAreaDragState = null;
  saveSettings();
  focusTrainer();
}

function resetTypingAreaPosition() {
  if (elements.typingArea.hidden || activeMode === "game") {
    return;
  }
  settings.typingAreaPosition = null;
  saveSettings();
  resetTypingAreaFloating();
  window.requestAnimationFrame(syncTypingAreaFloating);
  focusTrainer();
}

function isTypingKey(event) {
  return event.key === " " || /^[a-zA-Z]$/.test(event.key);
}

function focusTrainer() {
  if (activeMode === "game") {
    elements.gameArena.focus({ preventScroll: true });
    return;
  }
  elements.typingInput.focus({ preventScroll: true });
}

function createLesson(options = {}) {
  const raceText = options.text ? normalizePracticeText(options.text) : "";
  const soloSelection = !raceText && (options.mode || "solo") === "solo" ? pickSoloLessonText() : null;
  const letters = getUnlockedLetters();
  const sourceText = raceText || soloSelection?.text || "";
  const focus = sourceText ? pickFocusLetter(sourceText) : LETTER_ORDER[Math.max(0, state.unlockedCount - 1)];
  const text = sourceText || generateLessonText(letters, focus, settings.lessonLength);

  return {
    text,
    focus,
    mode: options.mode || "solo",
    raceRoom: options.roomCode || "",
    lessonId: options.lessonId || soloSelection?.lessonId || "",
    lessonTitle: options.lessonTitle || soloSelection?.lessonTitle || "",
    translate: typeof options.translate === "string" ? options.translate : soloSelection?.translate || "",
    textIndex: Number.isInteger(options.textIndex) ? options.textIndex : Number.isInteger(soloSelection?.textIndex) ? soloSelection.textIndex : -1,
    textIndexes: Array.isArray(options.textIndexes) ? options.textIndexes : Array.isArray(soloSelection?.textIndexes) ? soloSelection.textIndexes : [],
    order: soloSelection?.order || "",
    serverStartsAt: Number(options.startsAt) || 0,
    serverStartedAt: Number(options.startedAt) || 0,
    createdAt: Date.now(),
    startedAt: 0,
    completedAt: 0,
    currentIndex: 0,
    typed: Array(text.length).fill(null),
    errorFlags: Array(text.length).fill(false),
    completed: false,
  };
}

function pickSoloLessonText() {
  const selectedLesson = getSelectedSoloLesson();
  if (!selectedLesson || selectedLesson.texts.length === 0) {
    return null;
  }

  if (settings.soloOrder === "random") {
    return buildRandomSoloLessonText(selectedLesson);
  }

  const progress = getSoloLessonProgress(selectedLesson.id, selectedLesson.texts.length);
  const textIndex = pickSequentialTextIndex(progress, selectedLesson.texts.length);
  return {
    lessonId: selectedLesson.id,
    lessonTitle: selectedLesson.title,
    textIndex,
    order: "sequential",
    translate: selectedLesson.translates?.[textIndex] || "",
    text: selectedLesson.texts[textIndex],
  };
}

function buildRandomSoloLessonText(selectedLesson) {
  const textCount = selectedLesson.texts.length;
  const progress = getSoloLessonProgress(selectedLesson.id, textCount);
  const availableIndexes = getAvailableTextIndexes(progress, textCount);
  const indexes = shuffleArray(availableIndexes);
  const targetLength = Math.max(12, Number(settings.lessonLength) || defaultSettings.lessonLength);
  const parts = [];
  let text = "";
  let cursor = 0;

  while (text.length < targetLength && cursor < indexes.length) {
    const index = indexes[cursor];
    parts.push(selectedLesson.texts[index]);
    text = parts.join(" ");
    cursor += 1;
  }

  const normalized = repeatRandomWords(normalizePracticeText(text).trim());
  return {
    lessonId: selectedLesson.id,
    lessonTitle: selectedLesson.title,
    textIndex: indexes[0] ?? -1,
    textIndexes: indexes.slice(0, Math.max(1, cursor)),
    order: "random",
    text: normalized || selectedLesson.texts[indexes[0] || 0],
  };
}

function repeatRandomWords(text) {
  const repeat = clamp(Number(settings.randomWordRepeat) || 1, 1, RANDOM_WORD_REPEATS.at(-1));
  if (repeat <= 1) {
    return text;
  }
  return text
    .split(" ")
    .filter(Boolean)
    .flatMap((word) => Array(repeat).fill(word))
    .join(" ");
}

function pickSequentialTextIndex(progress, textCount) {
  const availableIndexes = getAvailableTextIndexes(progress, textCount);
  return availableIndexes.find((index) => index >= progress.nextIndex) ?? availableIndexes[0] ?? 0;
}

function getAvailableTextIndexes(progress, textCount) {
  const completed = new Set(progress.completedIndexes);
  if (completed.size >= textCount) {
    return Array.from({ length: textCount }, (_, index) => index);
  }
  return Array.from({ length: textCount }, (_, index) => index).filter((index) => !completed.has(index));
}

function shuffleArray(values) {
  const indexes = [...values];
  for (let index = indexes.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(0, index);
    [indexes[index], indexes[swapIndex]] = [indexes[swapIndex], indexes[index]];
  }
  return indexes;
}

function getSelectedSoloLesson() {
  if (settings.soloLessonId === GENERATED_LESSON_ID) {
    return null;
  }
  return lessonCatalog.lessons.find((item) => item.id === settings.soloLessonId) || null;
}

function getSoloLessonProgress(lessonId, textCount) {
  const current = state.lessonProgress[lessonId] || {};
  const completedIndexes = sanitizeCompletedIndexes(current.completedIndexes, textCount);
  return {
    nextIndex: clamp(Number(current.nextIndex) || 0, 0, Math.max(0, textCount - 1)),
    completedCount: Number(current.completedCount) || 0,
    completedIndexes,
  };
}

function sanitizeCompletedIndexes(value, textCount) {
  if (!Array.isArray(value)) {
    return [];
  }
  return [...new Set(value
    .map((index) => Number(index))
    .filter((index) => Number.isInteger(index) && index >= 0 && index < textCount))]
    .sort((a, b) => a - b);
}

function mergeCompletedIndexes(progress, usedIndexes, textCount) {
  const base = progress.completedIndexes.length >= textCount ? [] : progress.completedIndexes;
  return [...new Set([...base, ...usedIndexes]
    .map((index) => Number(index))
    .filter((index) => Number.isInteger(index) && index >= 0 && index < textCount))]
    .sort((a, b) => a - b);
}

function nextSequentialIndex(completedIndexes, afterIndex, textCount) {
  const completed = new Set(completedIndexes);
  if (completed.size >= textCount) {
    return 0;
  }
  for (let offset = 1; offset <= textCount; offset += 1) {
    const candidate = (afterIndex + offset) % textCount;
    if (!completed.has(candidate)) {
      return candidate;
    }
  }
  return 0;
}

function advanceSoloLessonProgress() {
  if (lesson.mode !== "solo" || !lesson.lessonId) {
    return;
  }

  const selectedLesson = lessonCatalog.lessons.find((item) => item.id === lesson.lessonId);
  const textCount = selectedLesson?.texts.length || 0;
  if (textCount === 0) {
    return;
  }

  const current = getSoloLessonProgress(lesson.lessonId, textCount);
  if (lesson.order === "random") {
    const usedIndexes = Array.isArray(lesson.textIndexes) && lesson.textIndexes.length > 0
      ? lesson.textIndexes
      : [lesson.textIndex];
    const completedIndexes = mergeCompletedIndexes(current, usedIndexes, textCount);
    state.lessonProgress[lesson.lessonId] = {
      nextIndex: nextSequentialIndex(completedIndexes, lesson.textIndex, textCount),
      completedCount: current.completedCount + 1,
      lastTextIndex: lesson.textIndex,
      lastTextIndexes: lesson.textIndexes,
      completedIndexes,
      order: "random",
      updatedAt: new Date().toISOString(),
    };
    return;
  }

  if (lesson.textIndex < 0) {
    return;
  }

  const completedIndexes = mergeCompletedIndexes(current, [lesson.textIndex], textCount);
  state.lessonProgress[lesson.lessonId] = {
    nextIndex: nextSequentialIndex(completedIndexes, lesson.textIndex, textCount),
    completedCount: current.completedCount + 1,
    lastTextIndex: lesson.textIndex,
    completedIndexes,
    order: "sequential",
    updatedAt: new Date().toISOString(),
  };
}

function normalizePracticeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeTranslateText(value) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
}

function pickFocusLetter(text) {
  const counts = new Map();
  for (const letter of text) {
    if (/^[a-z]$/.test(letter)) {
      counts.set(letter, (counts.get(letter) || 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "e";
}

function getUnlockedLetters() {
  return LETTER_ORDER.slice(0, state.unlockedCount);
}

function generateLessonText(letters, focus, targetLength) {
  const words = [];
  let text = "";
  let guard = 0;

  while (text.length < targetLength && guard < targetLength * 2) {
    guard += 1;
    words.push(makePracticeWord(letters, focus));
    text = words.join(" ");
  }

  text = text.slice(0, targetLength).trim();
  if (!text.includes(focus)) {
    text = `${focus}${text.slice(1)}`;
  }
  return text;
}

function makePracticeWord(letters, focus) {
  const weakLetters = getWeakLetters(4).map((item) => item.letter);
  const vowels = letters.filter((letter) => VOWELS.has(letter));
  const consonants = letters.filter((letter) => !VOWELS.has(letter));
  const length = randomInt(2, 7);
  const heavyFocus = settings.drillStyle === "focus";
  const adaptive = settings.drillStyle === "adaptive";
  const targetProbability = heavyFocus ? 0.72 : adaptive ? 0.46 : 0.25;
  const shouldInjectFocus = Math.random() < targetProbability;
  const output = [];
  let wantVowel = consonants.length === 0 || Math.random() > 0.58;

  for (let index = 0; index < length; index += 1) {
    const source = wantVowel && vowels.length > 0 ? vowels : consonants.length > 0 ? consonants : letters;
    output.push(weightedPick(source, focus, weakLetters));
    wantVowel = Math.random() < 0.72 ? !wantVowel : wantVowel;
  }

  if (shouldInjectFocus && !output.includes(focus)) {
    output[randomInt(0, output.length - 1)] = focus;
  }

  return output.join("");
}

function weightedPick(source, focus, weakLetters) {
  const pool = [];
  for (const letter of source) {
    let weight = 2;
    if (letter === focus) {
      weight += settings.drillStyle === "focus" ? 7 : 4;
    }
    if (settings.drillStyle === "adaptive" && weakLetters.includes(letter)) {
      weight += 3;
    }
    if (VOWELS.has(letter)) {
      weight += 1;
    }
    for (let index = 0; index < weight; index += 1) {
      pool.push(letter);
    }
  }
  return pool[randomInt(0, pool.length - 1)] || source[0] || focus;
}

function acceptCharacter(char) {
  if (lesson.completed || lesson.currentIndex >= lesson.text.length) {
    return;
  }

  if (lesson.mode === "race" && !canTypeRace()) {
    updateRaceStartOverlay();
    return;
  }

  if (!lesson.startedAt) {
    lesson.startedAt = lesson.mode === "race" && lesson.serverStartedAt
      ? performance.now() - Math.max(0, Date.now() - lesson.serverStartedAt)
      : performance.now();
  }

  const index = lesson.currentIndex;
  const expected = lesson.text[index];
  const correct = char === expected;

  if (lesson.mode === "race" && !correct) {
    const firstErrorAtIndex = !lesson.errorFlags[index];
    lesson.errorFlags[index] = true;
    lesson.typed[index] = {
      char,
      expected,
      correct: false,
      time: performance.now(),
    };
    pulseKey(char, false);
    playTone("miss");
    renderPracticeOnly();
    if (firstErrorAtIndex) {
      sendRaceProgress(false);
    }
    return;
  }

  lesson.typed[index] = {
    char,
    expected,
    correct,
    time: performance.now(),
  };
  lesson.currentIndex += 1;

  pulseKey(char, correct);
  if (!correct) {
    playTone("miss");
  }

  if (lesson.currentIndex >= lesson.text.length) {
    finishLesson();
    return;
  }

  renderPracticeOnly();
  if (lesson.mode === "race") {
    sendRaceProgress(false);
  }
}

function erasePreviousCharacter() {
  if (lesson.completed || lesson.mode === "race" || lesson.currentIndex === 0) {
    return;
  }
  lesson.currentIndex -= 1;
  lesson.typed[lesson.currentIndex] = null;
  renderPracticeOnly();
  if (lesson.mode === "race") {
    sendRaceProgress(false);
  }
}

function finishLesson() {
  lesson.completed = true;
  lesson.completedAt = performance.now();
  const summary = summarizeLesson();
  if (lesson.mode === "race") {
    race.hideTypingUntilNextRace = true;
    race.finishedRoundKey = getRaceRoundKey(race.room);
    saveRaceSession();
    sendRaceProgress(true, summary);
    renderAll();
    playTone(summary.accuracy >= 92 ? "done" : "miss");
    return;
  }
  commitLessonStats(summary);
  const unlock = maybeUnlockNextLetter(summary);
  if (shouldContinueSoloLessonSilently()) {
    saveState();
    lesson = createLesson();
    renderAll();
    playTone(summary.accuracy >= 92 ? "done" : "miss");
    focusTrainer();
    return;
  }
  saveState();
  renderAll();
  playTone(summary.accuracy >= 92 ? "done" : "miss");
  showResult(summary, unlock);
}

function shouldContinueSoloLessonSilently() {
  if (lesson.mode !== "solo" || !lesson.lessonId) {
    return false;
  }
  const selectedLesson = lessonCatalog.lessons.find((item) => item.id === lesson.lessonId);
  const textCount = selectedLesson?.texts.length || 0;
  if (textCount <= 1) {
    return false;
  }
  const progress = getSoloLessonProgress(lesson.lessonId, textCount);
  return progress.completedIndexes.length < textCount;
}

function summarizeLesson() {
  const typed = lesson.typed.filter(Boolean);
  const raceMode = lesson.mode === "race";
  const raceErrors = raceMode ? lesson.errorFlags.filter(Boolean).length : 0;
  const correctCount = raceMode ? Math.min(lesson.currentIndex, lesson.text.length) : typed.filter((entry) => entry.correct).length;
  const typedCount = raceMode ? correctCount + raceErrors : typed.length;
  const errors = raceMode ? raceErrors : typedCount - correctCount;
  const elapsed = getElapsedMs();
  const wpm = elapsed > 0 ? Math.round((correctCount / 5) / (elapsed / 60000)) : 0;
  const accuracy = typedCount > 0 ? Math.round((correctCount / typedCount) * 100) : 100;

  return {
    date: new Date().toISOString(),
    wpm,
    accuracy,
    errors,
    typedCount,
    correctCount,
    durationMs: Math.round(elapsed),
    focus: lesson.focus,
    unlockedCount: state.unlockedCount,
  };
}

function getElapsedMs() {
  if (!lesson.startedAt) {
    return 0;
  }
  const end = lesson.completedAt || performance.now();
  return Math.max(0, end - lesson.startedAt);
}

function commitLessonStats(summary) {
  if (lesson.lessonId) {
    summary.lessonId = lesson.lessonId;
    summary.lessonTitle = lesson.lessonTitle;
    summary.textIndex = lesson.textIndex;
  }
  state.stats.totalChars += summary.typedCount;
  state.stats.correctChars += summary.correctCount;
  state.stats.bestWpm = Math.max(state.stats.bestWpm, summary.wpm);
  state.stats.lessons.push(summary);
  state.stats.lessons = state.stats.lessons.slice(-120);
  state.lessonNumber += 1;
  advanceSoloLessonProgress();

  const typed = lesson.typed.filter(Boolean);
  for (let index = 0; index < typed.length; index += 1) {
    const entry = typed[index];
    if (!/^[a-z]$/.test(entry.expected)) {
      continue;
    }

    const stats = state.letters[entry.expected];
    if (entry.correct) {
      stats.hits += 1;
    } else {
      stats.misses += 1;
    }

    const previous = typed[index - 1];
    if (previous && entry.time > previous.time) {
      stats.latencySum += Math.min(entry.time - previous.time, 2800);
      stats.latencyCount += 1;
    }
  }
}

function maybeUnlockNextLetter(summary) {
  if (state.unlockedCount >= LETTER_ORDER.length) {
    return { unlocked: false, message: "The full alphabet is unlocked. Now refine speed and consistency." };
  }

  const focusStats = state.letters[lesson.focus];
  const attempts = focusStats.hits + focusStats.misses;
  const accuracy = attempts ? focusStats.hits / attempts : 0;
  const avgLatency = focusStats.latencyCount ? focusStats.latencySum / focusStats.latencyCount : 1400;
  const focusReady = attempts >= 18 && accuracy >= 0.9 && avgLatency <= 1150;
  const cleanRunReady = summary.accuracy >= 95 && summary.wpm >= 22 && summary.errors <= Math.max(3, lesson.text.length * 0.03);

  if (focusReady || cleanRunReady) {
    state.unlockedCount += 1;
    const nextLetter = LETTER_ORDER[state.unlockedCount - 1].toUpperCase();
    return {
      unlocked: true,
      message: `Unlocked ${nextLetter}. The next lesson will weave it into the alphabet.`,
    };
  }

  return {
    unlocked: false,
    message: `Keep drilling ${lesson.focus.toUpperCase()}. Aim for 90%+ accuracy with a relaxed, even cadence.`,
  };
}

function startNewLesson({ ask }) {
  if (ask && lesson.currentIndex > 0 && !lesson.completed) {
    const shouldReplace = window.confirm("Start a fresh lesson and discard the current run?");
    if (!shouldReplace) {
      focusTrainer();
      return;
    }
  }

  lesson = createLesson();
  switchMode("solo", { focus: false });
  renderAll();
  focusTrainer();
}

function resetProgress() {
  const shouldReset = window.confirm("Reset all local typing progress? This cannot be undone.");
  if (!shouldReset) {
    focusTrainer();
    return;
  }

  state = sanitizeState(structuredClone(defaultState));
  lesson = createLesson();
  saveState();
  renderAll();
  focusTrainer();
}

function applySettings() {
  settings.soloLessonId = elements.soloLessonSelect.value || GENERATED_LESSON_ID;
  settings.soloOrder = elements.soloOrderSelect.value;
  settings.randomWordRepeat = Number(elements.randomWordRepeat.value);
  settings.lessonLength = defaultSettings.lessonLength;
  settings.drillStyle = elements.drillStyle.value;
  settings.wordFontSize = Number(elements.wordFontSize.value);
  settings.showKeyboard =true;
  applyWordFontSize();
  saveSettings();
  closeSettingsDrawer();
  if (activeMode === "game") {
    renderAll();
    focusTrainer();
    return;
  }
  if (activeMode === "race") {
    renderAll();
    if (!elements.typingArea.hidden && canTypeRace()) {
      focusTrainer();
    }
    return;
  }
  startNewLesson({ ask: lesson.currentIndex > 0 && !lesson.completed });
}

function toggleSound() {
  settings.sound = !settings.sound;
  saveSettings();
  renderSoundButton();
  if (settings.sound) {
    playTone("done");
  }
  focusTrainer();
}

function setKeyboardVisibility(visible) {
  settings.showKeyboard = Boolean(visible);
  saveSettings();
  renderKeyboardPanelVisibility();
  if (settings.showKeyboard) {
    window.requestAnimationFrame(() => applyKeyboardPosition(settings.keyboardPosition));
  }
  focusTrainer();
}

function syncSettingsControls() {
  syncSoloLessonSelectOptions();
  elements.soloLessonSelect.value = settings.soloLessonId;
  elements.soloOrderSelect.value = settings.soloOrder;
  setRandomWordRepeatControl(settings.randomWordRepeat);
  elements.drillStyle.value = settings.drillStyle;
  setWordFontSizeControl(settings.wordFontSize);
  elements.playerName.value = race.playerName;
  elements.roomCode.value = race.roomCode;
  applyWordFontSize();
  renderSoundButton();
}

function syncSoloLessonSelectOptions() {
  const currentValue = settings.soloLessonId || GENERATED_LESSON_ID;
  const options = [`<option value="${GENERATED_LESSON_ID}">Generated drills</option>`];
  for (const item of lessonCatalog.lessons) {
    options.push(`<option value="${escapeHtml(item.id)}">${escapeHtml(item.title)} (${item.texts.length})</option>`);
  }
  if (currentValue !== GENERATED_LESSON_ID && !lessonCatalog.lessons.some((item) => item.id === currentValue)) {
    options.push(`<option value="${escapeHtml(currentValue)}">Selected lesson unavailable</option>`);
  }
  elements.soloLessonSelect.innerHTML = options.join("");
  elements.soloLessonSelect.value = currentValue;
}

function applyWordFontSize() {
  document.documentElement.style.setProperty("--lesson-font-size", `${settings.wordFontSize}px`);
}

function setWordFontSizeControl(value) {
  const current = WORD_FONT_SIZES.includes(Number(value)) ? Number(value) : defaultSettings.wordFontSize;
  const index = WORD_FONT_SIZES.indexOf(current);
  elements.wordFontSize.value = String(current);
  elements.wordFontSizeValue.textContent = `${current}px`;
  elements.decreaseWordFontSize.disabled = index <= 0;
  elements.increaseWordFontSize.disabled = index >= WORD_FONT_SIZES.length - 1;
}

function changeWordFontSize(direction) {
  const current = Number(elements.wordFontSize.value) || settings.wordFontSize;
  const index = Math.max(0, WORD_FONT_SIZES.indexOf(current));
  const nextIndex = Math.min(WORD_FONT_SIZES.length - 1, Math.max(0, index + direction));
  setWordFontSizeControl(WORD_FONT_SIZES[nextIndex]);
}

function setRandomWordRepeatControl(value) {
  const current = RANDOM_WORD_REPEATS.includes(Number(value)) ? Number(value) : defaultSettings.randomWordRepeat;
  const index = RANDOM_WORD_REPEATS.indexOf(current);
  elements.randomWordRepeat.value = String(current);
  elements.randomWordRepeatValue.textContent = `${current}x`;
  elements.decreaseRandomWordRepeat.disabled = index <= 0;
  elements.increaseRandomWordRepeat.disabled = index >= RANDOM_WORD_REPEATS.length - 1;
}

function changeRandomWordRepeat(direction) {
  const current = Number(elements.randomWordRepeat.value) || settings.randomWordRepeat;
  const index = Math.max(0, RANDOM_WORD_REPEATS.indexOf(current));
  const nextIndex = Math.min(RANDOM_WORD_REPEATS.length - 1, Math.max(0, index + direction));
  setRandomWordRepeatControl(RANDOM_WORD_REPEATS[nextIndex]);
}

function renderAll() {
  renderPracticeOnly();
  renderLetterGrid();
  renderKeyboard();
  renderDashboard();
  renderRacePanel();
  renderGamePanel();
  syncModeDisplay();
  syncTypingAreaVisibility();
}

function syncTypingAreaVisibility() {
  elements.typingArea.hidden = isTypingAreaSuppressed();
  if (elements.typingArea.hidden) {
    resetTypingAreaFloating();
  } else {
    window.requestAnimationFrame(syncTypingAreaFloating);
  }
  renderKeyboardPanelVisibility();
}

function isTypingAreaSuppressed() {
  return activeMode === "game" || isRaceFinishedView() || (activeMode === "race" && !isInRaceRoom());
}

function isKeyboardSuppressed() {
  return activeMode === "game" || isRaceFinishedView() || (activeMode === "race" && !isInRaceRoom());
}

function renderKeyboardPanelVisibility() {
  const suppressed = isKeyboardSuppressed();
  const shouldShowPanel = settings.showKeyboard && !suppressed;
  elements.keyboardPanel.hidden = !shouldShowPanel;
  elements.keyboardShowButton.hidden = shouldShowPanel || suppressed;
  if (shouldShowPanel) {
    window.requestAnimationFrame(() => applyKeyboardPosition(settings.keyboardPosition));
  }
}

function applyKeyboardPosition(position) {
  if (!position) {
    elements.keyboardPanel.style.left = "";
    elements.keyboardPanel.style.top = "";
    elements.keyboardPanel.style.bottom = "";
    elements.keyboardPanel.style.transform = "";
    return;
  }

  const nextPosition = clampKeyboardPosition(position.x, position.y);
  elements.keyboardPanel.style.left = `${nextPosition.x}px`;
  elements.keyboardPanel.style.top = `${nextPosition.y}px`;
  elements.keyboardPanel.style.bottom = "auto";
  elements.keyboardPanel.style.transform = "none";
}

function clampKeyboardPosition(x, y) {
  const panel = elements.keyboardPanel;
  const margin = 12;
  const rect = panel.getBoundingClientRect();
  const width = rect.width || Math.min(1060, window.innerWidth - margin * 2);
  const height = rect.height || 260;
  const maxX = Math.max(margin, window.innerWidth - width - margin);
  const maxY = Math.max(margin, window.innerHeight - height - margin);
  return {
    x: Math.round(clamp(Number(x) || margin, margin, maxX)),
    y: Math.round(clamp(Number(y) || margin, margin, maxY)),
  };
}

function clampStoredKeyboardPosition() {
  if (!settings.keyboardPosition || elements.keyboardPanel.hidden) {
    return;
  }
  settings.keyboardPosition = clampKeyboardPosition(settings.keyboardPosition.x, settings.keyboardPosition.y);
  applyKeyboardPosition(settings.keyboardPosition);
  saveSettings();
}

function canFloatTypingArea() {
  return window.innerWidth > 700;
}

function syncTypingAreaFloating() {
  if (elements.typingArea.hidden || activeMode === "game" || !canFloatTypingArea()) {
    resetTypingAreaFloating();
    return;
  }

  if (settings.typingAreaPosition) {
    elements.typingArea.classList.add("is-floating");
    applyTypingAreaPosition(settings.typingAreaPosition);
    return;
  }

  if (elements.typingArea.classList.contains("is-floating")) {
    return;
  }

  const rect = elements.typingArea.getBoundingClientRect();
  const fallbackPosition = clampTypingAreaPosition(rect.left, rect.top);
  elements.typingArea.classList.add("is-floating");
  applyTypingAreaPosition(fallbackPosition);
}

function prepareTypingAreaForDrag() {
  if (elements.typingArea.hidden || activeMode === "game" || !canFloatTypingArea()) {
    return false;
  }
  const rect = elements.typingArea.getBoundingClientRect();
  const fallbackPosition = settings.typingAreaPosition || clampTypingAreaPosition(rect.left, rect.top);
  elements.typingArea.classList.add("is-floating");
  applyTypingAreaPosition(fallbackPosition);
  return true;
}

function resetTypingAreaFloating() {
  elements.typingArea.classList.remove("is-floating", "is-dragging");
  elements.typingArea.style.left = "";
  elements.typingArea.style.top = "";
  elements.typingArea.style.width = "";
}

function applyTypingAreaPosition(position) {
  if (!position) {
    resetTypingAreaFloating();
    return;
  }

  const nextPosition = clampTypingAreaPosition(position.x, position.y);
  elements.typingArea.classList.add("is-floating");
  elements.typingArea.style.left = `${nextPosition.x}px`;
  elements.typingArea.style.top = `${nextPosition.y}px`;
  elements.typingArea.style.width = `min(96vw, 1760px)`;
}

function clampTypingAreaPosition(x, y) {
  const panel = elements.typingArea;
  const margin = 12;
  const rect = panel.getBoundingClientRect();
  const width = rect.width || Math.min(1760, window.innerWidth - margin * 2);
  const height = Math.min(rect.height || 280, window.innerHeight - margin * 2);
  const maxX = Math.max(margin, window.innerWidth - width - margin);
  const maxY = Math.max(margin, window.innerHeight - height - margin);
  return {
    x: Math.round(clamp(Number(x) || margin, margin, maxX)),
    y: Math.round(clamp(Number(y) || margin, margin, maxY)),
  };
}

function clampStoredTypingAreaPosition() {
  if (elements.typingArea.hidden || activeMode === "game" || !canFloatTypingArea()) {
    resetTypingAreaFloating();
    return;
  }

  if (settings.typingAreaPosition) {
    settings.typingAreaPosition = clampTypingAreaPosition(settings.typingAreaPosition.x, settings.typingAreaPosition.y);
    applyTypingAreaPosition(settings.typingAreaPosition);
    saveSettings();
    return;
  }

  window.requestAnimationFrame(syncTypingAreaFloating);
}

function isRaceFinishedView() {
  const currentPlayer = getCurrentRacePlayer();
  return activeMode === "race"
    && (race.hideTypingUntilNextRace
      || (["running", "finished"].includes(race.room?.status) && currentPlayer?.finished)
      || race.room?.status === "finished");
}

function renderPracticeOnly() {
  const summary = summarizeLesson();
  renderLessonTextProgress();
  elements.liveWpm.textContent = String(summary.wpm);
  elements.liveAccuracy.textContent = String(summary.accuracy);
  elements.liveErrors.textContent = String(summary.errors);
  elements.focusKey.textContent = lesson.focus.toUpperCase();
  elements.focusHint.textContent = lesson.mode === "race" ? "race" : ratingFor(lesson.focus) < 0.4 ? "learning" : "focus";
  renderLessonTranslate();
  renderLessonCopy();
  renderKeyboardState();
}

function renderLessonTranslate() {
  const shouldShow = activeMode === "solo"
    && lesson.mode === "solo"
    && lesson.order === "sequential"
    && typeof lesson.translate === "string"
    && lesson.translate.trim().length > 0;
  elements.typingArea.classList.toggle("has-translate", shouldShow);
  elements.lessonTranslate.hidden = !shouldShow;
  elements.lessonTranslate.textContent = shouldShow ? lesson.translate.trim() : "";
  elements.lessonTranslate.title = shouldShow ? "Drag to move. Double-click to reset position." : "";
  if (!elements.typingArea.hidden && activeMode !== "game") {
    window.requestAnimationFrame(syncTypingAreaFloating);
  }
}

function renderLessonTextProgress() {
  const progress = getLessonTextProgress();
  elements.lessonTitle.textContent = progress.title;
  elements.profilePercent.textContent = progress.label;
  elements.lessonProgressBar.style.setProperty("--lesson-progress", `${progress.percent}%`);
}

function getLessonTextProgress() {
  if (lesson.mode === "race") {
    const selectedCount = Array.isArray(lesson.textIndexes) && lesson.textIndexes.length > 0 ? lesson.textIndexes.length : 1;
    return {
      title: `Race ${lesson.raceRoom}`,
      label: `${selectedCount} race text${selectedCount === 1 ? "" : "s"}`,
      percent: lesson.completed ? 100 : 0,
    };
  }

  if (!lesson.lessonId) {
    return {
      title: "Generated drills",
      label: `${lesson.completed ? 1 : 0} / 1 text`,
      percent: lesson.completed ? 100 : 0,
    };
  }

  const selectedLesson = lessonCatalog.lessons.find((item) => item.id === lesson.lessonId);
  if (!selectedLesson) {
    return {
      title: lesson.lessonTitle || "Selected lesson",
      label: "0 / 0 texts",
      percent: 0,
    };
  }

  const total = selectedLesson.texts.length;
  const progress = getSoloLessonProgress(lesson.lessonId, total);
  const shouldShowNewRound = progress.completedIndexes.length >= total && !lesson.completed && lesson.currentIndex === 0;
  const completed = shouldShowNewRound ? 0 : Math.min(progress.completedIndexes.length, total);
  return {
    title: lesson.lessonTitle || selectedLesson.title,
    label: `${completed} / ${total} text${total === 1 ? "" : "s"}`,
    percent: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

function renderLessonCopy() {
  elements.lessonCopy.innerHTML = lesson.text
    .split("")
    .map((char, index) => {
      const entry = lesson.typed[index];
      const classes = ["char"];
      if (char === " ") {
        classes.push("is-space");
      }
      if (entry?.correct) {
        classes.push("is-correct");
      } else if (entry && !entry.correct) {
        classes.push("is-error");
      }
      if (index === lesson.currentIndex && !lesson.completed) {
        classes.push("is-current");
      }
      const aria = char === " " ? " aria-label=\"space\"" : "";
      return `<span class="${classes.join(" ")}"${aria}>${char === " " ? "·" : escapeHtml(char)}</span>`;
    })
    .join("");
}

function renderLetterGrid() {
  const focus = lesson.focus;
  elements.unlockedSummary.textContent = `${state.unlockedCount} / ${LETTER_ORDER.length} letters`;
  const percent = Math.round((state.unlockedCount / LETTER_ORDER.length) * 100);

  elements.letterGrid.innerHTML = LETTER_ORDER.map((letter, index) => {
    const isOpen = index < state.unlockedCount;
    const score = isOpen ? ratingFor(letter) : 0;
    const style = isOpen ? ` style="--score: ${score}; background-color: ${scoreToColor(score, 0.24)}"` : "";
    return `<span class="letter-token${isOpen ? " is-open" : ""}${letter === focus ? " is-focus" : ""}"${style}>${letter.toUpperCase()}</span>`;
  }).join("");
}

function renderKeyboard() {
  elements.keyboard.innerHTML = KEYBOARD_ROWS.map((row) => {
    const keys = row.map((keyInfo) => {
      const key = keyInfo.key || "";
      const label = keyInfo.label.replace(/\n/g, "<br />");
      const classes = ["key", keyInfo.size || ""].filter(Boolean).join(" ");
      const dataKey = key ? ` data-key="${escapeHtml(key)}"` : "";
      const aria = key ? ` aria-label="${key === " " ? "Space" : escapeHtml(keyInfo.label)}"` : " aria-hidden=\"true\" tabindex=\"-1\"";
      return `<button class="${classes}"${dataKey} type="button"${aria}>${label}</button>`;
    }).join("");
    return `<div class="keyboard-row">${keys}</div>`;
  }).join("");
  renderKeyboardState();
}

function renderKeyboardState() {
  if (!elements.keyboard.innerHTML) {
    return;
  }

  elements.keyboard.classList.remove("is-hidden");
  renderKeyboardPanelVisibility();
  const activeGameTarget = activeMode === "game" ? game.targets.find((target) => target.id === game.activeId) : null;
  const expected = activeMode === "game"
    ? activeGameTarget?.word[game.typed.length] || ""
    : lesson.text[lesson.currentIndex] || "";
  for (const key of elements.keyboard.querySelectorAll(".key")) {
    const value = key.dataset.key;
    if (!value) {
      continue;
    }
    const letter = value === " " ? "" : value;
    key.classList.toggle("is-next", value === expected);
    const isLetter = /^[a-z]$/.test(letter);
    key.classList.toggle("is-locked", activeMode !== "game" && lesson.mode !== "race" && isLetter && !getUnlockedLetters().includes(letter));
    if (isLetter) {
      const score = ratingFor(letter);
      key.dataset.score = String(score.toFixed(2));
      key.style.setProperty("--key-color", scoreToColor(score, 0.52));
    }
  }
}

function renderDashboard() {
  elements.bestWpm.textContent = `${state.stats.bestWpm} wpm`;
  elements.totalTyped.textContent = `${formatNumber(state.stats.totalChars)} chars`;
  elements.streakValue.textContent = `${calculateStreak()} days`;
  elements.lessonCountLabel.textContent = `${state.stats.lessons.length} lessons`;
  renderWeakList();
  scheduleChartDraw();
}

function renderWeakList() {
  const weak = getWeakLetters(5);
  if (state.stats.totalChars === 0) {
    elements.weakList.innerHTML = `<p class="muted">Complete one lesson to reveal weak letters.</p>`;
    return;
  }

  elements.weakList.innerHTML = weak.map((item) => {
    const percent = Math.round(item.score * 100);
    const detail = item.attempts > 0 ? `${percent}% confidence` : "not enough data";
    return `
      <div class="weak-item">
        <span class="weak-letter">${item.letter}</span>
        <div>
          <strong>${detail}</strong>
          <div class="weak-bar" aria-hidden="true"><span style="--bar: ${percent}%"></span></div>
        </div>
        <small>${item.misses} miss</small>
      </div>
    `;
  }).join("");
}

function createGameState() {
  const mode = GAME_MODES.has(settings?.gameMode) ? settings.gameMode : defaultSettings.gameMode;
  return {
    status: "idle",
    mode,
    score: 0,
    level: 1,
    lives: mode === "kid" ? 5 : 3,
    combo: 0,
    errors: 0,
    destroyed: 0,
    typed: "",
    activeId: "",
    targets: [],
    shots: [],
    bursts: [],
    wordPool: [],
    nextId: 1,
    nextEffectId: 1,
    lastFrame: 0,
    lastSpawn: 0,
    startedAt: 0,
    message: mode === "kid"
      ? "Kid mode: type letters and tiny words to aim the cannon."
      : "Press Start, then type the words before they reach the bottom.",
  };
}

function resetGame() {
  cancelAnimationFrame(gameFrame);
  gameFrame = 0;
  game = createGameState();
  renderGamePanel();
  if (activeMode === "game") {
    focusTrainer();
  }
}

function setGameMode(mode) {
  if (!GAME_MODES.has(mode) || settings.gameMode === mode) {
    focusTrainer();
    return;
  }

  settings.gameMode = mode;
  saveSettings();
  cancelAnimationFrame(gameFrame);
  gameFrame = 0;
  game = createGameState();
  renderGamePanel();
  if (activeMode === "game") {
    focusTrainer();
  }
}

function toggleGame() {
  if (game.status === "running") {
    pauseGame("Paused");
    return;
  }
  startGame(game.status === "idle" || game.status === "over");
}

function startGame(fresh) {
  if (fresh) {
    game = createGameState();
  }
  game.status = "running";
  game.mode = settings.gameMode;
  game.message = game.mode === "kid" ? "Use one letter for letters, two letters to aim words." : "Type two letters to aim, then finish the word.";
  game.wordPool = getGameWordPool();
  game.lastFrame = performance.now();
  game.lastSpawn = game.lastFrame - 9999;
  game.startedAt ||= game.lastFrame;
  renderGamePanel();
  focusTrainer();
  cancelAnimationFrame(gameFrame);
  gameFrame = requestAnimationFrame(updateGame);
}

function pauseGame(message = "Paused") {
  if (game.status !== "running") {
    return;
  }
  game.status = "paused";
  game.message = message;
  cancelAnimationFrame(gameFrame);
  gameFrame = 0;
  renderGamePanel();
}

function endGame() {
  game.status = "over";
  game.message = `Game over. Best ${Math.max(state.stats.bestGameScore, game.score)}.`;
  state.stats.bestGameScore = Math.max(state.stats.bestGameScore, game.score);
  saveState();
  cancelAnimationFrame(gameFrame);
  gameFrame = 0;
  renderGamePanel();
  playTone("miss");
}

function updateGame(now) {
  if (game.status !== "running") {
    return;
  }

  const rect = elements.gameArena.getBoundingClientRect();
  const delta = Math.min(48, now - (game.lastFrame || now));
  game.lastFrame = now;

  if (now - game.lastSpawn > getGameSpawnInterval() && game.targets.length < getGameMaxTargets()) {
    spawnGameTarget(rect);
    game.lastSpawn = now;
  }

  const floor = Math.max(140, rect.height - 72);
  for (const target of game.targets) {
    target.y += target.speed * delta;
  }
  game.shots = game.shots.filter((shot) => now - shot.createdAt < 280);
  game.bursts = game.bursts.filter((burst) => now - burst.createdAt < 760);

  const escaped = game.targets.filter((target) => target.y >= floor);
  if (escaped.length > 0) {
    const escapedIds = new Set(escaped.map((target) => target.id));
    game.targets = game.targets.filter((target) => !escapedIds.has(target.id));
    if (escapedIds.has(game.activeId)) {
      clearGameLock();
    } else if (game.typed && !game.activeId && !game.targets.some((target) => target.word.startsWith(game.typed))) {
      clearGameLock();
    }
    game.lives = Math.max(0, game.lives - escaped.length);
    game.combo = 0;
    game.message = escaped.length === 1 ? "One word slipped through." : `${escaped.length} words slipped through.`;
    playTone("miss");
    if (game.lives <= 0) {
      endGame();
      return;
    }
  }

  renderGameTargets();
  renderGameHud();
  gameFrame = requestAnimationFrame(updateGame);
}

function spawnGameTarget(rect) {
  const word = pickGameWord();
  const width = Math.max(320, rect.width || window.innerWidth);
  const targetWidth = estimateGameTargetWidth(word);
  const x = randomInt(18, Math.max(18, Math.round(width - Math.min(280, targetWidth) - 24)));
  const kidMode = game.mode === "kid";
  game.targets.push({
    id: `g${game.nextId}`,
    word,
    x,
    y: -28,
    speed: kidMode
      ? (0.012 + game.level * 0.0018 + Math.random() * 0.004)
      : (0.026 + game.level * 0.004 + Math.random() * 0.014),
    kind: kidMode && word.length === 1 ? "letter" : "word",
  });
  game.nextId += 1;
}

function getGameSpawnInterval() {
  return game.mode === "kid"
    ? Math.max(1250, 2300 - game.level * 90)
    : Math.max(650, 1450 - game.level * 95);
}

function getGameMaxTargets() {
  return game.mode === "kid" ? 7 : 14;
}

function getGameWordPool() {
  if (settings.gameMode === "kid") {
    const kidWords = KID_GAME_WORDS.filter((word) => /^[a-z]{2,4}$/.test(word));
    return [...KID_GAME_LETTERS, ...KID_GAME_LETTERS, ...kidWords];
  }

  const importedWords = lessonCatalog.lessons
    .flatMap((item) => item.texts)
    .join(" ")
    .split(" ")
    .map((word) => word.trim().toLowerCase())
    .filter((word) => /^[a-z]{3,12}$/.test(word));
  const fallbackWords = "time reason steady rhythm letter confidence learn keys slowly natural patient practice clear progress accurate strokes calm typing memory focus".split(" ");
  return [...new Set(importedWords.length > 0 ? importedWords : fallbackWords)];
}

function pickGameWord() {
  if (game.wordPool.length === 0) {
    game.wordPool = getGameWordPool();
  }
  if (game.mode === "kid") {
    const letterChance = game.level <= 2 ? 0.72 : game.level <= 4 ? 0.5 : 0.34;
    const candidates = Math.random() < letterChance
      ? game.wordPool.filter((word) => word.length === 1)
      : game.wordPool.filter((word) => word.length > 1 && word.length <= Math.min(5, game.level + 2));
    const pool = candidates.length > 0 ? candidates : game.wordPool;
    return pool[randomInt(0, pool.length - 1)] || "a";
  }

  const shortBias = Math.random() < 0.62;
  const candidates = shortBias
    ? game.wordPool.filter((word) => word.length <= 7)
    : game.wordPool;
  const pool = candidates.length > 0 ? candidates : game.wordPool;
  return pool[randomInt(0, pool.length - 1)] || "type";
}

function handleGameKeyDown(event) {
  if (document.body.classList.contains("drawer-open")) {
    return;
  }
  const tagName = document.activeElement?.tagName;
  const isFormField = ["SELECT", "BUTTON", "INPUT", "TEXTAREA"].includes(tagName) && document.activeElement !== elements.typingInput;
  if (isFormField) {
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    toggleGame();
    return;
  }
  if (event.key === "Escape") {
    event.preventDefault();
    pauseGame("Paused");
    return;
  }
  if (event.key === "Backspace") {
    event.preventDefault();
    if (game.typed.length > 0) {
      game.typed = game.typed.slice(0, -1);
      if (game.typed.length === 0) {
        clearGameLock();
      } else {
        const active = game.targets.find((target) => target.id === game.activeId);
        if (active && game.typed.length < getGameLockPrefixLength(active.word)) {
          game.activeId = "";
        }
      }
      renderGamePanel();
    }
    return;
  }
  if (!/^[a-zA-Z]$/.test(event.key)) {
    return;
  }
  event.preventDefault();
  if (game.status !== "running") {
    startGame(game.status === "idle" || game.status === "over");
  }
  acceptGameLetter(event.key.toLowerCase());
}

function acceptGameLetter(letter) {
  let target = game.targets.find((item) => item.id === game.activeId);
  if (!target) {
    const nextPrefix = `${game.typed}${letter}`;
    const candidates = getGamePrefixCandidates(nextPrefix);
    const exactTarget = candidates
      .filter((item) => item.word.length === nextPrefix.length)
      .sort(sortGameTargetsByThreat)[0];

    if (exactTarget) {
      game.activeId = exactTarget.id;
      game.typed = nextPrefix;
      fireGameShot(exactTarget);
      destroyGameTarget(exactTarget);
      return;
    }

    if (candidates.length === 0) {
      game.errors += 1;
      game.combo = 0;
      game.message = game.typed ? `No target matches ${nextPrefix.toUpperCase()}.` : "No target starts with that letter.";
      renderGamePanel();
      playTone("miss");
      return;
    }

    if (nextPrefix.length < getGameLockPrefixLength(candidates[0].word)) {
      game.typed = nextPrefix;
      game.activeId = "";
      game.message = `Aim ${nextPrefix.toUpperCase()}: type one more letter.`;
      renderGamePanel();
      playTone("done");
      return;
    }

    target = candidates.sort(sortGameTargetsByThreat)[0];
    game.activeId = target.id;
    game.typed = nextPrefix;
    fireGameShot(target);
    if (game.typed.length >= target.word.length) {
      destroyGameTarget(target);
      return;
    }
    game.message = target.word;
    renderGamePanel();
    playTone("done");
    return;
  }

  const expected = target.word[game.typed.length];
  if (letter !== expected) {
    game.errors += 1;
    game.combo = 0;
    game.message = `Target locked: ${target.word}`;
    renderGamePanel();
    playTone("miss");
    return;
  }

  fireGameShot(target);
  game.typed += letter;
  if (game.typed.length >= target.word.length) {
    destroyGameTarget(target);
    return;
  }

  game.message = target.word;
  renderGamePanel();
  playTone("done");
}

function getGameLockPrefixLength(word) {
  return word.length <= 1 ? 1 : Math.min(2, word.length);
}

function getGamePrefixCandidates(prefix) {
  if (!prefix) {
    return [];
  }
  return game.targets.filter((item) => item.word.startsWith(prefix));
}

function sortGameTargetsByThreat(a, b) {
  return b.y - a.y || estimateGameTargetWidth(b.word) - estimateGameTargetWidth(a.word);
}

function destroyGameTarget(target) {
  addGameBurst(target);
  game.targets = game.targets.filter((item) => item.id !== target.id);
  game.combo += 1;
  game.destroyed += 1;
  game.level = Math.max(1, Math.floor(game.destroyed / (game.mode === "kid" ? 10 : 8)) + 1);
  game.score += target.word.length * (game.mode === "kid" ? 8 : 10) + game.combo * 3;
  game.message = game.mode === "kid" ? `Zap! ${target.word}` : `Destroyed ${target.word}`;
  clearGameLock();
  renderGamePanel();
  playTone("done");
}

function estimateGameTargetWidth(word) {
  return Math.max(72, word.length * 18 + 68);
}

function fireGameShot(target) {
  const rect = elements.gameArena.getBoundingClientRect();
  const origin = getGameCannonOrigin(rect);
  const impact = getGameTargetCenter(target);
  game.shots.push({
    id: `s${game.nextEffectId}`,
    sx: Math.round(origin.x),
    sy: Math.round(origin.y),
    tx: Math.round(impact.x),
    ty: Math.round(impact.y),
    angle: Math.round(getGameAimAngle(origin, impact)),
    createdAt: performance.now(),
  });
  game.nextEffectId += 1;
}

function addGameBurst(target) {
  const impact = getGameTargetCenter(target);
  game.bursts.push({
    id: `b${game.nextEffectId}`,
    x: Math.round(impact.x),
    y: Math.round(impact.y),
    label: target.word.length === 1 ? target.word.toUpperCase() : "",
    createdAt: performance.now(),
  });
  game.nextEffectId += 1;
}

function getGameTargetCenter(target) {
  const targetWidth = estimateGameTargetWidth(target.word);
  return {
    x: target.x + targetWidth / 2,
    y: target.y + 18,
  };
}

function getGameCannonOrigin(rect) {
  return {
    x: (rect?.width || elements.gameArena.getBoundingClientRect().width) / 2,
    y: (rect?.height || elements.gameArena.getBoundingClientRect().height) - 66,
  };
}

function getGameAimAngle(origin, target) {
  if (!origin || !target) {
    return 0;
  }
  const dx = target.x - origin.x;
  const dy = origin.y - target.y;
  return clamp(Math.atan2(dx, Math.max(1, dy)) * (180 / Math.PI), -68, 68);
}

function getGameAimTarget() {
  const active = game.targets.find((target) => target.id === game.activeId);
  if (active) {
    return active;
  }
  if (game.typed) {
    return getGamePrefixCandidates(game.typed).sort(sortGameTargetsByThreat)[0] || null;
  }
  return null;
}

function clearGameLock() {
  game.activeId = "";
  game.typed = "";
}

function renderGamePanel() {
  if (!elements.gamePanel) {
    return;
  }
  renderGameHud();
  renderGameTargets();
  renderGameEffects();
  renderGameCannonAim();
  const active = game.targets.find((target) => target.id === game.activeId);
  elements.gameTyped.innerHTML = active
    ? `<span class="typed-part">${escapeHtml(game.typed)}</span><span>${escapeHtml(active.word.slice(game.typed.length))}</span>`
    : game.typed
      ? `<span class="typed-part">${escapeHtml(game.typed)}</span><span class="aim-hint">?</span>`
    : escapeHtml(game.status === "running" ? "" : `Best ${state.stats.bestGameScore}`);
  elements.gameTyped.dataset.typed = game.typed;
  elements.gameMessage.textContent = game.message;
  elements.gameStartButton.textContent = game.status === "running" ? "Pause" : game.status === "paused" ? "Resume" : "Start";
  if (activeMode === "game" && elements.keyboard.innerHTML) {
    renderKeyboardState();
  }
}

function renderGameCannonAim() {
  if (!elements.gameShip) {
    return;
  }
  const target = getGameAimTarget();
  if (!target) {
    elements.gameShip.style.setProperty("--game-aim-angle", "0deg");
    elements.gameShip.classList.remove("is-aiming");
    return;
  }
  const rect = elements.gameArena.getBoundingClientRect();
  const angle = getGameAimAngle(getGameCannonOrigin(rect), getGameTargetCenter(target));
  elements.gameShip.style.setProperty("--game-aim-angle", `${angle.toFixed(1)}deg`);
  elements.gameShip.classList.add("is-aiming");
}

function renderGameHud() {
  const kidMode = settings.gameMode === "kid";
  elements.gamePanel.classList.toggle("is-kid", kidMode);
  elements.gameClassicModeButton.classList.toggle("is-active", !kidMode);
  elements.gameKidModeButton.classList.toggle("is-active", kidMode);
  elements.gameClassicModeButton.setAttribute("aria-pressed", String(!kidMode));
  elements.gameKidModeButton.setAttribute("aria-pressed", String(kidMode));
  elements.gameModeHint.textContent = kidMode ? "Letters + tiny words" : "Lesson words";
  elements.gameScore.textContent = String(game.score);
  elements.gameLevel.textContent = String(game.level);
  elements.gameLives.textContent = String(game.lives);
  elements.gameCombo.textContent = String(game.combo);
}

function renderGameTargets() {
  elements.gameTargets.innerHTML = game.targets.map((target) => {
    const isActive = target.id === game.activeId;
    const isAiming = !isActive && !game.activeId && game.typed && target.word.startsWith(game.typed);
    const typed = isActive || isAiming ? game.typed.length : 0;
    const typedText = escapeHtml(target.word.slice(0, typed));
    const restText = escapeHtml(target.word.slice(typed));
    const kindClass = target.kind === "letter" ? " is-letter" : "";
    const aimClass = isAiming ? " is-aiming" : "";
    return `
      <div class="game-word${isActive ? " is-active" : ""}${aimClass}${kindClass}" style="--x:${target.x}px; --y:${target.y}px">
        <span class="enemy-icon" aria-hidden="true"></span>
        <span class="game-word-text"><span class="typed-part">${typedText}</span><span>${restText}</span></span>
      </div>
    `;
  }).join("");
}

function renderGameEffects() {
  elements.gameEffects.innerHTML = [
    ...game.shots.map((shot) => `
      <span class="game-shot" style="--sx:${shot.sx}px; --sy:${shot.sy}px; --tx:${shot.tx}px; --ty:${shot.ty}px; --shot-angle:${shot.angle || 0}deg"></span>
    `),
    ...game.bursts.map((burst) => `
      <span class="game-burst" style="--bx:${burst.x}px; --by:${burst.y}px">${escapeHtml(burst.label)}</span>
    `),
  ].join("");
}

function switchMode(mode, options = {}) {
  if (!["solo", "race", "game"].includes(mode)) {
    return;
  }
  const previousMode = activeMode;
  if (previousMode === "game" && mode !== "game" && game.status === "running") {
    pauseGame("Paused");
  }
  activeMode = mode;
  syncModeDisplay();
  syncTypingAreaVisibility();
  if (mode === "race") {
    requestAnimationFrame(renderRaceLeaderboard);
  }
  if (mode === "game") {
    renderGamePanel();
  }
  if (options.focus !== false) {
    focusTrainer();
  }
}

function syncModeDisplay() {
  elements.workbench.dataset.activeMode = activeMode;
  elements.workbench.dataset.raceJoined = activeMode === "race" && isInRaceRoom() ? "true" : "false";
  for (const tab of document.querySelectorAll("[data-mode-tab]")) {
    tab.classList.toggle("is-active", tab.dataset.modeTab === activeMode);
    tab.setAttribute("aria-pressed", String(tab.dataset.modeTab === activeMode));
  }
}

function openSettingsDrawer() {
  document.body.classList.add("drawer-open");
  elements.settingsPanel.setAttribute("aria-hidden", "false");
  elements.openSettingsButton.setAttribute("aria-expanded", "true");
  elements.settingsBackdrop.hidden = false;
  elements.closeSettingsButton.focus({ preventScroll: true });
}

function closeSettingsDrawer() {
  document.body.classList.remove("drawer-open");
  elements.settingsPanel.setAttribute("aria-hidden", "true");
  elements.openSettingsButton.setAttribute("aria-expanded", "false");
  elements.settingsBackdrop.hidden = true;
  elements.openSettingsButton.focus({ preventScroll: true });
}

function renderRacePanel() {
  const role = getRaceRole();
  const joined = role !== "none";
  const owner = role === "owner";
  const currentName = getCurrentRacePlayer()?.name || race.playerName || DEFAULT_RACE_PLAYER_NAME;
  const hasSelectedText = hasRaceSelectedTextReady();

  elements.workbench.dataset.raceJoined = activeMode === "race" && joined ? "true" : "false";
  elements.raceForm.hidden = joined;
  elements.raceActions.hidden = !joined;
  elements.raceCurrentUser.hidden = !joined;
  elements.raceCurrentUser.textContent = joined ? `${currentName}${owner ? " · C" : ""}` : "";
  for (const field of elements.raceSetupFields) {
    field.hidden = joined;
  }
  elements.playerName.disabled = joined;
  elements.roomCode.disabled = joined;
  elements.joinRaceButton.hidden = joined;
  elements.joinRaceButton.disabled = !race.available;
  const stopMode = race.room && ["countdown", "running"].includes(race.room.status);
  elements.startRaceButton.hidden = !joined || !owner;
  elements.startRaceButton.textContent = stopMode ? "Stop" : "Start";
  elements.startRaceButton.setAttribute("aria-label", stopMode ? "Stop race" : "Start race");
  elements.startRaceButton.classList.toggle("danger-button", stopMode);
  elements.startRaceButton.classList.toggle("ghost-button", !stopMode);
  elements.startRaceButton.disabled = !race.connected || !race.roomCode || (!stopMode && !hasSelectedText);
  elements.disbandRaceButton.hidden = !joined || !owner;
  elements.disbandRaceButton.disabled = !race.connected || !race.roomCode;
  elements.leaveRaceButton.hidden = !joined || owner;
  elements.leaveRaceButton.disabled = !race.roomCode;
  elements.importDataButton.disabled = !race.available;
  renderRaceTextPicker(joined, owner);

  elements.raceConnectionStatus.textContent = race.statusMessage;
  elements.raceConnectionStatus.classList.toggle("is-live", race.connected || (race.available && !race.statusMessage.includes("offline")));
  elements.raceConnectionStatus.classList.toggle("is-warning", !race.available || race.statusMessage.includes("offline"));

  updateRaceStartOverlay();
  renderRaceLeaderboard();
}

function renderRaceTextPicker(joined, owner) {
  const locked = !["waiting", "finished"].includes(race.room?.status || "waiting");
  elements.raceLessonPicker.hidden = !joined || !owner;
  elements.raceTextPicker.hidden = !joined || !owner;
  elements.raceLessonSelect.disabled = !joined || !owner || locked;
  elements.raceTextTrigger.disabled = !joined || !owner || locked || !getRaceSelectedLesson();
  if (elements.raceTextTrigger.disabled) {
    closeRaceTextPopover();
  }
  syncRaceLessonSelectOptions(owner);
  syncRaceTextSelectOptions(owner);
  if (joined && owner && !lessonCatalog.loaded && !lessonCatalog.loading && race.available) {
    loadLessonCatalog();
  }
}

function hasRaceSelectedTextReady() {
  const roomIndexes = getRoomSelectedTextIndexes();
  const localIndexes = sanitizeRaceTextIndexes(race.selectedTextIndexes);
  if (!race.room?.hasSelectedText || roomIndexes.length === 0) {
    return false;
  }
  const pendingLesson = race.selectedLessonId && race.room.selectedLessonId && race.selectedLessonId !== race.room.selectedLessonId;
  if (pendingLesson) {
    return false;
  }
  return localIndexes.length > 0 && sameNumberList(localIndexes, roomIndexes);
}

function getRaceSelectedLesson() {
  const selectedLessonId = race.selectedLessonId || race.room?.selectedLessonId || "";
  return lessonCatalog.lessons.find((item) => item.id === selectedLessonId) || null;
}

function sanitizeRaceTextIndexes(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return [...new Set(value
    .map((index) => Number(index))
    .filter((index) => Number.isInteger(index) && index >= 0))]
    .sort((a, b) => a - b);
}

function getRoomSelectedTextIndexes(room = race.room) {
  const indexes = Array.isArray(room?.selectedTextIndexes)
    ? room.selectedTextIndexes
    : Number.isInteger(room?.selectedTextIndex) && room.selectedTextIndex >= 0
      ? [room.selectedTextIndex]
      : [];
  return sanitizeRaceTextIndexes(indexes);
}

function getSelectedRaceTextIndexes() {
  return sanitizeRaceTextIndexes(Array.from(elements.raceTextOptions.querySelectorAll("input[type='checkbox']:checked"))
    .map((option) => Number(option.value)));
}

function sameNumberList(left, right) {
  if (left.length !== right.length) {
    return false;
  }
  return left.every((value, index) => value === right[index]);
}

function syncRaceLessonSelectOptions(owner, placeholder) {
  const selectedId = race.selectedLessonId || race.room?.selectedLessonId || "";
  const prompt = placeholder || (owner ? "Choose lesson" : "Creator choosing lesson");
  const options = [`<option value="">${escapeHtml(prompt)}</option>`];
  for (const item of lessonCatalog.lessons) {
    options.push(`<option value="${escapeHtml(item.id)}">${escapeHtml(item.title)} (${item.texts.length})</option>`);
  }

  if (selectedId && !lessonCatalog.lessons.some((item) => item.id === selectedId)) {
    options.push(`<option value="${escapeHtml(selectedId)}">${escapeHtml(race.room?.selectedLessonTitle || "Selected lesson")}</option>`);
  }

  elements.raceLessonSelect.innerHTML = options.join("");
  elements.raceLessonSelect.value = selectedId;
}

function syncRaceTextSelectOptions(owner, placeholder) {
  const selectedLesson = getRaceSelectedLesson();
  const selectedLessonId = selectedLesson?.id || race.selectedLessonId || race.room?.selectedLessonId || "";
  const selectedIndexes = selectedLessonId === race.selectedLessonId ? sanitizeRaceTextIndexes(race.selectedTextIndexes) : [];
  const prompt = placeholder || (selectedLesson ? "Choose at least 1 text" : "Choose lesson first");
  const options = [];

  if (selectedLesson) {
    selectedLesson.texts.forEach((text, index) => {
      const id = `raceTextOption-${index}`;
      options.push(`
        <label class="race-text-option" for="${id}">
          <input id="${id}" type="checkbox" value="${index}"${selectedIndexes.includes(index) ? " checked" : ""} />
          <span>${index + 1}. ${escapeHtml(titleFromText(text))}</span>
        </label>
      `);
    });
  }

  if (!selectedLesson && race.room?.hasSelectedText) {
    const title = race.room.selectedTextCount > 1
      ? `${race.room.selectedTextCount} selected texts`
      : race.room.selectedTextTitle;
    options.push(`<p class="muted">${escapeHtml(title || "Selected text")}</p>`);
  }

  elements.raceTextOptions.innerHTML = options.join("") || `<p class="muted">${escapeHtml(prompt)}</p>`;
  elements.raceTextTrigger.textContent = getRaceTextTriggerLabel(selectedLesson, selectedIndexes, prompt);
  elements.raceTextTrigger.setAttribute("aria-expanded", String(!elements.raceTextPopover.hidden));
}

function getRaceTextTriggerLabel(selectedLesson, selectedIndexes, prompt) {
  if (!selectedLesson) {
    if (race.room?.selectedTextCount > 0) {
      return race.room.selectedTextCount === 1
        ? race.room.selectedTextTitle || "1 selected"
        : `${race.room.selectedTextCount} selected texts`;
    }
    return prompt;
  }
  if (selectedIndexes.length === 0) {
    return "Choose texts";
  }
  if (selectedIndexes.length === 1) {
    const text = selectedLesson.texts[selectedIndexes[0]] || "";
    return `1. ${titleFromText(text)}`;
  }
  return `${selectedIndexes.length} selected texts`;
}

function toggleRaceTextPopover() {
  if (elements.raceTextTrigger.disabled) {
    return;
  }
  if (elements.raceTextPopover.hidden) {
    openRaceTextPopover();
  } else {
    closeRaceTextPopover();
  }
}

function openRaceTextPopover() {
  const rect = elements.raceTextTrigger.getBoundingClientRect();
  elements.raceTextPopover.hidden = false;
  elements.raceTextPopover.style.setProperty("--popover-left", `${Math.round(rect.left)}px`);
  elements.raceTextPopover.style.setProperty("--popover-top", `${Math.round(rect.bottom + 8)}px`);
  elements.raceTextTrigger.setAttribute("aria-expanded", "true");
}

function closeRaceTextPopover() {
  elements.raceTextPopover.hidden = true;
  elements.raceTextTrigger?.setAttribute("aria-expanded", "false");
}

function handleRaceTextPopoverClick(event) {
  if (event.target === elements.raceTextPopover) {
    closeRaceTextPopover();
  }
}

function selectRaceLesson() {
  if (!isRaceOwner()) {
    return;
  }
  race.selectedLessonId = elements.raceLessonSelect.value;
  race.selectedTextIndexes = [];
  syncRaceTextSelectOptions(true);
  closeRaceTextPopover();
  renderRacePanel();
}

async function selectRaceText() {
  if (!isRaceOwner()) {
    race.statusMessage = "Creator only";
    renderRacePanel();
    return;
  }

  const selectedLesson = getRaceSelectedLesson();
  const textIndexes = getSelectedRaceTextIndexes();
  race.selectedTextIndexes = textIndexes;
  if (!selectedLesson) {
    syncRaceTextSelectOptions(true);
    return;
  }

  const payload = {
    room: race.roomCode,
    playerId: race.playerId,
    playerToken: race.playerToken,
    lessonId: selectedLesson.id,
    textIndexes,
  };

  try {
    const data = await apiFetch("/api/race/text", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    handleRaceRoomState(data.room);
  } catch (error) {
    race.statusMessage = error.message || "Race text failed";
    renderRacePanel();
  }
}

function updateRaceStartOverlay() {
  const room = race.room;
  if (room?.status === "countdown") {
    const remaining = Math.max(0, Math.ceil((room.startsAt - Date.now()) / 1000));
    showRaceStartOverlay(remaining);
  } else {
    hideRaceStartOverlay();
  }
}

function renderRaceLeaderboard() {
  const players = race.room?.players || [];
  elements.raceLeaderboard.classList.toggle("is-expanded", isRaceFinishedView());
  elements.raceLeaderboardTools.hidden = players.length === 0;
  elements.raceLeaderboardSummary.textContent = players.length > 0 ? `Ranking · ${players.length} racer${players.length === 1 ? "" : "s"}` : "";

  if (players.length === 0) {
    elements.raceLeaderboard.innerHTML = "";
    return;
  }

  elements.raceLeaderboard.innerHTML = players.map((player, index) => {
    const progress = Math.round((player.progress || 0) * 100);
    const metrics = player.finished
      ? `finished - ${Math.round(player.wpm || 0)} wpm - ${Math.round(player.accuracy || 0)}%`
      : `${progress}% - ${Math.round(player.wpm || 0)} wpm - ${Math.round(player.accuracy || 0)}%`;
    return `
      <li class="race-player${player.id === race.playerId ? " is-me" : ""}${player.isOwner ? " is-owner" : ""}">
        <span class="race-rank">${index + 1}</span>
        <div>
          <strong>${escapeHtml(player.name || "Racer")}</strong>
          <small>${metrics}</small>
          <div class="race-progress" aria-hidden="true"><span style="--race-progress: ${progress}%"></span></div>
        </div>
        <small>${player.errors || 0} err</small>
      </li>
    `;
  }).join("");
}

function getCurrentRacePlayer() {
  return race.room?.players?.find((player) => player.id === race.playerId) || null;
}

function syncCurrentRacePlayerName(room) {
  const current = room?.players?.find((player) => player.id === race.playerId);
  const name = sanitizeDisplayName(current?.name || "");
  if (!name || name === race.playerName) {
    return;
  }
  race.playerName = name;
  elements.playerName.value = name;
  saveRacePrefs();
}

function getRaceRole() {
  const player = getCurrentRacePlayer();
  if (player) {
    return player.isOwner ? "owner" : "member";
  }
  if (race.shouldRestore && race.roomCode && ["owner", "member"].includes(race.roleSnapshot)) {
    return race.roleSnapshot;
  }
  return "none";
}

function isInRaceRoom() {
  return getRaceRole() !== "none";
}

function isRaceOwner() {
  return getRaceRole() === "owner";
}

function showRaceStartOverlay(remaining) {
  elements.raceStartOverlay.hidden = false;
  elements.raceStartOverlay.setAttribute("aria-hidden", "false");
  elements.raceStartNumber.textContent = remaining > 0 ? String(remaining) : "GO";
  elements.raceStartLabel.textContent = remaining > 0 ? "Locked" : "Go";
}

function hideRaceStartOverlay() {
  elements.raceStartOverlay.hidden = true;
  elements.raceStartOverlay.setAttribute("aria-hidden", "true");
}

async function probeServer() {
  try {
    const status = await apiFetch("/api/status");
    race.available = true;
    race.lessonCount = Number(status.lessonCount) || 0;
    race.textCount = Number(status.textCount) || 0;
    race.statusMessage = race.shouldRestore ? "Restoring" : "Server ready";
    elements.importStatus.textContent = `${race.lessonCount} shared lessons / ${race.textCount} texts available on this server.`;
  } catch {
    race.available = false;
    race.connected = false;
    race.statusMessage = "Server offline";
    elements.importStatus.textContent = "Run node server.js to enable imports and multiplayer races.";
    if (race.shouldRestore) {
      clearRaceSession({ rotate: true });
    }
  }
  renderRacePanel();
}

async function loadLessonCatalog({ force = false, refreshSolo = false } = {}) {
  if (lessonCatalog.loading || (lessonCatalog.loaded && !force)) {
    return lessonCatalog.lessons;
  }

  lessonCatalog.loading = true;
  try {
    const data = await apiFetch("/api/lessons");
    lessonCatalog.lessons = sanitizeLessonCatalog(data.lessons || data.texts || []);
    lessonCatalog.lessonCount = Number(data.count) || lessonCatalog.lessons.length;
    lessonCatalog.textCount = Number(data.textCount) || lessonCatalog.lessons.reduce((total, item) => total + item.texts.length, 0);
    lessonCatalog.loaded = true;
    race.lessonCount = lessonCatalog.lessonCount;
    race.textCount = lessonCatalog.textCount;
    syncSoloLessonSelectOptions();
    syncRaceLessonSelectOptions(isRaceOwner());
    syncRaceTextSelectOptions(isRaceOwner());
    if (refreshSolo && activeMode === "solo" && lesson.currentIndex === 0 && !lesson.completed) {
      lesson = createLesson();
      renderAll();
    }
  } catch {
    lessonCatalog.loaded = false;
  } finally {
    lessonCatalog.loading = false;
  }
  return lessonCatalog.lessons;
}

function sanitizeLessonCatalog(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  if (items.length > 0 && !Array.isArray(items[0]?.texts) && typeof items[0]?.text === "string") {
    const grouped = new Map();
    for (const item of items) {
      const lessonId = item.lessonId || "legacy";
      const current = grouped.get(lessonId) || {
        id: lessonId,
        title: item.lessonTitle || "Imported lesson",
        texts: [],
        translates: [],
      };
      current.texts.push(item.text);
      current.translates.push(typeof item.translate === "string" ? item.translate : "");
      grouped.set(lessonId, current);
    }
    items = [...grouped.values()];
  }

  return items.map((item) => {
    const rawTexts = Array.isArray(item.texts) ? item.texts : [item.text];
    const rawTranslates = Array.isArray(item.translates) ? item.translates : [];
    const texts = [];
    const translates = [];
    rawTexts.forEach((rawText, index) => {
      const text = normalizePracticeText(rawText);
      if (text.replace(/[^a-z]/g, "").length < 12) {
        return;
      }
      texts.push(text);
      translates.push(sanitizeTranslateText(rawTranslates[index]));
    });
    return {
      id: typeof item.id === "string" && item.id ? item.id : "",
      title: typeof item.title === "string" && item.title.trim() ? item.title.trim() : titleFromText(texts[0] || "Untitled lesson"),
      texts,
      translates,
    };
  }).filter((item) => item.id && item.texts.length > 0);
}

async function restoreRaceSession() {
  if (!race.shouldRestore || !race.available || !race.roomCode || !race.playerId) {
    return;
  }
  if (!race.playerToken) {
    clearRaceSession({ rotate: true });
    renderRacePanel();
    return;
  }

  try {
    const params = new URLSearchParams({
      room: race.roomCode,
      playerId: race.playerId,
      playerToken: race.playerToken,
    });
    const data = await apiFetch(`/api/race/state?${params}`);
    race.connected = true;
    race.statusMessage = `${data.room.code}`;
    handleRaceRoomState(data.room);
    connectRaceStream();
  } catch (error) {
    race.connected = false;
    if (error.status === 404 || !error.status) {
      clearRaceSession({ rotate: true });
      race.room = null;
      race.statusMessage = race.available ? "Server ready" : "Server offline";
    } else {
      race.statusMessage = "Reconnecting";
      scheduleRaceRestoreCheck();
    }
    renderRacePanel();
  }
}

function scheduleRaceRestoreCheck() {
  clearTimeout(race.restoreTimer);
  if (!race.shouldRestore) {
    return;
  }
  race.restoreTimer = window.setTimeout(() => {
    race.restoreTimer = 0;
    restoreRaceSession();
  }, RESTORE_RETRY_MS);
}

async function joinRaceRoom() {
  switchMode("race", { focus: false });
  if (!race.available) {
    await probeServer();
    if (!race.available) {
      return;
    }
  }

  const enteredName = sanitizeDisplayName(elements.playerName.value);
  race.playerName = enteredName || DEFAULT_RACE_PLAYER_NAME;
  race.roomCode = elements.roomCode.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  saveRacePrefs();

  try {
    const data = await apiFetch("/api/race/join", {
      method: "POST",
      body: JSON.stringify({
        playerId: race.playerId,
        playerToken: race.playerToken,
        name: isDefaultRacePlayerName(enteredName) ? "" : enteredName,
        room: race.roomCode,
      }),
    });
    race.playerId = data.playerId || race.playerId;
    race.playerToken = data.playerToken || race.playerToken;
    sessionStorage.setItem(CLIENT_KEY, race.playerId);
    race.roomCode = data.room.code;
    elements.roomCode.value = race.roomCode;
    race.statusMessage = `${race.roomCode}`;
    race.connected = true;
    race.shouldRestore = true;
    handleRaceRoomState(data.room);
    connectRaceStream();
  } catch {
    race.connected = false;
    race.statusMessage = "Join failed";
    renderRacePanel();
  }
}

function connectRaceStream() {
  if (race.eventSource) {
    race.eventSource.close();
  }
  const params = new URLSearchParams({
    room: race.roomCode,
    playerId: race.playerId,
    playerToken: race.playerToken,
    name: race.playerName,
  });
  const stream = new EventSource(`/api/race/events?${params}`);
  race.eventSource = stream;
  stream.addEventListener("open", () => {
    if (race.eventSource !== stream) {
      return;
    }
    race.connected = true;
    race.statusMessage = `Room ${race.roomCode}`;
    renderRacePanel();
  });
  stream.addEventListener("room", (event) => {
    if (race.eventSource !== stream) {
      return;
    }
    handleRaceRoomState(JSON.parse(event.data));
  });
  stream.addEventListener("error", () => {
    if (race.eventSource !== stream) {
      return;
    }
    race.connected = false;
    race.statusMessage = "Reconnecting";
    renderRacePanel();
    scheduleRaceRestoreCheck();
  });
}

function handleRaceRoomState(room) {
  if (room.status === "disbanded") {
    clearLocalRace("Room closed", { rotate: true });
    return;
  }

  switchMode("race", { focus: false });
  const previousStatus = race.room?.status;
  const previousRoomCode = race.room?.code;
  race.room = room;
  race.roomCode = room.code;
  if (previousRoomCode && previousRoomCode !== room.code) {
    race.selectedLessonId = "";
    race.hideTypingUntilNextRace = false;
    race.finishedRoundKey = "";
  }
  race.selectedLessonId = room.selectedLessonId || race.selectedLessonId || "";
  race.selectedTextIndexes = getRoomSelectedTextIndexes(room);
  elements.roomCode.value = room.code;
  race.statusMessage = `${room.code}`;
  syncCurrentRacePlayerName(room);
  const currentPlayer = getCurrentRacePlayer();
  if (currentPlayer) {
    race.connected = true;
    race.shouldRestore = true;
    race.roleSnapshot = getRaceRole();
    race.statusSnapshot = room.status;
  }

  if ((room.status === "countdown" || room.status === "running") && room.text) {
    const normalized = normalizePracticeText(room.text);
    const roundKey = getRaceRoundKey(room);
    if (roundKey && roundKey !== race.finishedRoundKey) {
      race.hideTypingUntilNextRace = false;
    }
    const shouldLoadRace = lesson.mode !== "race"
      || lesson.raceRoom !== room.code
      || lesson.text !== normalized
      || (lesson.completed && room.status === "countdown");

    if (shouldLoadRace) {
      lesson = createLesson({
        text: normalized,
        mode: "race",
        roomCode: room.code,
        lessonId: room.selectedLessonId || "",
        lessonTitle: room.selectedLessonTitle || "",
        textIndex: Number.isInteger(room.selectedTextIndex) ? room.selectedTextIndex : -1,
        textIndexes: getRoomSelectedTextIndexes(room),
        startsAt: room.startsAt,
        startedAt: room.startedAt,
      });
    } else {
      lesson.serverStartsAt = room.startsAt;
      lesson.serverStartedAt = room.startedAt;
    }

    startCountdownLoop();
  } else if (room.status === "waiting") {
    if (lesson.mode === "race" && lesson.raceRoom === room.code) {
      lesson = createLesson();
    }
  }

  if (currentPlayer) {
    saveRacePrefs();
    saveRaceSession();
  }

  renderAll();

  if (room.status === "running" && room.startedAt && race.focusedStartedAt !== room.startedAt) {
    race.focusedStartedAt = room.startedAt;
    hideRaceStartOverlay();
    window.setTimeout(() => focusTrainer(), 0);
  }
}

async function toggleRaceStartStop() {
  if (race.room && ["countdown", "running"].includes(race.room.status)) {
    await stopRace();
    return;
  }
  await startRace();
}

async function startRace() {
  switchMode("race", { focus: false });
  if (!race.connected) {
    await joinRaceRoom();
  }
  if (!race.connected) {
    return;
  }

  try {
    const data = await apiFetch("/api/race/start", {
      method: "POST",
      body: JSON.stringify({
        room: race.roomCode,
        playerId: race.playerId,
        playerToken: race.playerToken,
        name: race.playerName,
      }),
    });
    handleRaceRoomState(data.room);
  } catch (error) {
    race.statusMessage = error.status === 409 ? "Choose race text" : isRaceOwner() ? "Start failed" : "Creator only";
    renderRacePanel();
  }
}

async function stopRace() {
  if (!race.connected || !race.roomCode) {
    return;
  }
  try {
    const data = await apiFetch("/api/race/reset", {
      method: "POST",
      body: JSON.stringify({ room: race.roomCode, playerId: race.playerId, playerToken: race.playerToken }),
    });
    handleRaceRoomState(data.room);
  } catch {
    race.statusMessage = isRaceOwner() ? "Stop failed" : "Creator only";
    renderRacePanel();
  }
}

async function disbandRaceRoom() {
  if (!race.connected || !race.roomCode || !isRaceOwner()) {
    return;
  }

  const roomCode = race.roomCode;
  try {
    await apiFetch("/api/race/disband", {
      method: "POST",
      body: JSON.stringify({ room: roomCode, playerId: race.playerId, playerToken: race.playerToken }),
    });
  } catch {
    race.statusMessage = "Disband failed";
    renderRacePanel();
    return;
  }

  clearLocalRace("Room closed", { rotate: true });
}

async function leaveRaceRoom() {
  if (!race.roomCode) {
    return;
  }

  const roomCode = race.roomCode;
  if (race.eventSource) {
    race.eventSource.close();
    race.eventSource = null;
  }

  try {
    await apiFetch("/api/race/leave", {
      method: "POST",
      body: JSON.stringify({ room: roomCode, playerId: race.playerId, playerToken: race.playerToken }),
    });
  } catch {
    // Exiting should still clear the local room even if the network fails.
  }

  clearLocalRace("Exited", { rotate: true });
}

function clearLocalRace(statusMessage, options = {}) {
  if (race.eventSource) {
    race.eventSource.close();
    race.eventSource = null;
  }
  cancelAnimationFrame(countdownFrame);
  clearRaceSession(options);
  race.connected = false;
  race.room = null;
  race.hideTypingUntilNextRace = false;
  race.finishedRoundKey = "";
  race.statusMessage = statusMessage;
  if (lesson.mode === "race") {
    lesson = createLesson();
  }
  hideRaceStartOverlay();
  renderAll();
}

function startCountdownLoop() {
  cancelAnimationFrame(countdownFrame);
  const tick = () => {
    updateRaceStartOverlay();
    if (race.room?.status === "countdown") {
      countdownFrame = requestAnimationFrame(tick);
    }
  };
  tick();
}

function canTypeRace() {
  const room = race.room;
  if (!room || room.status !== "running") {
    return false;
  }
  if (room.startsAt && Date.now() < room.startsAt) {
    return false;
  }
  return true;
}

function getRaceRoundKey(room) {
  if (!room?.code) {
    return "";
  }
  return `${room.code}:${room.startedAt || room.startsAt || room.finishedAt || 0}`;
}

function sendRaceProgress(finished, providedSummary) {
  if (!race.connected || !race.roomCode || lesson.mode !== "race") {
    return;
  }

  const now = Date.now();
  if (!finished && now - race.lastProgressSent < 180) {
    return;
  }
  race.lastProgressSent = now;

  const summary = providedSummary || summarizeLesson();
  const payload = {
    room: race.roomCode,
    playerId: race.playerId,
    playerToken: race.playerToken,
    name: race.playerName,
    progress: lesson.text.length ? lesson.currentIndex / lesson.text.length : 0,
    wpm: summary.wpm,
    accuracy: summary.accuracy,
    errors: summary.errors,
    finished,
  };

  fetch("/api/race/progress", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: finished,
  }).catch(() => {
    race.statusMessage = "Progress offline";
    renderRacePanel();
  });
}

async function previewImportFile() {
  const file = elements.importFile.files?.[0];
  if (!file) {
    return;
  }
  elements.importText.value = await file.text();
}

async function importTypingData() {
  if (!race.available) {
    await probeServer();
    if (!race.available) {
      return;
    }
  }

  try {
    const texts = extractImportedTexts(elements.importText.value);
    if (texts.length === 0) {
      elements.importStatus.textContent = "No usable English typing text found. Use at least 12 letters per line.";
      return;
    }

    const result = await apiFetch("/api/import", {
      method: "POST",
      body: JSON.stringify({ texts }),
    });
    race.lessonCount = result.total;
    race.textCount = result.textTotal || race.textCount;
    if (result.lesson?.id) {
      settings.soloLessonId = result.lesson.id;
      saveSettings();
    }
    await loadLessonCatalog({ force: true, refreshSolo: activeMode === "solo" && lesson.currentIndex === 0 });
    elements.importStatus.textContent = `Imported 1 lesson with ${result.imported} texts. Server total: ${result.total} lessons.`;
    elements.importText.value = "";
    elements.importFile.value = "";
  } catch {
    elements.importStatus.textContent = "Import failed. Check that node server.js is running.";
  }
}

function extractImportedTexts(raw) {
  const value = String(raw || "").trim();
  if (!value) {
    return [];
  }

  let rows = [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      rows = parsed;
    } else if (Array.isArray(parsed.texts)) {
      rows = parsed.texts;
    } else if (typeof parsed.text === "string") {
      rows = [parsed.text];
    }
  } catch {
    rows = value.split(/\n{2,}|\r?\n|,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
  }

  return rows
    .map((item) => normalizePracticeText(String(item).replace(/^"|"$/g, "")))
    .filter((item) => item.replace(/[^a-z]/g, "").length >= 12)
    .slice(0, 500);
}

function scheduleChartDraw() {
  cancelAnimationFrame(chartFrame);
  chartFrame = requestAnimationFrame(drawHistoryChart);
}

function drawHistoryChart() {
  const canvas = elements.historyChart;
  const context = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const width = Math.max(320, Math.round(rect.width * dpr));
  const height = Math.round((rect.width * 0.48 || 260) * dpr);
  canvas.width = width;
  canvas.height = height;
  context.scale(dpr, dpr);

  const viewWidth = width / dpr;
  const viewHeight = height / dpr;
  const padding = 26;
  const lessons = state.stats.lessons.slice(-24);

  context.clearRect(0, 0, viewWidth, viewHeight);
  context.fillStyle = "rgba(36, 53, 40, 0.045)";
  for (let index = 0; index < 5; index += 1) {
    const y = padding + ((viewHeight - padding * 2) / 4) * index;
    context.fillRect(padding, y, viewWidth - padding * 2, 1);
  }

  if (lessons.length === 0) {
    context.fillStyle = "rgba(36, 53, 40, 0.52)";
    context.font = "700 15px Avenir Next, sans-serif";
    context.fillText("No lesson data yet", padding, viewHeight / 2);
    return;
  }

  const maxWpm = Math.max(30, ...lessons.map((item) => item.wpm)) * 1.15;
  const plotWidth = viewWidth - padding * 2;
  const plotHeight = viewHeight - padding * 2;
  const step = lessons.length > 1 ? plotWidth / (lessons.length - 1) : plotWidth;

  context.beginPath();
  lessons.forEach((item, index) => {
    const x = padding + step * index;
    const y = padding + plotHeight - (item.wpm / maxWpm) * plotHeight;
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.strokeStyle = "#386c42";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.stroke();

  lessons.forEach((item, index) => {
    const x = padding + step * index;
    const y = padding + plotHeight - (item.wpm / maxWpm) * plotHeight;
    context.fillStyle = item.accuracy >= 94 ? "#6a9b62" : item.accuracy >= 88 ? "#ec9f45" : "#c95347";
    context.beginPath();
    context.arc(x, y, 4.5, 0, Math.PI * 2);
    context.fill();
  });

  context.fillStyle = "rgba(36, 53, 40, 0.56)";
  context.font = "700 12px Avenir Next, sans-serif";
  context.fillText(`${Math.round(maxWpm)} wpm`, padding, 16);
  context.fillText("0", padding, viewHeight - 8);
}

function getWeakLetters(limit) {
  return getUnlockedLetters()
    .map((letter) => {
      const stats = state.letters[letter];
      const attempts = stats.hits + stats.misses;
      return {
        letter,
        score: ratingFor(letter),
        attempts,
        misses: stats.misses,
      };
    })
    .sort((a, b) => a.score - b.score || b.misses - a.misses || a.letter.localeCompare(b.letter))
    .slice(0, limit);
}

function ratingFor(letter) {
  const stats = state.letters[letter];
  if (!stats) {
    return 0;
  }
  const attempts = stats.hits + stats.misses;
  if (attempts === 0) {
    return getUnlockedLetters().includes(letter) ? 0.16 : 0;
  }

  const accuracy = stats.hits / attempts;
  const avgLatency = stats.latencyCount ? stats.latencySum / stats.latencyCount : 900;
  const speedScore = clamp(1 - (avgLatency - 430) / 1200, 0, 1);
  const volumeScore = clamp(attempts / 34, 0.24, 1);
  return clamp((accuracy * 0.7 + speedScore * 0.3) * volumeScore, 0, 1);
}

function showResult(summary, unlock) {
  elements.resultTitle.textContent = summary.accuracy >= 95 ? "Clean rhythm." : summary.accuracy >= 88 ? "Good lesson." : "Accuracy first.";
  elements.resultWpm.textContent = String(summary.wpm);
  elements.resultAccuracy.textContent = `${summary.accuracy}%`;
  elements.resultErrors.textContent = String(summary.errors);
  elements.unlockMessage.textContent = unlock.message;

  if (typeof elements.resultDialog.showModal === "function") {
    elements.resultDialog.showModal();
  } else {
    window.alert(`${elements.resultTitle.textContent}\n${summary.wpm} wpm, ${summary.accuracy}% accuracy. ${unlock.message}`);
  }
}

function pulseKey(char, correct) {
  const selector = char === " " ? '.key[data-key=" "]' : `.key[data-key="${char}"]`;
  const key = elements.keyboard.querySelector(selector);
  if (!key) {
    return;
  }
  key.classList.add("is-pressed");
  key.style.setProperty("--key-color", correct ? "rgba(106, 155, 98, 0.68)" : "rgba(201, 83, 71, 0.72)");
  window.setTimeout(() => key.classList.remove("is-pressed"), 95);
}

function playTone(kind) {
  if (!settings.sound) {
    return;
  }

  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = kind === "miss" ? "square" : "triangle";
    oscillator.frequency.value = kind === "miss" ? 160 : 420;
    gain.gain.value = 0.025;
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + (kind === "miss" ? 0.05 : 0.09));
  } catch {
    settings.sound = false;
    saveSettings();
    renderSoundButton();
  }
}

function renderSoundButton() {
  elements.soundToggle.textContent = settings.sound ? "Sound on" : "Sound off";
  elements.soundToggle.setAttribute("aria-pressed", String(settings.sound));
}

function calculateStreak() {
  const days = new Set(state.stats.lessons.map((lessonItem) => localDateKey(new Date(lessonItem.date))));
  if (days.size === 0) {
    return 0;
  }

  let cursor = new Date();
  let streak = 0;
  while (days.has(localDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function setActiveNav(activeLink) {
  for (const link of document.querySelectorAll(".nav-link")) {
    link.classList.toggle("is-active", link === activeLink);
  }
}

async function apiFetch(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Server did not return JSON.");
  }
  if (!response.ok) {
    const error = new Error(data.message || data.error || "Request failed.");
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || window.location.protocol === "file:") {
    return;
  }

  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

function scoreToColor(score, alpha) {
  const hue = Math.round(8 + score * 112);
  const saturation = Math.round(64 - score * 12);
  const lightness = Math.round(58 - score * 16);
  return `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
}

function titleFromText(text) {
  const value = String(text || "Untitled text");
  return value.slice(0, 54) + (value.length > 54 ? "..." : "");
}

function sanitizeDisplayName(value) {
  return String(value || "").replace(/[^\x20-\x7E]/g, "").trim().slice(0, 28);
}

function isDefaultRacePlayerName(value) {
  const normalized = sanitizeDisplayName(value).toLowerCase().replace(/\s+/g, " ");
  return normalized === "" || normalized === "guest racer" || normalized === "racer";
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(value);
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
