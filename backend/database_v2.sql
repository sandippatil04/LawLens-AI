CREATE DATABASE IF NOT EXISTS legal_assistant_v2;
USE legal_assistant_v2;

CREATE TABLE IF NOT EXISTS legal_chunks (
    chunk_id VARCHAR(36) PRIMARY KEY,
    category VARCHAR(50) NOT NULL,
    act_name TEXT,
    section TEXT,
    source_type VARCHAR(30),
    source_url TEXT,
    chunk_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name VARCHAR(255) NOT NULL,
    role ENUM('user','lawyer','admin') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_role (role)
);

CREATE TABLE IF NOT EXISTS chat_history (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    query TEXT,
    response TEXT,
    category VARCHAR(50),
    cited_chunk_ids JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_chat_user_created (user_id, created_at)
);

CREATE TABLE IF NOT EXISTS lawyers (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(30),
    profile_photo TEXT,
    bar_council_id VARCHAR(100) NOT NULL,
    experience_years INT NOT NULL DEFAULT 0,
    bio TEXT,
    specialization VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    address TEXT,
    consultation_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
    rating DECIMAL(3,2) NOT NULL DEFAULT 0,
    total_reviews INT NOT NULL DEFAULT 0,
    verification_status ENUM('pending','verified','rejected','suspended') NOT NULL DEFAULT 'pending',
    availability_status ENUM('online','offline','busy') NOT NULL DEFAULT 'offline',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_lawyer_status (verification_status),
    INDEX idx_lawyer_city (city),
    INDEX idx_lawyer_specialization (specialization)
);

CREATE TABLE IF NOT EXISTS lawyer_education (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    degree VARCHAR(255) NOT NULL,
    university VARCHAR(255),
    year VARCHAR(20),
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lawyer_practice_areas (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    practice_area VARCHAR(100) NOT NULL,
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE,
    INDEX idx_practice_area (practice_area)
);

CREATE TABLE IF NOT EXISTS lawyer_languages (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    language VARCHAR(100) NOT NULL,
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE,
    INDEX idx_lawyer_language (language)
);

CREATE TABLE IF NOT EXISTS lawyer_documents (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    document_type VARCHAR(100) NOT NULL,
    file_path TEXT NOT NULL,
    verification_status ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lawyer_services (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    service_type VARCHAR(30) NOT NULL,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    duration_minutes INT NOT NULL DEFAULT 30,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lawyer_availability (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    day_of_week VARCHAR(20) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE,
    INDEX idx_availability_lawyer_day (lawyer_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS lawyer_bookings (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    service_id VARCHAR(36),
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    consultation_type VARCHAR(30) NOT NULL,
    status ENUM('pending','confirmed','in_progress','completed','cancelled') NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES lawyer_services(id) ON DELETE SET NULL,
    INDEX idx_booking_lawyer_date (lawyer_id, booking_date),
    INDEX idx_booking_user_date (user_id, booking_date)
);

CREATE TABLE IF NOT EXISTS lawyer_reviews (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    booking_id VARCHAR(36),
    rating TINYINT NOT NULL,
    review_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (booking_id) REFERENCES lawyer_bookings(id) ON DELETE SET NULL,
    CONSTRAINT chk_lawyer_rating CHECK (rating BETWEEN 1 AND 5),
    UNIQUE KEY uq_review_booking (booking_id)
);

CREATE TABLE IF NOT EXISTS lawyer_messages (
    id VARCHAR(36) PRIMARY KEY,
    lawyer_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    sender_role ENUM('user','lawyer') NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lawyer_id) REFERENCES lawyers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_messages_conversation (lawyer_id, user_id, created_at)
);

CREATE TABLE IF NOT EXISTS user_feedback (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    rating TINYINT,
    category VARCHAR(100),
    comment TEXT,
    status ENUM('new','reviewed','resolved') NOT NULL DEFAULT 'new',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_feedback_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5)
);

CREATE TABLE IF NOT EXISTS user_complaints (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    subject VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    description TEXT NOT NULL,
    priority ENUM('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
    status ENUM('open','in_progress','resolved','closed') NOT NULL DEFAULT 'open',
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
