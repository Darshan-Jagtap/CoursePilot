const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { pool, withTransaction } = require("../config/db");

async function initDatabase() {
  const sqlDir = path.join(__dirname, "..", "..", "sql");
  const schemaSql = fs.readFileSync(path.join(sqlDir, "schema.sql"), "utf8");
  const proceduresSql = fs.readFileSync(path.join(sqlDir, "procedures.sql"), "utf8");
  const seedSql = fs.readFileSync(path.join(sqlDir, "seed.sql"), "utf8");

  console.log("Running schema.sql...");
  await pool.query(schemaSql);

  console.log("Running procedures.sql...");
  await pool.query(proceduresSql);

  console.log("Seeding courses & students...");
  await pool.query(seedSql);

  console.log("Seeding RBAC demo accounts (admin & student)...");
  await withTransaction(async (client) => {
    const adminHash = await bcrypt.hash("Admin@123", 10);
    await client.query(
      `UPDATE users SET email = $1 WHERE email = 'admin@sciqus.edu'`,
      ["admin@coursepilot.edu"]
    );
    await client.query(
      `INSERT INTO users (full_name, email, password_hash, role, student_id)
       VALUES ($1, $2, $3, 'admin', NULL)
       ON CONFLICT (email) DO NOTHING`,
      ["System Administrator", "admin@coursepilot.edu", adminHash]
    );

    const aaravRes = await client.query(
      "SELECT student_id, first_name, last_name, email FROM students WHERE email = $1",
      ["aarav@example.com"]
    );

    if (aaravRes.rowCount > 0) {
      const aarav = aaravRes.rows[0];
      const studentHash = await bcrypt.hash("Student@123", 10);
      await client.query(
        `INSERT INTO users (full_name, email, password_hash, role, student_id)
         VALUES ($1, $2, $3, 'student', $4)
         ON CONFLICT (email) DO NOTHING`,
        [`${aarav.first_name} ${aarav.last_name}`, aarav.email, studentHash, aarav.student_id]
      );
    }
  });

  console.log("Database initialization completed successfully.");
}

if (require.main === module) {
  initDatabase()
    .then(() => pool.end())
    .catch(async (err) => {
      console.error("Database initialization failed:", err);
      await pool.end();
      process.exit(1);
    });
}

module.exports = initDatabase;
