import axios from 'axios';
import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import MigrationRequest, { JobRunRequest } from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import CMApiService from '../services/api/cm.api.service';
import migrationFactoryService from '../services/migration.factory.service';
import { JobStateEnum, JobStatusEnum, ObjectMigrationJobType } from '../types/job.types';
import { IJob, ObjectTypeEnum } from '../types/object.types';

const NAMESPACE = 'Migration Controller';

class MigrationController {
    public migrate: RequestHandler = async (req, res, next) => {
        npmlog.info(NAMESPACE, `Migration called with ${JSON.stringify(req.body)}`);

        const migrationRequest = req.body as MigrationRequest;
        const authorization = req.headers.authorization as string;

        axios.defaults.headers.common['Authorization'] = authorization;

        const CM = new CMApiService().withEnvironment();
        const { v4: uuidv4 } = require('uuid');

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

        migrationFactoryService
            .getMigrationService(migrationRequest.objectType)
            .migrate(migrationRequest)
            .then(async (migrationResponse: MigrationResponse) => {
                npmlog.info(NAMESPACE, `Migraton result: ${JSON.stringify(migrationResponse)}`);
                await CM.patchObjectByObjectTypeAndId(ObjectTypeEnum.JOB, jobObjectId, { jobState: JobStateEnum.COMPLETE, jobStatus: JobStatusEnum.SUCCESSFUL }).catch((err) => {
                    npmlog.error(NAMESPACE, `Failed to Patch Job ${jobObjectId}`, err?.message || err);
                });
                res.status(migrationResponse.successfull.length ? (migrationResponse.unsuccessfull ? 409 : 200) : 500).json(migrationResponse);
            })
            .catch(async (err) => {
                try {
                    await CM.patchObjectByObjectTypeAndId(ObjectTypeEnum.JOB, jobObjectId, { jobState: JobStateEnum.FAILED, jobStatus: JobStatusEnum.ERROR });
                    res.status(500).send({
                        ...migrationResponse,
                        error: err?.message || err
                    });
                } catch (err) {
                    res.status(500).send({
                        ...migrationResponse,
                        error: err?.message || err
                    });
                }
            });
    };
}

export default new MigrationController();
