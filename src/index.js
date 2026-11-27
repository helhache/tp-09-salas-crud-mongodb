const { cargarConfiguracion } = require("./config/entorno");
const { conectar, desconectar } = require("./config/base-datos");
const { crearApp } = require("./app");

async function main() {
  const config = cargarConfiguracion();

  try {
    await conectar();
    console.log("Conexión a MongoDB establecida.");
  } catch (error) {
    console.error("No se pudo conectar a MongoDB:", error.message);
    process.exit(1);
  }

  const app = crearApp(config);

  const servidor = app.listen(config.puerto, () => {
    console.log(`Servidor escuchando en http://localhost:${config.puerto}`);
    console.log(`Entorno: ${config.entorno}`);
  });

  async function cerrar(senal) {
    console.log(`\n${senal} recibida. Cerrando servidor...`);
    servidor.close(async () => {
      await desconectar();
      console.log("Conexión a MongoDB cerrada.");
      process.exit(0);
    });
  }

  process.on("SIGINT", () => cerrar("SIGINT"));
  process.on("SIGTERM", () => cerrar("SIGTERM"));
}

main();
