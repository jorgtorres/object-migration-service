import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import JobRunRequest from '../dtos/jobrun.request.dto';
import MigrationRequest from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import MigrationError from '../errors/migration-error.error';
import CMApiService from '../services/api/cm.api.service';
import JobAPiService from '../services/api/job.api.service';
import migrationFactoryService from '../services/migration.factory.service';
import { JobStateEnum, JobStatusEnum } from '../types/job.types';
import { IJob } from '../types/object.types';
import { mutateAuthToken } from '../utils/request.util';
import { hasFeatureFlag, hasRole } from '../utils/security.util';

const NAMESPACE = 'Job Run Controller';

class JobRunController {
    public runJob: RequestHandler = async (req, res, next) => {
        npmlog.info(NAMESPACE, `Running job with ${JSON.stringify(req.body)}`);
        const jobRunRequest = req.body as JobRunRequest;
        const authorization = req.headers.authorization as string;

        let jobService: JobAPiService;
        let migrationRequest: MigrationRequest;
        let jobObject: IJob;

        try {
            // Find migration job
            jobService = new JobAPiService().withProfile(authorization);
            jobObject = await jobService.findJobById(jobRunRequest);

            // Add auth token to migration request
            migrationRequest = (jobObject.values?.objectMigrationRequest ?? jobObject.values) as MigrationRequest;

            hasRole(migrationRequest);

            await hasFeatureFlag(migrationRequest);

            await mutateAuthToken(migrationRequest, req.headers.authorization as string);

            await jobService.patchMigrationJob(jobObject.objectId, { jobState: JobStateEnum.RUNNING, jobStatus: JobStatusEnum.IN_PROGRESS });

            // Grant permission to write in target environment
            const targetCMApiService = new CMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
            await targetCMApiService.updateUserAccess();
        } catch (err: any) {
            npmlog.error(NAMESPACE, err);
            return next(err);
        }

        migrationFactoryService
            .getMigrationService(migrationRequest.objectType)
            .migrate(migrationRequest)
            .then(async (objectMigrationResponse: MigrationResponse) => {
                const jobStatus = objectMigrationResponse.successful.length
                    ? objectMigrationResponse.unsuccessful
                        ? JobStatusEnum.PARTIALLY_SUCCESSFUL
                        : JobStatusEnum.SUCCESSFUL
                    : JobStatusEnum.ERROR;
                await jobService.patchMigrationJob(jobObject.objectId!, {
                    jobState: JobStateEnum.COMPLETE,
                    jobStatus: jobStatus,
                    processingDetails: [JSON.stringify(objectMigrationResponse)]
                });
                objectMigrationResponse.jobObjectId = jobObject.objectId;
                npmlog.info(NAMESPACE, `Migration result: ${JSON.stringify(objectMigrationResponse)}`);
                res.status(objectMigrationResponse.successful.length ? (objectMigrationResponse.unsuccessful ? 409 : 200) : 500).json(objectMigrationResponse);
            })
            .catch(async (err) => {
                try {
                    await jobService.patchMigrationJob(jobObject.objectId!, { jobState: JobStateEnum.FAILED, jobStatus: JobStatusEnum.ERROR, errors: [err?.message || err?.error] });

                    return next(new MigrationError(migrationRequest, jobObject.objectId ? jobObject.objectId : '', err?.message || err));
                } catch (err: any) {
                    return next(new MigrationError(migrationRequest, jobObject.objectId ? jobObject.objectId : '', err?.message || err));
                }
            });
    };
}

export default new JobRunController();
