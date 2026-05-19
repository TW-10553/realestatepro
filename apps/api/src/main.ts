import 'reflect-metadata'
import { loadEnv } from './common/load-env'
loadEnv()

import { NestFactory } from '@nestjs/core'
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify'
import fastifyCors from '@fastify/cors'
import { Logger } from '@nestjs/common'
import { AppModule } from './app.module'
import { ZodValidationExceptionFilter } from './common/zod-exception.filter'

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }),
    { logger: ['log', 'warn', 'error'] },
  )

  await app.register(fastifyCors as any, {
    origin: (process.env.API_CORS_ORIGIN ?? 'http://localhost:5173').split(','),
    credentials: true,
  })

  app.setGlobalPrefix('api')
  app.useGlobalFilters(new ZodValidationExceptionFilter())

  const port = Number(process.env.API_PORT ?? 4000)
  await app.listen(port, '0.0.0.0')
  Logger.log(`API ready at http://localhost:${port}/api`, 'Bootstrap')
}

bootstrap()
