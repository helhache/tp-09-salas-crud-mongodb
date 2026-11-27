const express = require("express");
const path = require("node:path");
const morgan = require("morgan");
const expressLayouts = require("express-ejs-layouts");
const {
  identificarSolicitud,
  medirDuracion,
} = require("./middleware/solicitudes");
const { SALAS_PERMITIDAS } = require("./middleware/reservas");
const servicio = require("./servicios/reservas");
const rutasReservas = require("./rutas/reservas");
const rutasApi = require("./rutas/api");

function crearApp(config) {
  const app = express();

  app.set("view engine", "ejs");
  app.set("views", path.join(__dirname, "..", "views"));

  app.use(morgan(config.formatoMorgan));
  app.use(identificarSolicitud);
  app.use(medirDuracion);
  app.use(expressLayouts);
  app.set("layout", "layouts/main");
  app.use(express.static(path.join(__dirname, "..", "public")));
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  app.get("/", (req, res) => {
    res.status(200).render("inicio", {
      titulo: "Inicio",
      salas: SALAS_PERMITIDAS,
    });
  });

  app.get("/estado", async (req, res) => {
    const cantidad = await servicio.contar();
    res.json({
      servicio: "activo",
      reservas: cantidad,
      solicitudId: res.locals.solicitudId,
    });
  });

  app.use("/api", rutasApi);
  app.use("/reservas", rutasReservas);

  app.use("/api", (req, res) => {
    res.status(404).json({ error: "Recurso no encontrado." });
  });

  app.use((req, res) => {
    res.status(404).render("no-encontrado", {
      titulo: "Página no encontrada",
      mensaje: "La dirección solicitada no existe.",
    });
  });

  app.use((err, req, res, _next) => {
    console.error(err.stack || err.message || err);

    if (req.path.startsWith("/api")) {
      return res.status(500).json({ error: "Error interno del servidor." });
    }

    res.status(500).render("no-encontrado", {
      titulo: "Error del servidor",
      mensaje: "Ocurrió un error inesperado.",
    });
  });

  return app;
}

module.exports = { crearApp };
