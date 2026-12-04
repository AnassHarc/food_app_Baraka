import { StandardSchemaValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import type { Express } from 'express';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { AppModule, ObserveInstrument } from '../src/app.module.js';

/**
 * Vercel Serverless entry for the NestJS API.
 *
 * A persistent `main.ts` calls `app.listen`; serverless must NOT listen. We
 * create once, `app.init()`, cache the Express instance, and forward requests.
 * Prisma connects lazily. Point web `NEXT_PUBLIC_API_URL` at this backend.
 */
let appPromise: Promise<Express> | undefined;

async function createServer(): Promise<Express> {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  app.useGlobalPipes(new StandardSchemaValidationPipe());

  const corsOrigins = process.env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins && corsOrigins.length > 0 ? corsOrigins : true,
    credentials: true,
  });

  const config = new DocumentBuilder()
    .setTitle('Baraka API')
    .setDescription('The Moroccan Food Surplus Marketplace API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  await app.init();

  return app.getHttpAdapter().getInstance() as Express;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  appPromise ??= createServer();
  const app = await appPromise;
  app(req, res);
}
