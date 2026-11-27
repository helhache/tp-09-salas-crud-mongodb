const { Router } = require("express");
const {
  prepararAreaReservas,
  validarReserva,
} = require("../middleware/reservas");
const controlador = require("../controladores/reservas");

const router = Router();

router.use(prepararAreaReservas);

router.get("/", controlador.listar);
router.get("/nueva", controlador.formulario);
router.get("/:id", controlador.detalle);
router.post("/", validarReserva, controlador.crear);

module.exports = router;
