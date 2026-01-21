const mysql = require('mysql2/promise');

require('dotenv').config();

(async () => {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,  // nombre del servicio DB
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: 3306
    });

    const [rows] = await connection.query(
      'SELECT id, user_name, created_at FROM usuarios ORDER BY id ASC'
    );

    if (rows.length === 0) {
      console.log('⚠️  No hay usuarios cargados todavía.');
    } else {
      console.table(rows);
    }

    await connection.end();
  } catch (err) {
    console.error('❌ Error listando usuarios:', err.message);
    process.exit(1);
  }
})();
