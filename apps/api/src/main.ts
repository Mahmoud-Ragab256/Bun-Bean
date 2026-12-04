import "reflect-metadata";
import "dotenv/config";
import { Module, Controller, Get, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { rateLimit } from "express-rate-limit";
import { OrdersModule } from "./orders";
import { AdminModule } from "./admin";
import { menuImages } from "./menu-images";
import { catalogOnly, previewMenu } from "./preview";
import { DatabaseErrors } from "./database-errors";
import { db, include, restaurant } from "./store";
@Controller("menu")
class Menu {
  @Get() async menu() {
    if (catalogOnly) return previewMenu();
    const [products, categories] = await Promise.all([
      db.product.findMany({
        where: { archived: false },
        include,
        orderBy: { slug: "asc" },
      }),
      db.category.findMany({ orderBy: { position: "asc" } }),
    ]);
    return { products, categories, images: menuImages };
  }
}
@Controller("restaurant")
class Settings {
  @Get() settings() {
    return restaurant();
  }
}
@Module({ controllers: [Menu] })
class MenuModule {}
@Module({ controllers: [Settings] })
class SettingsModule {}
@Module({ imports: [MenuModule, SettingsModule, OrdersModule, AdminModule] })
class App {}
async function start() {
  const app = await NestFactory.create(App);
  app.setGlobalPrefix("api");
  if (catalogOnly)
    app.use(
      "/api",
      (
        req: import("express").Request,
        res: import("express").Response,
        next: import("express").NextFunction,
      ) => {
        if (req.method === "GET" && ["/menu", "/restaurant"].includes(req.path))
          return next();
        res
          .status(503)
          .json({
            message: "المنيو متاح للتصفح. استقبال الطلبات متوقف مؤقتاً.",
          });
      },
    );
  app.useGlobalFilters(new DatabaseErrors());
  app.enableCors({ origin: process.env.WEB_ORIGIN, credentials: true });
  app.use("/api/orders", rateLimit({ windowMs: 60000, limit: 100 }));
  app.use("/api/auth/login", rateLimit({ windowMs: 60000, limit: 10 }));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  SwaggerModule.setup(
    "api/docs",
    app,
    SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle("Bun & Bean").setVersion("1").build(),
    ),
  );
  await app.listen(Number(process.env.PORT || 4000));
}
start();
