-- ============================================================================
-- AgroCare - AI-Powered Multilingual Crop Disease Management System
-- MySQL Community Edition Schema (MySQL 8.0+ / MySQL Workbench Compatible)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS agrocare_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agrocare_db;

-- ----------------------------------------------------------------------------
-- 1. users: Registered farmers and administrators
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    preferred_language ENUM('en', 'te', 'hi') NOT NULL DEFAULT 'en',
    role ENUM('farmer', 'admin') NOT NULL DEFAULT 'farmer',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT uq_users_mobile UNIQUE (mobile),
    INDEX idx_users_role (role),
    INDEX idx_users_language (preferred_language)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. crops: Supported agricultural crops
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS crops (
    id INT AUTO_INCREMENT PRIMARY KEY,
    crop_name VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_crops_name UNIQUE (crop_name),
    INDEX idx_crops_name (crop_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. diseases: Plant diseases and healthy plant classes linked to crops
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS diseases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    crop_id INT NOT NULL,
    disease_name VARCHAR(150) NOT NULL,
    model_label VARCHAR(180) NULL COMMENT 'Optional PlantVillage class key for AI mapping',
    description TEXT NOT NULL,
    causes TEXT NOT NULL,
    prevention TEXT NOT NULL,
    is_healthy TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_diseases_crop
        FOREIGN KEY (crop_id) REFERENCES crops(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT uq_diseases_crop_name UNIQUE (crop_id, disease_name),
    CONSTRAINT uq_diseases_model_label UNIQUE (model_label),
    INDEX idx_diseases_crop (crop_id),
    INDEX idx_diseases_name (disease_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. symptoms: Standardized observable plant symptoms
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS symptoms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    symptom_name VARCHAR(180) NOT NULL,
    CONSTRAINT uq_symptoms_name UNIQUE (symptom_name),
    INDEX idx_symptoms_name (symptom_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. disease_symptoms: Many-to-many mapping between diseases and symptoms
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS disease_symptoms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    disease_id INT NOT NULL,
    symptom_id INT NOT NULL,
    CONSTRAINT fk_ds_disease
        FOREIGN KEY (disease_id) REFERENCES diseases(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_ds_symptom
        FOREIGN KEY (symptom_id) REFERENCES symptoms(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT uq_disease_symptom UNIQUE (disease_id, symptom_id),
    INDEX idx_ds_disease (disease_id),
    INDEX idx_ds_symptom (symptom_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. recommendations: Multilingual management recommendations per disease
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS recommendations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    disease_id INT NOT NULL,
    recommendation_text TEXT NOT NULL,
    language ENUM('en', 'te', 'hi') NOT NULL DEFAULT 'en',
    CONSTRAINT fk_rec_disease
        FOREIGN KEY (disease_id) REFERENCES diseases(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_rec_disease_lang (disease_id, language)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. analysis_history: Farmer AI image analysis history
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS analysis_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    crop_id INT NULL,
    disease_id INT NULL,
    image_path VARCHAR(255) NOT NULL,
    confidence_score DECIMAL(5, 4) NULL,
    prediction_status ENUM('PREDICTED', 'UNCERTAIN', 'UNSUPPORTED', 'MODEL_NOT_CONFIGURED') NOT NULL,
    raw_predicted_label VARCHAR(180) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ah_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_ah_crop
        FOREIGN KEY (crop_id) REFERENCES crops(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_ah_disease
        FOREIGN KEY (disease_id) REFERENCES diseases(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    INDEX idx_ah_user_created (user_id, created_at DESC),
    INDEX idx_ah_status (prediction_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. translations: Multilingual content for crops, diseases, and symptoms
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS translations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    entity_type ENUM('crop', 'disease', 'symptom') NOT NULL,
    entity_id INT NOT NULL,
    language_code ENUM('en', 'te', 'hi') NOT NULL,
    translated_name VARCHAR(200) NOT NULL,
    translated_description TEXT NULL,
    translated_causes TEXT NULL,
    translated_prevention TEXT NULL,
    CONSTRAINT uq_translation_entity_lang UNIQUE (entity_type, entity_id, language_code),
    INDEX idx_translations_lookup (entity_type, entity_id, language_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
