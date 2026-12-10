require("dotenv").config({ quiet: true });

const app = require("./app");
const { pool } = require("./config/db");

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await pool.query("SELECT 1");
    console.log("PostgreSQL (Supabase) connected successfully");

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      console.log(`Swagger API Docs available at http://localhost:${PORT}/api/docs`);
    });
  } catch (error) {
    console.error("Unable to start server:", error.message);
    process.exit(1);
  }
}

if (require.main === module && process.env.VERCEL !== "1") {
  startServer();
}

module.exports = app;
