import MigrationResponse from '../../../dtos/migration.response.dto';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ObjectTypeEnum } from '../../../types/object.types';
import { TenantTypeEnum } from '../../../types/tenant.types';
import migrationFactoryService from '../../migration.factory.service';

test('should migrate plan and return migrated object', async () => {
    const migrationRequest = {
        objectType: ObjectTypeEnum.PLAN,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.BLDSTB,
        objects: [
            {
                objectId: 'fc61443d-7878-467a-848f-eb886f4b646e',
                targetName: 'Place Services Inc.-Empire PPO_0000_20190101_20201231_00_171'
            }
        ],
        userToken: ''
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse.successful[0].objectName).toBe(migrationRequest.objects[0].targetName);
});

test('should patch plan and return migrated object', async () => {
    const migrationRequest = {
        objectType: ObjectTypeEnum.PLAN,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.BLDSTB,
        objects: [
            {
                objectId: '0f2ba0ae-59db-4b6c-9a81-100ee3cdadee',
                targetName: 'Place Services Inc.-Empire PPO_0000_20190101_20201231_00_139'
            }
        ],
        userToken: ''
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse.successful[0].objectName).toBe(migrationRequest.objects[0].targetName);
});

test('should fail to create product and plan and return migrated object', async () => {
    const migrationRequest = {
        objectType: ObjectTypeEnum.PLAN,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.BLDSTB,
        objects: [
            {
                objectId: '3b5c57c6-22f3-448c-b62f-97c9a32f1abc',
                targetName: 'Anthem Blue Choice PPO 2500/20%/5500 Rx ME15 V_0000_20200701_20991231_0000_CY_634'
            }
        ],
        userToken: ''
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse?.unsuccessful!.length).toBe(1);
});
