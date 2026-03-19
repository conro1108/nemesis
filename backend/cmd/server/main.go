package main

import (
	"log"
	"net/http"
	"os"

	"github.com/conro1108/nemesis/backend/internal/api"
	"github.com/conro1108/nemesis/backend/internal/db"
	"github.com/conro1108/nemesis/backend/internal/middleware"
	"github.com/go-chi/chi/v5"
	chimw "github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()

	pool, err := db.Connect(os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatalf("failed to connect to database: %v", err)
	}
	defer pool.Close()

	redis, err := db.ConnectRedis(os.Getenv("UPSTASH_REDIS_URL"))
	if err != nil {
		log.Fatalf("failed to connect to redis: %v", err)
	}

	h := api.NewHandler(pool, redis)

	r := chi.NewRouter()
	r.Use(chimw.Logger)
	r.Use(chimw.Recoverer)
	r.Use(chimw.RealIP)
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   []string{os.Getenv("FRONTEND_URL"), "http://localhost:5173"},
		AllowedMethods:   []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	// Public
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte(`{"status":"ok"}`))
	})

	// Authenticated routes
	r.Group(func(r chi.Router) {
		r.Use(middleware.ClerkAuth)

		// Users
		r.Post("/api/users/sync", h.SyncUser)
		r.Get("/api/users/me", h.GetCurrentUser)
		r.Get("/api/users/{id}", h.GetUserProfile)
		r.Get("/api/users/search", h.SearchUsers)

		// Rivalries
		r.Post("/api/rivalries", h.CreateRivalry)
		r.Get("/api/rivalries", h.ListRivalries)
		r.Get("/api/rivalries/{id}", h.GetRivalry)
		r.Post("/api/rivalries/{id}/join", h.JoinRivalry)
		r.Get("/api/rivalries/{id}/invite-link", h.GetInviteLink)
		r.Delete("/api/rivalries/{id}", h.DeleteRivalry)

		// Competitions
		r.Post("/api/rivalries/{id}/competitions", h.CreateCompetition)
		r.Get("/api/rivalries/{id}/competitions", h.ListCompetitions)
		r.Get("/api/competitions/{id}", h.GetCompetition)
		r.Post("/api/competitions/{id}/check-in", h.CheckIn)
		r.Get("/api/competitions/{id}/check-ins", h.GetCheckIns)

		// Trash Talk
		r.Get("/api/rivalries/{id}/trash-talk", h.GetTrashTalk)
		r.Post("/api/rivalries/{id}/trash-talk", h.PostTrashTalk)

		// GIPHY proxy
		r.Get("/api/giphy/search", h.SearchGiphy)
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("Nemesis API starting on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, r))
}
