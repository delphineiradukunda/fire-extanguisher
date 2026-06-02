const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const getDB = require('./db.js');
const { authenticateToken, authorizeRoles } = require('./authMiddleware.js');

const app = express();
const PORT = process.env.PORT || 5000;

// --- CRITICAL MIDDLEWARE SETUP ---
app.use(cors());
app.use(express.json()); // Parses incoming raw JSON payloads

let db;

// --- TOP-LEVEL DATABASE INITIALIZATION & LISTEN ---
(async () => {
    try {
        db = await getDB();
        console.log('MySQL connected cleanly.');
        
        // Starts the server and outputs your precise confirmation message
        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Database connection failed:', error.message);
        process.exit(1); 
    }
})();

// --- AUTHENTICATION ROUTES ---
app.post('/api/auth/register', async (req, res) => {
    if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ message: "Request body is completely empty." });
    }

    const { username, password, role } = req.body;
    
    if (!username || !password || !role) {
        return res.status(400).json({ message: "Missing required fields: username, password, or role." });
    }

    try {
        const [existing] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (existing.length > 0) return res.status(400).json({ message: 'Username already taken' });

        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, hashedPassword, role]);
        res.status(201).json({ message: 'User registered successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (users.length === 0) return res.status(400).json({ message: 'User not found' });

        const user = users[0];
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) return res.status(400).json({ message: 'Invalid password' });

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
        res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- DASHBOARD ANALYTICS ---
app.get('/api/dashboard', authenticateToken, async (req, res) => {
    try {
        const [[{ total }]] = await db.query('SELECT COUNT(*) as total FROM fire_extinguishers');
        const [[{ active }]] = await db.query("SELECT COUNT(*) as active FROM fire_extinguishers WHERE status = 'Active'");
        const [[{ expired }]] = await db.query("SELECT COUNT(*) as expired FROM fire_extinguishers WHERE status = 'Expired'");
        const [[{ maintenance }]] = await db.query("SELECT COUNT(*) as maintenance FROM fire_extinguishers WHERE status = 'Under Maintenance'");
        const [[{ upcomingInspections }]] = await db.query('SELECT COUNT(*) as upcomingInspections FROM inspections WHERE next_inspection >= CURDATE()');
        
        res.json({ total, active, expired, maintenance, upcomingInspections });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- LOCATION MANAGEMENT ---
app.get('/api/locations', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM locations');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// Change this line in your backend file:
app.post('/api/locations', authenticateToken, authorizeRoles('Admin', 'SafetyOfficer', 'User'), async (req, res) => {
    try {
        await db.query('INSERT INTO locations (location_name) VALUES (?)', [req.body.location_name]);
        res.status(201).json({ message: 'Location created' });
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
});
// --- FIRE EXTINGUISHER MANAGEMENT ---
app.get('/api/extinguishers', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT fe.*, l.location_name 
            FROM fire_extinguishers fe 
            LEFT JOIN locations l ON fe.location_id = l.id
        `);
        res.json(rows);
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
});

// Update this line if Safety Officers should also insert extinguishers:
app.post('/api/extinguishers', authenticateToken, authorizeRoles('Admin', 'SafetyOfficer'), async (req, res) => {
    const { extinguisher_code, type, capacity, location_id, manufacture_date, expiry_date, status } = req.body;
    try {
        await db.query(
            'INSERT INTO fire_extinguishers (extinguisher_code, type, capacity, location_id, manufacture_date, expiry_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [extinguisher_code, type, capacity, location_id, manufacture_date, expiry_date, status || 'Active']
        );
        res.status(201).json({ message: 'Extinguisher registered successfully' });
    } catch (err) { 
        res.status(500).json({ error: err.message }); 
    }
});


app.put('/api/extinguishers/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    const { extinguisher_code, type, capacity, location_id, manufacture_date, expiry_date, status } = req.body;
    try {
        await db.query(
            'UPDATE fire_extinguishers SET extinguisher_code=?, type=?, capacity=?, location_id=?, manufacture_date=?, expiry_date=?, status=? WHERE id=?',
            [extinguisher_code, type, capacity, location_id, manufacture_date, expiry_date, status, req.params.id]
        );
        res.json({ message: 'Extinguisher records updated' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/extinguishers/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
    try {
        await db.query('DELETE FROM fire_extinguishers WHERE id = ?', [req.params.id]);
        res.json({ message: 'Extinguisher deleted' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- INSPECTIONS ---
app.get('/api/inspections', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT i.*, fe.extinguisher_code FROM inspections i JOIN fire_extinguishers fe ON i.extinguisher_id = fe.id');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/inspections', authenticateToken, authorizeRoles('Admin', 'SafetyOfficer'), async (req, res) => {
    const { extinguisher_id, inspection_date, inspector_name, remarks, next_inspection } = req.body;
    try {
        await db.query('INSERT INTO inspections (extinguisher_id, inspection_date, inspector_name, remarks, next_inspection) VALUES (?, ?, ?, ?, ?)',
            [extinguisher_id, inspection_date, inspector_name, remarks, next_inspection]);
        res.status(201).json({ message: 'Inspection logged successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- MAINTENANCE ---
app.get('/api/maintenance', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT m.*, fe.extinguisher_code FROM maintenance m JOIN fire_extinguishers fe ON m.extinguisher_id = fe.id');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/maintenance', authenticateToken, authorizeRoles('Admin', 'SafetyOfficer'), async (req, res) => {
    const { extinguisher_id, maintenance_date, description, next_maintenance } = req.body;
    try {
        await db.query('INSERT INTO maintenance (extinguisher_id, maintenance_date, description, next_maintenance) VALUES (?, ?, ?, ?)',
            [extinguisher_id, maintenance_date, description, next_maintenance]);
        res.status(201).json({ message: 'Maintenance logged successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- REFILLS ---
app.get('/api/refills', authenticateToken, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT r.*, fe.extinguisher_code FROM refills r JOIN fire_extinguishers fe ON r.extinguisher_id = fe.id');
        res.json(rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/refills', authenticateToken, authorizeRoles('Admin', 'SafetyOfficer'), async (req, res) => {
    const { extinguisher_id, refill_date, next_refill_date } = req.body;
    try {
        await db.query('INSERT INTO refills (extinguisher_id, refill_date, next_refill_date) VALUES (?, ?, ?)',
            [extinguisher_id, refill_date, next_refill_date]);
        res.status(201).json({ message: 'Refill logged successfully' });
    } catch (err) { res.status(500).json({ error: err.message }); }
});