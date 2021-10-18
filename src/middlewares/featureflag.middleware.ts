import { hasFeatureFlag } from '../utils/security.util';
import MigrationRequest from '../dtos/migration.request.dto';
import npmlog from 'npmlog';
import { NextFunction, Request, RequestHandler, Response } from 'express';

const NAMESPACE = 'Feature flag middleware';

const featureFlagMiddleware: RequestHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
        const migrationRequest = req.body as MigrationRequest;
        const HRFeatureFlag = require('../utils/HRFeatureFlag');
        await hasFeatureFlag(migrationRequest, HRFeatureFlag);
        next();
    } catch (err: any) {
        npmlog.error(NAMESPACE, err);
        next(err);
    }
};

export default featureFlagMiddleware;
