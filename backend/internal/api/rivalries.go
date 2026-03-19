package api

import (
	"crypto/rand"
	"encoding/hex"
	"net/http"

	"github.com/conro1108/nemesis/backend/internal/middleware"
	"github.com/conro1108/nemesis/backend/internal/models"
	"github.com/go-chi/chi/v5"
)

func generateInviteCode() string {
	b := make([]byte, 6)
	rand.Read(b)
	return hex.EncodeToString(b)
}

func (h *Handler) getUserID(r *http.Request) (string, error) {
	clerkID := middleware.GetClerkUserID(r.Context())
	var userID string
	err := h.db.QueryRow(r.Context(),
		`SELECT id FROM users WHERE clerk_id = $1`, clerkID,
	).Scan(&userID)
	return userID, err
}

func (h *Handler) CreateRivalry(w http.ResponseWriter, r *http.Request) {
	userID, err := h.getUserID(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "user not found — sync first")
		return
	}

	var req models.CreateRivalryRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.Name == "" {
		writeError(w, http.StatusBadRequest, "name is required")
		return
	}

	inviteCode := generateInviteCode()

	tx, err := h.db.Begin(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create rivalry")
		return
	}
	defer tx.Rollback(r.Context())

	var rivalry models.Rivalry
	err = tx.QueryRow(r.Context(),
		`INSERT INTO rivalries (name, created_by, invite_code)
		 VALUES ($1, $2, $3)
		 RETURNING id, name, created_by, invite_code, created_at`,
		req.Name, userID, inviteCode,
	).Scan(&rivalry.ID, &rivalry.Name, &rivalry.CreatedBy, &rivalry.InviteCode, &rivalry.CreatedAt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create rivalry")
		return
	}

	// Auto-join the creator
	_, err = tx.Exec(r.Context(),
		`INSERT INTO rivalry_members (rivalry_id, user_id) VALUES ($1, $2)`,
		rivalry.ID, userID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to join rivalry")
		return
	}

	if err := tx.Commit(r.Context()); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create rivalry")
		return
	}

	writeJSON(w, http.StatusCreated, rivalry)
}

func (h *Handler) ListRivalries(w http.ResponseWriter, r *http.Request) {
	userID, err := h.getUserID(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "user not found")
		return
	}

	rows, err := h.db.Query(r.Context(),
		`SELECT r.id, r.name, r.created_by, r.invite_code, r.created_at,
		        (SELECT COUNT(*) FROM rivalry_members rm WHERE rm.rivalry_id = r.id) as member_count,
		        (SELECT COUNT(*) FROM competitions c WHERE c.rivalry_id = r.id AND (c.ongoing = true OR c.end_date > NOW())) as active_competitions
		 FROM rivalries r
		 JOIN rivalry_members rm ON rm.rivalry_id = r.id
		 WHERE rm.user_id = $1
		 ORDER BY r.created_at DESC`, userID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list rivalries")
		return
	}
	defer rows.Close()

	rivalries := []models.RivalrySummary{}
	for rows.Next() {
		var rs models.RivalrySummary
		if err := rows.Scan(&rs.ID, &rs.Name, &rs.CreatedBy, &rs.InviteCode, &rs.CreatedAt,
			&rs.MemberCount, &rs.ActiveCompetitions); err != nil {
			continue
		}
		rivalries = append(rivalries, rs)
	}

	writeJSON(w, http.StatusOK, rivalries)
}

func (h *Handler) GetRivalry(w http.ResponseWriter, r *http.Request) {
	rivalryID := chi.URLParam(r, "id")

	var rivalry models.Rivalry
	err := h.db.QueryRow(r.Context(),
		`SELECT id, name, created_by, invite_code, created_at
		 FROM rivalries WHERE id = $1`, rivalryID,
	).Scan(&rivalry.ID, &rivalry.Name, &rivalry.CreatedBy, &rivalry.InviteCode, &rivalry.CreatedAt)
	if err != nil {
		writeError(w, http.StatusNotFound, "rivalry not found")
		return
	}

	// Get members
	memberRows, err := h.db.Query(r.Context(),
		`SELECT u.id, u.clerk_id, u.username, u.display_name, u.avatar_url, u.created_at
		 FROM users u
		 JOIN rivalry_members rm ON rm.user_id = u.id
		 WHERE rm.rivalry_id = $1`, rivalryID,
	)
	if err == nil {
		defer memberRows.Close()
		for memberRows.Next() {
			var u models.User
			if err := memberRows.Scan(&u.ID, &u.ClerkID, &u.Username, &u.DisplayName, &u.AvatarURL, &u.CreatedAt); err != nil {
				continue
			}
			rivalry.Members = append(rivalry.Members, u)
		}
	}

	writeJSON(w, http.StatusOK, rivalry)
}

func (h *Handler) JoinRivalry(w http.ResponseWriter, r *http.Request) {
	userID, err := h.getUserID(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "user not found")
		return
	}

	rivalryID := chi.URLParam(r, "id")

	// Verify invite code
	var req struct {
		InviteCode string `json:"invite_code"`
	}
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	var exists bool
	err = h.db.QueryRow(r.Context(),
		`SELECT EXISTS(SELECT 1 FROM rivalries WHERE id = $1 AND invite_code = $2)`,
		rivalryID, req.InviteCode,
	).Scan(&exists)
	if err != nil || !exists {
		writeError(w, http.StatusNotFound, "invalid rivalry or invite code")
		return
	}

	_, err = h.db.Exec(r.Context(),
		`INSERT INTO rivalry_members (rivalry_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
		rivalryID, userID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to join rivalry")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{"status": "joined"})
}

func (h *Handler) GetInviteLink(w http.ResponseWriter, r *http.Request) {
	rivalryID := chi.URLParam(r, "id")

	var inviteCode string
	err := h.db.QueryRow(r.Context(),
		`SELECT invite_code FROM rivalries WHERE id = $1`, rivalryID,
	).Scan(&inviteCode)
	if err != nil {
		writeError(w, http.StatusNotFound, "rivalry not found")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{
		"invite_code": inviteCode,
		"rivalry_id":  rivalryID,
	})
}

func (h *Handler) DeleteRivalry(w http.ResponseWriter, r *http.Request) {
	userID, err := h.getUserID(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "user not found")
		return
	}

	rivalryID := chi.URLParam(r, "id")

	result, err := h.db.Exec(r.Context(),
		`DELETE FROM rivalries WHERE id = $1 AND created_by = $2`,
		rivalryID, userID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to delete rivalry")
		return
	}

	if result.RowsAffected() == 0 {
		writeError(w, http.StatusForbidden, "not authorized to delete this rivalry")
		return
	}

	writeJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}
