package main

import (
	"crypto/rand"
	"embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"math"
	"math/big"
	"mime"
	"net"
	"net/http"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	maxBodyBytes  = 2 * 1024 * 1024
	maxLessons    = 200
	maxTexts      = 500
	maxTextLength = 2500
	roomIdle      = 4 * time.Hour
	appVersion    = "2026-05-22-game-cannon-aim-3-go-1"
)

//go:embed index.html styles.css app.js sw.js manifest.webmanifest icon.svg data/lessons.json
var embeddedFiles embed.FS

var fallbackTexts = []string{
	"time and reason turn into steady rhythm when every letter lands with quiet confidence",
	"learn the new keys slowly then let the pattern become natural through patient practice",
	"typing is a small conversation between attention memory and the motion of your hands",
	"clear progress comes from accurate strokes calm breathing and one focused lesson at a time",
}

var (
	rootDir    string
	dataDir    string
	lessonFile string

	roomsMu sync.Mutex
	rooms   = map[string]*Room{}

	lessonsMu    sync.Mutex
	lessonsCache *LessonStore

	nonLetterSpace = regexp.MustCompile(`[^a-zA-Z ]+`)
	multiSpace     = regexp.MustCompile(`\s+`)
)

type LessonStore struct {
	UpdatedAt string   `json:"updatedAt"`
	Lessons   []Lesson `json:"lessons"`
}

type Lesson struct {
	ID         string   `json:"id"`
	Title      string   `json:"title"`
	Texts      []string `json:"texts"`
	Translates []string `json:"translates,omitempty"`
	Source     string   `json:"source"`
	CreatedAt  string   `json:"createdAt"`
}

type SerializedLesson struct {
	ID         string   `json:"id"`
	Title      string   `json:"title"`
	Texts      []string `json:"texts"`
	Translates []string `json:"translates"`
	TextCount  int      `json:"textCount"`
	Source     string   `json:"source"`
	CreatedAt  string   `json:"createdAt"`
}

type FlatLessonText struct {
	ID          string `json:"id"`
	LessonID    string `json:"lessonId"`
	LessonTitle string `json:"lessonTitle"`
	TextIndex   int    `json:"textIndex"`
	Title       string `json:"title"`
	Text        string `json:"text"`
	Translate   string `json:"translate"`
}

type Player struct {
	ID         string  `json:"id"`
	Token      string  `json:"-"`
	Name       string  `json:"name"`
	Progress   float64 `json:"progress"`
	WPM        float64 `json:"wpm"`
	Accuracy   float64 `json:"accuracy"`
	Errors     float64 `json:"errors"`
	Finished   bool    `json:"finished"`
	JoinedAt   int64   `json:"joinedAt"`
	UpdatedAt  int64   `json:"updatedAt"`
	FinishedAt int64   `json:"finishedAt"`
}

type SerializedPlayer struct {
	ID         string  `json:"id"`
	Name       string  `json:"name"`
	Progress   float64 `json:"progress"`
	WPM        float64 `json:"wpm"`
	Accuracy   float64 `json:"accuracy"`
	Errors     float64 `json:"errors"`
	Finished   bool    `json:"finished"`
	FinishedAt int64   `json:"finishedAt"`
	UpdatedAt  int64   `json:"updatedAt"`
	IsOwner    bool    `json:"isOwner"`
}

type Room struct {
	Code       string
	Status     string
	Text       string
	CreatedAt  int64
	UpdatedAt  int64
	StartedAt  int64
	StartsAt   int64
	FinishedAt int64
	OwnerID    string

	NextRacerNumber int

	SelectedText        string
	SelectedLessonID    string
	SelectedLessonTitle string
	SelectedTextID      string
	SelectedTextIndex   int
	SelectedTextTitle   string
	SelectedTextLength  int
	SelectedTexts       []string
	SelectedTextIDs     []string
	SelectedTextIndexes []int
	SelectedTextTitles  []string
	SelectedTextCount   int

	Players     map[string]*Player
	Subscribers map[*Subscriber]struct{}
}

type SerializedRoom struct {
	Code                string             `json:"code"`
	Status              string             `json:"status"`
	Text                string             `json:"text"`
	HasSelectedText     bool               `json:"hasSelectedText"`
	SelectedLessonID    string             `json:"selectedLessonId"`
	SelectedLessonTitle string             `json:"selectedLessonTitle"`
	SelectedTextID      string             `json:"selectedTextId"`
	SelectedTextIndex   int                `json:"selectedTextIndex"`
	SelectedTextTitle   string             `json:"selectedTextTitle"`
	SelectedTextLength  int                `json:"selectedTextLength"`
	SelectedTexts       []string           `json:"selectedTexts"`
	SelectedTextIDs     []string           `json:"selectedTextIds"`
	SelectedTextIndexes []int              `json:"selectedTextIndexes"`
	SelectedTextTitles  []string           `json:"selectedTextTitles"`
	SelectedTextCount   int                `json:"selectedTextCount"`
	StartsAt            int64              `json:"startsAt"`
	StartedAt           int64              `json:"startedAt"`
	FinishedAt          int64              `json:"finishedAt"`
	Players             []SerializedPlayer `json:"players"`
}

type Subscriber struct {
	ch chan string
}

type RaceTextSelection struct {
	ID          string
	IDs         []string
	LessonID    string
	LessonTitle string
	TextIndex   int
	TextIndexes []int
	Title       string
	Titles      []string
	Text        string
	Texts       []string
}

func main() {
	var err error
	rootDir, err = os.Getwd()
	if err != nil {
		log.Fatal(err)
	}
	dataDir = getenv("KEYTRAINER_DATA_DIR", filepath.Join(rootDir, "data"))
	lessonFile = filepath.Join(dataDir, "lessons.json")

	mux := http.NewServeMux()
	mux.HandleFunc("/", routeRequest)

	go cleanupRoomsLoop()

	host := getenv("HOST", "0.0.0.0")
	port := getenv("PORT", "4173")
	addr := net.JoinHostPort(host, port)
	server := &http.Server{
		Addr:              addr,
		Handler:           mux,
		ReadHeaderTimeout: 10 * time.Second,
	}

	log.Printf("TypeLab Local Go server running at http://localhost:%s", port)
	if lan := getLanAddress(); lan != "" {
		log.Printf("LAN users can join from http://%s:%s", lan, port)
	}
	log.Fatal(server.ListenAndServe())
}

func routeRequest(w http.ResponseWriter, r *http.Request) {
	defer func() {
		if recovered := recover(); recovered != nil {
			log.Printf("panic: %v", recovered)
			sendJSON(w, http.StatusInternalServerError, map[string]any{"error": "internal_error", "message": "The server could not handle the request."})
		}
	}()

	if strings.HasPrefix(r.URL.Path, "/api/") {
		handleAPI(w, r)
		return
	}
	serveStatic(w, r)
}

func handleAPI(w http.ResponseWriter, r *http.Request) {
	path := r.URL.Path

	switch {
	case r.Method == http.MethodGet && path == "/api/status":
		lessons, err := loadLessons()
		if err != nil {
			sendError(w, http.StatusInternalServerError, err)
			return
		}
		sendJSON(w, http.StatusOK, map[string]any{
			"ok": true, "version": appVersion, "lessonCount": len(lessons.Lessons), "textCount": countLessonTexts(lessons.Lessons), "rooms": roomCount(),
		})
	case r.Method == http.MethodGet && path == "/api/lessons":
		lessons, err := loadLessons()
		if err != nil {
			sendError(w, http.StatusInternalServerError, err)
			return
		}
		sendJSON(w, http.StatusOK, map[string]any{
			"updatedAt": lessons.UpdatedAt,
			"count":     len(lessons.Lessons),
			"textCount": countLessonTexts(lessons.Lessons),
			"lessons":   serializeLessons(lessons.Lessons),
			"texts":     flattenLessonTexts(lessons.Lessons),
		})
	case r.Method == http.MethodPost && path == "/api/import":
		handleImport(w, r)
	case r.Method == http.MethodGet && path == "/api/race/events":
		subscribeRace(w, r)
	case r.Method == http.MethodGet && path == "/api/race/state":
		handleRaceState(w, r)
	case r.Method == http.MethodPost && path == "/api/race/join":
		handleRaceJoin(w, r)
	case r.Method == http.MethodPost && path == "/api/race/text":
		handleRaceText(w, r)
	case r.Method == http.MethodPost && path == "/api/race/start":
		handleRaceStart(w, r)
	case r.Method == http.MethodPost && path == "/api/race/progress":
		handleRaceProgress(w, r)
	case r.Method == http.MethodPost && path == "/api/race/reset":
		handleRaceReset(w, r)
	case r.Method == http.MethodPost && path == "/api/race/disband":
		handleRaceDisband(w, r)
	case r.Method == http.MethodPost && path == "/api/race/leave":
		handleRaceLeave(w, r)
	default:
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "not_found"})
	}
}

func handleImport(w http.ResponseWriter, r *http.Request) {
	body, err := readJSON(r)
	if err != nil {
		sendError(w, statusFromError(err), err)
		return
	}
	imported := normalizeImportedTexts(body)
	if len(imported) == 0 {
		sendJSON(w, http.StatusBadRequest, map[string]any{"error": "empty_import", "message": "No usable typing text was found."})
		return
	}
	current, err := loadLessons()
	if err != nil {
		sendError(w, http.StatusInternalServerError, err)
		return
	}
	unique := uniqueTextsInOrder(imported)
	now := isoNow()
	newLesson := Lesson{
		ID:        randomUUID(),
		Title:     firstNonEmpty(sanitizeLessonTitle(getString(body, "title")), lessonTitleFromTexts(unique)),
		Texts:     unique,
		Source:    "import",
		CreatedAt: now,
	}
	nextLessons := append(append([]Lesson{}, current.Lessons...), newLesson)
	if len(nextLessons) > maxLessons {
		nextLessons = nextLessons[len(nextLessons)-maxLessons:]
	}
	next := &LessonStore{UpdatedAt: now, Lessons: nextLessons}
	if err := saveLessonStore(next); err != nil {
		sendError(w, http.StatusInternalServerError, err)
		return
	}
	sendJSON(w, http.StatusOK, map[string]any{
		"ok": true, "imported": len(unique), "total": len(next.Lessons), "textTotal": countLessonTexts(next.Lessons),
		"lesson": serializeLesson(newLesson), "lessons": serializeLessons(next.Lessons),
	})
}

func handleRaceState(w http.ResponseWriter, r *http.Request) {
	roomCode := sanitizeRoom(r.URL.Query().Get("room"))
	roomsMu.Lock()
	room := rooms[roomCode]
	if room == nil {
		roomsMu.Unlock()
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "room_not_found"})
		return
	}
	player := validatePlayerLocked(room, r.URL.Query().Get("playerId"), r.URL.Query().Get("playerToken"))
	if player == nil {
		roomsMu.Unlock()
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "player_not_found"})
		return
	}
	playerName := player.Name
	serialized := serializeRoomLocked(room)
	roomsMu.Unlock()
	sendJSON(w, http.StatusOK, map[string]any{"ok": true, "playerName": playerName, "room": serialized})
}

func handleRaceJoin(w http.ResponseWriter, r *http.Request) {
	body, err := readJSON(r)
	if err != nil {
		sendError(w, statusFromError(err), err)
		return
	}
	roomsMu.Lock()
	room := getRoomLocked(firstNonEmpty(getString(body, "room"), randomRoomCode()))
	player := upsertPlayerLocked(room, getString(body, "playerId"), getString(body, "name"), getString(body, "playerToken"))
	broadcastRoomLocked(room)
	serialized := serializeRoomLocked(room)
	playerID, playerToken, playerName := player.ID, player.Token, player.Name
	roomsMu.Unlock()
	sendJSON(w, http.StatusOK, map[string]any{"ok": true, "playerId": playerID, "playerToken": playerToken, "playerName": playerName, "room": serialized})
}

func handleRaceText(w http.ResponseWriter, r *http.Request) {
	body, err := readJSON(r)
	if err != nil {
		sendError(w, statusFromError(err), err)
		return
	}
	roomCode := sanitizeRoom(getString(body, "room"))
	roomsMu.Lock()
	room := rooms[roomCode]
	if room == nil {
		roomsMu.Unlock()
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "room_not_found"})
		return
	}
	player := validatePlayerLocked(room, getString(body, "playerId"), getString(body, "playerToken"))
	if player == nil || !isRoomOwnerLocked(room, player) {
		roomsMu.Unlock()
		sendJSON(w, http.StatusForbidden, map[string]any{"error": "not_room_owner", "message": "Only the room creator can choose race text."})
		return
	}
	if room.Status == "countdown" || room.Status == "running" {
		roomsMu.Unlock()
		sendJSON(w, http.StatusConflict, map[string]any{"error": "race_locked", "message": "Race text cannot be changed while a race is running."})
		return
	}
	if raw, ok := body["textIndexes"].([]any); ok && len(raw) == 0 {
		clearRoomRaceTextLocked(room)
		broadcastRoomLocked(room)
		serialized := serializeRoomLocked(room)
		roomsMu.Unlock()
		sendJSON(w, http.StatusOK, map[string]any{"ok": true, "room": serialized})
		return
	}
	roomsMu.Unlock()

	selected, err := resolveRaceText(body)
	if err != nil {
		sendError(w, http.StatusInternalServerError, err)
		return
	}
	if selected == nil {
		sendJSON(w, http.StatusBadRequest, map[string]any{"error": "empty_race_text", "message": "Choose or upload usable race text before starting."})
		return
	}

	roomsMu.Lock()
	room = rooms[roomCode]
	if room == nil {
		roomsMu.Unlock()
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "room_not_found"})
		return
	}
	setRoomRaceTextLocked(room, selected)
	broadcastRoomLocked(room)
	serialized := serializeRoomLocked(room)
	roomsMu.Unlock()
	sendJSON(w, http.StatusOK, map[string]any{"ok": true, "room": serialized})
}

func handleRaceStart(w http.ResponseWriter, r *http.Request) {
	body, err := readJSON(r)
	if err != nil {
		sendError(w, statusFromError(err), err)
		return
	}
	roomsMu.Lock()
	room, player, status, payload, ok := requireRoomOwnerLocked(body, "Only the room creator can start the race.")
	if !ok {
		roomsMu.Unlock()
		sendJSON(w, status, payload)
		return
	}
	touchPlayerLocked(room, player.ID, getString(body, "name"))
	if room.SelectedText == "" {
		roomsMu.Unlock()
		sendJSON(w, http.StatusConflict, map[string]any{"error": "race_text_required", "message": "Choose race text before starting."})
		return
	}
	startRaceLocked(room)
	serialized := serializeRoomLocked(room)
	roomsMu.Unlock()
	sendJSON(w, http.StatusOK, map[string]any{"ok": true, "room": serialized})
}

func handleRaceProgress(w http.ResponseWriter, r *http.Request) {
	body, err := readJSON(r)
	if err != nil {
		sendError(w, statusFromError(err), err)
		return
	}
	roomsMu.Lock()
	room := rooms[sanitizeRoom(getString(body, "room"))]
	if room == nil {
		roomsMu.Unlock()
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "room_not_found"})
		return
	}
	player := validatePlayerLocked(room, getString(body, "playerId"), getString(body, "playerToken"))
	if player == nil {
		roomsMu.Unlock()
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "player_not_found"})
		return
	}
	touchPlayerLocked(room, player.ID, getString(body, "name"))
	player.Progress = clampFloat(getFloat(body, "progress"), 0, 1)
	player.WPM = clampFloat(getFloat(body, "wpm"), 0, 500)
	player.Accuracy = clampFloat(getFloat(body, "accuracy"), 0, 100)
	player.Errors = clampFloat(getFloat(body, "errors"), 0, 9999)
	player.UpdatedAt = nowMs()
	if getBool(body, "finished") || player.Progress >= 1 {
		player.Progress = 1
		player.Finished = true
		if player.FinishedAt == 0 {
			player.FinishedAt = nowMs()
		}
	}
	if room.Status == "running" && len(room.Players) > 0 && allPlayersFinishedLocked(room) {
		room.Status = "finished"
		room.FinishedAt = nowMs()
	}
	broadcastRoomLocked(room)
	roomsMu.Unlock()
	sendJSON(w, http.StatusOK, map[string]any{"ok": true})
}

func handleRaceReset(w http.ResponseWriter, r *http.Request) {
	body, err := readJSON(r)
	if err != nil {
		sendError(w, statusFromError(err), err)
		return
	}
	roomsMu.Lock()
	room, player, status, payload, ok := requireRoomOwnerLocked(body, "Only the room creator can reset the room.")
	if !ok {
		roomsMu.Unlock()
		sendJSON(w, status, payload)
		return
	}
	_ = player
	resetRoomLocked(room)
	broadcastRoomLocked(room)
	serialized := serializeRoomLocked(room)
	roomsMu.Unlock()
	sendJSON(w, http.StatusOK, map[string]any{"ok": true, "room": serialized})
}

func handleRaceDisband(w http.ResponseWriter, r *http.Request) {
	body, err := readJSON(r)
	if err != nil {
		sendError(w, statusFromError(err), err)
		return
	}
	roomsMu.Lock()
	room, player, status, payload, ok := requireRoomOwnerLocked(body, "Only the room creator can disband the room.")
	if !ok {
		roomsMu.Unlock()
		sendJSON(w, status, payload)
		return
	}
	_ = player
	closed := disbandRoomLocked(room)
	roomsMu.Unlock()
	sendJSON(w, http.StatusOK, map[string]any{"ok": true, "room": closed})
}

func handleRaceLeave(w http.ResponseWriter, r *http.Request) {
	body, err := readJSON(r)
	if err != nil {
		sendError(w, statusFromError(err), err)
		return
	}
	roomsMu.Lock()
	room := rooms[sanitizeRoom(getString(body, "room"))]
	if room == nil {
		roomsMu.Unlock()
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "room_not_found"})
		return
	}
	player := validatePlayerLocked(room, getString(body, "playerId"), getString(body, "playerToken"))
	if player == nil {
		roomsMu.Unlock()
		sendJSON(w, http.StatusNotFound, map[string]any{"error": "player_not_found"})
		return
	}
	if isRoomOwnerLocked(room, player) {
		roomsMu.Unlock()
		sendJSON(w, http.StatusForbidden, map[string]any{"error": "owner_must_disband", "message": "The room creator must disband the room."})
		return
	}
	removePlayerLocked(room, player.ID)
	broadcastRoomLocked(room)
	serialized := serializeRoomLocked(room)
	roomsMu.Unlock()
	sendJSON(w, http.StatusOK, map[string]any{"ok": true, "room": serialized})
}

func serveStatic(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	requestPath := r.URL.Path
	if requestPath == "/" {
		requestPath = "/index.html"
	}
	clean := path.Clean(strings.TrimPrefix(requestPath, "/"))
	if clean == "." {
		clean = "index.html"
	}
	if clean == ".." || strings.HasPrefix(clean, "../") || strings.HasPrefix(clean, "/") {
		w.WriteHeader(http.StatusForbidden)
		_, _ = w.Write([]byte("Forbidden"))
		return
	}
	candidate := filepath.Join(rootDir, filepath.FromSlash(clean))
	rel, err := filepath.Rel(rootDir, candidate)
	if err != nil || strings.HasPrefix(rel, "..") || filepath.IsAbs(rel) {
		w.WriteHeader(http.StatusForbidden)
		_, _ = w.Write([]byte("Forbidden"))
		return
	}
	info, err := os.Stat(candidate)
	if err == nil && info.IsDir() {
		candidate = filepath.Join(candidate, "index.html")
		clean = path.Join(clean, "index.html")
	}
	data, err := os.ReadFile(candidate)
	if err != nil {
		data, err = embeddedFiles.ReadFile(clean)
	}
	if err != nil && clean != "index.html" {
		candidate = filepath.Join(rootDir, "index.html")
		data, err = os.ReadFile(candidate)
		if err != nil {
			clean = "index.html"
			data, err = embeddedFiles.ReadFile(clean)
		}
		if err != nil {
			sendError(w, http.StatusInternalServerError, err)
			return
		}
	}
	contentType := mime.TypeByExtension(filepath.Ext(candidate))
	if contentType == "" {
		contentType = contentTypeFallback(filepath.Ext(candidate))
	}
	w.Header().Set("Content-Type", contentType)
	w.Header().Set("Cache-Control", "no-cache, must-revalidate")
	w.WriteHeader(http.StatusOK)
	if r.Method != http.MethodHead {
		_, _ = w.Write(data)
	}
}

func readJSON(r *http.Request) (map[string]any, error) {
	defer r.Body.Close()
	data, err := io.ReadAll(io.LimitReader(r.Body, maxBodyBytes+1))
	if err != nil {
		return nil, err
	}
	if len(data) > maxBodyBytes {
		return nil, errBodyTooLarge
	}
	if len(data) == 0 {
		return map[string]any{}, nil
	}
	var body map[string]any
	if err := json.Unmarshal(data, &body); err != nil {
		return map[string]any{}, nil
	}
	return body, nil
}

var errBodyTooLarge = errors.New("Request body too large.")

func statusFromError(err error) int {
	if errors.Is(err, errBodyTooLarge) {
		return http.StatusRequestEntityTooLarge
	}
	return http.StatusBadRequest
}

func loadLessons() (*LessonStore, error) {
	lessonsMu.Lock()
	defer lessonsMu.Unlock()
	if lessonsCache != nil {
		return lessonsCache, nil
	}
	if err := os.MkdirAll(dataDir, 0o755); err != nil {
		return nil, err
	}
	data, err := os.ReadFile(lessonFile)
	shouldSave := false
	if err != nil {
		if embeddedData, embeddedErr := embeddedFiles.ReadFile("data/lessons.json"); embeddedErr == nil {
			data = embeddedData
			shouldSave = true
		} else {
			lessonsCache = createFallbackLessonStore()
			shouldSave = true
		}
	}
	if lessonsCache == nil {
		var parsed map[string]any
		if json.Unmarshal(data, &parsed) != nil {
			lessonsCache = createFallbackLessonStore()
			shouldSave = true
		} else {
			lessonsCache = normalizeLessonStore(parsed)
			_, hasLessons := parsed["lessons"].([]any)
			shouldSave = shouldSave || !hasLessons
		}
	}
	if shouldSave {
		if err := writeLessonStore(lessonsCache); err != nil {
			return nil, err
		}
	}
	return lessonsCache, nil
}

func saveLessonStore(store *LessonStore) error {
	lessonsMu.Lock()
	defer lessonsMu.Unlock()
	lessonsCache = store
	return writeLessonStore(store)
}

func writeLessonStore(store *LessonStore) error {
	if err := os.MkdirAll(dataDir, 0o755); err != nil {
		return err
	}
	data, err := json.MarshalIndent(store, "", "  ")
	if err != nil {
		return err
	}
	data = append(data, '\n')
	return os.WriteFile(lessonFile, data, 0o644)
}

func createFallbackLessonStore() *LessonStore {
	now := isoNow()
	texts := []string{}
	for _, item := range fallbackTexts {
		if text := sanitizeTypingText(item); text != "" {
			texts = append(texts, text)
		}
	}
	return &LessonStore{UpdatedAt: now, Lessons: []Lesson{{ID: randomUUID(), Title: "Starter lesson", Texts: texts, Source: "fallback", CreatedAt: now}}}
}

func normalizeLessonStore(parsed map[string]any) *LessonStore {
	updatedAt := getString(parsed, "updatedAt")
	if updatedAt == "" {
		updatedAt = isoNow()
	}
	lessons := []Lesson{}
	if rawLessons, ok := parsed["lessons"].([]any); ok {
		for _, raw := range rawLessons {
			if lesson := normalizeLessonItem(raw); lesson != nil {
				lessons = append(lessons, *lesson)
			}
		}
		if len(lessons) > maxLessons {
			lessons = lessons[len(lessons)-maxLessons:]
		}
	}
	if len(lessons) > 0 {
		return &LessonStore{UpdatedAt: updatedAt, Lessons: lessons}
	}
	legacyTexts := []string{}
	if rawTexts, ok := parsed["texts"].([]any); ok {
		for _, item := range rawTexts {
			text := ""
			switch value := item.(type) {
			case string:
				text = sanitizeTypingText(value)
			case map[string]any:
				text = sanitizeTypingText(getString(value, "text"))
			}
			if text != "" {
				legacyTexts = append(legacyTexts, text)
			}
			if len(legacyTexts) >= maxTexts {
				break
			}
		}
	}
	if len(legacyTexts) > 0 {
		texts := uniqueTextsInOrder(legacyTexts)
		return &LessonStore{UpdatedAt: updatedAt, Lessons: []Lesson{{ID: randomUUID(), Title: "Migrated typing data", Texts: texts, Source: "legacy", CreatedAt: updatedAt}}}
	}
	return createFallbackLessonStore()
}

func normalizeLessonItem(raw any) *Lesson {
	item, ok := raw.(map[string]any)
	if !ok {
		return nil
	}
	rawTexts := []any{}
	if values, ok := item["texts"].([]any); ok {
		rawTexts = values
	} else {
		rawTexts = []any{item["text"]}
	}
	rawTranslates, _ := item["translates"].([]any)
	texts := []string{}
	translates := []string{}
	seen := map[string]bool{}
	for index, entry := range rawTexts {
		if len(texts) >= maxTexts {
			break
		}
		text := ""
		translate := ""
		switch value := entry.(type) {
		case string:
			text = sanitizeTypingText(value)
		case map[string]any:
			text = sanitizeTypingText(getString(value, "text"))
			translate = firstNonEmpty(sanitizeTranslateText(getString(value, "translate")), sanitizeTranslateText(getString(value, "translation")))
		}
		if text == "" || seen[text] {
			continue
		}
		seen[text] = true
		texts = append(texts, text)
		if index < len(rawTranslates) {
			translate = firstNonEmpty(sanitizeTranslateText(fmt.Sprint(rawTranslates[index])), translate)
		}
		translates = append(translates, translate)
	}
	if len(texts) == 0 {
		return nil
	}
	id := getString(item, "id")
	if id == "" {
		id = randomUUID()
	}
	source := getString(item, "source")
	if source == "" {
		source = "import"
	}
	createdAt := getString(item, "createdAt")
	if createdAt == "" {
		createdAt = isoNow()
	}
	return &Lesson{ID: id, Title: firstNonEmpty(sanitizeLessonTitle(getString(item, "title")), lessonTitleFromTexts(texts)), Texts: texts, Translates: translates, Source: source, CreatedAt: createdAt}
}

func serializeLessons(lessons []Lesson) []SerializedLesson {
	result := make([]SerializedLesson, 0, len(lessons))
	for _, lesson := range lessons {
		result = append(result, serializeLesson(lesson))
	}
	return result
}

func serializeLesson(lesson Lesson) SerializedLesson {
	translates := append([]string{}, lesson.Translates...)
	if len(translates) > len(lesson.Texts) {
		translates = translates[:len(lesson.Texts)]
	}
	return SerializedLesson{ID: lesson.ID, Title: lesson.Title, Texts: append([]string{}, lesson.Texts...), Translates: translates, TextCount: len(lesson.Texts), Source: lesson.Source, CreatedAt: lesson.CreatedAt}
}

func flattenLessonTexts(lessons []Lesson) []FlatLessonText {
	result := []FlatLessonText{}
	for _, lesson := range lessons {
		for index, text := range lesson.Texts {
			translate := ""
			if index < len(lesson.Translates) {
				translate = lesson.Translates[index]
			}
			result = append(result, FlatLessonText{ID: fmt.Sprintf("%s:%d", lesson.ID, index), LessonID: lesson.ID, LessonTitle: lesson.Title, TextIndex: index, Title: titleFromText(text), Text: text, Translate: translate})
		}
	}
	return result
}

func countLessonTexts(lessons []Lesson) int {
	total := 0
	for _, lesson := range lessons {
		total += len(lesson.Texts)
	}
	return total
}

func uniqueTextsInOrder(texts []string) []string {
	seen := map[string]bool{}
	unique := []string{}
	for _, text := range texts {
		key := strings.ToLower(text)
		if seen[key] {
			continue
		}
		seen[key] = true
		unique = append(unique, text)
		if len(unique) >= maxTexts {
			break
		}
	}
	return unique
}

func normalizeImportedTexts(body map[string]any) []string {
	raw := []string{}
	if values, ok := body["texts"].([]any); ok {
		for _, item := range values {
			raw = append(raw, fmt.Sprint(item))
		}
	}
	if text := getString(body, "text"); text != "" {
		raw = append(raw, splitTypingText(text)...)
	}
	result := []string{}
	for _, item := range raw {
		if text := sanitizeTypingText(item); text != "" {
			result = append(result, text)
		}
		if len(result) >= maxTexts {
			break
		}
	}
	return result
}

func splitTypingText(text string) []string {
	fields := strings.FieldsFunc(text, func(r rune) bool { return r == '\n' || r == '\r' || r == ',' })
	for index, field := range fields {
		fields[index] = strings.Trim(strings.TrimSpace(field), `"`)
	}
	return fields
}

func sanitizeTypingText(value string) string {
	text := strings.ReplaceAll(value, "\t", " ")
	text = strings.ReplaceAll(text, "\r", " ")
	text = strings.ReplaceAll(text, "\n", " ")
	text = nonLetterSpace.ReplaceAllString(text, " ")
	text = strings.ToLower(multiSpace.ReplaceAllString(text, " "))
	text = strings.TrimSpace(text)
	if len(text) > maxTextLength {
		text = text[:maxTextLength]
	}
	letters := 0
	for _, r := range text {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') {
			letters++
		}
	}
	if letters < 12 {
		return ""
	}
	return text
}

func sanitizeTranslateText(value string) string {
	text := strings.TrimSpace(multiSpace.ReplaceAllString(value, " "))
	if len(text) > maxTextLength {
		return text[:maxTextLength]
	}
	return text
}

func sanitizeLessonTitle(value string) string {
	value = strings.TrimSpace(value)
	if value == "" {
		return ""
	}
	if len(value) > 80 {
		return value[:80]
	}
	return value
}

func titleFromText(text string) string {
	if len(text) > 54 {
		return text[:54] + "..."
	}
	return text
}

func lessonTitleFromTexts(texts []string) string {
	title := "Imported lesson"
	if len(texts) > 0 {
		title = titleFromText(texts[0])
	}
	if len(texts) > 1 {
		return fmt.Sprintf("%s (%d texts)", title, len(texts))
	}
	return title
}

func sanitizeTextIndexes(raw any) []int {
	values, ok := raw.([]any)
	if !ok {
		return []int{}
	}
	seen := map[int]bool{}
	indexes := []int{}
	for _, item := range values {
		index := int(math.Trunc(getAnyFloat(item)))
		if index >= 0 && !seen[index] {
			seen[index] = true
			indexes = append(indexes, index)
		}
		if len(indexes) >= maxTexts {
			break
		}
	}
	sort.Ints(indexes)
	return indexes
}

func resolveRaceText(body map[string]any) (*RaceTextSelection, error) {
	if custom := sanitizeTypingText(getString(body, "text")); custom != "" {
		title := titleFromText(custom)
		id := "room-custom-" + randomUUID()
		return &RaceTextSelection{ID: id, IDs: []string{id}, Title: title, Titles: []string{title}, Text: custom, Texts: []string{custom}, TextIndex: -1}, nil
	}
	textID := getString(body, "textId")
	lessonID := getString(body, "lessonId")
	textIndex := int(math.Trunc(getFloat(body, "textIndex")))
	textIndexes := sanitizeTextIndexes(body["textIndexes"])
	if textID == "" && lessonID == "" {
		return nil, nil
	}
	lessons, err := loadLessons()
	if err != nil {
		return nil, err
	}
	if lessonID != "" {
		lesson := findLesson(lessons.Lessons, lessonID)
		if lesson == nil {
			return nil, nil
		}
		if _, ok := body["textIndexes"].([]any); ok {
			texts := []string{}
			indexes := []int{}
			for _, index := range textIndexes {
				if index >= 0 && index < len(lesson.Texts) {
					texts = append(texts, lesson.Texts[index])
					indexes = append(indexes, index)
				}
			}
			if len(texts) == 0 {
				return nil, nil
			}
			ids := make([]string, len(indexes))
			titles := make([]string, len(texts))
			for i, index := range indexes {
				ids[i] = fmt.Sprintf("%s:%d", lesson.ID, index)
				titles[i] = titleFromText(texts[i])
			}
			title := titleFromText(texts[0])
			if len(texts) > 1 {
				title = fmt.Sprintf("%s (%d texts)", lesson.Title, len(texts))
			}
			return &RaceTextSelection{ID: strings.Join(ids, ","), IDs: ids, LessonID: lesson.ID, LessonTitle: lesson.Title, TextIndex: indexes[0], TextIndexes: indexes, Title: title, Titles: titles, Text: strings.Join(texts, " "), Texts: texts}, nil
		}
		if textIndex >= 0 && textIndex < len(lesson.Texts) {
			text := lesson.Texts[textIndex]
			id := fmt.Sprintf("%s:%d", lesson.ID, textIndex)
			title := titleFromText(text)
			return &RaceTextSelection{ID: id, IDs: []string{id}, LessonID: lesson.ID, LessonTitle: lesson.Title, TextIndex: textIndex, TextIndexes: []int{textIndex}, Title: title, Titles: []string{title}, Text: text, Texts: []string{text}}, nil
		}
	}
	if textID != "" {
		parts := strings.Split(textID, ":")
		if len(parts) == 2 {
			index, err := strconv.Atoi(parts[1])
			if err == nil {
				lesson := findLesson(lessons.Lessons, parts[0])
				if lesson != nil && index >= 0 && index < len(lesson.Texts) {
					text := lesson.Texts[index]
					title := titleFromText(text)
					id := fmt.Sprintf("%s:%d", lesson.ID, index)
					return &RaceTextSelection{ID: id, IDs: []string{id}, LessonID: lesson.ID, LessonTitle: lesson.Title, TextIndex: index, TextIndexes: []int{index}, Title: title, Titles: []string{title}, Text: text, Texts: []string{text}}, nil
				}
			}
		}
	}
	return nil, nil
}

func findLesson(lessons []Lesson, id string) *Lesson {
	for index := range lessons {
		if lessons[index].ID == id {
			return &lessons[index]
		}
	}
	return nil
}

func getRoomLocked(rawCode string) *Room {
	code := sanitizeRoom(rawCode)
	if code == "" {
		code = randomRoomCode()
	}
	room := rooms[code]
	if room == nil {
		now := nowMs()
		room = &Room{Code: code, Status: "waiting", CreatedAt: now, UpdatedAt: now, SelectedTextIndex: -1, NextRacerNumber: 1, Players: map[string]*Player{}, Subscribers: map[*Subscriber]struct{}{}}
		rooms[code] = room
	}
	return room
}

func ensureRacerCounterLocked(room *Room) {
	if room.NextRacerNumber > 0 {
		return
	}
	highest := 0
	for _, player := range room.Players {
		name := strings.ToLower(player.Name)
		if strings.HasPrefix(name, "racer ") {
			if n, err := strconv.Atoi(strings.TrimSpace(name[6:])); err == nil && n > highest {
				highest = n
			}
		}
	}
	room.NextRacerNumber = highest + 1
	if room.NextRacerNumber < 1 {
		room.NextRacerNumber = 1
	}
}

func allocateDefaultRacerNameLocked(room *Room) string {
	ensureRacerCounterLocked(room)
	existing := map[string]bool{}
	for _, player := range room.Players {
		existing[strings.ToLower(player.Name)] = true
	}
	for {
		name := fmt.Sprintf("Racer %02d", room.NextRacerNumber)
		room.NextRacerNumber++
		if !existing[strings.ToLower(name)] {
			return name
		}
	}
}

func isDefaultRaceName(value string) bool {
	normalized := strings.Join(strings.Fields(strings.ToLower(sanitizeName(value))), " ")
	return normalized == "" || normalized == "guest racer" || normalized == "racer"
}

func upsertPlayerLocked(room *Room, rawPlayerID, rawName, rawToken string) *Player {
	requestedID := sanitizeID(rawPlayerID)
	token := sanitizeToken(rawToken)
	existing := (*Player)(nil)
	if requestedID != "" {
		existing = room.Players[requestedID]
	}
	id := requestedID
	if existing != nil && existing.Token != token {
		id = randomUUID()
	}
	if id == "" {
		id = randomUUID()
	}
	requestedName := sanitizeName(rawName)
	explicitName := ""
	if !isDefaultRaceName(requestedName) {
		explicitName = requestedName
	}
	player := room.Players[id]
	now := nowMs()
	if player == nil {
		name := explicitName
		if name == "" {
			name = allocateDefaultRacerNameLocked(room)
		}
		player = &Player{ID: id, Token: randomUUID(), Name: name, Accuracy: 100, JoinedAt: now, UpdatedAt: now}
		room.Players[id] = player
		if room.OwnerID == "" {
			room.OwnerID = id
		}
	} else {
		if explicitName != "" {
			player.Name = explicitName
		}
		player.UpdatedAt = now
	}
	room.UpdatedAt = now
	return player
}

func validatePlayerLocked(room *Room, rawPlayerID, rawToken string) *Player {
	playerID := sanitizeID(rawPlayerID)
	token := sanitizeToken(rawToken)
	if playerID == "" || token == "" {
		return nil
	}
	player := room.Players[playerID]
	if player != nil && player.Token != "" && player.Token == token {
		return player
	}
	return nil
}

func isRoomOwnerLocked(room *Room, player *Player) bool {
	return player != nil && room.OwnerID != "" && player.ID == room.OwnerID
}

func touchPlayerLocked(room *Room, rawPlayerID, rawName string) *Player {
	playerID := sanitizeID(rawPlayerID)
	player := room.Players[playerID]
	if player == nil {
		return nil
	}
	name := sanitizeName(rawName)
	if name != "" && !isDefaultRaceName(name) {
		player.Name = name
	}
	player.UpdatedAt = nowMs()
	room.UpdatedAt = nowMs()
	return player
}

func removePlayerLocked(room *Room, rawPlayerID string) {
	playerID := sanitizeID(rawPlayerID)
	if playerID == "" {
		return
	}
	delete(room.Players, playerID)
	if len(room.Players) == 0 {
		resetRoomLocked(room)
		room.OwnerID = ""
	}
	room.UpdatedAt = nowMs()
}

func requireRoomOwnerLocked(body map[string]any, message string) (*Room, *Player, int, map[string]any, bool) {
	room := rooms[sanitizeRoom(getString(body, "room"))]
	if room == nil {
		return nil, nil, http.StatusNotFound, map[string]any{"error": "room_not_found"}, false
	}
	player := validatePlayerLocked(room, getString(body, "playerId"), getString(body, "playerToken"))
	if player == nil || !isRoomOwnerLocked(room, player) {
		return room, player, http.StatusForbidden, map[string]any{"error": "not_room_owner", "message": message}, false
	}
	return room, player, 0, nil, true
}

func setRoomRaceTextLocked(room *Room, item *RaceTextSelection) {
	texts := []string{}
	for _, text := range item.Texts {
		if clean := sanitizeTypingText(text); clean != "" {
			texts = append(texts, clean)
		}
	}
	if len(texts) == 0 && item.Text != "" {
		if clean := sanitizeTypingText(item.Text); clean != "" {
			texts = append(texts, clean)
		}
	}
	titles := item.Titles
	if len(titles) == 0 {
		for _, text := range texts {
			titles = append(titles, titleFromText(text))
		}
	}
	indexes := append([]int{}, item.TextIndexes...)
	if len(indexes) == 0 && item.TextIndex >= 0 {
		indexes = []int{item.TextIndex}
	}
	ids := append([]string{}, item.IDs...)
	if len(ids) == 0 && item.ID != "" {
		ids = []string{item.ID}
	}
	combined := strings.Join(texts, " ")
	room.SelectedText = combined
	room.SelectedLessonID = item.LessonID
	room.SelectedLessonTitle = item.LessonTitle
	room.SelectedTextID = firstString(ids)
	room.SelectedTextIndex = -1
	if len(indexes) > 0 {
		room.SelectedTextIndex = indexes[0]
	}
	room.SelectedTextTitle = item.Title
	if room.SelectedTextTitle == "" {
		if len(texts) == 1 {
			room.SelectedTextTitle = titleFromText(texts[0])
		} else {
			room.SelectedTextTitle = fmt.Sprintf("%d selected texts", len(texts))
		}
	}
	room.SelectedTextLength = len(combined)
	room.SelectedTexts = texts
	room.SelectedTextIDs = ids
	room.SelectedTextIndexes = indexes
	room.SelectedTextTitles = copyStrings(titles, len(texts))
	room.SelectedTextCount = len(texts)
	room.UpdatedAt = nowMs()
}

func clearRoomRaceTextLocked(room *Room) {
	room.SelectedText = ""
	room.SelectedLessonID = ""
	room.SelectedLessonTitle = ""
	room.SelectedTextID = ""
	room.SelectedTextIndex = -1
	room.SelectedTextTitle = ""
	room.SelectedTextLength = 0
	room.SelectedTexts = nil
	room.SelectedTextIDs = nil
	room.SelectedTextIndexes = nil
	room.SelectedTextTitles = nil
	room.SelectedTextCount = 0
	room.UpdatedAt = nowMs()
}

func startRaceLocked(room *Room) {
	now := nowMs()
	room.Status = "countdown"
	room.Text = room.SelectedText
	room.UpdatedAt = now
	room.StartsAt = now + 3000
	room.StartedAt = 0
	room.FinishedAt = 0
	for _, player := range room.Players {
		player.Progress = 0
		player.WPM = 0
		player.Accuracy = 100
		player.Errors = 0
		player.Finished = false
		player.FinishedAt = 0
		player.UpdatedAt = now
	}
	broadcastRoomLocked(room)
	code := room.Code
	startsAt := room.StartsAt
	time.AfterFunc(3005*time.Millisecond, func() {
		roomsMu.Lock()
		defer roomsMu.Unlock()
		room := rooms[code]
		if room != nil && room.Status == "countdown" && nowMs() >= startsAt {
			room.Status = "running"
			room.StartedAt = nowMs()
			room.UpdatedAt = nowMs()
			broadcastRoomLocked(room)
		}
	})
}

func resetRoomLocked(room *Room) {
	room.Status = "waiting"
	room.Text = ""
	room.StartsAt = 0
	room.StartedAt = 0
	room.FinishedAt = 0
	room.UpdatedAt = nowMs()
	for _, player := range room.Players {
		player.Progress = 0
		player.WPM = 0
		player.Accuracy = 100
		player.Errors = 0
		player.Finished = false
		player.FinishedAt = 0
	}
}

func disbandRoomLocked(room *Room) SerializedRoom {
	room.Status = "disbanded"
	room.Text = ""
	room.StartsAt = 0
	room.StartedAt = 0
	room.FinishedAt = nowMs()
	room.UpdatedAt = nowMs()
	payload := serializeRoomLocked(room)
	message := formatSSE("room", payload)
	for sub := range room.Subscribers {
		safeSend(sub, message)
		close(sub.ch)
	}
	room.Subscribers = map[*Subscriber]struct{}{}
	delete(rooms, room.Code)
	return payload
}

func allPlayersFinishedLocked(room *Room) bool {
	for _, player := range room.Players {
		if !player.Finished {
			return false
		}
	}
	return true
}

func subscribeRace(w http.ResponseWriter, r *http.Request) {
	roomCode := sanitizeRoom(r.URL.Query().Get("room"))
	playerID := r.URL.Query().Get("playerId")
	playerToken := r.URL.Query().Get("playerToken")
	name := r.URL.Query().Get("name")

	roomsMu.Lock()
	room := rooms[roomCode]
	if room == nil {
		roomsMu.Unlock()
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.WriteHeader(http.StatusNotFound)
		_, _ = w.Write([]byte("Room not found"))
		return
	}
	player := validatePlayerLocked(room, playerID, playerToken)
	if player == nil {
		roomsMu.Unlock()
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.WriteHeader(http.StatusNotFound)
		_, _ = w.Write([]byte("Player not found"))
		return
	}
	touchPlayerLocked(room, player.ID, name)
	sub := &Subscriber{ch: make(chan string, 16)}
	room.Subscribers[sub] = struct{}{}
	initial := formatSSE("room", serializeRoomLocked(room))
	roomsMu.Unlock()

	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)
	flusher, _ := w.(http.Flusher)
	_, _ = io.WriteString(w, initial)
	if flusher != nil {
		flusher.Flush()
	}

	ctx := r.Context()
	ticker := time.NewTicker(15 * time.Second)
	defer ticker.Stop()
	defer func() {
		roomsMu.Lock()
		if room := rooms[roomCode]; room != nil {
			delete(room.Subscribers, sub)
		}
		roomsMu.Unlock()
	}()

	for {
		select {
		case <-ctx.Done():
			return
		case message, ok := <-sub.ch:
			if !ok {
				return
			}
			if _, err := io.WriteString(w, message); err != nil {
				return
			}
			if flusher != nil {
				flusher.Flush()
			}
		case <-ticker.C:
			if _, err := io.WriteString(w, formatSSE("ping", map[string]any{"time": nowMs()})); err != nil {
				return
			}
			if flusher != nil {
				flusher.Flush()
			}
		}
	}
}

func broadcastRoomLocked(room *Room) {
	message := formatSSE("room", serializeRoomLocked(room))
	for sub := range room.Subscribers {
		safeSend(sub, message)
	}
}

func safeSend(sub *Subscriber, message string) {
	select {
	case sub.ch <- message:
	default:
	}
}

func formatSSE(event string, data any) string {
	payload, _ := json.Marshal(data)
	return fmt.Sprintf("event: %s\ndata: %s\n\n", event, payload)
}

func serializeRoomLocked(room *Room) SerializedRoom {
	players := make([]SerializedPlayer, 0, len(room.Players))
	for _, player := range room.Players {
		players = append(players, SerializedPlayer{ID: player.ID, Name: player.Name, Progress: player.Progress, WPM: player.WPM, Accuracy: player.Accuracy, Errors: player.Errors, Finished: player.Finished, FinishedAt: player.FinishedAt, UpdatedAt: player.UpdatedAt, IsOwner: player.ID == room.OwnerID})
	}
	sort.Slice(players, func(i, j int) bool {
		left, right := players[i], players[j]
		if left.Finished && right.Finished {
			return left.FinishedAt < right.FinishedAt
		}
		if left.Finished != right.Finished {
			return left.Finished
		}
		if left.Progress != right.Progress {
			return left.Progress > right.Progress
		}
		return left.WPM > right.WPM
	})
	selectedTexts := append([]string{}, room.SelectedTexts...)
	if len(selectedTexts) == 0 && room.SelectedText != "" {
		selectedTexts = []string{room.SelectedText}
	}
	selectedIDs := append([]string{}, room.SelectedTextIDs...)
	if len(selectedIDs) == 0 && room.SelectedTextID != "" {
		selectedIDs = []string{room.SelectedTextID}
	}
	selectedIndexes := append([]int{}, room.SelectedTextIndexes...)
	if len(selectedIndexes) == 0 && room.SelectedTextIndex >= 0 {
		selectedIndexes = []int{room.SelectedTextIndex}
	}
	selectedTitles := append([]string{}, room.SelectedTextTitles...)
	if len(selectedTitles) == 0 && room.SelectedTextTitle != "" {
		selectedTitles = []string{room.SelectedTextTitle}
	}
	selectedCount := room.SelectedTextCount
	if selectedCount == 0 && room.SelectedText != "" {
		selectedCount = 1
	}
	return SerializedRoom{
		Code: room.Code, Status: room.Status, Text: room.Text, HasSelectedText: room.SelectedText != "" && len(selectedTexts) > 0,
		SelectedLessonID: room.SelectedLessonID, SelectedLessonTitle: room.SelectedLessonTitle, SelectedTextID: room.SelectedTextID,
		SelectedTextIndex: room.SelectedTextIndex, SelectedTextTitle: room.SelectedTextTitle, SelectedTextLength: room.SelectedTextLength,
		SelectedTexts: selectedTexts, SelectedTextIDs: selectedIDs, SelectedTextIndexes: selectedIndexes, SelectedTextTitles: selectedTitles,
		SelectedTextCount: selectedCount, StartsAt: room.StartsAt, StartedAt: room.StartedAt, FinishedAt: room.FinishedAt, Players: players,
	}
}

func cleanupRoomsLoop() {
	ticker := time.NewTicker(20 * time.Minute)
	defer ticker.Stop()
	for range ticker.C {
		roomsMu.Lock()
		now := nowMs()
		for code, room := range rooms {
			if len(room.Subscribers) == 0 && time.Duration(now-room.UpdatedAt)*time.Millisecond > roomIdle {
				delete(rooms, code)
			}
		}
		roomsMu.Unlock()
	}
}

func roomCount() int {
	roomsMu.Lock()
	defer roomsMu.Unlock()
	return len(rooms)
}

func sanitizeRoom(value string) string {
	value = strings.ToUpper(value)
	var builder strings.Builder
	for _, r := range value {
		if (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') {
			builder.WriteRune(r)
		}
		if builder.Len() >= 12 {
			break
		}
	}
	return builder.String()
}

func sanitizeID(value string) string {
	return sanitizeByAllowed(value, 80, func(r rune) bool {
		return (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9') || r == '-'
	})
}

func sanitizeToken(value string) string {
	return sanitizeID(value)
}

func sanitizeName(value string) string {
	var builder strings.Builder
	for _, r := range value {
		if r >= 0x20 && r <= 0x7e {
			builder.WriteRune(r)
		}
		if builder.Len() >= 28 {
			break
		}
	}
	return strings.TrimSpace(builder.String())
}

func sanitizeByAllowed(value string, limit int, allowed func(rune) bool) string {
	var builder strings.Builder
	for _, r := range value {
		if allowed(r) {
			builder.WriteRune(r)
		}
		if builder.Len() >= limit {
			break
		}
	}
	return builder.String()
}

func randomRoomCode() string {
	alphabet := "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	var builder strings.Builder
	for i := 0; i < 5; i++ {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(alphabet))))
		if err != nil {
			builder.WriteByte(alphabet[time.Now().UnixNano()%int64(len(alphabet))])
		} else {
			builder.WriteByte(alphabet[n.Int64()])
		}
	}
	return builder.String()
}

func randomUUID() string {
	bytes := make([]byte, 16)
	if _, err := rand.Read(bytes); err != nil {
		return fmt.Sprintf("client-%d", time.Now().UnixNano())
	}
	bytes[6] = (bytes[6] & 0x0f) | 0x40
	bytes[8] = (bytes[8] & 0x3f) | 0x80
	hexed := hex.EncodeToString(bytes)
	return fmt.Sprintf("%s-%s-%s-%s-%s", hexed[0:8], hexed[8:12], hexed[12:16], hexed[16:20], hexed[20:32])
}

func sendJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	data, _ := json.Marshal(payload)
	_, _ = w.Write(append(data, '\n'))
}

func sendError(w http.ResponseWriter, status int, err error) {
	message := "The server could not handle the request."
	if err != nil && err.Error() != "" {
		message = err.Error()
	}
	code := "bad_request"
	if status >= 500 {
		code = "internal_error"
		log.Printf("server error: %v", err)
	}
	sendJSON(w, status, map[string]any{"error": code, "message": message})
}

func getString(body map[string]any, key string) string {
	value, ok := body[key]
	if !ok || value == nil {
		return ""
	}
	switch typed := value.(type) {
	case string:
		return typed
	case fmt.Stringer:
		return typed.String()
	default:
		return fmt.Sprint(typed)
	}
}

func getFloat(body map[string]any, key string) float64 {
	return getAnyFloat(body[key])
}

func getAnyFloat(value any) float64 {
	switch typed := value.(type) {
	case float64:
		return typed
	case float32:
		return float64(typed)
	case int:
		return float64(typed)
	case int64:
		return float64(typed)
	case json.Number:
		value, _ := typed.Float64()
		return value
	case string:
		value, _ := strconv.ParseFloat(typed, 64)
		return value
	default:
		return 0
	}
}

func getBool(body map[string]any, key string) bool {
	switch value := body[key].(type) {
	case bool:
		return value
	case string:
		return value == "true"
	default:
		return false
	}
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}
	return ""
}

func firstString(values []string) string {
	if len(values) == 0 {
		return ""
	}
	return values[0]
}

func copyStrings(values []string, limit int) []string {
	if limit < len(values) {
		values = values[:limit]
	}
	return append([]string{}, values...)
}

func clampFloat(value, minValue, maxValue float64) float64 {
	if value < minValue {
		return minValue
	}
	if value > maxValue {
		return maxValue
	}
	return value
}

func nowMs() int64 {
	return time.Now().UnixMilli()
}

func isoNow() string {
	return time.Now().UTC().Format(time.RFC3339Nano)
}

func getenv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func contentTypeFallback(ext string) string {
	switch ext {
	case ".html":
		return "text/html; charset=utf-8"
	case ".css":
		return "text/css; charset=utf-8"
	case ".js":
		return "text/javascript; charset=utf-8"
	case ".json":
		return "application/json; charset=utf-8"
	case ".webmanifest":
		return "application/manifest+json; charset=utf-8"
	case ".svg":
		return "image/svg+xml"
	case ".png":
		return "image/png"
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".ico":
		return "image/x-icon"
	default:
		return "application/octet-stream"
	}
}

func getLanAddress() string {
	interfaces, err := net.Interfaces()
	if err != nil {
		return ""
	}
	for _, iface := range interfaces {
		if iface.Flags&net.FlagUp == 0 || iface.Flags&net.FlagLoopback != 0 {
			continue
		}
		addresses, err := iface.Addrs()
		if err != nil {
			continue
		}
		for _, address := range addresses {
			var ip net.IP
			switch value := address.(type) {
			case *net.IPNet:
				ip = value.IP
			case *net.IPAddr:
				ip = value.IP
			}
			if ip == nil || ip.IsLoopback() {
				continue
			}
			if ipv4 := ip.To4(); ipv4 != nil {
				return ipv4.String()
			}
		}
	}
	return ""
}
