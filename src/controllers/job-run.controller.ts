import { RequestHandler } from 'express';
import npmlog from 'npmlog';
import MigrationRequest, { JobRunRequest } from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import CMApiService from '../services/api/cm.api.service';
import SearchApiService from '../services/api/search.api.service';
import migrationFactoryService from '../services/migration.factory.service';
import { JobStateEnum, JobStatusEnum, ObjectMigrationJobType } from '../types/job.types';
import { IJob, ObjectTypeEnum } from '../types/object.types';
import jobUtils from '../utils/job.utils';
import { mutateAuthToken } from '../utils/request.util';

const NAMESPACE = 'Job Run Controller';

class JobRunController {
    public runJob: RequestHandler = async (req, res, next) => {
        npmlog.info(NAMESPACE, `Running job with ${JSON.stringify(req.body)}`);
        const jobRunRequest = req.body as JobRunRequest;
        const authorization = req.headers.authorization as string;

        const SEARCH = new SearchApiService().withProfile(authorization);
        const CM = new CMApiService().withProfile(authorization);

        try {
            const query = {
                $query: {
                    $and: [
                        {
                            objectId: jobRunRequest.jobId
                        },
                        {
                            jobType: ObjectMigrationJobType
                        }
                    ]
                }
            };
            const jobs: IJob[] = await SEARCH.getObjectsByObjectTypeAndIdAdvanced<IJob[]>(ObjectTypeEnum.JOB, query);

            if (!jobs.length) {
                res.status(500).send({
                    ...jobRunRequest,
                    error: `No job object has been found with that id`
                });
                return;
            }

            const job: IJob = jobs[0];

            if (!(job.values && jobUtils.verifyMigrationRequestData(job.values))) {
                res.status(500).send({
                    ...jobRunRequest,
                    error: `Bad Migration data found`
                });
                return;
            }

            const migrationRequest = job.values as MigrationRequest;
            try {
                await mutateAuthToken(migrationRequest, req.headers.authorization as string);
            } catch (err: any) {
                npmlog.error(NAMESPACE, 'Error getting authorization tokens', err?.message ?? err);
                return res.status(500).send({
                    error: err.message ?? err
                });
            }

            const migrationResponse: MigrationResponse = {
                objectType: migrationRequest.objectType,
                sourceEnvironment: migrationRequest.sourceEnvironment,
                tenant: migrationRequest.tenant,
                targetEnvironment: migrationRequest.targetEnvironment,
                successfull: [],
                unsuccessfull: [],
                resubmit: migrationRequest,
                jobObjectId: job.objectId
            };

            migrationFactoryService
                .getMigrationService(migrationRequest.objectType)
                .migrate(migrationRequest)
                .then(async (response: MigrationResponse) => {
                    response.jobObjectId = job.objectId;
                    npmlog.info(NAMESPACE, `Migraton result: ${JSON.stringify(response)}`);
                    await CM.patchObjectByObjectTypeAndId(ObjectTypeEnum.JOB, job.objectId!, { jobState: JobStateEnum.COMPLETE, jobStatus: JobStatusEnum.SUCCESSFUL }).catch((err) => {
                        npmlog.error(NAMESPACE, `Failed to Patch Job ${job.objectId!}`, err?.message || err);
                    });
                    res.status(response.successfull.length ? (response.unsuccessfull ? 409 : 200) : 500).json(response);
                })
                .catch(async (err) => {
                    try {
                        await CM.patchObjectByObjectTypeAndId(ObjectTypeEnum.JOB, job.objectId!, { jobState: JobStateEnum.FAILED, jobStatus: JobStatusEnum.ERROR });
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
        } catch (err: any) {
            res.status(500).send({
                ...jobRunRequest,
                error: err?.message || err
            });
        }
    };
}

export default new JobRunController();
