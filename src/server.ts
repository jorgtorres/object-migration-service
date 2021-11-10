import express from 'express';
import config from './config/app.config';
import cors from 'cors';
import pageNotFoundMiddleWare from './middlewares/404.middleware';
import tracingMiddleWare from './middlewares/tracing.middleware';
import HealthCheckRouter from './routers/health-check.router';
import MigrationRouter from './routers/migration.router';
import swaggerUi from 'swagger-ui-express';
import * as swaggerDocument from './config/swagger.json';
import { configureLogger } from './config/log.config';
import authorizationMiddleware from './middlewares/auth.middleware';
import featureFlagMiddleware from './middlewares/featureflag.middleware';
import { errorHandler } from './middlewares/error.middleware';

configureLogger();

export const server = express();
const corsSettings = {
    origin: '*',
    optionsSuccessStatus: 200,
    exposedHeaders: ['Content-Disposition']
};
server.use(express.urlencoded({ extended: false }));
server.use(express.json());
server.use(cors(corsSettings));
server.use(tracingMiddleWare);
server.use(authorizationMiddleware);
server.use(featureFlagMiddleware);
server.use('/swagger', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
server.use(`/${config.server.basePath}`, HealthCheckRouter);
server.use(`/${config.server.basePath}`, MigrationRouter);
server.use(pageNotFoundMiddleWare);
server.use(errorHandler);

module.exports = server;
