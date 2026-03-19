package db

import (
	"context"
	"crypto/tls"
	"fmt"
	"os"

	"github.com/redis/go-redis/v9"
)

func ConnectRedis(url string) (*redis.Client, error) {
	if url == "" {
		return nil, fmt.Errorf("UPSTASH_REDIS_URL is required")
	}

	token := os.Getenv("UPSTASH_REDIS_TOKEN")

	// Upstash uses rediss:// (TLS) on port 6379
	// URL format: rediss://default:<token>@<host>:6379
	client := redis.NewClient(&redis.Options{
		Addr:      url,
		Password:  token,
		TLSConfig: &tls.Config{},
	})

	if err := client.Ping(context.Background()).Err(); err != nil {
		return nil, fmt.Errorf("unable to ping Redis: %w", err)
	}

	return client, nil
}
