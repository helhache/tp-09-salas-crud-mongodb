const mongoose = require("mongoose");
const servicio = require("../servicios/reservas");

const CAMPOS_CREACION = [
  "estudiante",
  "email",
  "sala",
  "fecha",
  "turno",
  "personas",
];
const CAMPOS_REEMPLAZO = [...CAMPOS_CREACION, "estado"];
const CAMPOS_MODIFICACION = ["personas", "estado"];

function esObjectIdValido(id) {
  return (
    mongoose.Types.ObjectId.isValid(id) &&
    String(new mongoose.Types.ObjectId(id)) === id
  );
}

function tieneClavesPeligrosas(obj) {
  return Object.keys(obj).some((k) => k.startsWith("$") || k === "_id");
}

function personasInvalida(valor) {
  return (
    typeof valor === "boolean" ||
    Array.isArray(valor) ||
    (typeof valor === "object" && valor !== null)
  );
}

function normalizarPersonas(valor) {
  if (typeof valor === "string") {
    const num = Number(valor);
    if (!Number.isNaN(num)) return num;
  }
  return valor;
}

async function listar(req, res) {
  const { sala } = req.query;

  if (sala !== undefined) {
    if (Array.isArray(sala)) {
      return res
        .status(400)
        .json({ error: "El parámetro sala no puede repetirse." });
    }
    if (typeof sala !== "string") {
      return res
        .status(400)
        .json({ error: "El parámetro sala debe ser texto." });
    }
  }

  const filtro = sala ? { sala } : {};
  const reservas = await servicio.listar(filtro);
  res.json(reservas);
}

async function detalle(req, res) {
  const { id } = req.params;

  if (!esObjectIdValido(id)) {
    return res
      .status(400)
      .json({ error: "El identificador no tiene un formato válido." });
  }

  const reserva = await servicio.buscar(id);

  if (!reserva) {
    return res.status(404).json({ error: "Reserva no encontrada." });
  }

  res.json(reserva);
}

async function crear(req, res) {
  const cuerpo = req.body;

  if (!cuerpo || typeof cuerpo !== "object" || Array.isArray(cuerpo)) {
    return res
      .status(400)
      .json({ error: "El cuerpo debe ser un objeto JSON." });
  }

  const { estudiante, email, sala, fecha, turno, personas } = cuerpo;

  if (personas !== undefined && personasInvalida(personas)) {
    return res
      .status(400)
      .json({ error: "El campo personas debe ser un número." });
  }

  const datos = { estudiante, email, sala, fecha, turno, personas };

  try {
    const reserva = await servicio.crear(datos);
    res.status(201).location(`/api/reservas/${reserva.id}`).json(reserva);
  } catch (error) {
    if (error.name === "ValidationError") {
      const mensajes = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ error: "Datos inválidos.", detalles: mensajes });
    }
    throw error;
  }
}

async function reemplazar(req, res) {
  const { id } = req.params;

  if (!esObjectIdValido(id)) {
    return res
      .status(400)
      .json({ error: "El identificador no tiene un formato válido." });
  }

  const cuerpo = req.body;

  if (!cuerpo || typeof cuerpo !== "object" || Array.isArray(cuerpo)) {
    return res
      .status(400)
      .json({ error: "El cuerpo debe ser un objeto JSON." });
  }

  if (tieneClavesPeligrosas(cuerpo)) {
    return res
      .status(400)
      .json({ error: "El cuerpo contiene campos no permitidos." });
  }

  const extras = Object.keys(cuerpo).filter(
    (k) => !CAMPOS_REEMPLAZO.includes(k),
  );
  if (extras.length > 0) {
    return res
      .status(400)
      .json({ error: `Campos desconocidos: ${extras.join(", ")}.` });
  }

  const faltantes = CAMPOS_REEMPLAZO.filter((c) => cuerpo[c] === undefined);
  if (faltantes.length > 0) {
    return res
      .status(400)
      .json({ error: `Faltan campos obligatorios: ${faltantes.join(", ")}.` });
  }

  if (personasInvalida(cuerpo.personas)) {
    return res
      .status(400)
      .json({ error: "El campo personas debe ser un número." });
  }

  const datos = {};
  for (const campo of CAMPOS_REEMPLAZO) {
    datos[campo] = cuerpo[campo];
  }
  datos.personas = normalizarPersonas(datos.personas);

  try {
    const reserva = await servicio.reemplazar(id, datos);

    if (!reserva) {
      return res.status(404).json({ error: "Reserva no encontrada." });
    }

    res.json(reserva);
  } catch (error) {
    if (error.name === "ValidationError") {
      const mensajes = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ error: "Datos inválidos.", detalles: mensajes });
    }
    throw error;
  }
}

async function modificar(req, res) {
  const { id } = req.params;

  if (!esObjectIdValido(id)) {
    return res
      .status(400)
      .json({ error: "El identificador no tiene un formato válido." });
  }

  const cuerpo = req.body;

  if (!cuerpo || typeof cuerpo !== "object" || Array.isArray(cuerpo)) {
    return res
      .status(400)
      .json({ error: "El cuerpo debe ser un objeto JSON." });
  }

  if (tieneClavesPeligrosas(cuerpo)) {
    return res
      .status(400)
      .json({ error: "El cuerpo contiene campos no permitidos." });
  }

  const extras = Object.keys(cuerpo).filter(
    (k) => !CAMPOS_MODIFICACION.includes(k),
  );
  if (extras.length > 0) {
    return res
      .status(400)
      .json({ error: `Campos no modificables: ${extras.join(", ")}.` });
  }

  const presentes = CAMPOS_MODIFICACION.filter((c) => cuerpo[c] !== undefined);
  if (presentes.length === 0) {
    return res
      .status(400)
      .json({ error: "Debe enviar al menos personas o estado." });
  }

  if (cuerpo.personas !== undefined && personasInvalida(cuerpo.personas)) {
    return res
      .status(400)
      .json({ error: "El campo personas debe ser un número." });
  }

  const cambios = {};
  if (cuerpo.personas !== undefined) {
    cambios.personas = normalizarPersonas(cuerpo.personas);
  }
  if (cuerpo.estado !== undefined) {
    cambios.estado = cuerpo.estado;
  }

  try {
    const reserva = await servicio.modificar(id, cambios);

    if (!reserva) {
      return res.status(404).json({ error: "Reserva no encontrada." });
    }

    res.json(reserva);
  } catch (error) {
    if (error.name === "ValidationError") {
      const mensajes = Object.values(error.errors).map((e) => e.message);
      return res
        .status(400)
        .json({ error: "Datos inválidos.", detalles: mensajes });
    }
    throw error;
  }
}

async function eliminar(req, res) {
  const { id } = req.params;

  if (!esObjectIdValido(id)) {
    return res
      .status(400)
      .json({ error: "El identificador no tiene un formato válido." });
  }

  const eliminada = await servicio.eliminar(id);

  if (!eliminada) {
    return res.status(404).json({ error: "Reserva no encontrada." });
  }

  res.status(204).end();
}

module.exports = { listar, detalle, crear, reemplazar, modificar, eliminar };
