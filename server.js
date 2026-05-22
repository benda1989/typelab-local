#!/usr/bin/env node
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");
const { URL } = require("node:url");

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.KEYTRAINER_DATA_DIR || path.join(ROOT, "data");
const LESSON_FILE = path.join(DATA_DIR, "lessons.json");
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_LESSONS = 200;
const MAX_TEXTS = 500;
const MAX_TEXT_LENGTH = 2500;
const ROOM_IDLE_MS = 1000 * 60 * 60 * 4;
const APP_VERSION = "2026-05-22-game-cannon-aim-3";

const fallbackTexts = [
  "time and reason turn into steady rhythm when every letter lands with quiet confidence",
  "learn the new keys slowly then let the pattern become natural through patient practice",
  "typing is a small conversation between attention memory and the motion of your hands",
  "clear progress comes from accurate strokes calm breathing and one focused lesson at a time",
];

const mimeTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".webmanifest", "application/manifest+json; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".ico", "image/x-icon"],
]);

const rooms = new Map();
let lessonsCache;

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }

    await serveStatic(req, res, url);
  } catch (error) {
    const statusCode = error.statusCode || 500;
    if (statusCode >= 500) {
      console.error(error);
    }
    sendJson(res, statusCode, {
      error: statusCode >= 500 ? "internal_error" : "bad_request",
      message: error.message || "The server could not handle the request.",
    });
  }
});

server.listen(PORT, HOST, () => {
  const local = `http://localhost:${PORT}`;
  const lan = `http://${getLanAddress() || "<your-lan-ip>"}:${PORT}`;
  console.log(`TypeLab Local server running at ${local}`);
  console.log(`LAN users can join from ${lan}`);
});

setInterval(cleanupRooms, 1000 * 60 * 20).unref();

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/status") {
    const lessons = await loadLessons();
    sendJson(res, 200, { ok: true, version: APP_VERSION, lessonCount: lessons.lessons.length, textCount: countLessonTexts(lessons.lessons), rooms: rooms.size });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/lessons") {
    const lessons = await loadLessons();
    sendJson(res, 200, {
      updatedAt: lessons.updatedAt,
      count: lessons.lessons.length,
      textCount: countLessonTexts(lessons.lessons),
      lessons: lessons.lessons.map(serializeLesson),
      texts: flattenLessonTexts(lessons.lessons),
    });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/import") {
    const body = await readJson(req);
    const imported = normalizeImportedTexts(body);
    if (imported.length === 0) {
      sendJson(res, 400, { error: "empty_import", message: "No usable typing text was found." });
      return;
    }

    const current = await loadLessons();
    const uniqueTexts = uniqueTextsInOrder(imported);
    const newLesson = {
      id: crypto.randomUUID(),
      title: sanitizeLessonTitle(body.title) || lessonTitleFromTexts(uniqueTexts),
      texts: uniqueTexts,
      source: "import",
      createdAt: new Date().toISOString(),
    };

    const next = {
      updatedAt: new Date().toISOString(),
      lessons: [...current.lessons, newLesson].slice(-MAX_LESSONS),
    };
    lessonsCache = next;
    await saveLessons(next);
    sendJson(res, 200, {
      ok: true,
      imported: uniqueTexts.length,
      total: next.lessons.length,
      textTotal: countLessonTexts(next.lessons),
      lesson: serializeLesson(newLesson),
      lessons: next.lessons.map(serializeLesson),
    });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/race/events") {
    subscribeRace(req, res, url);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/race/state") {
    const room = rooms.get(sanitizeRoom(url.searchParams.get("room")));
    if (!room) {
      sendJson(res, 404, { error: "room_not_found" });
      return;
    }

    const player = validatePlayer(room, url.searchParams.get("playerId"), url.searchParams.get("playerToken"));
    if (!player) {
      sendJson(res, 404, { error: "player_not_found" });
      return;
    }

    sendJson(res, 200, { ok: true, playerName: player.name, room: serializeRoom(room) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/race/join") {
    const body = await readJson(req);
    const room = getRoom(body.room || randomRoomCode());
    const player = upsertPlayer(room, body.playerId, body.name, body.playerToken);
    broadcastRoom(room);
    sendJson(res, 200, { ok: true, playerId: player.id, playerToken: player.token, playerName: player.name, room: serializeRoom(room) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/race/text") {
    const body = await readJson(req);
    const room = rooms.get(sanitizeRoom(body.room));
    if (!room) {
      sendJson(res, 404, { error: "room_not_found" });
      return;
    }
    const player = validatePlayer(room, body.playerId, body.playerToken);
    if (!player || !isRoomOwner(room, player)) {
      sendJson(res, 403, { error: "not_room_owner", message: "Only the room creator can choose race text." });
      return;
    }
    if (room.status === "countdown" || room.status === "running") {
      sendJson(res, 409, { error: "race_locked", message: "Race text cannot be changed while a race is running." });
      return;
    }

    if (Array.isArray(body.textIndexes) && body.textIndexes.length === 0) {
      clearRoomRaceText(room);
      broadcastRoom(room);
      sendJson(res, 200, { ok: true, room: serializeRoom(room) });
      return;
    }

    const selected = await resolveRaceText(body);
    if (!selected) {
      sendJson(res, 400, { error: "empty_race_text", message: "Choose or upload usable race text before starting." });
      return;
    }
    setRoomRaceText(room, selected);
    broadcastRoom(room);
    sendJson(res, 200, { ok: true, room: serializeRoom(room) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/race/start") {
    const body = await readJson(req);
    const room = rooms.get(sanitizeRoom(body.room));
    if (!room) {
      sendJson(res, 404, { error: "room_not_found" });
      return;
    }
    const player = validatePlayer(room, body.playerId, body.playerToken);
    if (!player || !isRoomOwner(room, player)) {
      sendJson(res, 403, { error: "not_room_owner", message: "Only the room creator can start the race." });
      return;
    }
    touchPlayer(room, player.id, body.name);
    if (!room.selectedText) {
      sendJson(res, 409, { error: "race_text_required", message: "Choose race text before starting." });
      return;
    }
    await startRace(room);
    sendJson(res, 200, { ok: true, room: serializeRoom(room) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/race/progress") {
    const body = await readJson(req);
    const room = rooms.get(sanitizeRoom(body.room));
    if (!room) {
      sendJson(res, 404, { error: "room_not_found" });
      return;
    }

    const player = validatePlayer(room, body.playerId, body.playerToken);
    if (!player) {
      sendJson(res, 404, { error: "player_not_found" });
      return;
    }
    touchPlayer(room, player.id, body.name);
    player.progress = clamp(Number(body.progress) || 0, 0, 1);
    player.wpm = clamp(Number(body.wpm) || 0, 0, 500);
    player.accuracy = clamp(Number(body.accuracy) || 0, 0, 100);
    player.errors = clamp(Number(body.errors) || 0, 0, 9999);
    player.updatedAt = Date.now();
    if (body.finished || player.progress >= 1) {
      player.progress = 1;
      player.finished = true;
      player.finishedAt ||= Date.now();
    }

    if (room.status === "running" && room.players.size > 0 && [...room.players.values()].every((item) => item.finished)) {
      room.status = "finished";
      room.finishedAt = Date.now();
    }

    broadcastRoom(room);
    sendJson(res, 200, { ok: true });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/race/reset") {
    const body = await readJson(req);
    const room = rooms.get(sanitizeRoom(body.room));
    if (!room) {
      sendJson(res, 404, { error: "room_not_found" });
      return;
    }
    const player = validatePlayer(room, body.playerId, body.playerToken);
    if (!player || !isRoomOwner(room, player)) {
      sendJson(res, 403, { error: "not_room_owner", message: "Only the room creator can reset the room." });
      return;
    }
    resetRoom(room);
    broadcastRoom(room);
    sendJson(res, 200, { ok: true, room: serializeRoom(room) });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/race/disband") {
    const body = await readJson(req);
    const room = rooms.get(sanitizeRoom(body.room));
    if (!room) {
      sendJson(res, 404, { error: "room_not_found" });
      return;
    }
    const player = validatePlayer(room, body.playerId, body.playerToken);
    if (!player || !isRoomOwner(room, player)) {
      sendJson(res, 403, { error: "not_room_owner", message: "Only the room creator can disband the room." });
      return;
    }
    const closedRoom = disbandRoom(room);
    sendJson(res, 200, { ok: true, room: closedRoom });
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/race/leave") {
    const body = await readJson(req);
    const room = rooms.get(sanitizeRoom(body.room));
    if (!room) {
      sendJson(res, 404, { error: "room_not_found" });
      return;
    }

    const player = validatePlayer(room, body.playerId, body.playerToken);
    if (!player) {
      sendJson(res, 404, { error: "player_not_found" });
      return;
    }
    if (isRoomOwner(room, player)) {
      sendJson(res, 403, { error: "owner_must_disband", message: "The room creator must disband the room." });
      return;
    }
    removePlayer(room, player.id);
    broadcastRoom(room);
    sendJson(res, 200, { ok: true, room: serializeRoom(room) });
    return;
  }

  sendJson(res, 404, { error: "not_found" });
}

async function serveStatic(req, res, url) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    res.end();
    return;
  }

  const pathname = decodeURIComponent(url.pathname);
  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const filePath = path.resolve(ROOT, relativePath);

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const stat = await fs.stat(filePath);
    const finalPath = stat.isDirectory() ? path.join(filePath, "index.html") : filePath;
    const data = await fs.readFile(finalPath);
    res.writeHead(200, {
      "Content-Type": mimeTypes.get(path.extname(finalPath)) || "application/octet-stream",
      "Cache-Control": "no-cache, must-revalidate",
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    res.end(data);
  } catch {
    const html = await fs.readFile(path.join(ROOT, "index.html"));
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache, must-revalidate" });
    res.end(html);
  }
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error("Request body too large.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return {};
  }
}

async function loadLessons() {
  if (lessonsCache) {
    return lessonsCache;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  let shouldSave = false;
  try {
    const parsed = JSON.parse(await fs.readFile(LESSON_FILE, "utf8"));
    lessonsCache = normalizeLessonStore(parsed);
    shouldSave = !Array.isArray(parsed.lessons);
  } catch {
    lessonsCache = createFallbackLessonStore();
    shouldSave = true;
  }

  if (shouldSave) {
    await saveLessons(lessonsCache);
  }
  return lessonsCache;
}

async function saveLessons(lessons) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(LESSON_FILE, `${JSON.stringify(lessons, null, 2)}\n`, "utf8");
}

function createFallbackLessonStore() {
  const now = new Date().toISOString();
  return {
    updatedAt: now,
    lessons: [{
      id: crypto.randomUUID(),
      title: "Starter lesson",
      texts: fallbackTexts.map(sanitizeTypingText).filter(Boolean),
      source: "fallback",
      createdAt: now,
    }],
  };
}

function normalizeLessonStore(parsed) {
  const updatedAt = parsed?.updatedAt || new Date().toISOString();
  const lessons = Array.isArray(parsed?.lessons)
    ? parsed.lessons.map(normalizeLessonItem).filter(Boolean).slice(-MAX_LESSONS)
    : [];

  if (lessons.length > 0) {
    return { updatedAt, lessons };
  }

  const legacyTexts = Array.isArray(parsed?.texts)
    ? parsed.texts.map((item) => sanitizeTypingText(typeof item === "string" ? item : item?.text)).filter(Boolean).slice(0, MAX_TEXTS)
    : [];

  if (legacyTexts.length > 0) {
    return {
      updatedAt,
      lessons: [{
        id: crypto.randomUUID(),
        title: "Migrated typing data",
        texts: uniqueTextsInOrder(legacyTexts),
        source: "legacy",
        createdAt: updatedAt,
      }],
    };
  }

  return createFallbackLessonStore();
}

function normalizeLessonItem(item) {
  const rawTexts = Array.isArray(item?.texts) ? item.texts : [item?.text];
  const rawTranslates = Array.isArray(item?.translates) ? item.translates : [];
  const texts = [];
  const translates = [];
  const seen = new Set();

  for (let index = 0; index < rawTexts.length && texts.length < MAX_TEXTS; index += 1) {
    const entry = rawTexts[index];
    const text = sanitizeTypingText(typeof entry === "string" ? entry : entry?.text);
    if (!text || seen.has(text)) {
      continue;
    }
    seen.add(text);
    texts.push(text);
    translates.push(sanitizeTranslateText(rawTranslates[index] ?? entry?.translate ?? entry?.translation));
  }

  if (texts.length === 0) {
    return null;
  }
  return {
    id: typeof item.id === "string" ? item.id : crypto.randomUUID(),
    title: sanitizeLessonTitle(item.title) || lessonTitleFromTexts(texts),
    texts,
    translates,
    source: typeof item.source === "string" ? item.source : "import",
    createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
  };
}

function serializeLesson(lesson) {
  return {
    id: lesson.id,
    title: lesson.title,
    texts: lesson.texts,
    translates: Array.isArray(lesson.translates) ? lesson.translates.slice(0, lesson.texts.length) : [],
    textCount: lesson.texts.length,
    source: lesson.source,
    createdAt: lesson.createdAt,
  };
}

function flattenLessonTexts(lessons) {
  return lessons.flatMap((lesson) => lesson.texts.map((text, index) => ({
    id: `${lesson.id}:${index}`,
    lessonId: lesson.id,
    lessonTitle: lesson.title,
    textIndex: index,
    title: titleFromText(text),
    text,
    translate: Array.isArray(lesson.translates) ? lesson.translates[index] || "" : "",
  })));
}

function countLessonTexts(lessons) {
  return lessons.reduce((total, lesson) => total + lesson.texts.length, 0);
}

function uniqueTextsInOrder(texts) {
  const seen = new Set();
  const unique = [];
  for (const text of texts) {
    const key = text.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(text);
  }
  return unique.slice(0, MAX_TEXTS);
}

function sanitizeTextIndexes(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return [...new Set(value
    .map((index) => Number(index))
    .filter((index) => Number.isInteger(index) && index >= 0))]
    .slice(0, MAX_TEXTS)
    .sort((a, b) => a - b);
}

function normalizeImportedTexts(body) {
  const rawTexts = [];
  if (Array.isArray(body.texts)) {
    rawTexts.push(...body.texts);
  }
  if (typeof body.text === "string") {
    rawTexts.push(...splitTypingText(body.text));
  }
  return rawTexts.map(sanitizeTypingText).filter(Boolean).slice(0, MAX_TEXTS);
}

function splitTypingText(text) {
  return text
    .split(/\n{2,}|\r?\n|,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
    .map((line) => line.replace(/^"|"$/g, ""));
}

function sanitizeTypingText(value) {
  if (typeof value !== "string") {
    return "";
  }
  const text = value
    .normalize("NFKC")
    .replace(/[\t\r\n]+/g, " ")
    .replace(/[^a-zA-Z ]+/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .trim()
    .slice(0, MAX_TEXT_LENGTH);
  const letters = text.replace(/[^a-zA-Z]/g, "");
  return letters.length >= 12 ? text : "";
}

function sanitizeTranslateText(value) {
  return typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT_LENGTH)
    : "";
}

function titleFromText(text) {
  return text.slice(0, 54) + (text.length > 54 ? "..." : "");
}

function lessonTitleFromTexts(texts) {
  const title = titleFromText(texts[0] || "Imported lesson");
  return texts.length > 1 ? `${title} (${texts.length} texts)` : title;
}

function sanitizeLessonTitle(value) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 80) : "";
}

function getRoom(rawCode) {
  const code = sanitizeRoom(rawCode) || randomRoomCode();
  let room = rooms.get(code);
  if (!room) {
    room = {
      code,
      status: "waiting",
      text: "",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      startedAt: 0,
      startsAt: 0,
      finishedAt: 0,
      ownerId: "",
      nextRacerNumber: 1,
      selectedText: "",
      selectedLessonId: "",
      selectedLessonTitle: "",
      selectedTextId: "",
      selectedTextIndex: -1,
      selectedTextTitle: "",
      selectedTextLength: 0,
      selectedTexts: [],
      selectedTextIds: [],
      selectedTextIndexes: [],
      selectedTextTitles: [],
      selectedTextCount: 0,
      players: new Map(),
      subscribers: new Set(),
    };
    rooms.set(code, room);
  }
  return room;
}

function ensureRacerCounter(room) {
  if (Number.isInteger(room.nextRacerNumber) && room.nextRacerNumber > 0) {
    return;
  }

  const highestAssignedNumber = [...room.players.values()].reduce((highest, player) => {
    const match = /^Racer (\d+)$/i.exec(player.name || "");
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  room.nextRacerNumber = Math.max(1, highestAssignedNumber + 1);
}

function allocateDefaultRacerName(room) {
  ensureRacerCounter(room);
  const existingNames = new Set([...room.players.values()].map((player) => (player.name || "").toLowerCase()));
  let name = "";
  do {
    name = `Racer ${String(room.nextRacerNumber).padStart(2, "0")}`;
    room.nextRacerNumber += 1;
  } while (existingNames.has(name.toLowerCase()));
  return name;
}

function isDefaultRaceName(value) {
  const normalized = sanitizeName(value).toLowerCase().replace(/\s+/g, " ");
  return normalized === "" || normalized === "guest racer" || normalized === "racer";
}

async function resolveRaceText(body) {
  const customText = sanitizeTypingText(body.text);
  if (customText) {
    return {
      id: `room-custom-${crypto.randomUUID()}`,
      title: titleFromText(customText),
      titles: [titleFromText(customText)],
      text: customText,
      texts: [customText],
    };
  }

  const textId = typeof body.textId === "string" ? body.textId : "";
  const lessonId = typeof body.lessonId === "string" ? body.lessonId : "";
  const textIndex = Number(body.textIndex);
  const textIndexes = sanitizeTextIndexes(body.textIndexes);
  if (!textId && !lessonId) {
    return null;
  }

  const lessons = await loadLessons();
  if (lessonId && Array.isArray(body.textIndexes)) {
    const lesson = lessons.lessons.find((item) => item.id === lessonId);
    const selected = textIndexes
      .map((index) => ({ index, text: lesson?.texts[index] || "" }))
      .filter((item) => item.text);
    if (selected.length === 0) {
      return null;
    }
    const texts = selected.map((item) => item.text);
    const indexes = selected.map((item) => item.index);
    return {
      id: indexes.map((index) => `${lesson.id}:${index}`).join(","),
      ids: indexes.map((index) => `${lesson.id}:${index}`),
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      textIndex: indexes[0],
      textIndexes: indexes,
      title: texts.length === 1 ? titleFromText(texts[0]) : `${lesson.title} (${texts.length} texts)`,
      titles: texts.map(titleFromText),
      text: texts.join(" "),
      texts,
    };
  }

  if (lessonId && Number.isInteger(textIndex) && textIndex >= 0) {
    const lesson = lessons.lessons.find((item) => item.id === lessonId);
    const text = lesson?.texts[textIndex] || "";
    return text ? {
      id: `${lesson.id}:${textIndex}`,
      ids: [`${lesson.id}:${textIndex}`],
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      textIndex,
      textIndexes: [textIndex],
      title: titleFromText(text),
      titles: [titleFromText(text)],
      text,
      texts: [text],
    } : null;
  }

  const legacyMatch = /^(.+):(\d+)$/.exec(textId);
  if (legacyMatch) {
    const lesson = lessons.lessons.find((item) => item.id === legacyMatch[1]);
    const index = Number(legacyMatch[2]);
    const text = lesson?.texts[index] || "";
    return text ? {
      id: `${lesson.id}:${index}`,
      ids: [`${lesson.id}:${index}`],
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      textIndex: index,
      textIndexes: [index],
      title: titleFromText(text),
      titles: [titleFromText(text)],
      text,
      texts: [text],
    } : null;
  }

  return null;
}

function setRoomRaceText(room, item) {
  const texts = (Array.isArray(item.texts) ? item.texts : [item.text]).map(sanitizeTypingText).filter(Boolean);
  const titles = Array.isArray(item.titles) ? item.titles : texts.map(titleFromText);
  const indexes = sanitizeTextIndexes(item.textIndexes || [item.textIndex]);
  const ids = Array.isArray(item.ids) ? item.ids : item.id ? [item.id] : [];
  const combinedText = texts.join(" ");
  room.selectedText = combinedText;
  room.selectedLessonId = item.lessonId || "";
  room.selectedLessonTitle = item.lessonTitle || "";
  room.selectedTextId = ids[0] || item.id || "";
  room.selectedTextIndex = Number.isInteger(indexes[0]) ? indexes[0] : -1;
  room.selectedTextTitle = item.title || (texts.length === 1 ? titleFromText(texts[0]) : `${texts.length} selected texts`);
  room.selectedTextLength = combinedText.length;
  room.selectedTexts = texts;
  room.selectedTextIds = ids;
  room.selectedTextIndexes = indexes;
  room.selectedTextTitles = titles.slice(0, texts.length);
  room.selectedTextCount = texts.length;
  room.updatedAt = Date.now();
}

function clearRoomRaceText(room) {
  room.selectedText = "";
  room.selectedLessonId = "";
  room.selectedLessonTitle = "";
  room.selectedTextId = "";
  room.selectedTextIndex = -1;
  room.selectedTextTitle = "";
  room.selectedTextLength = 0;
  room.selectedTexts = [];
  room.selectedTextIds = [];
  room.selectedTextIndexes = [];
  room.selectedTextTitles = [];
  room.selectedTextCount = 0;
  room.updatedAt = Date.now();
}

function upsertPlayer(room, rawPlayerId, rawName, rawToken) {
  const requestedId = sanitizeId(rawPlayerId);
  const token = sanitizeToken(rawToken);
  const existing = requestedId ? room.players.get(requestedId) : null;
  const id = existing && existing.token !== token ? crypto.randomUUID() : requestedId || crypto.randomUUID();
  const requestedName = sanitizeName(rawName);
  const explicitName = isDefaultRaceName(requestedName) ? "" : requestedName;
  let player = room.players.get(id);
  if (!player) {
    player = {
      id,
      token: crypto.randomUUID(),
      name: explicitName || allocateDefaultRacerName(room),
      progress: 0,
      wpm: 0,
      accuracy: 100,
      errors: 0,
      finished: false,
      joinedAt: Date.now(),
      updatedAt: Date.now(),
      finishedAt: 0,
    };
    room.players.set(id, player);
    if (!room.ownerId) {
      room.ownerId = id;
    }
  } else {
    if (explicitName) {
      player.name = explicitName;
    }
    player.updatedAt = Date.now();
  }
  room.updatedAt = Date.now();
  return player;
}

function validatePlayer(room, rawPlayerId, rawToken) {
  const playerId = sanitizeId(rawPlayerId);
  const token = sanitizeToken(rawToken);
  const player = playerId ? room.players.get(playerId) : null;
  return player && player.token && player.token === token ? player : null;
}

function isRoomOwner(room, player) {
  return Boolean(player && room.ownerId && player.id === room.ownerId);
}

function touchPlayer(room, rawPlayerId, rawName) {
  const playerId = sanitizeId(rawPlayerId);
  const player = playerId ? room.players.get(playerId) : null;
  if (!player) {
    return null;
  }
  const name = sanitizeName(rawName);
  if (name && !isDefaultRaceName(name)) {
    player.name = name;
  }
  player.updatedAt = Date.now();
  room.updatedAt = Date.now();
  return player;
}

function removePlayer(room, rawPlayerId) {
  const playerId = sanitizeId(rawPlayerId);
  if (!playerId) {
    return;
  }

  room.players.delete(playerId);
  if (room.players.size === 0) {
    resetRoom(room);
    room.ownerId = "";
  }
  room.updatedAt = Date.now();
}

function disbandRoom(room) {
  room.status = "disbanded";
  room.text = "";
  room.startsAt = 0;
  room.startedAt = 0;
  room.finishedAt = Date.now();
  room.updatedAt = Date.now();

  const payload = serializeRoom(room);
  for (const subscriber of room.subscribers) {
    sendSse(subscriber.res, "room", payload);
    subscriber.res.end();
  }
  room.subscribers.clear();
  rooms.delete(room.code);
  return payload;
}

async function startRace(room) {
  room.status = "countdown";
  room.text = room.selectedText;
  room.updatedAt = Date.now();
  room.startsAt = Date.now() + 3000;
  room.startedAt = 0;
  room.finishedAt = 0;

  for (const player of room.players.values()) {
    player.progress = 0;
    player.wpm = 0;
    player.accuracy = 100;
    player.errors = 0;
    player.finished = false;
    player.finishedAt = 0;
    player.updatedAt = Date.now();
  }

  broadcastRoom(room);
  setTimeout(() => {
    if (room.status === "countdown" && Date.now() >= room.startsAt) {
      room.status = "running";
      room.startedAt = Date.now();
      room.updatedAt = Date.now();
      broadcastRoom(room);
    }
  }, 3005).unref();
}

function resetRoom(room) {
  room.status = "waiting";
  room.text = "";
  room.startsAt = 0;
  room.startedAt = 0;
  room.finishedAt = 0;
  room.updatedAt = Date.now();
  for (const player of room.players.values()) {
    player.progress = 0;
    player.wpm = 0;
    player.accuracy = 100;
    player.errors = 0;
    player.finished = false;
    player.finishedAt = 0;
  }
}

function subscribeRace(req, res, url) {
  const room = rooms.get(sanitizeRoom(url.searchParams.get("room")));
  if (!room) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end("Room not found");
    return;
  }

  const playerId = sanitizeId(url.searchParams.get("playerId"));
  const name = url.searchParams.get("name");
  const player = validatePlayer(room, playerId, url.searchParams.get("playerToken"));
  if (!player) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end("Player not found");
    return;
  }
  touchPlayer(room, player.id, name);

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-store",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  const subscriber = { res };
  room.subscribers.add(subscriber);
  sendSse(res, "room", serializeRoom(room));
  const heartbeat = setInterval(() => sendSse(res, "ping", { time: Date.now() }), 15000);

  req.on("close", () => {
    clearInterval(heartbeat);
    room.subscribers.delete(subscriber);
  });
}

function broadcastRoom(room) {
  const payload = serializeRoom(room);
  for (const subscriber of room.subscribers) {
    sendSse(subscriber.res, "room", payload);
  }
}

function sendSse(res, event, data) {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

function serializeRoom(room) {
  const players = [...room.players.values()]
    .map((player) => ({
      id: player.id,
      name: player.name,
      progress: player.progress,
      wpm: player.wpm,
      accuracy: player.accuracy,
      errors: player.errors,
      finished: player.finished,
      finishedAt: player.finishedAt,
      updatedAt: player.updatedAt,
      isOwner: player.id === room.ownerId,
    }))
    .sort((a, b) => {
      if (a.finished && b.finished) return a.finishedAt - b.finishedAt;
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      return b.progress - a.progress || b.wpm - a.wpm;
    });

  return {
    code: room.code,
    status: room.status,
    text: room.text,
    hasSelectedText: Boolean(room.selectedText && (room.selectedTexts?.length || 1)),
    selectedLessonId: room.selectedLessonId,
    selectedLessonTitle: room.selectedLessonTitle,
    selectedTextId: room.selectedTextId,
    selectedTextIndex: room.selectedTextIndex,
    selectedTextTitle: room.selectedTextTitle,
    selectedTextLength: room.selectedTextLength,
    selectedTexts: room.selectedTexts || (room.selectedText ? [room.selectedText] : []),
    selectedTextIds: room.selectedTextIds || (room.selectedTextId ? [room.selectedTextId] : []),
    selectedTextIndexes: room.selectedTextIndexes || (Number.isInteger(room.selectedTextIndex) && room.selectedTextIndex >= 0 ? [room.selectedTextIndex] : []),
    selectedTextTitles: room.selectedTextTitles || (room.selectedTextTitle ? [room.selectedTextTitle] : []),
    selectedTextCount: Number(room.selectedTextCount) || (room.selectedText ? 1 : 0),
    startsAt: room.startsAt,
    startedAt: room.startedAt,
    finishedAt: room.finishedAt,
    players,
  };
}

function cleanupRooms() {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (room.subscribers.size === 0 && now - room.updatedAt > ROOM_IDLE_MS) {
      rooms.delete(code);
    }
  }
}

function sanitizeRoom(value) {
  return String(value || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}

function sanitizeId(value) {
  return String(value || "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 80);
}

function sanitizeToken(value) {
  return String(value || "").replace(/[^a-zA-Z0-9-]/g, "").slice(0, 80);
}

function sanitizeName(value) {
  return String(value || "").replace(/[^\x20-\x7E]/g, "").trim().slice(0, 28);
}

function randomRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let index = 0; index < 5; index += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(`${JSON.stringify(payload)}\n`);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getLanAddress() {
  try {
    const os = require("node:os");
    for (const addresses of Object.values(os.networkInterfaces())) {
      for (const address of addresses || []) {
        if (address.family === "IPv4" && !address.internal) {
          return address.address;
        }
      }
    }
  } catch {
    return "";
  }
  return "";
}
