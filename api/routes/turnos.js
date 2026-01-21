const express = require('express');
const router = express.Router();
const db = require('../db');
const authenticateToken = require('../middleware/auth');

// ------------------ LISTAR TURNOS CON PAGINACIÓN ------------------
router.get('/', authenticateToken, async (req, res) => {
  try {
    let page = parseInt(req.query.page) || 0;
    let pageSize = parseInt(req.query.pageSize) || 10;
    const offset = page * pageSize;
    const soloHoy = req.query.hoy === 'true';

    let sql = `
      SELECT 
        c.id,
        p.cedula,
        p.nombre,
        p.apellido,
        c.fecha,
        COALESCE(t.descripcion, '') AS descripcion,
        c.asiste,
        c.paga,
        c.valor AS monto,
        c.cancelado
      FROM citas c
      JOIN pacientes p ON c.id_paciente = p.id
      LEFT JOIN tratamientos t ON t.id_cita = c.id
      WHERE c.cancelado = 0
    `;

    let params = [];
    let today;

    if (soloHoy) {
      sql += ` AND DATE(c.fecha) = ?`; // 🔹 corregido: AND en vez de WHERE
      today = new Date().toISOString().slice(0, 10);
      params.push(today);
    }

    sql += ` ORDER BY c.fecha ASC LIMIT ? OFFSET ?`;
    params.push(pageSize, offset);

    // 🔹 LOG PARA DEBUG
    console.log('soloHoy:', soloHoy, 'today:', today, 'params:', params);

    const [results] = await db.query(sql, params);

    res.json(results);
  } catch (err) {
    console.error('Error en la consulta de turnos:', err);
    res.status(500).json({ error: 'Error interno' });
  }
});





// ------------------ BUSCAR TURNOS POR CÉDULA O NOMBRE/APELLIDO CON PAGINACIÓN ------------------
router.get('/buscar', authenticateToken, async (req, res) => {
  const search = req.query.search; 
  if (!search) return res.status(400).json({ error: 'Falta el parámetro de búsqueda' });

  const soloHoy = req.query.hoy === 'true';
  let page = parseInt(req.query.page) || 0;
  let pageSize = parseInt(req.query.pageSize) || 10;
  const offset = page * pageSize;

  try {
    let sql = `
      SELECT 
        c.id,
        p.cedula,
        p.nombre,
        p.apellido,
        c.fecha,
        COALESCE(t.descripcion, '') AS descripcion,
        c.asiste,
        c.paga,
        c.valor AS monto
      FROM citas c
      JOIN pacientes p ON c.id_paciente = p.id
      LEFT JOIN tratamientos t ON t.id_cita = c.id
      WHERE (p.cedula LIKE ? OR p.nombre LIKE ? OR p.apellido LIKE ?)
    `;

    let params = [`%${search}%`, `%${search}%`, `%${search}%`];

    if (soloHoy) {
      sql += ` AND DATE(c.fecha) = ?`;
      const today = new Date().toISOString().slice(0, 10);
      params.push(today);
    }

    sql += ` ORDER BY c.fecha DESC LIMIT ? OFFSET ?`;
    params.push(pageSize, offset);

    const [results] = await db.query(sql, params);
    res.json(results);
  } catch (err) {
    console.error('Error en la consulta de búsqueda:', err);
    res.status(500).json({ error: 'Error interno' });
  }
});




// ------------------ AGREGAR TURNO ------------------
router.post('/', authenticateToken, async (req, res) => {
  const { cedula, nombre, apellido, fecha, descripcion, monto } = req.body;

  if (!cedula || !nombre || !apellido || !fecha) {
    return res.status(400).json({ error: 'Faltan datos obligatorios' });
  }

  const connection = await db.getConnection(); // obtenemos conexión del pool
  try {
    await connection.beginTransaction();

    // Verificar si el paciente ya existe
    const [pacientes] = await connection.query('SELECT id FROM pacientes WHERE cedula = ?', [cedula]);
    let pacienteId;
    if (pacientes.length > 0) {
      pacienteId = pacientes[0].id;
    } else {
      const [insertPaciente] = await connection.query(
        'INSERT INTO pacientes (cedula, nombre, apellido) VALUES (?, ?, ?)',
        [cedula, nombre, apellido]
      );
      pacienteId = insertPaciente.insertId;
    }

    // Insertar cita
    const [insertCita] = await connection.query(
      'INSERT INTO citas (id_paciente, fecha, valor, paga, asiste) VALUES (?, ?, ?, 0, 0)',
      [pacienteId, fecha, monto || 0]
    );
    const citaId = insertCita.insertId;

    // Insertar tratamiento si hay descripción
    if (descripcion && descripcion.trim() !== '') {
      await connection.query(
        'INSERT INTO tratamientos (id_cita, descripcion) VALUES (?, ?)',
        [citaId, descripcion]
      );
    }

    await connection.commit();
    res.json({ id: citaId, message: descripcion ? 'Turno agregado con tratamiento' : 'Turno agregado sin tratamiento' });

  } catch (err) {
    await connection.rollback();
    console.error('Error al agregar turno:', err);
    res.status(500).json({ error: 'Error interno' });

  } finally {
    connection.release(); // siempre liberamos la conexión
  }
});


// ------------------ ACTUALIZAR ASISTENCIA/PAGO ------------------
router.patch('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { asiste, paga } = req.body;

  try {
    if (asiste) {
      await db.query('UPDATE citas SET asiste = 1 WHERE id = ? AND asiste = 0', [id]);
    }

    if (paga) {
      await db.query('UPDATE citas SET paga = 1 WHERE id = ? AND paga = 0', [id]);
    }

    res.json({ message: 'Asistencia y/o pago actualizados' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error interno' });
  }
});

// ------------------ ACTUALIZAR MONTO Y DESCRIPCIÓN ------------------
router.patch('/:id/monto-descripcion', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { monto, descripcion } = req.body;

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    // actualizar valor en citas
    await connection.query(
      'UPDATE citas SET valor = ? WHERE id = ?',
      [monto, id]
    );

    // revisar si ya existe tratamiento
    const [tratamiento] = await connection.query(
      'SELECT id FROM tratamientos WHERE id_cita = ?',
      [id]
    );

    if (tratamiento.length > 0) {
      // actualizar
      await connection.query(
        'UPDATE tratamientos SET descripcion = ? WHERE id_cita = ?',
        [descripcion, id]
      );
    } else {
      // insertar
      if (descripcion && descripcion.trim() !== '') {
        await connection.query(
          'INSERT INTO tratamientos (id_cita, descripcion) VALUES (?, ?)',
          [id, descripcion]
        );
      }
    }

    await connection.commit();
    res.json({ message: 'Monto y descripción actualizados correctamente' });

  } catch (err) {
    await connection.rollback();
    console.error("Error al actualizar monto/descripcion:", err);
    res.status(500).json({ error: 'Error interno al actualizar monto/descripcion' });
  } finally {
    connection.release();
  }
});


// ------------------ LISTAR PACIENTES POR CÉDULA (AUTOCOMPLETADO) ------------------
router.get('/pacientes/buscar/:cedula', authenticateToken, async (req, res) => {
  const { cedula } = req.params;

  try {
    const [results] = await db.query(
  'SELECT id, nombre, apellido, cedula FROM pacientes WHERE cedula LIKE ? ORDER BY cedula ASC LIMIT 50',
  [`${cedula}%`]  // empieza con lo que el usuario escribe
  );

    res.json(results);
  } catch (err) {
    console.error('Error al buscar paciente:', err);
    res.status(500).json({ error: 'Error interno' });
  }
});

// ------------------ HORARIOS OCUPADOS POR FECHA ------------------
router.get('/horarios/:fecha', authenticateToken, async (req, res) => {
  const { fecha } = req.params; // formato YYYY-MM-DD
  const todosHorarios = [];
  for (let h = 8; h <= 19; h++) {
    for (let m = 0; m < 60; m += 15) {
      todosHorarios.push(`${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`);
    }
  }

  try {
    const [ocupados] = await db.query(
  'SELECT DATE_FORMAT(fecha, "%H:%i") AS hora FROM citas WHERE DATE(fecha) = ? AND cancelado = 0',
  [fecha]
);


    const ocupadosSet = new Set(ocupados.map(o => o.hora));

    const horarios = todosHorarios.map(h => ({
      hora: h,
      ocupado: ocupadosSet.has(h)
    }));

    res.json(horarios);
  } catch(err) {
    console.error(err);
    res.status(500).json({ error: 'Error interno' });
  }
});


// Obtener turnos activos de una fecha específica con toda la info
router.get('/fecha/:fecha', authenticateToken, async (req, res) => {
  const { fecha } = req.params; // formato YYYY-MM-DD

  try {
    const [turnos] = await db.query(`
      SELECT 
        c.id,
        p.cedula AS cedula,
        p.nombre AS nombre,
        p.apellido AS apellido,
        c.fecha AS fecha,
        COALESCE(t.descripcion, '') AS descripcion,
        c.asiste,
        c.paga,
        c.valor AS monto,
        c.cancelado
      FROM citas c
      JOIN pacientes p ON c.id_paciente = p.id
      LEFT JOIN tratamientos t ON t.id_cita = c.id
      WHERE DATE(c.fecha) = ? 
      ORDER BY c.fecha ASC
    `, [fecha]);

    res.json(turnos);
  } catch(err) {
    console.error(err);
    res.status(500).json({ error: 'Error interno' });
  }
});



// ------------------ CANCELAR TURNO ------------------
router.patch('/:id/cancelar', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query(
      'UPDATE citas SET cancelado = 1 WHERE id = ? AND cancelado = 0',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Turno no encontrado o ya cancelado' });
    }

    res.json({ message: 'Turno cancelado con éxito' });
  } catch (err) {
    console.error('Error al cancelar turno:', err);
    res.status(500).json({ error: 'Error interno' });
  }
});

// ------------------ LISTAR TODOS LOS TURNOS (para gestión) ------------------
router.get('/todos', authenticateToken, async (req, res) => {
  try {
    let page = parseInt(req.query.page) || 0;
    let pageSize = parseInt(req.query.pageSize) || 10;
    const offset = page * pageSize;
    const search = req.query.search || '';

    let sql = `
      SELECT 
        c.id,
        p.cedula,
        p.nombre,
        p.apellido,
        c.fecha,
        COALESCE(t.descripcion, '') AS descripcion,
        c.asiste,
        c.paga,
        c.valor AS monto,
        c.cancelado
      FROM citas c
      JOIN pacientes p ON c.id_paciente = p.id
      LEFT JOIN tratamientos t ON t.id_cita = c.id
    `;

    const params = [];
    if (search) {
      sql += ` WHERE p.cedula LIKE ? OR p.nombre LIKE ? OR p.apellido LIKE ?`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ` ORDER BY c.fecha DESC LIMIT ? OFFSET ?`;
    params.push(pageSize, offset);

    const [results] = await db.query(sql, params);
    res.json(results);
  } catch (err) {
    console.error('Error listando todos los turnos:', err);
    res.status(500).json({ error: 'Error interno' });
  }
});



module.exports = router;
