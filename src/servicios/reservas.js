const Reserva = require("../modelos/reserva");

function formatear(doc) {
  return {
    id: doc._id.toString(),
    estudiante: doc.estudiante,
    email: doc.email,
    sala: doc.sala,
    fecha: doc.fecha,
    turno: doc.turno,
    personas: doc.personas,
    estado: doc.estado,
  };
}

async function listar(filtro) {
  const criterio = {};
  if (filtro && filtro.sala) {
    criterio.sala = filtro.sala;
  }
  const docs = await Reserva.find(criterio);
  return docs.map(formatear);
}

async function buscar(id) {
  const doc = await Reserva.findById(id);
  if (!doc) return null;
  return formatear(doc);
}

async function contar() {
  return await Reserva.countDocuments();
}

async function crear(datos) {
  const reserva = new Reserva({
    estudiante: datos.estudiante,
    email: datos.email,
    sala: datos.sala,
    fecha: datos.fecha,
    turno: datos.turno,
    personas: datos.personas,
  });
  const guardada = await reserva.save();
  return formatear(guardada);
}

async function reemplazar(id, datos) {
  const doc = await Reserva.findByIdAndUpdate(
    id,
    {
      estudiante: datos.estudiante,
      email: datos.email,
      sala: datos.sala,
      fecha: datos.fecha,
      turno: datos.turno,
      personas: datos.personas,
      estado: datos.estado,
    },
    { new: true, runValidators: true, upsert: false, overwrite: true },
  );
  if (!doc) return null;
  return formatear(doc);
}

async function modificar(id, cambios) {
  const actualizacion = {};
  if (cambios.personas !== undefined) actualizacion.personas = cambios.personas;
  if (cambios.estado !== undefined) actualizacion.estado = cambios.estado;

  const doc = await Reserva.findByIdAndUpdate(id, actualizacion, {
    new: true,
    runValidators: true,
    upsert: false,
  });
  if (!doc) return null;
  return formatear(doc);
}

async function eliminar(id) {
  const doc = await Reserva.findByIdAndDelete(id);
  return doc !== null;
}

module.exports = {
  listar,
  buscar,
  contar,
  crear,
  reemplazar,
  modificar,
  eliminar,
};
