import { getTargetEnvironmentFeatureFlag } from '../utils/security.util';
import MigrationRequest from '../dtos/migration.request.dto';
import npmlog from 'npmlog';
import config from '../config/app.config';
import { NextFunction, Request, RequestHandler, Response } from 'express';
import { errors } from '../errors/errors';
import UnauthorizedTargetError from '../errors/unauthorizedtarget.error';
import IHRFeatureFlagService from '../dtos/featureflag.service.dto';

const NAMESPACE = 'Feature flag middleware';

const featureFlagMiddleware: RequestHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    if(config.unsecuredUrls.split(",").map(u => u.trim()).find(u => u === req.url)) {
        next();
        return;
    }
    try {
        const migrationRequest = req.body as MigrationRequest;
        const targetEnvironmentFeatureFlag = await getTargetEnvironmentFeatureFlag(migrationRequest);

        const HRFeatureFlagService: IHRFeatureFlagService = await require('../services/flags/featureflag.service');

        if (!targetEnvironmentFeatureFlag) {
            throw new Error(errors.UNRECOGNIZED_ERROR);
        }

        const allowedTargets = (await HRFeatureFlagService.useFlag(targetEnvironmentFeatureFlag)) || '[]';
        const allowedTargetsJSON = JSON.parse(allowedTargets);

        const targetFound = allowedTargetsJSON.find((target: string) => target === migrationRequest.targetEnvironment);

        if (!targetFound) throw new UnauthorizedTargetError(allowedTargetsJSON);
        next();
    } catch (err: any) {
        npmlog.error(NAMESPACE, err);
        next(err);
    }
};

export default featureFlagMiddleware;
