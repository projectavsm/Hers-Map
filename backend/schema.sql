-- =============================================================================
-- HersMap Database Schema - Complete Implementation
-- =============================================================================
-- This schema provides comprehensive user management, location tracking,
-- product listings, comments system, and complete activity logging.
-- 
-- Features:
-- - User registration and role management (user/admin)
-- - Location approval system
-- - Product listings with free/paid options
-- - Anonymous comment system (tracks real users for moderation)
-- - Comprehensive activity logging via triggers
-- - Admin audit trail
-- - Session tracking
-- - Automatic ban/approval logging
-- =============================================================================

USE hersmap;

-- =============================================================================
-- CORE TABLES
-- =============================================================================

-- Users table - Stores all user accounts with role-based access
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role ENUM('user','admin') DEFAULT 'user',
    consent BOOLEAN DEFAULT FALSE,
    is_private BOOLEAN DEFAULT FALSE,
    banned BOOLEAN DEFAULT FALSE,                    -- Added for user moderation
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Locations table - User-submitted locations requiring approval
CREATE TABLE IF NOT EXISTS locations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    name VARCHAR(150) NOT NULL,
    address VARCHAR(255),
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    description TEXT,
    is_approved BOOLEAN DEFAULT FALSE,               -- Requires admin approval
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Products table - Items/services available at locations
CREATE TABLE IF NOT EXISTS products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    location_id INT NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    is_free BOOLEAN DEFAULT FALSE,                   -- Free vs paid products
    quantity INT DEFAULT NULL,                       -- NULL = unlimited
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE
);

-- Comments table - User feedback on locations with anonymous option
CREATE TABLE IF NOT EXISTS comments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,                           -- Always store real user (for moderation)
    location_id INT NOT NULL,
    comment_text TEXT NOT NULL,
    is_anonymous BOOLEAN DEFAULT FALSE,             -- Display as anonymous to public
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (location_id) REFERENCES locations(id) ON DELETE CASCADE,
    INDEX idx_location_anonymous (location_id, is_anonymous)
);

-- =============================================================================
-- LOGGING AND AUDIT TABLES
-- =============================================================================

-- Activity logs - Automatic logging of all database changes via triggers
CREATE TABLE IF NOT EXISTS activity_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    table_name VARCHAR(50) NOT NULL,                -- Which table was modified
    record_id INT NOT NULL,                         -- Which record was modified
    action_type ENUM('INSERT', 'UPDATE', 'DELETE') NOT NULL,
    user_id INT NULL,                               -- Who performed the action
    user_email VARCHAR(100) NULL,                   -- Email for reference
    user_role ENUM('user', 'admin', 'system') DEFAULT 'user',
    old_values JSON NULL,                           -- Previous values (for updates)
    new_values JSON NULL,                           -- New values
    changed_fields TEXT NULL,                       -- List of changed fields
    description TEXT NULL,                          -- Human-readable description
    ip_address VARCHAR(45) NULL,                    -- Future: track IP addresses
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_table_record (table_name, record_id),
    INDEX idx_user_action (user_id, action_type),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Audit logs - Manual admin actions (separate from automatic activity logs)
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_user_id INT NOT NULL,                     -- Which admin performed action
    action VARCHAR(255) NOT NULL,                   -- What action was performed
    target_table VARCHAR(50),                       -- Which table was affected
    target_id INT,                                  -- Which record was affected
    description TEXT,                               -- Detailed description
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- User sessions - Track login sessions for security
CREATE TABLE IF NOT EXISTS user_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,
    session_token VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45),
    user_agent TEXT,
    login_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    logout_at TIMESTAMP NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_active (user_id, is_active),
    INDEX idx_session_token (session_token)
);

-- =============================================================================
-- TRIGGERS FOR AUTOMATIC ACTIVITY LOGGING
-- =============================================================================

-- User Registration Trigger
DROP TRIGGER IF EXISTS tr_users_after_insert;
DELIMITER $$
CREATE TRIGGER tr_users_after_insert 
AFTER INSERT ON users FOR EACH ROW
BEGIN
    INSERT INTO activity_logs (
        table_name, record_id, action_type, user_id, user_email, user_role, 
        new_values, description, created_at
    ) VALUES (
        'users', NEW.id, 'INSERT', NEW.id, NEW.email, NEW.role,
        JSON_OBJECT(
            'id', NEW.id, 'name', NEW.name, 'email', NEW.email, 
            'role', NEW.role, 'banned', NEW.banned
        ),
        CONCAT('New user registered: ', NEW.name, ' (', NEW.email, ')'),
        NOW()
    );
END$$
DELIMITER ;

-- User Updates Trigger (Role changes, Bans, etc.)
DROP TRIGGER IF EXISTS tr_users_after_update;
DELIMITER $$
CREATE TRIGGER tr_users_after_update 
AFTER UPDATE ON users FOR EACH ROW
BEGIN
    DECLARE changed_fields TEXT DEFAULT '';
    DECLARE old_vals JSON DEFAULT JSON_OBJECT();
    DECLARE new_vals JSON DEFAULT JSON_OBJECT();
    DECLARE description_text TEXT DEFAULT '';
    
    -- Track role changes
    IF OLD.role != NEW.role THEN
        SET changed_fields = CONCAT(changed_fields, 'role,');
        SET old_vals = JSON_SET(old_vals, '$.role', OLD.role);
        SET new_vals = JSON_SET(new_vals, '$.role', NEW.role);
        SET description_text = CONCAT('Role changed from ', OLD.role, ' to ', NEW.role);
    END IF;
    
    -- Track ban status changes
    IF OLD.banned != NEW.banned THEN
        SET changed_fields = CONCAT(changed_fields, 'banned,');
        SET old_vals = JSON_SET(old_vals, '$.banned', OLD.banned);
        SET new_vals = JSON_SET(new_vals, '$.banned', NEW.banned);
        IF NEW.banned = TRUE THEN
            SET description_text = CONCAT(description_text, IF(description_text != '', '; ', ''), 'User BANNED');
        ELSE
            SET description_text = CONCAT(description_text, IF(description_text != '', '; ', ''), 'User UNBANNED');
        END IF;
    END IF;
    
    -- Track name changes
    IF OLD.name != NEW.name THEN
        SET changed_fields = CONCAT(changed_fields, 'name,');
        SET old_vals = JSON_SET(old_vals, '$.name', OLD.name);
        SET new_vals = JSON_SET(new_vals, '$.name', NEW.name);
    END IF;
    
    -- Track privacy changes
    IF OLD.is_private != NEW.is_private THEN
        SET changed_fields = CONCAT(changed_fields, 'is_private,');
        SET old_vals = JSON_SET(old_vals, '$.is_private', OLD.is_private);
        SET new_vals = JSON_SET(new_vals, '$.is_private', NEW.is_private);
    END IF;
    
    -- Only log if there were actual changes
    IF changed_fields != '' THEN
        SET changed_fields = TRIM(TRAILING ',' FROM changed_fields);
        IF description_text = '' THEN
            SET description_text = CONCAT('User profile updated: ', changed_fields);
        END IF;
        
        INSERT INTO activity_logs (
            table_name, record_id, action_type, user_id, user_email, user_role,
            old_values, new_values, changed_fields, description, created_at
        ) VALUES (
            'users', NEW.id, 'UPDATE', NEW.id, NEW.email, NEW.role,
            old_vals, new_vals, changed_fields, description_text, NOW()
        );
    END IF;
END$$
DELIMITER ;

-- User Deletion Trigger
DROP TRIGGER IF EXISTS tr_users_before_delete;
DELIMITER $$
CREATE TRIGGER tr_users_before_delete 
BEFORE DELETE ON users FOR EACH ROW
BEGIN
    INSERT INTO activity_logs (
        table_name, record_id, action_type, user_id, user_email, user_role,
        old_values, description, created_at
    ) VALUES (
        'users', OLD.id, 'DELETE', OLD.id, OLD.email, OLD.role,
        JSON_OBJECT('name', OLD.name, 'email', OLD.email, 'role', OLD.role),
        CONCAT('User account deleted: ', OLD.name, ' (', OLD.email, ')'),
        NOW()
    );
END$$
DELIMITER ;

-- Location Creation Trigger
DROP TRIGGER IF EXISTS tr_locations_after_insert;
DELIMITER $$
CREATE TRIGGER tr_locations_after_insert 
AFTER INSERT ON locations FOR EACH ROW
BEGIN
    DECLARE user_email VARCHAR(100);
    DECLARE user_role ENUM('user', 'admin');
    
    SELECT email, role INTO user_email, user_role FROM users WHERE id = NEW.user_id;
    
    INSERT INTO activity_logs (
        table_name, record_id, action_type, user_id, user_email, user_role,
        new_values, description, created_at
    ) VALUES (
        'locations', NEW.id, 'INSERT', NEW.user_id, user_email, user_role,
        JSON_OBJECT(
            'name', NEW.name, 'address', NEW.address, 
            'latitude', NEW.latitude, 'longitude', NEW.longitude,
            'is_approved', NEW.is_approved
        ),
        CONCAT('New location added: "', NEW.name, '" at (', NEW.latitude, ', ', NEW.longitude, ')'),
        NOW()
    );
END$$
DELIMITER ;

-- Location Approval/Update Trigger
DROP TRIGGER IF EXISTS tr_locations_after_update;
DELIMITER $$
CREATE TRIGGER tr_locations_after_update 
AFTER UPDATE ON locations FOR EACH ROW
BEGIN
    DECLARE user_email VARCHAR(100);
    DECLARE user_role ENUM('user', 'admin');
    DECLARE changed_fields TEXT DEFAULT '';
    DECLARE description_text TEXT DEFAULT '';
    
    SELECT email, role INTO user_email, user_role FROM users WHERE id = NEW.user_id;
    
    -- Track approval status changes (most important)
    IF OLD.is_approved != NEW.is_approved THEN
        SET changed_fields = 'is_approved';
        IF NEW.is_approved = TRUE THEN
            SET description_text = CONCAT('Location "', NEW.name, '" APPROVED');
        ELSE
            SET description_text = CONCAT('Location "', NEW.name, '" APPROVAL REVOKED');
        END IF;
    END IF;
    
    -- Track name changes
    IF OLD.name != NEW.name THEN
        SET changed_fields = CONCAT(changed_fields, IF(changed_fields = '', '', ','), 'name');
        IF description_text = '' THEN
            SET description_text = CONCAT('Location renamed from "', OLD.name, '" to "', NEW.name, '"');
        END IF;
    END IF;
    
    IF changed_fields != '' THEN
        INSERT INTO activity_logs (
            table_name, record_id, action_type, user_id, user_email, user_role,
            old_values, new_values, changed_fields, description, created_at
        ) VALUES (
            'locations', NEW.id, 'UPDATE', NEW.user_id, user_email, user_role,
            JSON_OBJECT('is_approved', OLD.is_approved, 'name', OLD.name),
            JSON_OBJECT('is_approved', NEW.is_approved, 'name', NEW.name),
            changed_fields, description_text, NOW()
        );
    END IF;
END$$
DELIMITER ;

-- Location Deletion Trigger
DROP TRIGGER IF EXISTS tr_locations_before_delete;
DELIMITER $$
CREATE TRIGGER tr_locations_before_delete 
BEFORE DELETE ON locations FOR EACH ROW
BEGIN
    DECLARE user_email VARCHAR(100);
    
    SELECT email INTO user_email FROM users WHERE id = OLD.user_id;
    
    INSERT INTO activity_logs (
        table_name, record_id, action_type, user_id, user_email, user_role,
        old_values, description, created_at
    ) VALUES (
        'locations', OLD.id, 'DELETE', OLD.user_id, user_email, 'user',
        JSON_OBJECT('name', OLD.name, 'address', OLD.address),
        CONCAT('Location deleted: "', OLD.name, '"'),
        NOW()
    );
END$$
DELIMITER ;

-- Comment Creation Trigger (tracks anonymous comments)
DROP TRIGGER IF EXISTS tr_comments_after_insert;
DELIMITER $$
CREATE TRIGGER tr_comments_after_insert 
AFTER INSERT ON comments FOR EACH ROW
BEGIN
    DECLARE user_email VARCHAR(100);
    DECLARE user_role ENUM('user', 'admin');
    
    SELECT email, role INTO user_email, user_role FROM users WHERE id = NEW.user_id;
    
    INSERT INTO activity_logs (
        table_name, record_id, action_type, user_id, user_email, user_role,
        new_values, description, created_at
    ) VALUES (
        'comments', NEW.id, 'INSERT', NEW.user_id, user_email, user_role,
        JSON_OBJECT(
            'location_id', NEW.location_id, 
            'is_anonymous', NEW.is_anonymous,
            'comment_preview', SUBSTRING(NEW.comment_text, 1, 50)
        ),
        CONCAT(
            IF(NEW.is_anonymous = TRUE, 'Anonymous comment by ', 'Public comment by '), 
            user_email, ' (', user_role, ')'
        ),
        NOW()
    );
END$$
DELIMITER ;

-- Comment Update Trigger
DROP TRIGGER IF EXISTS tr_comments_after_update;
DELIMITER $$
CREATE TRIGGER tr_comments_after_update 
AFTER UPDATE ON comments FOR EACH ROW
BEGIN
    DECLARE user_email VARCHAR(100);
    
    SELECT email INTO user_email FROM users WHERE id = NEW.user_id;
    
    INSERT INTO activity_logs (
        table_name, record_id, action_type, user_id, user_email, user_role,
        old_values, new_values, description, created_at
    ) VALUES (
        'comments', NEW.id, 'UPDATE', NEW.user_id, user_email, 'user',
        JSON_OBJECT('comment_preview', SUBSTRING(OLD.comment_text, 1, 30)),
        JSON_OBJECT('comment_preview', SUBSTRING(NEW.comment_text, 1, 30)),
        CONCAT('Comment updated by ', user_email),
        NOW()
    );
END$$
DELIMITER ;

-- Comment Deletion Trigger
DROP TRIGGER IF EXISTS tr_comments_before_delete;
DELIMITER $$
CREATE TRIGGER tr_comments_before_delete 
BEFORE DELETE ON comments FOR EACH ROW
BEGIN
    DECLARE user_email VARCHAR(100);
    
    SELECT email INTO user_email FROM users WHERE id = OLD.user_id;
    
    INSERT INTO activity_logs (
        table_name, record_id, action_type, user_id, user_email, user_role,
        old_values, description, created_at
    ) VALUES (
        'comments', OLD.id, 'DELETE', OLD.user_id, user_email, 'user',
        JSON_OBJECT('comment_preview', SUBSTRING(OLD.comment_text, 1, 50)),
        CONCAT('Comment deleted by ', user_email),
        NOW()
    );
END$$
DELIMITER ;

-- =============================================================================
-- STORED PROCEDURES FOR ADMIN DASHBOARD
-- =============================================================================

-- Get recent activity across the platform
DELIMITER $$
CREATE PROCEDURE GetRecentActivity(IN p_limit INT)
BEGIN
    SELECT 
        al.id,
        al.table_name,
        al.record_id,
        al.action_type,
        al.user_email,
        al.user_role,
        al.description,
        al.changed_fields,
        al.created_at,
        u.name as user_name
    FROM activity_logs al
    LEFT JOIN users u ON al.user_id = u.id
    ORDER BY al.created_at DESC 
    LIMIT p_limit;
END$$
DELIMITER ;

-- Get activity summary for a specific user
DELIMITER $$
CREATE PROCEDURE GetUserActivitySummary(IN p_user_id INT)
BEGIN
    SELECT 
        table_name,
        action_type,
        COUNT(*) as action_count,
        MAX(created_at) as last_action,
        MIN(created_at) as first_action
    FROM activity_logs 
    WHERE user_id = p_user_id 
    GROUP BY table_name, action_type 
    ORDER BY table_name, action_type;
END$$
DELIMITER ;

-- Count pending location approvals
DELIMITER $$
CREATE FUNCTION GetPendingApprovalsCount() 
RETURNS INT
READS SQL DATA
DETERMINISTIC
BEGIN
    DECLARE approval_count INT;
    SELECT COUNT(*) INTO approval_count 
    FROM locations 
    WHERE is_approved = FALSE;
    RETURN approval_count;
END$$
DELIMITER ;

-- =============================================================================
-- PERFORMANCE INDEXES
-- =============================================================================

-- User-related indexes
CREATE INDEX IF NOT EXISTS idx_users_email_role ON users(email, role);
CREATE INDEX IF NOT EXISTS idx_users_role_banned ON users(role, banned);

-- Location-related indexes
CREATE INDEX IF NOT EXISTS idx_locations_approved ON locations(is_approved);
CREATE INDEX IF NOT EXISTS idx_locations_user_approved ON locations(user_id, is_approved);
CREATE INDEX IF NOT EXISTS idx_locations_coordinates ON locations(latitude, longitude);

-- Activity log indexes for admin queries
CREATE INDEX IF NOT EXISTS idx_activity_logs_table_action ON activity_logs(table_name, action_type);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_date ON activity_logs(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_activity_logs_table_date ON activity_logs(table_name, created_at);

-- Comment-related indexes
CREATE INDEX IF NOT EXISTS idx_comments_location_date ON comments(location_id, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_user_anonymous ON comments(user_id, is_anonymous);

-- Session indexes
CREATE INDEX IF NOT EXISTS idx_sessions_user_active ON user_sessions(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON user_sessions(session_token);

-- =============================================================================
-- USEFUL QUERIES FOR FRONTEND/BACKEND
-- =============================================================================

/*
-- Get comments for public display (hides real user info for anonymous comments)
SELECT 
    c.id,
    c.location_id,
    c.comment_text,
    c.is_anonymous,
    CASE 
        WHEN c.is_anonymous = TRUE THEN 'Anonymous User'
        ELSE u.name 
    END as display_name,
    c.created_at
FROM comments c
LEFT JOIN users u ON c.user_id = u.id
WHERE c.location_id = ?
ORDER BY c.created_at DESC;

-- Get comments for admin panel (shows real user info)
SELECT 
    c.id,
    c.location_id,
    c.comment_text,
    c.is_anonymous,
    u.name as real_name,
    u.email as real_email,
    u.role as user_role,
    CASE 
        WHEN c.is_anonymous = TRUE THEN 'Hidden from public'
        ELSE 'Public comment'
    END as visibility_status,
    c.created_at
FROM comments c
JOIN users u ON c.user_id = u.id
WHERE c.location_id = ?
ORDER BY c.created_at DESC;

-- Get locations pending approval
SELECT 
    l.id,
    l.name,
    l.address,
    l.latitude,
    l.longitude,
    l.description,
    l.created_at,
    u.name as submitted_by,
    u.email as submitter_email
FROM locations l
JOIN users u ON l.user_id = u.id
WHERE l.is_approved = FALSE
ORDER BY l.created_at ASC;

-- Get user statistics for admin dashboard
SELECT 
    COUNT(*) as total_users,
    COUNT(CASE WHEN role = 'admin' THEN 1 END) as admin_count,
    COUNT(CASE WHEN banned = TRUE THEN 1 END) as banned_count,
    COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as new_users_30d
FROM users;

-- Get recent activity by table
SELECT 
    table_name,
    COUNT(*) as activity_count,
    MAX(created_at) as latest_activity
FROM activity_logs 
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
GROUP BY table_name
ORDER BY activity_count DESC;

-- Find suspicious anonymous comment activity
SELECT 
    u.id,
    u.name,
    u.email,
    COUNT(*) as anonymous_comment_count,
    MAX(c.created_at) as last_anonymous_comment
FROM comments c
JOIN users u ON c.user_id = u.id
WHERE c.is_anonymous = TRUE 
AND c.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
GROUP BY u.id, u.name, u.email
HAVING anonymous_comment_count > 10
ORDER BY anonymous_comment_count DESC;
*/

-- =============================================================================
-- SAMPLE TEST DATA (OPTIONAL - REMOVE IN PRODUCTION)
-- =============================================================================

/*
-- Create sample admin user (REMOVE IN PRODUCTION)
INSERT INTO users (name, email, password, role) 
VALUES ('Admin User', 'admin@hersmap.com', 'hashed_password_here', 'admin');

-- Create sample regular user (REMOVE IN PRODUCTION)
INSERT INTO users (name, email, password, role) 
VALUES ('Test User', 'user@hersmap.com', 'hashed_password_here', 'user');

-- Create sample location (REMOVE IN PRODUCTION)
INSERT INTO locations (user_id, name, address, latitude, longitude, description, is_approved) 
VALUES (2, 'Sample Location', 'Kathmandu, Nepal', 27.7172, 85.3240, 'A test location', FALSE);
*/