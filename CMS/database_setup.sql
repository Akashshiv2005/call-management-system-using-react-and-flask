-- Database setup for Call Management System (CMS)
-- Compatible with MySQL/XAMPP

-- Create Database
CREATE DATABASE IF NOT EXISTS cms_db;
USE cms_db;

-- 1. Roles Table
CREATE TABLE IF NOT EXISTS roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(50) NOT NULL UNIQUE
);

-- 2. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL, -- In production, use hashed passwords
    role_id INT,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- 3. Teams Table
CREATE TABLE IF NOT EXISTS teams (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    manager_id INT NULL -- Set later or link to users
);

-- 4. Employees Table
CREATE TABLE IF NOT EXISTS employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    team_id INT,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (team_id) REFERENCES teams(id)
);

-- 5. Customers Table
CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(100),
    status ENUM('Pending', 'Willing', 'Not Willing', 'Not Interested') DEFAULT 'Pending',
    assigned_employee_id INT NULL,
    assigned_date DATE DEFAULT (CURRENT_DATE),
    FOREIGN KEY (assigned_employee_id) REFERENCES employees(id)
);

-- 6. Call History Table
CREATE TABLE IF NOT EXISTS call_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT,
    customer_id INT,
    status VARCHAR(50),
    duration VARCHAR(50),
    feedback TEXT,
    call_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

-- --- POPULATE INITIAL DATA ---

-- Add Roles
INSERT INTO roles (role_name) VALUES ('CEO'), ('Manager'), ('Employee');

-- Add Users (Passwords are plain text for setup; hash them in practice)
INSERT INTO users (username, password, role_id) VALUES 
('admin_ceo', 'ceo123', 1),
('alex_mgr', 'mgr123', 2),
('jordan_mgr', 'mgr123', 2),
('gokull_emp', 'emp123', 3),
('priya_emp', 'emp123', 3),
('karthik_emp', 'emp123', 3);

-- Add Teams
INSERT INTO teams (name, manager_id) VALUES 
('Team A', 2),
('Team B', 3);

-- Add Employees
INSERT INTO employees (user_id, team_id, name, phone) VALUES 
(4, 1, 'Gokull', '9876543210'),
(5, 1, 'Priya', '9123456780'),
(6, 2, 'Karthik', '9988776655');

-- Add Customers
INSERT INTO customers (name, phone, email, status, assigned_employee_id) VALUES 
('Acme Corp', '+1234567890', 'contact@acme.com', 'Willing', 1),
('TechStart', '+9876543210', 'info@techstart.io', 'Not Willing', 2),
('Global Inc', '+1122334455', 'info@globalinc.com', 'Pending', 3),
('EcoFriendly', '+5544332211', 'eco@friendly.org', 'Willing', 1),
('SkyHigh', '+9988776655', 'hello@skyhigh.com', 'Willing', 2),
('DataDrive', '+1112223333', 'support@datadrive.com', 'Pending', 3),
('Innovate', '+7778889999', 'idea@innovate.co', 'Willing', 1),
('SwiftSystems', '+3334445555', 'tech@swiftsystems.com', 'Not Willing', 2);

-- Add Call History
INSERT INTO call_history (employee_id, customer_id, status, duration, feedback) VALUES 
(1, 1, 'Attended', '5:20', 'Customer is very interested, wants a quote next week.'),
(2, 2, 'Not Reachable', NULL, 'Tried calling twice, no response.'),
(3, 3, 'Attended', '2:45', 'Busy right now, asked to call back on Friday.'),
(1, 4, 'Attended', '8:15', 'Agreed to a physical meeting.'),
(2, 5, 'Attended', '4:30', 'Clarified billing doubts.');
