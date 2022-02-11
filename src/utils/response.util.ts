import MigrationRequest, { MigrationRequestObject } from '../dtos/migration.request.dto';
import MigrationResponse from '../dtos/migration.response.dto';
import { JobStateEnum, JobStatusEnum } from '../types/job.types';

export const getJobStatus = (response: MigrationResponse) => {
    if (!response?.successful?.length) {
        return JobStatusEnum.ERROR;
    }

    return response.unsuccessful?.length ? JobStatusEnum.PARTIALLY_SUCCESSFUL : JobStatusEnum.SUCCESSFUL;
};

export const getResponseStatusCode = (response: MigrationResponse) => {
    if (!response?.successful?.length) {
        return 500;
    }

    return response.unsuccessful ? 409 : 200;
};

export const buildJobData = (response: MigrationResponse) => {
    const objectMigrationResponse = { ...response };
    delete objectMigrationResponse.userToken;
    delete objectMigrationResponse.oAuthToken;
    const jobStatus = getJobStatus(response);

    return {
        jobState: JobStateEnum.COMPLETE,
        jobStatus: jobStatus,
        processingDetails: [JSON.stringify(objectMigrationResponse)],
        errors: null
    };
};

export const appendResubmitToPayload = (request: MigrationRequest, response: MigrationResponse) => {
    delete request.userToken;
    delete request.oAuthToken;
    if (response.unsuccessful) {
        response.resubmit = {
            ...request,
            objects: response.unsuccessful.map((unsuccessful) => {
                return { objectId: unsuccessful.objectId, targetName: unsuccessful.objectName } as MigrationRequestObject;
            })
        };
    }
};
