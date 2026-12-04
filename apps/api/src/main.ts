import "reflect-metadata";
import "dotenv/config";
import { Module, Controller, Get, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { rateLimit } from "express-rate-limit";
import { OrdersModule } from "./orders";
import { AdminModule } from "./admin";
import { menuImages } from "./menu-images";
import { DatabaseErrors } from "./database-errors";
import { db, include, restaurant } from "./store";
@Controller("menu")
class Menu {
  @Get() async menu() {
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
