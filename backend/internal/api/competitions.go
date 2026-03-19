package api

import (
	"net/http"

	"github.com/conro1108/nemesis/backend/internal/models"
	"github.com/go-chi/chi/v5"
)

func (h *Handler) CreateCompetition(w http.ResponseWriter, r *http.Request) {
	userID, err := h.getUserID(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "user not found")
		return
	}

	rivalryID := chi.URLParam(r, "id")

	// Verify user is a member
	var isMember bool
	h.db.QueryRow(r.Context(),
		`SELECT EXISTS(SELECT 1 FROM rivalry_members WHERE rivalry_id = $1 AND user_id = $2)`,
		rivalryID, userID,
	).Scan(&isMember)
	if !isMember {
		writeError(w, http.StatusForbidden, "you must be a rivalry member")
		return
	}

	var req models.CreateCompetitionRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	if req.Name == "" {
		writeError(w, http.StatusBadRequest, "name is required")
		return
	}
	if req.Unit == "" {
		req.Unit = "points"
	}

	var comp models.Competition
	err = h.db.QueryRow(r.Context(),
		`INSERT INTO competitions (rivalry_id, name, description, unit, end_date, ongoing, created_by)
		 VALUES ($1, $2, $3, $4, $5, $6, $7)
		 RETURNING id, rivalry_id, name, description, unit, start_date, end_date, ongoing, created_by, created_at`,
		rivalryID, req.Name, req.Description, req.Unit, req.EndDate, req.Ongoing, userID,
	).Scan(&comp.ID, &comp.RivalryID, &comp.Name, &comp.Description, &comp.Unit,
		&comp.StartDate, &comp.EndDate, &comp.Ongoing, &comp.CreatedBy, &comp.CreatedAt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to create competition")
		return
	}

	writeJSON(w, http.StatusCreated, comp)
}

func (h *Handler) ListCompetitions(w http.ResponseWriter, r *http.Request) {
	rivalryID := chi.URLParam(r, "id")

	rows, err := h.db.Query(r.Context(),
		`SELECT id, rivalry_id, name, description, unit, start_date, end_date, ongoing, created_by, created_at
		 FROM competitions WHERE rivalry_id = $1 ORDER BY created_at DESC`, rivalryID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to list competitions")
		return
	}
	defer rows.Close()

	competitions := []models.Competition{}
	for rows.Next() {
		var c models.Competition
		if err := rows.Scan(&c.ID, &c.RivalryID, &c.Name, &c.Description, &c.Unit,
			&c.StartDate, &c.EndDate, &c.Ongoing, &c.CreatedBy, &c.CreatedAt); err != nil {
			continue
		}
		competitions = append(competitions, c)
	}

	// Get standings for each competition
	for i := range competitions {
		competitions[i].Standings = h.getStandings(r, competitions[i].ID)
	}

	writeJSON(w, http.StatusOK, competitions)
}

func (h *Handler) GetCompetition(w http.ResponseWriter, r *http.Request) {
	compID := chi.URLParam(r, "id")

	var comp models.Competition
	err := h.db.QueryRow(r.Context(),
		`SELECT id, rivalry_id, name, description, unit, start_date, end_date, ongoing, created_by, created_at
		 FROM competitions WHERE id = $1`, compID,
	).Scan(&comp.ID, &comp.RivalryID, &comp.Name, &comp.Description, &comp.Unit,
		&comp.StartDate, &comp.EndDate, &comp.Ongoing, &comp.CreatedBy, &comp.CreatedAt)
	if err != nil {
		writeError(w, http.StatusNotFound, "competition not found")
		return
	}

	comp.Standings = h.getStandings(r, comp.ID)

	writeJSON(w, http.StatusOK, comp)
}

func (h *Handler) CheckIn(w http.ResponseWriter, r *http.Request) {
	userID, err := h.getUserID(r)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "user not found")
		return
	}

	compID := chi.URLParam(r, "id")

	// Verify user is in the rivalry that owns this competition
	var isMember bool
	h.db.QueryRow(r.Context(),
		`SELECT EXISTS(
			SELECT 1 FROM competitions c
			JOIN rivalry_members rm ON rm.rivalry_id = c.rivalry_id
			WHERE c.id = $1 AND rm.user_id = $2
		)`, compID, userID,
	).Scan(&isMember)
	if !isMember {
		writeError(w, http.StatusForbidden, "you must be a rivalry member")
		return
	}

	var req models.CheckInRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	var checkIn models.CheckIn
	err = h.db.QueryRow(r.Context(),
		`INSERT INTO check_ins (competition_id, user_id, value, note)
		 VALUES ($1, $2, $3, $4)
		 RETURNING id, competition_id, user_id, value, note, created_at`,
		compID, userID, req.Value, req.Note,
	).Scan(&checkIn.ID, &checkIn.CompetitionID, &checkIn.UserID, &checkIn.Value, &checkIn.Note, &checkIn.CreatedAt)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to check in")
		return
	}

	// Get display name
	h.db.QueryRow(r.Context(), `SELECT display_name FROM users WHERE id = $1`, userID).Scan(&checkIn.DisplayName)

	// Invalidate leaderboard cache
	h.redis.Del(r.Context(), "leaderboard:"+compID)

	writeJSON(w, http.StatusCreated, checkIn)
}

func (h *Handler) GetCheckIns(w http.ResponseWriter, r *http.Request) {
	compID := chi.URLParam(r, "id")

	rows, err := h.db.Query(r.Context(),
		`SELECT ci.id, ci.competition_id, ci.user_id, u.display_name, ci.value, ci.note, ci.created_at
		 FROM check_ins ci
		 JOIN users u ON u.id = ci.user_id
		 WHERE ci.competition_id = $1
		 ORDER BY ci.created_at DESC
		 LIMIT 100`, compID,
	)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "failed to get check-ins")
		return
	}
	defer rows.Close()

	checkIns := []models.CheckIn{}
	for rows.Next() {
		var ci models.CheckIn
		if err := rows.Scan(&ci.ID, &ci.CompetitionID, &ci.UserID, &ci.DisplayName,
			&ci.Value, &ci.Note, &ci.CreatedAt); err != nil {
			continue
		}
		checkIns = append(checkIns, ci)
	}

	writeJSON(w, http.StatusOK, checkIns)
}

func (h *Handler) getStandings(r *http.Request, compID string) []models.Standing {
	rows, err := h.db.Query(r.Context(),
		`SELECT ci.user_id, u.display_name, u.avatar_url,
		        SUM(ci.value) as total, COUNT(*) as check_in_count
		 FROM check_ins ci
		 JOIN users u ON u.id = ci.user_id
		 WHERE ci.competition_id = $1
		 GROUP BY ci.user_id, u.display_name, u.avatar_url
		 ORDER BY total DESC`, compID,
	)
	if err != nil {
		return nil
	}
	defer rows.Close()

	standings := []models.Standing{}
	rank := 1
	for rows.Next() {
		var s models.Standing
		if err := rows.Scan(&s.UserID, &s.DisplayName, &s.AvatarURL, &s.Total, &s.CheckIns); err != nil {
			continue
		}
		s.Rank = rank
		rank++
		standings = append(standings, s)
	}

	return standings
}
