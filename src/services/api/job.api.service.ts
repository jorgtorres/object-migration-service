import npmlog from 'npmlog';
import JobRunRequest from '../../dtos/jobrun.request.dto';
import MigrationRequest from '../../dtos/migration.request.dto';
import NotFoundError from '../../errors/not-found.error';
import { JobStateEnum, JobStatusEnum, ObjectMigrationJobType } from '../../types/job.types';
import { ObjectTypeEnum, IJob } from '../../types/object.types';
import jobUtils from '../../utils/job.utils';
import ApiBaseService from './api.base.service';
import CMApiService from './cm.api.service';
import SearchApiService from './search.api.service';
const { v4: uuidv4 } = require('uuid');

const NAMESPACE = 'Job api service';

class JobAPiService extends ApiBaseService {
    public createMigrationJob = (migrationRequest: MigrationRequest): Promise<string> => {
        return new Promise((resolve, reject) => {
            const CM = new CMApiService().withProfile(this.authToken!);

            const objectId = uuidv4();

            const migrationRequestPayload = { ...migrationRequest };
            delete migrationRequestPayload?.userToken;
            delete migrationRequestPayload?.oAuthToken;

            const job: IJob = {
                masterJobId: objectId,
                objectId,
                parentId: '0',
                jobType: ObjectMigrationJobType,
                jobSubType: migrationRequestPayload.objectType,
                jobState: JobStateEnum.DRAFT,
                jobStatus: JobStatusEnum.DRAFT,
                values: {
                    objectMigrationRequest: migrationRequestPayload
                }
            };

            CM.createObjectByObjectType(ObjectTypeEnum.JOB, job)
                .then((jobId: string) => {
                    resolve(jobId);
                })
                .catch((err: Error) => {
                    npmlog.error(NAMESPACE, 'Failed to create job', err?.message || err);
                    reject(err);
                });
        });
    };

    public patchMigrationJob = (jobId: string, jobData: any): Promise<any> => {
        return new Promise((resolve, reject) => {
            const CM = new CMApiService().withProfile(this.authToken!);

            CM.patchObjectByObjectTypeAndId(ObjectTypeEnum.JOB, jobId, jobData)
                .then(resolve)
                .catch((err: Error) => {
                    npmlog.error(NAMESPACE, `Failed to patch job ${jobId}`, err?.message || err);
                    reject(err);
                });
        });
    };

    public findJobById = (jobRunRequest: JobRunRequest): Promise<IJob> => {
        return new Promise((resolve, reject) => {
            const SEARCH = new SearchApiService().withProfile(this.authToken!);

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

            SEARCH.getObjectsByObjectTypeAndIdAdvanced<IJob[]>(ObjectTypeEnum.JOB, query)
                .then((jobs) => {
                    if (jobs?.length > 0) {
                        const job: IJob = jobs[0];

                        if (job.values && jobUtils.verifyMigrationRequestData(job.values.objectMigrationRequest)) {
                            resolve(job);
                        } else {
                            reject({ ...jobRunRequest, error: 'Bad migration data' });
                        }
                    } else {
                        reject(new NotFoundError('Job not found'));
                    }
                })
                .catch((err: Error) => {
                    npmlog.error(NAMESPACE, 'Error searching job', err?.message || err);
                    reject(err);
                });
        });
    };
}

export default JobAPiService;
