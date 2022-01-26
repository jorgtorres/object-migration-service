import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ObjectTypeEnum } from '../../../types/object.types';
import { TenantTypeEnum } from '../../../types/tenant.types';
import migrationFactoryService from '../../migration.factory.service';
import MigrationResponse from '../../../dtos/migration.response.dto';

test('should migrate service and return migrated object', async () => {
    const migrationRequest = {
        objectType: ObjectTypeEnum.SERVICE,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.DEVINT,
        objects: [
            {
                objectId: 'd0d431ea-5fa3-4dd7-86d6-b712225791dc',
                targetName: '8-Maternity Delivery - not global-Office Visits-NA-NA'
            }
        ],
        userToken: ''
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse).not.toBeNull();
    expect(objectMigrationResponse.successful[0].objectName).toBe(migrationRequest.objects[0].targetName);
});

test('should not find the objectId in the source environment', async () => {
    const migrationRequest = {
        objectType: ObjectTypeEnum.SERVICE,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.DEVINT,
        objects: [
            {
                objectId: '2908b47c-45e2-4fbe-9290-70f487a94c29',
                targetName: 'Vision care Medicare covered - Glasses/Contacts following Medicare-covered cataract surgery'
            }
        ],
        userToken: ''
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse?.unsuccessful![0].cause).toContain('not found');
});

test('should not find the object in the target environment', async () => {
    const migrationRequest = {
        objectType: ObjectTypeEnum.SERVICE,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.DEVINT,
        objects: [
            {
                objectId: '583861bb-e6b1-4abc-a1bf-fd91f1b237b7',
                targetName: '198-Tints-Standard Lenses Treatments-Adult-NA'
            }
        ],
        userToken: ''
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse.successful[0].objectName).toBe(migrationRequest.objects[0].targetName);
});
