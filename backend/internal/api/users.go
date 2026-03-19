package api

import (
	"net/http"

	"github.com/conro1108/nemesis/backend/internal/middleware"
	"github.com/conro1108/nemesis/backend/internal/models"
	"github.com/go-chi/chi/v5"
)

func (h *Handler) SyncUser(w http.ResponseWriter, r *http.Request) {
	clerkID := middleware.GetClerkUserID(r.Context())

	var req models.SyncUserRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.Username == "" || req.DisplayName == "" {
		writeError(w, http.StatusBadRequest, "username and display_name are required")
		return
	}

	var user models.User
	err := h.db.QueryRow(r.Context(),
		`INSERT INTO users (clerk_id, username, display_name, avatar_url)
		 VALUES ($1, $2, $3, $4)
		 ON CONFLICT (clerk_id) DO UPDATE SET
		   display_name = EXCLUDED.display_name,
		   avatar_url = EXCLUDED.avatar_url
		 RETURNING id, clerk_id, username, display_name, avatar_url, created_at`,
		clerkID, req.Username, req.DisplayName, req.AvatarURL,
	).Scan(&user.ID, &user.ClerkID, &user.Username, &user.DisplayName, &user.AvatarURL, &user.CreatedAt)

	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to sync user")
		return
	}

	writeJSON(w, http.StatusOK, user)
}

func (h *Handler) GetCurrentUser(w http.ResponseWriter, r *http.Request) {
	clerkID := middleware.GetClerkUserID(r.Context())

	var user models.User
	err := h.db.QueryRow(r.Context(),
		`SELECT id, clerk_id, username, display_name, avatar_url, created_at
		 FROM users WHERE clerk_id = $1`, clerkID,
	).Scan(&user.ID, &user.ClerkID, &user.Username, &user.DisplayName, &user.AvatarURL, &user.CreatedAt)

	if err != nil {
		writeError(w, http.StatusNotFound, "user not found")
		return
	}

	writeJSON(w, http.StatusOK, user)
}

func (h *Handler) GetUserProfile(w http.ResponseWriter, r *http.Request) {
	userID := chi.URLParam(r, "id")

	var profile models.UserProfile
	err := h.db.QueryRow(r.Context(),
		`SELECT u.id, u.clerk_id, u.username, u.display_name, u.avatar_url, u.created_at,
		        (SELECT COUNT(*) FROM rivalry_members rm WHERE rm.user_id = u.id) as rivalry_count
		 FROM users u WHERE u.id = $1`, userID,
	).Scan(&profile.ID, &profile.ClerkID, &profile.Username, &profile.DisplayName,
		&profile.AvatarURL, &profile.CreatedAt, &profile.RivalryCount)

	if err != nil {
		writeError(w, http.StatusNotFound, "user not found")
		return
	}

	// TODO: Calculate wins/losses/nemesis score from competition data
	writeJSON(w, http.StatusOK, profile)
}

func (h *Handler) SearchUsers(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("q")
	if query == "" || len(query) < 2 {
		writeJSON(w, http.StatusOK, []models.User{})
		return
	}

	rows, err := h.db.Query(r.Context(),
		`SELECT id, clerk_id, username, display_name, avatar_url, created_at
		 FROM users WHERE username ILIKE $1 OR display_name ILIKE $1 LIMIT 10`,
		"%"+query+"%",
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "search failed")
		return
	}
	defer rows.Close()

	users := []models.User{}
	for rows.Next() {
		var u models.User
		if err := rows.Scan(&u.ID, &u.ClerkID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.CreatedAt); err != nil {
			continue
		}
		users = append(users, u)
	}

	writeJSON(w, http.StatusOK, users)
}
