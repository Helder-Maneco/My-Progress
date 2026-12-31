PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS goals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    target_days INTEGER NOT NULL CHECK (target_days > 0),
    start_date TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1
        CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goal_id INTEGER NOT NULL,
    event_date TEXT NOT NULL,
    cause TEXT,
    description TEXT,
    lesson TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (goal_id)
        REFERENCES goals(id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS milestones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goal_id INTEGER NOT NULL,
    achieved_days INTEGER NOT NULL CHECK (achieved_days > 0),
    achieved_at TEXT NOT NULL,
    FOREIGN KEY (goal_id)
        REFERENCES goals(id)
        ON DELETE CASCADE,
    UNIQUE (goal_id, achieved_days, achieved_at)
);

CREATE TABLE IF NOT EXISTS daily_confirmations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    goal_id INTEGER NOT NULL,
    confirmation_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (goal_id)
        REFERENCES goals(id)
        ON DELETE CASCADE,
    UNIQUE (goal_id, confirmation_date)
);
