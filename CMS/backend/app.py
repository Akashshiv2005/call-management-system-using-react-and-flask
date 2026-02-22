from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
from datetime import datetime

app = Flask(__name__)
CORS(app)

# Database Configuration
db_config = {
    'host': 'localhost',
    'user': 'root',
    'password': '',
    'database': 'cms_db'
}

def get_db_connection():
    return mysql.connector.connect(**db_config)

@app.route('/')
def home():
    return jsonify({"message": "CMS Backend API is running!"})

# --- AUTH ROUTES ---

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    role_name = data.get('role')

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    query = """
        SELECT u.id, u.username, r.role_name as role
        FROM users u
        JOIN roles r ON u.role_id = r.id
        WHERE u.username = %s AND u.password = %s AND r.role_name = %s
    """
    cursor.execute(query, (username, password, role_name))
    user = cursor.fetchone()
    
    cursor.close()
    conn.close()

    if user:
        return jsonify({
            "status": "success",
            "user": user
        })
    else:
        return jsonify({
            "status": "error",
            "message": "Invalid username, password, or role"
        }), 401

# --- DASHBOARD DATA ROUTES ---

@app.route('/api/ceo/dashboard', methods=['GET'])
def get_ceo_dashboard():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    # 1. Summary stats
    cursor.execute("SELECT status, COUNT(*) as count FROM customers GROUP BY status")
    stats = {row['status']: row['count'] for row in cursor.fetchall()}
    
    # 2. Teams with manager info
    cursor.execute("""
        SELECT t.id, t.name, u.username as manager
        FROM teams t
        LEFT JOIN users u ON t.manager_id = u.id
    """)
    teams_raw = cursor.fetchall()
    teams = []
    for t in teams_raw:
        teams.append({'id': t['id'], 'name': t['name'], 'manager': t['manager'], 'performance': 85})

    # 3. All customers with assigned employee name
    cursor.execute("""
        SELECT c.id, c.name, c.phone, c.email, c.status, e.name as employee
        FROM customers c
        LEFT JOIN employees e ON c.assigned_employee_id = e.id
    """)
    customers = cursor.fetchall()

    # 4. All managers with team and performance
    cursor.execute("""
        SELECT u.id, u.username as name, t.name as team
        FROM users u
        JOIN roles r ON u.role_id = r.id
        LEFT JOIN teams t ON t.manager_id = u.id
        WHERE r.role_name = 'Manager'
    """)
    managers_raw = cursor.fetchall()
    managers = [{'id': m['id'], 'name': m['name'], 'team': m['team'], 'conversion': '75%', 'performance': 80} for m in managers_raw]

    # 5. All employees
    cursor.execute("""
        SELECT e.id, e.name, u.username, e.phone, t.id as team_id, e.team_id as team_fk
        FROM employees e
        JOIN users u ON e.user_id = u.id
        LEFT JOIN teams t ON e.team_id = t.id
    """)
    employees = [[r['id'], r['name'], r['username'], r['phone'], r['team_id'], r['team_fk']] for r in cursor.fetchall()]

    # 6. Call History
    cursor.execute("""
        SELECT h.id, e.name as employee, c.name as customer, h.status, h.call_date, h.feedback
        FROM call_history h
        JOIN employees e ON h.employee_id = e.id
        JOIN customers c ON h.customer_id = c.id
        ORDER BY h.call_date DESC
    """)
    history = [[r['id'], r['employee'], r['customer'], r['status'], str(r['call_date']), r['feedback']] for r in cursor.fetchall()]

    cursor.close()
    conn.close()
    
    return jsonify({
        "summary": {
            "total": sum(stats.values()),
            "willing": stats.get('Willing', 0),
            "not_willing": stats.get('Not Willing', 0),
            "pending": stats.get('Pending', 0)
        },
        "teams": teams,
        "customers": customers,
        "managers": managers,
        "employees": employees,
        "history": history
    })

@app.route('/api/mgr/dashboard', methods=['GET'])
def get_mgr_dashboard():
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    
    # 1. Employees list
    cursor.execute("""
        SELECT e.id, e.name, u.username, e.phone, t.name as team_name
        FROM employees e
        JOIN users u ON e.user_id = u.id
        LEFT JOIN teams t ON e.team_id = t.id
    """)
    employees = cursor.fetchall()
    
    # 2. Teams list
    cursor.execute("SELECT * FROM teams")
    teams = cursor.fetchall()
    
    # 3. Customer stats
    cursor.execute("SELECT status, COUNT(*) as count FROM customers GROUP BY status")
    customer_stats = {row['status']: row['count'] for row in cursor.fetchall()}
    
    # 4. All customers with assigned employee name
    cursor.execute("""
        SELECT c.id, c.name, c.phone, c.email, c.status, e.name as employee
        FROM customers c
        LEFT JOIN employees e ON c.assigned_employee_id = e.id
    """)
    customers = cursor.fetchall()
    
    cursor.close()
    conn.close()
    
    return jsonify({
        "employees": employees,
        "teams": teams,
        "stats": customer_stats,
        "customers": customers
    })

@app.route('/api/emp/dashboard/<int:user_id>', methods=['GET'])
def get_emp_dashboard(user_id):
    conn   = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # ── Resolve user_id → employee row ──────────────────────────
    cursor.execute("SELECT id FROM employees WHERE user_id = %s", (user_id,))
    emp_row = cursor.fetchone()
    if not emp_row:
        cursor.close(); conn.close()
        return jsonify({"customers": [], "history": [], "stats": {
            "total": 0, "attended": 0, "not_attended": 0,
            "not_reachable": 0, "total_assigned": 0, "avg_duration": 0
        }})
    emp_id = emp_row['id']   # ← correct employees.id

    # 1. All assigned customers (not just Pending — show all so list isn't empty after save)
    cursor.execute("""
        SELECT * FROM customers
        WHERE assigned_employee_id = %s
    """, (emp_id,))
    customers = cursor.fetchall()

    # 2. Call History for this employee
    cursor.execute("""
        SELECT h.id, h.customer_id, c.name, c.phone, h.status, h.duration, h.feedback,
               h.call_date as date
        FROM call_history h
        JOIN customers c ON h.customer_id = c.id
        WHERE h.employee_id = %s
        ORDER BY h.call_date DESC
    """, (emp_id,))
    history = cursor.fetchall()

    # 3. Today's performance stats
    today = datetime.now().strftime('%Y-%m-%d')
    cursor.execute("""
        SELECT status, COUNT(*) as count
        FROM call_history
        WHERE employee_id = %s AND DATE(call_date) = %s
        GROUP BY status
    """, (emp_id, today))
    daily = {row['status']: row['count'] for row in cursor.fetchall()}

    # 4. Average call duration (in minutes, today)
    cursor.execute("""
        SELECT duration FROM call_history
        WHERE employee_id = %s AND DATE(call_date) = %s
          AND duration IS NOT NULL AND duration != ''
    """, (emp_id, today))
    dur_rows = cursor.fetchall()
    avg_dur = 0
    if dur_rows:
        total_secs = 0
        for r in dur_rows:
            parts = str(r['duration']).split(':')
            try:
                if len(parts) == 2:
                    total_secs += int(parts[0]) * 60 + int(parts[1])
                elif len(parts) == 1:
                    total_secs += int(parts[0])
            except: pass
        avg_dur = round(total_secs / 60 / len(dur_rows), 1)

    # 5. Completed tasks (customers marked Willing by this employee)
    cursor.execute("""
        SELECT COUNT(*) as cnt FROM customers
        WHERE assigned_employee_id = %s AND status = 'Willing'
    """, (emp_id,))
    completed_count = cursor.fetchone()['cnt']

    cursor.close()
    conn.close()

    return jsonify({
        "customers":  [dict(r) for r in customers],
        "history":    [dict(r) for r in history],
        "stats": {
            "total":          sum(daily.values()),
            "willing":        daily.get('Willing', 0),
            "not_interested": daily.get('Not Interested', 0),
            "not_reachable":  daily.get('Not Reachable', 0),
            "total_assigned": len(customers),
            "avg_duration":   avg_dur,
            "completed":      completed_count
        }
    })

# --- MANAGEMENT & ACTION ROUTES ---

@app.route('/api/save-call', methods=['POST'])
def save_call():
    data = request.json
    user_id  = data.get('employee_id')   # this is users.id from the front-end
    cust_id  = data.get('customer_id')
    status   = data.get('status')
    duration = data.get('duration')
    feedback = data.get('feedback')

    conn   = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # ── Resolve users.id → employees.id ──────────────────────────
    cursor.execute("SELECT id FROM employees WHERE user_id = %s", (user_id,))
    emp_row = cursor.fetchone()
    if not emp_row:
        cursor.close(); conn.close()
        return jsonify({"status": "error", "message": "Employee not found"}), 404
    emp_id = emp_row['id']

    cursor = conn.cursor()
    # 1. Update Customer status
    cursor.execute("UPDATE customers SET status = %s WHERE id = %s", (status, cust_id))

    # 2. Insert into Call History with correct employees.id
    cursor.execute("""
        INSERT INTO call_history (employee_id, customer_id, status, duration, feedback)
        VALUES (%s, %s, %s, %s, %s)
    """, (emp_id, cust_id, status, duration, feedback))

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({"status": "success", "message": "Call saved successfully"})

@app.route('/api/create-employee', methods=['POST'])
def create_employee():
    data = request.json
    name = data.get('name')
    username = data.get('username')
    password = data.get('password') # Use 'emp123' for setup
    phone = data.get('phone')
    team_id = data.get('team_id')

    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 1. Create User
    cursor.execute("INSERT INTO users (username, password, role_id) VALUES (%s, %s, 3)", (username, password))
    user_id = cursor.lastrowid
    
    # 2. Create Employee
    cursor.execute("""
        INSERT INTO employees (user_id, team_id, name, phone)
        VALUES (%s, %s, %s, %s)
    """, (user_id, team_id, name, phone))
    
    conn.commit()
    cursor.close()
    conn.close()
    
    return jsonify({"status": "success", "message": "Employee created successfully"})

# --- MANAGER MANAGEMENT ROUTES ---

@app.route('/api/add-customer', methods=['POST'])
def add_customer():
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            INSERT IGNORE INTO customers (name, phone, email, status, assigned_employee_id)
            VALUES (%s, %s, %s, 'Pending', NULL)
        """, (data.get('name'), data.get('phone'), data.get('email')))
        if cursor.rowcount == 0:
            return jsonify({"status": "error", "message": "Customer with this phone already exists!"}), 400
        conn.commit()
        return jsonify({"status": "success", "message": "Customer added!"})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/add-team', methods=['POST'])
def add_team():
    data = request.json
    manager_id = data.get('manager_id')  # logged-in manager's user id
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("INSERT INTO teams (name, manager_id) VALUES (%s, %s)", (data.get('name'), manager_id))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"status": "success", "message": "Team created!"})

@app.route('/api/assign-team-member', methods=['POST'])
def assign_team_member():
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE employees SET team_id = %s WHERE id = %s", (data.get('team_id'), data.get('employee_id')))
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"status": "success", "message": "Employee assigned to team!"})

@app.route('/api/reassign-customer', methods=['POST'])
def reassign_customer():
    data = request.json
    # Get first employee in the new team to assign to
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id FROM employees WHERE team_id = %s LIMIT 1", (data.get('team_id'),))
    emp = cursor.fetchone()
    if emp:
        cursor.execute("UPDATE customers SET assigned_employee_id = %s WHERE id = %s", (emp['id'], data.get('customer_id')))
        conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"status": "success", "message": "Customer reassigned!"})

@app.route('/api/manual-assign', methods=['POST'])
def manual_assign():
    """Assign all CSV customers to a single specific employee chosen by manager."""
    data        = request.json
    employee_id = data.get('employee_id')
    customers   = data.get('customers', [])

    if not customers:
        return jsonify({'status': 'error', 'message': 'No customer data'}), 400
    if not employee_id:
        return jsonify({'status': 'error', 'message': 'No employee selected'}), 400

    conn   = get_db_connection()
    cursor = conn.cursor()
    inserted = 0
    for cust in customers:
        cursor.execute("""
            INSERT IGNORE INTO customers (name, phone, email, status, assigned_employee_id)
            VALUES (%s, %s, %s, 'Pending', %s)
        """, (cust.get('name'), cust.get('phone'), cust.get('email'), employee_id))
        inserted += cursor.rowcount

    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'status': 'success', 'message': f'{inserted} new customers assigned to selected employee (duplicates skipped)'})

@app.route('/api/assign-to-manager', methods=['POST'])
def assign_to_manager():
    """Save CSV customers to manager's team but do NOT distribute to individual employees."""
    data       = request.json
    manager_id = data.get('manager_id')
    customers  = data.get('customers', [])

    if not customers:
        return jsonify({'status': 'error', 'message': 'No customer data'}), 400

    # Resolve manager's team
    conn   = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT id FROM teams WHERE manager_id = %s LIMIT 1", (manager_id,))
    team_row = cursor.fetchone()
    team_id  = team_row['id'] if team_row else None

    inserted = 0
    cursor = conn.cursor()
    for cust in customers:
        cursor.execute("""
            INSERT IGNORE INTO customers (name, phone, email, status, assigned_employee_id)
            VALUES (%s, %s, %s, 'Pending', NULL)
        """, (cust.get('name'), cust.get('phone'), cust.get('email')))
        inserted += cursor.rowcount

    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({'status': 'success', 'message': f'{inserted} new customers assigned to manager\'s team (duplicates skipped)'})

@app.route('/api/upload-assign', methods=['POST'])
def upload_assign():
    data = request.json
    manager_id = data.get('manager_id')   # user id of the manager
    customers  = data.get('customers', []) # list of {name, phone, email}

    if not customers:
        return jsonify({'status': 'error', 'message': 'No customer data'}), 400

    conn   = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # Find employees belonging to this manager's team
    cursor.execute("""
        SELECT e.id FROM employees e
        JOIN teams t ON e.team_id = t.id
        WHERE t.manager_id = %s
    """, (manager_id,))
    emp_rows = cursor.fetchall()
    emp_ids  = [r['id'] for r in emp_rows]

    # Round-robin assignment; if no employees found, leave NULL
    inserted = 0
    for i, cust in enumerate(customers):
        emp_id = emp_ids[i % len(emp_ids)] if emp_ids else None
        cursor.execute("""
            INSERT IGNORE INTO customers (name, phone, email, status, assigned_employee_id)
            VALUES (%s, %s, %s, 'Pending', %s)
        """, (cust.get('name'), cust.get('phone'), cust.get('email'), emp_id))
        inserted += cursor.rowcount

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({'status': 'success', 'message': f'{inserted} new customers assigned (duplicates skipped)!'})

@app.route('/api/global-auto-assign', methods=['POST'])
def global_auto_assign():
    data = request.json
    customers = data.get('customers', [])

    if not customers:
        return jsonify({'status': 'error', 'message': 'No customer data'}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    # 1. Get all managers and their employees
    cursor.execute("""
        SELECT u.id as mgr_id, e.id as emp_id
        FROM users u
        JOIN roles r ON u.role_id = r.id
        LEFT JOIN teams t ON t.manager_id = u.id
        LEFT JOIN employees e ON e.team_id = t.id
        WHERE r.role_name = 'Manager'
    """)
    rows = cursor.fetchall()
    
    # Structure: {mgr_id: [emp_id1, emp_id2, ...]}
    mgr_map = {}
    for r in rows:
        mgr_id = r['mgr_id']
        if mgr_id not in mgr_map: mgr_map[mgr_id] = []
        if r['emp_id']: mgr_map[mgr_id].append(r['emp_id'])

    mgr_ids = list(mgr_map.keys())
    if not mgr_ids:
        conn.close()
        return jsonify({'status': 'error', 'message': 'No managers found'}), 404

    # 2. Round-Robin Assignment
    processed = 0
    cursor = conn.cursor()
    for i, cust in enumerate(customers):
        # Pick manager
        mid = mgr_ids[i % len(mgr_ids)]
        emps = mgr_map[mid]
        
        # Pick employee within that manager's team (round-robin)
        emp_id = None
        if emps:
            emp_id = emps[i % len(emps)]

        cursor.execute("""
            INSERT INTO customers (name, phone, email, status, assigned_employee_id)
            VALUES (%s, %s, %s, 'Pending', %s)
            ON DUPLICATE KEY UPDATE 
                assigned_employee_id = VALUES(assigned_employee_id),
                status = 'Pending'
        """, (cust.get('name'), cust.get('phone'), cust.get('email'), emp_id))
        processed += 1

    conn.commit()
    cursor.close()
    conn.close()

    return jsonify({'status': 'success', 'message': f'{processed} customers distributed across all managers and employees!'})


@app.route('/api/mgr/assigned-tasks', methods=['GET'])
def get_mgr_assigned_tasks():
    manager_id = request.args.get('manager_id')
    conn   = get_db_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("""
        SELECT c.id, c.name, c.phone, c.email, c.status,
               e.name AS employee, t.name AS team
        FROM customers c
        LEFT JOIN employees e ON c.assigned_employee_id = e.id
        LEFT JOIN teams t ON e.team_id = t.id
        WHERE t.manager_id = %s
        ORDER BY c.id DESC
    """, (manager_id,))
    tasks = cursor.fetchall()
    cursor.close()
    conn.close()
    return jsonify({'tasks': tasks})

@app.route('/api/clear-history', methods=['POST'])
def clear_history():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM call_history")
    conn.commit()
    cursor.close()
    conn.close()
    return jsonify({"status": "success", "message": "Call history cleared!"})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
