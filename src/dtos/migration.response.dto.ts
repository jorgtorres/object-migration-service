import { ObjectTypeEnum } from '../types/object.types';
import MigrationRequest from './migration.request.dto';

export interface MigrationResponseObject {
    objectId: string;
    objectName?: string;
    cause?: string;
}

export default interface MigrationResponse {
    objectType: ObjectTypeEnum;

    sourceEnviroment: string;
    tenant: string;
    targetEnviroment: string;

    successfull: MigrationResponseObject[];
    unsuccessfull?: MigrationResponseObject[];

    resubmit?: MigrationRequest;
    error?: string;
}
