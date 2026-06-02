const mysql = require('mysql2/promise');
const path = require('path');

// Load environment variables safely
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

let connection;

async function getDB() {
    if (!connection) {
        const dbHost = process.env.DB_HOST || 'localhost';
        const dbUser = process.env.DB_USER || 'root';
        const dbName = process.env.DB_NAME || 'fire_db';
        
        // Explicitly set the password to an empty string with no password check
        const dbPass = ''; 

        connection = await mysql.createConnection({
            host: dbHost,
            user: dbUser,
            password: dbPass,
            database: dbName
        });
    }
    return connection;
}

module.exports = getDB;