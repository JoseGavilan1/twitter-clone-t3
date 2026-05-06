import { createRouteHandler } from "uploadthing/next";
import { ourFileRouter } from "./core";

// Exportamos las rutas para que Next.js las maneje
export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
});