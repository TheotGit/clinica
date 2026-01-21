const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const readline = require('readline');

require('dotenv').config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function ask(question, hidden = false) {
  if (!hidden) {
    return new Promise(resolve => rl.question(question, resolve));
  }

  return new Promise(resolve => {
    process.stdout.write(question);
    rl.input.on('data', char => {
      char = char + '';
      switch (char) {
        case '\n':
        case '\r':
        case '\u0004':
          rl.output.write('\n');
          break;
        default:
          rl.output.write('*');
          break;
      }
    });
    rl.question('', value => resolve(value));
  });
}

(async () => {
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,  // nombre del servicio DB
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: 3306
    });

    const userName = await ask('Usuario: ');
    const password = await ask('Password: ');
    rl.close();

    const hash = await bcrypt.hash(password, 10);

    await connection.query(
      'INSERT INTO usuarios (user_name, password_hash) VALUES (?, ?)',
      [userName, hash]
    );

    console.log(`\n✅ Usuario creado: ${userName}`);
    await connection.end();
  } catch (err) {
    console.error('\n❌ Error creando usuario:', err.message);
    process.exit(1);
  }
})();
