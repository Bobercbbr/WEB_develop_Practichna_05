import { NestFactory } from '@nestjs/core';
import type { Request, Response } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use('/favicon.ico', (_request: Request, response: Response) => {
    response.status(204).end();
  });

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
