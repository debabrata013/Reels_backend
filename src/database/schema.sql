-- Reels MVP Schema
-- Designed for scalability and future ML integration

-- 1. USERS TABLE
-- Core user identity.
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(255),
    bio TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_username (username)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- 2. REELS TABLE
-- Content table. Includes denormalized 'category' for fast filtering
-- and JSON 'tags' for flexible metadata. 'popularity_score' is a calculated
-- metric (e.g., likes + views * 0.5) updated periodically for feed sorting.
CREATE TABLE IF NOT EXISTS reels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    video_url VARCHAR(512) NOT NULL,
    thumbnail_url VARCHAR(512),
    caption TEXT,
    category VARCHAR(50) NOT NULL, -- e.g., 'comedy', 'dance'
    tags JSON, -- e.g., ["funny", "viral", "challenge"]
    duration_seconds INT NOT NULL,

-- Engagement Metrics (Counter Cache)
view_count INT DEFAULT 0, like_count INT DEFAULT 0,

-- Ranking Metric
popularity_score FLOAT DEFAULT 0.0,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,

-- Indexes for Feed Generation
INDEX idx_category_score (category, popularity_score DESC), -- Fast category feeds
    INDEX idx_popularity (popularity_score DESC), -- Fast trending feeds
    INDEX idx_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. USER_CONTEXT TABLE
-- Stores derived features for personalization. This is a 1:1 "shadow" table
-- that makes ML feature store export easy. It effectively caches the user's "taste".
CREATE TABLE IF NOT EXISTS user_context (
    user_id INT PRIMARY KEY,

-- Derived Preferences (stored as JSON for flexibility)
preferred_categories JSON, -- e.g. {"comedy": 0.8, "dance": 0.2}
preferred_tags JSON, -- e.g. ["viral", "pets"]

-- Aggregate Stats

avg_watch_time_seconds FLOAT DEFAULT 0.0,
    total_reels_watched INT DEFAULT 0,
    last_active_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. USER_EVENTS TABLE
-- High-volume, append-only behavioral log.
-- Critical for training ML models and updating user_context.
-- No updates allowed, only inserts.
CREATE TABLE IF NOT EXISTS user_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    reel_id INT NOT NULL,
    event_type ENUM('view', 'like', 'skip', 'rewatch', 'share') NOT NULL,

-- Metadata
watch_time_seconds FLOAT DEFAULT 0.0, -- Relevant for 'view'
metadata JSON, -- Extra data (device info, session id)
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
FOREIGN KEY (reel_id) REFERENCES reels (id) ON DELETE CASCADE,

-- Indexes for Analytics & Context Building
INDEX idx_user_history (user_id, created_at DESC), -- Fetch user's recent actions
    INDEX idx_reel_analytics (reel_id, event_type) -- Aggregate reel stats
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. FOLLOWS TABLE
-- Social Graph.
CREATE TABLE IF NOT EXISTS follows (
    follower_id INT NOT NULL,
    following_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (follower_id, following_id),
    FOREIGN KEY (follower_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_follower (follower_id),
    INDEX idx_following (following_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;