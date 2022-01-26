import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ObjectTypeEnum } from '../../../types/object.types';
import { TenantTypeEnum } from '../../../types/tenant.types';
import migrationFactoryService from '../../migration.factory.service';
import MigrationResponse from '../../../dtos/migration.response.dto';

test.skip('should migrate template and return migrated object', async () => {
    require('form-data');
    const migrationRequest = {
        objectType: ObjectTypeEnum.TEMPLATE,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.DEVINT,
        objects: [
            {
                objectId: 'd39adf9b-d676-475d-adb2-0c9dc0d3344e',
                targetName: '01252022074328325.docx',
                migrateRules: false
            }
        ],
        userToken: ''
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse).not.toBeNull();
    expect(objectMigrationResponse.successful[0].objectName).toBe(migrationRequest.objects[0].targetName);
});

test('should migrate template with dataFields and return migrated object', async () => {
    require('form-data');
    const migrationRequest = {
        objectType: ObjectTypeEnum.TEMPLATE,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.DEVINT,
        objects: [
            {
                objectId: '56bf8bd9-1a81-4e8a-ab63-1aff5e88d90c',
                targetName: '01252022074328325.docx',
                migrateRules: true
            }
        ],
        userToken: ''
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse).not.toBeNull();
    expect(objectMigrationResponse.successful[0].objectName).toBe(migrationRequest.objects[0].targetName);
});
