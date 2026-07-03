-- Migration 008 : remplacer token par code 6 chiffres pour vérification email et reset password

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS code_verification VARCHAR(6) NULL AFTER token_verification,
  ADD COLUMN IF NOT EXISTS code_expiration   DATETIME   NULL AFTER code_verification;
