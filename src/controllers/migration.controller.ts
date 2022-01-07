import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import MigrationRequest from '../dtos/migration.request.dto';
import MigrationResponse, { MigrationResponseObject } from '../dtos/migration.response.dto';
import MigrationError from '../errors/migration-error.error';
import CMApiService from '../services/api/cm.api.service';
import JobAPiService from '../services/api/job.api.service';
import migrationFactoryService from '../services/migration.factory.service';
import { JobStateEnum, JobStatusEnum } from '../types/job.types';
import { mutateAuthToken } from '../utils/request.util';
import { hasFeatureFlag, hasRole } from '../utils/security.util';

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

            // Create and patch migration job
            jobService = new JobAPiService().withProfile(migrationRequest.userToken!);
            jobId = await jobService.createMigrationJob(migrationRequest);
            await jobService.patchMigrationJob(jobId, { jobState: JobStateEnum.RUNNING, jobStatus: JobStatusEnum.IN_PROGRESS });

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
                const migrationResponsePayload = { ...objectMigrationResponse };
                delete migrationResponsePayload?.userToken;
                delete migrationResponsePayload?.oAuthToken;

                const jobStatus = objectMigrationResponse.successful.length
                    ? objectMigrationResponse.unsuccessful
                        ? JobStatusEnum.PARTIALLY_SUCCESSFUL
                        : JobStatusEnum.SUCCESSFUL
                    : JobStatusEnum.ERROR;

                let exceptions = objectMigrationResponse?.successful
                    ?.filter((object: MigrationResponseObject) => object?.error || object?.cause)
                    .map((object: MigrationResponseObject) => ({ sourceName: object.objectName, stack: object.error ?? object.cause }));

                exceptions?.concat(
                    objectMigrationResponse?.unsuccessful
                        ?.filter((object: MigrationResponseObject) => object?.error || object?.cause)
                        .map((object: MigrationResponseObject) => ({ sourceName: object.objectName, stack: object.error ?? object.cause })) ?? []
                );
                await jobService.patchMigrationJob(jobId, {
                    jobState: JobStateEnum.COMPLETE,
                    jobStatus: jobStatus,
                    processingDetails: [JSON.stringify(migrationResponsePayload)],
                    exceptions: exceptions
                });
                objectMigrationResponse.jobObjectId = jobId;
                npmlog.info(NAMESPACE, `Migration result: ${JSON.stringify(objectMigrationResponse)}`);
                res.status(objectMigrationResponse.successful.length ? (objectMigrationResponse.unsuccessful ? 409 : 200) : 500).json(objectMigrationResponse);
            })
            .catch(async (err: any) => {
                try {
                    await jobService.patchMigrationJob(jobId, { jobState: JobStateEnum.FAILED, jobStatus: JobStatusEnum.ERROR, errors: [err?.message || err?.error] });

                    return next(new MigrationError(migrationRequest, jobId, err?.message ?? err));
                } catch (jobErr: any) {
                    return next(new MigrationError(migrationRequest, jobId, jobErr?.message ?? jobErr));
                }
            });
    };
}

export default new MigrationController();
