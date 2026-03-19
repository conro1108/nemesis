package api

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"strconv"

	"github.com/conro1108/nemesis/backend/internal/models"
	"github.com/go-chi/chi/v5"
)

func (h *Handler) GetTrashTalk(w http.ResponseWriter, r *http.Request) {
	rivalryID := chi.URLParam(r, "id")

	limit := 50
	if l := r.URL.Query().Get("limit"); l != "" {
		if parsed, err := strconv.Atoi(l); err == nil && parsed > 0 && parsed <= 100 {
			limit = parsed
		}
	}

	offset := 0
	if o := r.URL.Query().Get("offset"); o != "" {
		if parsed, err := strconv.Atoi(o); err == nil && parsed >= 0 {
			offset = parsed
		}
	}

	rows, err := h.db.Query(r.Context(),
		`SELECT tt.id, tt.rivalry_id, tt.user_id, u.display_name, u.avatar_url,
		        tt.message, tt.giphy_url, tt.created_at
		 FROM trash_talk tt
		 JOIN users u ON u.id = tt.user_id
		 WHERE tt.rivalry_id = $1
		 ORDER BY tt.created_at DESC
		 LIMIT $2 OFFSET $3`, rivalryID, limit, offset,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get trash talk")
		return
	}
	defer rows.Close()

	messages := []models.TrashTalkMessage{}
	for rows.Next() {
		var m models.TrashTalkMessage
		if err := rows.Scan(&m.ID, &m.RivalryID, &m.UserID, &m.DisplayName, &m.AvatarURL,
			&m.Message, &m.GiphyURL, &m.CreatedAt); err != nil {
			continue
		}
		messages = append(messages, m)
	}

	writeJSON(w, http.StatusOK, messages)
}

func (h *Handler) PostTrashTalk(w http.ResponseWriter, r *http.Request) {
	userID, err := h.getUserID(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "user not found")
		return
	}

	rivalryID := chi.URLParam(r, "id")

	// Verify membership
	var isMember bool
	h.db.QueryRow(r.Context(),
		`SELECT EXISTS(SELECT 1 FROM rivalry_members WHERE rivalry_id = $1 AND user_id = $2)`,
		rivalryID, userID,
	).Scan(&isMember)
	if !isMember {
		writeError(w, http.StatusForbidden, "you must be a rivalry member")
		return
	}

	var req models.TrashTalkRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.Message == nil && req.GiphyURL == nil {
		writeError(w, http.StatusBadRequest, "message or giphy_url is required")
		return
	}

	var msg models.TrashTalkMessage
	err = h.db.QueryRow(r.Context(),
		`INSERT INTO trash_talk (rivalry_id, user_id, message, giphy_url)
		 VALUES ($1, $2, $3, $4)
		 RETURNING id, rivalry_id, user_id, message, giphy_url, created_at`,
		rivalryID, userID, req.Message, req.GiphyURL,
	).Scan(&msg.ID, &msg.RivalryID, &msg.UserID, &msg.Message, &msg.GiphyURL, &msg.CreatedAt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to post trash talk")
		return
	}

	// Fill in display info
	h.db.QueryRow(r.Context(),
		`SELECT display_name, avatar_url FROM users WHERE id = $1`, userID,
	).Scan(&msg.DisplayName, &msg.AvatarURL)

	writeJSON(w, http.StatusCreated, msg)
}

func (h *Handler) SearchGiphy(w http.ResponseWriter, r *http.Request) {
	apiKey := os.Getenv("GIPHY_API_KEY")
	if apiKey == "" {
		writeError(w, http.StatusServiceUnavailable, "GIPHY not configured")
		return
	}

	query := r.URL.Query().Get("q")
	if query == "" {
		writeError(w, http.StatusBadRequest, "q parameter is required")
		return
	}

	limit := "20"
	if l := r.URL.Query().Get("limit"); l != "" {
		limit = l
	}

	url := fmt.Sprintf("https://api.giphy.com/v1/gifs/search?api_key=%s&q=%s&limit=%s&rating=pg-13",
		apiKey, query, limit)

	resp, err := http.Get(url)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "GIPHY request failed")
		return
	}
	defer resp.Body.Close()

	var result json.RawMessage
	json.NewDecoder(resp.Body).Decode(&result)

	w.Header().Set("Content-Type", "application/json")
	w.Write(result)
}
