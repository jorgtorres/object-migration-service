import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import MigrationRequest from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import CMApiService from '../services/api/cm.api.service';
import JobAPiService from '../services/api/job.api.service';
import migrationFactoryService from '../services/migration.factory.service';
import { JobStateEnum, JobStatusEnum } from '../types/job.types';
import { mutateAuthToken } from '../utils/request.util';

const NAMESPACE = 'Migration Controller';

class MigrationController {
    public migrate: RequestHandler = async (req, res, next) => {
        npmlog.info(NAMESPACE, `Migration called with ${JSON.stringify(req.body)}`);
        const migrationRequest = req.body as MigrationRequest;

        let jobService: JobAPiService;
        let jobId: string;

        try {
            // Add auth token to migration request
            await mutateAuthToken(migrationRequest, req.headers.authorization as string);

            // Create and patch migration job
            jobService = new JobAPiService().withProfile(migrationRequest.userToken);
            jobId = await jobService.createMigrationJob(migrationRequest);
            await jobService.patchMigrationJob(jobId, JobStateEnum.RUNNING, JobStatusEnum.IN_PROGRESS);

            // Grant permission to write in target environment
            const targetCMApiService = new CMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
            await targetCMApiService.updateUserAccess();
        } catch (err: any) {
            npmlog.error(NAMESPACE, err);
            return res.status(err.httpStatusCode ?? 500).send({
                error: err.message ?? err
            });
        }

        migrationFactoryService
            .getMigrationService(migrationRequest.objectType)
            .migrate(migrationRequest)
            .then(async (response: MigrationResponse) => {
                await jobService.patchMigrationJob(jobId, JobStateEnum.COMPLETE, JobStatusEnum.SUCCESSFUL);
                response.jobObjectId = jobId;
                npmlog.info(NAMESPACE, `Migration result: ${JSON.stringify(response)}`);
                res.status(response.successful.length ? (response.unsuccessful ? 409 : 200) : 500).json(response);
            })
            .catch(async (err: any) => {
                try {
                    await jobService.patchMigrationJob(jobId, JobStateEnum.FAILED, JobStatusEnum.ERROR);

                    res.status(err.httpStatusCode ?? 500).send({
                        ...migrationRequest,
                        jobObjectId: jobId,
                        error: err?.message ?? err
                    });
                } catch (jobErr: any) {
                    res.status(err.httpStatusCode ?? 500).send({
                        ...migrationRequest,
                        jobObjectId: jobId,
                        error: jobErr?.message ?? jobErr
                    });
                }
            });
    };
}

export default new MigrationController();
