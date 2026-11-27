const {
  SALAS_PERMITIDAS,
  TURNOS_PERMITIDOS,
} = require("../middleware/reservas");
const servicio = require("../servicios/reservas");

async function listar(req, res) {
  const salaFiltro = req.query.sala || "";
  const filtro = salaFiltro ? { sala: salaFiltro } : {};
  const listado = await servicio.listar(filtro);

  res.status(200).render("reservas/lista", {
    titulo: "Reservas",
    reservas: listado,
    salas: SALAS_PERMITIDAS,
    salaFiltro,
  });
}

async function detalle(req, res) {
  const { id } = req.params;
  const reserva = await servicio.buscar(id);

  if (!reserva) {
    return res.status(404).render("no-encontrado", {
      titulo: "Reserva no encontrada",
      mensaje: "La reserva solicitada no existe.",
    });
  }

  res.status(200).render("reservas/detalle", {
    titulo: `Reserva #${reserva.id}`,
    reserva,
  });
}

function formulario(req, res) {
  res.status(200).render("reservas/nueva", {
    titulo: "Nueva reserva",
    salas: SALAS_PERMITIDAS,
    turnos: TURNOS_PERMITIDOS,
    errores: [],
    valores: {},
  });
}

async function crear(req, res) {
  await servicio.crear(req.reservaValidada);
  res.redirect("/reservas");
}

module.exports = { listar, detalle, formulario, crear };
