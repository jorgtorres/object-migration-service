import { EnvironmentTypeEnum } from '../types/environment.types';
import { ObjectTypeEnum } from '../types/object.types';
import { TenantTypeEnum } from '../types/tenant.types';

export interface MigrationRequestObject {
    objectId: string;
    targetName?: string;
    migrateRules?: boolean;
}

export default interface MigrationRequest {
    objectType: ObjectTypeEnum;
    sourceEnvironment: EnvironmentTypeEnum;
    tenant: TenantTypeEnum;
    targetEnvironment: EnvironmentTypeEnum;
    objects: MigrationRequestObject[];
    userToken?: string;
    oAuthToken?: string;
}
