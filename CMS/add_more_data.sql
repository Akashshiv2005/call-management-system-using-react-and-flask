-- =========================================================
-- CMS - Additional Sample Data
-- Run this in phpMyAdmin to populate dashboard with more records
-- =========================================================
USE cms_db;

-- ── 1. More Teams ─────────────────────────────────────────
INSERT INTO teams (name, manager_id) VALUES
('Team C', 2),
('Team D', 3);

-- ── 2. More Employee Users (role_id = 3) ──────────────────
INSERT INTO users (username, password, role_id) VALUES
('arjun_emp',    'emp123', 3),
('divya_emp',    'emp123', 3),
('ravi_emp',     'emp123', 3),
('sneha_emp',    'emp123', 3),
('vikram_emp',   'emp123', 3),
('meena_emp',    'emp123', 3),
('anand_emp',    'emp123', 3),
('lakshmi_emp',  'emp123', 3);

-- ── 3. Add Employees (link to users + teams) ──────────────
-- Get user IDs by selecting after insert; adjust if needed
-- Assuming users table auto-increment, new users start after id=6
INSERT INTO employees (user_id, team_id, name, phone) VALUES
(7,  1, 'Arjun',    '9001112222'),
(8,  1, 'Divya',    '9002223333'),
(9,  2, 'Ravi',     '9003334444'),
(10, 2, 'Sneha',    '9004445555'),
(11, 3, 'Vikram',   '9005556666'),
(12, 3, 'Meena',    '9006667777'),
(13, 4, 'Anand',    '9007778888'),
(14, 4, 'Lakshmi',  '9008889999');

-- ── 4. More Customers ─────────────────────────────────────
INSERT INTO customers (name, phone, email, status, assigned_employee_id) VALUES
-- Willing
('BrightFuture Ltd',    '+9100011001', 'contact@brightfuture.com',   'Willing',      1),
('NovaTech',            '+9100022002', 'hello@novatech.io',           'Willing',      2),
('PrimeEdge Corp',      '+9100033003', 'info@primeedge.com',         'Willing',      3),
('GreenLeaf Org',       '+9100044004', 'info@greenleaf.org',          'Willing',      4),
('StarLink Systems',    '+9100055005', 'biz@starlink.net',            'Willing',      5),
('BlueSky Ventures',    '+9100066006', 'info@bluesky.vc',             'Willing',      1),
('SilverLine Ind',      '+9100077007', 'support@silverline.in',       'Willing',      2),
('AlphaWave',           '+9100088008', 'team@alphawave.ai',           'Willing',      3),
-- Not Willing
('IronHills Corp',      '+9200011001', 'contact@ironhills.com',       'Not Willing',  4),
('RedRock Pvt',         '+9200022002', 'admin@redrock.pvt',           'Not Willing',  5),
('DarkMatter Tech',     '+9200033003', 'info@darkmatter.tech',        'Not Willing',  1),
('StoneBridge Ltd',     '+9200044004', 'hello@stonebridge.com',       'Not Willing',  2),
-- Pending
('Nexus Dynamics',      '+9300011001', 'biz@nexusdyn.com',            'Pending',      3),
('OmniForce Inc',       '+9300022002', 'info@omniforce.com',         'Pending',      4),
('CloudNine',           '+9300033003', 'contact@cloudnine.io',        'Pending',      5),
('TerraBase',           '+9300044004', 'info@terrabase.co',           'Pending',      1),
('FuelRocket',          '+9300055005', 'connect@fuelrocket.com',      'Pending',      2),
('ArcLight',            '+9300066006', 'hello@arclight.in',           'Pending',      3),
('SpeedForce',          '+9300077007', 'hi@speedforce.net',           'Pending',      4),
('ZenithGlobal',        '+9300088008', 'zen@zenithglobal.org',        'Pending',      5),
-- More Willing
('SolarPeak',           '+9400011001', 'energy@solarpeak.com',        'Willing',      2),
('QuantumSoft',         '+9400022002', 'dev@quantumsoft.io',          'Willing',      3),
('MindBridge AI',       '+9400033003', 'ai@mindbridge.co',            'Willing',      4),
('PeakFlow Inc',        '+9400044004', 'ops@peakflow.com',            'Willing',      5);

-- ── 5. More Call History ──────────────────────────────────
INSERT INTO call_history (employee_id, customer_id, status, duration, feedback, call_date) VALUES
(1, 2,  'Attended',      '3:10', 'Interested in premium plan, follow up Monday.',   '2026-02-18 09:00:00'),
(2, 3,  'Attended',      '6:45', 'Needs board approval, will confirm by EOD.',       '2026-02-18 09:30:00'),
(3, 4,  'Not Attended',  NULL,   'Line busy. Try again afternoon.',                  '2026-02-18 10:00:00'),
(4, 5,  'Attended',      '4:20', 'Wants demo session next week.',                    '2026-02-18 10:30:00'),
(5, 6,  'Not Reachable', NULL,   'Out of coverage area.',                            '2026-02-18 11:00:00'),
(1, 7,  'Attended',      '7:00', 'Signed letter of intent.',                         '2026-02-18 11:30:00'),
(2, 8,  'Attended',      '5:15', 'Price negotiation ongoing.',                       '2026-02-18 12:00:00'),
(3, 1,  'Attended',      '2:30', 'Renewal confirmed.',                               '2026-02-19 09:00:00'),
(4, 2,  'Not Attended',  NULL,   'No answer.',                                       '2026-02-19 09:30:00'),
(5, 3,  'Attended',      '3:55', 'Sent proposal via email.',                         '2026-02-19 10:00:00'),
(1, 9,  'Attended',      '5:40', 'Declined, too expensive. Offered discount.',       '2026-02-19 10:30:00'),
(2, 10, 'Not Reachable', NULL,   'Switched off.',                                    '2026-02-19 11:00:00'),
(3, 11, 'Attended',      '2:15', 'Not interested at this time.',                     '2026-02-19 11:30:00'),
(4, 12, 'Attended',      '4:00', 'Requested product brochure.',                     '2026-02-19 12:00:00'),
(5, 13, 'Attended',      '6:10', 'In discussion with management.',                   '2026-02-19 14:00:00'),
(1, 14, 'Not Attended',  NULL,   'Call dropped.',                                    '2026-02-20 09:00:00'),
(2, 15, 'Attended',      '3:30', 'Asked for 2-week trial period.',                   '2026-02-20 09:30:00'),
(3, 16, 'Attended',      '5:50', 'Interested, awaiting budget approval.',            '2026-02-20 10:00:00'),
(4, 17, 'Not Reachable', NULL,   'Traveling, call next week.',                      '2026-02-20 10:30:00'),
(5, 18, 'Attended',      '4:45', 'Follow-up scheduled for Thursday.',                '2026-02-20 11:00:00');
