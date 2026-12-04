-- Launch waitlist from the website. Anonymous visitors: one row per address. ip_hash (salted SHA-256) only serves the hourly cap.
CREATE TABLE waitlist (
  email      TEXT PRIMARY KEY,
  lang       TEXT NOT NULL CHECK (lang IN ('en', 'vi')),
  ip_hash    TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX waitlist_ip_idx ON waitlist (ip_hash, created_at);
