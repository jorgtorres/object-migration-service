import express from 'express';
import config from './config/app.config';
import pageNotFoundMiddleWare from './middlewares/404.middleware';
import tracingMiddleWare from './middlewares/tracing.middleware';
import HealthCheckRouter from './routers/health-check.router';
import MigrationRouter from './routers/migration.router';
import swaggerUi from 'swagger-ui-express';
import * as swaggerDocument from './config/swagger.json';
import { configureLogger } from './config/log.config';

configureLogger();

export const server = express();
server.use(express.urlencoded({ extended: false }));
server.use(express.json());
server.use(tracingMiddleWare);
server.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
server.use(`/${config.server.basePath}`, HealthCheckRouter);
server.use(`/${config.server.basePath}`, MigrationRouter);
server.use(pageNotFoundMiddleWare);

module.exports = server;
