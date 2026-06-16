const { open } = require("sqlite");
const sqlite3 = require("sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "database.db");

const initializeDB = async () => {
  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS client(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT,
      password TEXT,
      role TEXT
    );

    CREATE TABLE IF NOT EXISTS vehicle(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      model TEXT,
      rate INTEGER,
      status TEXT
    );

    CREATE TABLE IF NOT EXISTS order_history(
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      vehicle_id INTEGER,
      start_date TEXT,
      end_date TEXT,
      status TEXT,
      rate INTEGER,
      FOREIGN KEY(user_id) REFERENCES client(id),
      FOREIGN KEY(vehicle_id) REFERENCES vehicle(id)
    );
  `);

  return db;
};


module.exports = initializeDB;