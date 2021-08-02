import { EnvironmentTypeEnum } from '../types/environment.types';
import { ObjectTypeEnum } from '../types/object.types';
import { TenantTypeEnum } from '../types/tenant.types';

export interface MigrationRequestObject {
    objectId: string;
    targetName?: string;
}

export default interface MigrationRequest {
    objectType: ObjectTypeEnum;
    sourceEnviroment: EnvironmentTypeEnum;
    tenant: TenantTypeEnum;
    targetEnviroment: EnvironmentTypeEnum;
    objects: MigrationRequestObject[];
    doYouWantToMigrateRules?: boolean;
}

export interface JobRunRequest {
    jobId: string;
}
