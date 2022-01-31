import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import MigrationRequest from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import CMApiService from '../services/api/cm.api.service';
import JobAPiService from '../services/api/job.api.service';
import migrationFactoryService from '../services/migration.factory.service';
import { JobStateEnum, JobStatusEnum } from '../types/job.types';
import { mutateAuthToken } from '../utils/request.util';
import { hasFeatureFlag, hasRole } from '../utils/security.util';
import { appendResubmitToPayload, buildJobData, getResponseStatusCode } from '../utils/response.util';

const NAMESPACE = 'Migration Controller';

class MigrationController {
    public migrate: RequestHandler = async (req, res, next) => {
        npmlog.info(NAMESPACE, `Migration called with ${JSON.stringify(req.body)}`);
        const migrationRequest = req.body as MigrationRequest;

        let jobService: JobAPiService;
        let jobId: string;

        try {
            hasRole(migrationRequest);

            await hasFeatureFlag(migrationRequest);

            // Add auth token to migration request
            await mutateAuthToken(migrationRequest, req.headers.authorization as string);
            process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';
            // Create and patch migration job
            jobService = new JobAPiService().withProfile(migrationRequest.userToken!);
            jobId = await jobService.createMigrationJob(migrationRequest);
            await jobService.patchMigrationJob(jobId, { jobState: JobStateEnum.RUNNING, jobStatus: JobStatusEnum.IN_PROGRESS });

            // Grant permission to write in target environment
            const targetCMApiService = new CMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
            await targetCMApiService.updateUserAccess();
        } catch (err: any) {
            process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';
            npmlog.error(NAMESPACE, err);
            return next(err);
        }

        migrationFactoryService
            .getMigrationService(migrationRequest.objectType)
            .migrate(migrationRequest)
            .then(async (objectMigrationResponse: MigrationResponse) => {
                const jobData = buildJobData(objectMigrationResponse);
                await jobService.patchMigrationJob(jobId, jobData);
                appendResubmitToPayload(migrationRequest, objectMigrationResponse);
                objectMigrationResponse.jobObjectId = jobId;
                npmlog.info(NAMESPACE, `Migration result: ${JSON.stringify(objectMigrationResponse)}`);
                process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';
                res.status(getResponseStatusCode(objectMigrationResponse)).json(objectMigrationResponse);
            })
            .catch(async (err: any) => {
                try {
                    await jobService.patchMigrationJob(jobId, { jobState: JobStateEnum.FAILED, jobStatus: JobStatusEnum.ERROR, errors: [err?.message || err?.error] });
                    process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';
                    return next(err);
                } catch (e: any) {
                    process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';
                    return next(e);
                }
            });
    };
}

export default new MigrationController();
