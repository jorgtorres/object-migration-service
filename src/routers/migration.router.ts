import express from 'express';
import jobRunController from '../controllers/job-run.controller';
import MigrationController from '../controllers/migration.controller';

const router = express.Router();
router.post('/migrate', MigrationController.migrate);
router.post('/job/run', jobRunController.runJob);
export default router;
