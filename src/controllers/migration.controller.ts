import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import MigrationRequest from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import CMApiService from '../services/api/cm.api.service';
import migrationFactoryService from '../services/migration.factory.service';
import { JobStateEnum, JobStatusEnum, ObjectMigrationJobType } from '../types/job.types';
import { IJob, ObjectTypeEnum } from '../types/object.types';
import { mutateAuthToken } from '../utils/request.util';

const { v4: uuidv4 } = require('uuid');
const NAMESPACE = 'Migration Controller';

class MigrationController {
    public migrate: RequestHandler = async (req, res, next) => {
        npmlog.info(NAMESPACE, `Migration called with ${JSON.stringify(req.body)}`);
        const migrationRequest = req.body as MigrationRequest;

        try {
            await mutateAuthToken(migrationRequest, req.headers.authorization as string);
        } catch (err: any) {
            npmlog.error(NAMESPACE, 'Error getting authorization tokens', err?.message ?? err);
            return res.status(500).send({
                error: err.message ?? err
            });
        }

        const CM = new CMApiService().withProfile(migrationRequest.userToken);

        const job: IJob = {
            masterJobId: uuidv4(),
            parentId: '0',
            jobType: ObjectMigrationJobType,
            jobState: JobStateEnum.DRAFT,
            values: migrationRequest
        };

        const migrationResponse: MigrationResponse = {
            objectType: migrationRequest.objectType,
            sourceEnvironment: migrationRequest.sourceEnvironment,
            tenant: migrationRequest.tenant,
            targetEnvironment: migrationRequest.targetEnvironment,
            successfull: [],
            unsuccessfull: [],
            resubmit: migrationRequest
        };

        let jobObjectId: string = '';

        await CM.createObjectByObjectType(ObjectTypeEnum.JOB, job)
            .then((savedJobId: string) => {
                jobObjectId = savedJobId;
            })
            .catch((err) => {
                res.status(500).send({
                    ...migrationResponse,
                    error: err.message || err
                });
            });

        if (!jobObjectId) return;

        migrationResponse.jobObjectId = jobObjectId;

        await CM.patchObjectByObjectTypeAndId(ObjectTypeEnum.JOB, jobObjectId, { jobState: JobStateEnum.RUNNING, jobStatus: JobStatusEnum.IN_PROGRESS }).catch((err) => {
            npmlog.error(NAMESPACE, `Failed to Patch Job ${jobObjectId}`, err?.message || err);
        });

        // Grant permission to write in target environment
        const targetCMApiService = new CMApiService().withEnvironment(migrationRequest.targetEnvironment, migrationRequest);
        await targetCMApiService.updateUserAccess();

        migrationFactoryService
            .getMigrationService(migrationRequest.objectType)
            .migrate(migrationRequest)
            .then(async (response: MigrationResponse) => {
                response.jobObjectId = jobObjectId;
                npmlog.info(NAMESPACE, `Migraton result: ${JSON.stringify(response)}`);
                await CM.patchObjectByObjectTypeAndId(ObjectTypeEnum.JOB, jobObjectId, { jobState: JobStateEnum.COMPLETE, jobStatus: JobStatusEnum.SUCCESSFUL }).catch((err) => {
                    npmlog.error(NAMESPACE, `Failed to Patch Job ${jobObjectId}`, err?.message || err);
                });
                res.status(response.successfull.length ? (response.unsuccessfull ? 409 : 200) : 500).json(response);
            })
            .catch(async (err) => {
                try {
                    await CM.patchObjectByObjectTypeAndId(ObjectTypeEnum.JOB, jobObjectId, { jobState: JobStateEnum.FAILED, jobStatus: JobStatusEnum.ERROR });
                    res.status(500).send({
                        ...migrationResponse,
                        error: err?.message || err
                    });
                } catch (err: any) {
                    res.status(500).send({
                        ...migrationResponse,
                        error: err?.message || err
                    });
                }
            });
    };
}

export default new MigrationController();
