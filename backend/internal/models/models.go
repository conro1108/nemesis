package models

import (
	"time"
)

type User struct {
	ID          string    `json:"id"`
	ClerkID     string    `json:"clerk_id"`
	Username    string    `json:"username"`
	DisplayName string    `json:"display_name"`
	AvatarURL   *string   `json:"avatar_url"`
	CreatedAt   time.Time `json:"created_at"`
}

type UserProfile struct {
	User
	RivalryCount    int     `json:"rivalry_count"`
	TotalWins       int     `json:"total_wins"`
	TotalLosses     int     `json:"total_losses"`
	NemesisScore    float64 `json:"nemesis_score"`
	GreatestNemesis *string `json:"greatest_nemesis,omitempty"`
}

type Rivalry struct {
	ID         string    `json:"id"`
	Name       string    `json:"name"`
	CreatedBy  string    `json:"created_by"`
	InviteCode string    `json:"invite_code"`
	CreatedAt  time.Time `json:"created_at"`
	Members    []User    `json:"members,omitempty"`
}

type RivalrySummary struct {
	Rivalry
	MemberCount        int     `json:"member_count"`
	ActiveCompetitions int     `json:"active_competitions"`
	Leader             *string `json:"leader,omitempty"`
}

type Competition struct {
	ID          string     `json:"id"`
	RivalryID   string     `json:"rivalry_id"`
	Name        string     `json:"name"`
	Description *string    `json:"description"`
	Unit        string     `json:"unit"`
	StartDate   time.Time  `json:"start_date"`
	EndDate     *time.Time `json:"end_date"`
	Ongoing     bool       `json:"ongoing"`
	CreatedBy   string     `json:"created_by"`
	CreatedAt   time.Time  `json:"created_at"`
	Standings   []Standing `json:"standings,omitempty"`
}

type Standing struct {
	UserID      string  `json:"user_id"`
	DisplayName string  `json:"display_name"`
	AvatarURL   *string `json:"avatar_url"`
	Total       float64 `json:"total"`
	CheckIns    int     `json:"check_ins"`
	Rank        int     `json:"rank"`
}

type CheckIn struct {
	ID            string    `json:"id"`
	CompetitionID string    `json:"competition_id"`
	UserID        string    `json:"user_id"`
	DisplayName   string    `json:"display_name"`
	Value         float64   `json:"value"`
	Note          *string   `json:"note"`
	CreatedAt     time.Time `json:"created_at"`
}

type TrashTalkMessage struct {
	ID          string    `json:"id"`
	RivalryID   string    `json:"rivalry_id"`
	UserID      string    `json:"user_id"`
	DisplayName string    `json:"display_name"`
	AvatarURL   *string   `json:"avatar_url"`
	Message     *string   `json:"message"`
	GiphyURL    *string   `json:"giphy_url"`
	CreatedAt   time.Time `json:"created_at"`
}

// Request types

type SyncUserRequest struct {
	Username    string  `json:"username"`
	DisplayName string  `json:"display_name"`
	AvatarURL   *string `json:"avatar_url"`
}

type CreateRivalryRequest struct {
	Name string `json:"name"`
}

type CreateCompetitionRequest struct {
	Name        string     `json:"name"`
	Description *string    `json:"description"`
	Unit        string     `json:"unit"`
	EndDate     *time.Time `json:"end_date"`
	Ongoing     bool       `json:"ongoing"`
}

type CheckInRequest struct {
	Value float64 `json:"value"`
	Note  *string `json:"note"`
}

type TrashTalkRequest struct {
	Message  *string `json:"message"`
	GiphyURL *string `json:"giphy_url"`
}
