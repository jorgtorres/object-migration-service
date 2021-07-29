import express from 'express';
import MigrationController from '../controllers/migration.controller';

const router = express.Router();
router.post('/migrate', MigrationController.migrate);
router.post('/job/run', MigrationController.runJob);
export default router;
