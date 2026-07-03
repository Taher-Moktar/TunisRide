-- Migration: Add Google OAuth columns to users table
-- Run this if your database was already created without these columns

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS google_id VARCHAR(255) NULL AFTER nombre_signalements,
  ADD COLUMN IF NOT EXISTS auth_provider ENUM('local','google') DEFAULT 'local' AFTER google_id;
