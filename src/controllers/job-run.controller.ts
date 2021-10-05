import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import JobRunRequest from '../dtos/jobrun.request.dto';
import MigrationRequest from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import CMApiService from '../services/api/cm.api.service';
import JobAPiService from '../services/api/job.api.service';
import migrationFactoryService from '../services/migration.factory.service';
import { JobStateEnum, JobStatusEnum } from '../types/job.types';
import { IJob } from '../types/object.types';
import { mutateAuthToken } from '../utils/request.util';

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
            migrationRequest = jobObject.values as MigrationRequest;
            await mutateAuthToken(migrationRequest, req.headers.authorization as string);

            // Grant permission to write in target environment
            const targetCMApiService = new CMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
            await targetCMApiService.updateUserAccess();
        } catch (err: any) {
            npmlog.error(NAMESPACE, err);
            return res.status(500).send({
                error: err.message ?? err
            });
        }

        migrationFactoryService
            .getMigrationService(migrationRequest.objectType)
            .migrate(migrationRequest)
            .then(async (response: MigrationResponse) => {
                await jobService.patchMigrationJob(jobObject.objectId!, JobStateEnum.COMPLETE, JobStatusEnum.SUCCESSFUL);
                response.jobObjectId = jobObject.objectId;
                npmlog.info(NAMESPACE, `Migration result: ${JSON.stringify(response)}`);
                res.status(response.successful.length ? (response.unsuccessful ? 409 : 200) : 500).json(response);
            })
            .catch(async (err) => {
                try {
                    await jobService.patchMigrationJob(jobObject.objectId!, JobStateEnum.FAILED, JobStatusEnum.ERROR);

                    res.status(500).send({
                        ...migrationRequest,
                        jobObjectId: jobObject.objectId,
                        error: err?.message || err
                    });
                } catch (err: any) {
                    res.status(500).send({
                        ...migrationRequest,
                        jobObjectId: jobObject.objectId,
                        error: err?.message || err
                    });
                }
            });
    };
}

export default new JobRunController();
