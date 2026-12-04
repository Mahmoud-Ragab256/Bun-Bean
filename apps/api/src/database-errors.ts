import { ArgumentsHost, Catch, ExceptionFilter } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Response } from "express";
@Catch(Prisma.PrismaClientKnownRequestError)
export class DatabaseErrors implements ExceptionFilter {
  catch(error: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const status =
      ({ P2002: 409, P2003: 409, P2025: 404 } as Record<string, number>)[
        error.code
      ] ?? 500;
    const message =
      status === 404
        ? "السجل غير موجود"
        : status === 409
          ? "تعارضت البيانات مع سجل موجود"
          : "تعذر تنفيذ العملية";
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(status)
      .json({ statusCode: status, message });
  }
}
