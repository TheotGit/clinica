const mysql = require('mysql2/promise');
const readline = require('readline');

require('dotenv').config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Usuario a eliminar: ', async (userName) => {
  rl.close();

  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,  // nombre del servicio DB
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: 3306
    });

    const [result] = await connection.query(
      'DELETE FROM usuarios WHERE user_name = ?',
      [userName]
    );

    if (result.affectedRows === 0) {
      console.log(`⚠️  No se encontró el usuario: ${userName}`);
    } else {
      console.log(`✅ Usuario eliminado: ${userName}`);
    }

    await connection.end();
  } catch (err) {
    console.error('❌ Error eliminando usuario:', err.message);
    process.exit(1);
  }
});
