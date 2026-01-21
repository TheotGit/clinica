const express = require('express');
const cors = require('cors');
const app = express();
const turnos = require('./routes/turnos');
const login = require('./routes/login');

app.use(cors());
app.use(express.json());

app.use('/turnos', turnos);
app.use('/login', login);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`API corriendo en http://localhost:${PORT}`);
});
