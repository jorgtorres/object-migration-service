import express from 'express';
import healthCheckController from '../controllers/health-check.controller';

const healthCheckRouter = express.Router();
healthCheckRouter.get('/health-check', healthCheckController.check);
export default healthCheckRouter;
