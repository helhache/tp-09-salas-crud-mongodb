const { Router } = require("express");
const controlador = require("../controladores/api");

const router = Router();

router.get("/reservas", controlador.listar);
router.get("/reservas/:id", controlador.detalle);
router.post("/reservas", controlador.crear);
router.put("/reservas/:id", controlador.reemplazar);
router.patch("/reservas/:id", controlador.modificar);
router.delete("/reservas/:id", controlador.eliminar);

module.exports = router;
