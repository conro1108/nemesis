-- Nemesis MVP schema
-- Run against Supabase SQL editor

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users (synced from Clerk)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    clerk_id TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_clerk_id ON users(clerk_id);
CREATE INDEX idx_users_username ON users(username);

-- Rivalries (groups of competitors)
CREATE TABLE rivalries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_by UUID NOT NULL REFERENCES users(id),
    invite_code TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rivalries_invite_code ON rivalries(invite_code);

-- Rivalry members
CREATE TABLE rivalry_members (
    rivalry_id UUID NOT NULL REFERENCES rivalries(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (rivalry_id, user_id)
);

CREATE INDEX idx_rivalry_members_user ON rivalry_members(user_id);

-- Competitions within a rivalry
CREATE TABLE competitions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rivalry_id UUID NOT NULL REFERENCES rivalries(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    unit TEXT NOT NULL DEFAULT 'points',
    start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_date TIMESTAMPTZ,
    ongoing BOOLEAN NOT NULL DEFAULT true,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_competitions_rivalry ON competitions(rivalry_id);

-- Check-ins (self-reported entries)
CREATE TABLE check_ins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    value NUMERIC NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_check_ins_competition ON check_ins(competition_id);
CREATE INDEX idx_check_ins_user ON check_ins(user_id);
CREATE INDEX idx_check_ins_comp_user ON check_ins(competition_id, user_id);

-- Trash talk messages
CREATE TABLE trash_talk (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rivalry_id UUID NOT NULL REFERENCES rivalries(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message TEXT,
    giphy_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT trash_talk_has_content CHECK (message IS NOT NULL OR giphy_url IS NOT NULL)
);

CREATE INDEX idx_trash_talk_rivalry ON trash_talk(rivalry_id);
CREATE INDEX idx_trash_talk_created ON trash_talk(rivalry_id, created_at DESC);
