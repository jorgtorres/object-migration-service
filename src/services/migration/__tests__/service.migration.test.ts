import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ObjectTypeEnum } from '../../../types/object.types';
import { TenantTypeEnum } from '../../../types/tenant.types';
import migrationFactoryService from '../../migration.factory.service';
import MigrationResponse from '../../../dtos/migration.response.dto';

test('should migrate service and return object name', async () => {
    const migrationRequest = {
        objectType: ObjectTypeEnum.SERVICE,
        sourceEnvironment: EnvironmentTypeEnum.BLDINT,
        tenant: TenantTypeEnum.ANTHEM,
        targetEnvironment: EnvironmentTypeEnum.DEVINT,
        objects: [
            {
                objectId: '2908b47c-45e2-4fbe-9290-70f487a94c28',
                targetName: 'Vision care Medicare covered - Glasses/Contacts following Medicare-covered cataract surgery'
            }
        ],
        userToken: 'Bearer eyAidXNlcm5hbWUiOiJhZG1pbkBhbnRoZW0uY29tIiwKICAib3JnYW5pemF0aW9uIjoiYW50aGVtLmNvbSIsCiAgInJvbGVzIjpbIkhSU3VwZXJBZG1pbiIsICJPYmplY3RNaWdyYXRpb25fVGVtcGxhdGVfVXNlciJdCn0='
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
        userToken: 'Bearer eyAidXNlcm5hbWUiOiJhZG1pbkBhbnRoZW0uY29tIiwKICAib3JnYW5pemF0aW9uIjoiYW50aGVtLmNvbSIsCiAgInJvbGVzIjpbIkhSU3VwZXJBZG1pbiIsICJPYmplY3RNaWdyYXRpb25fVGVtcGxhdGVfVXNlciJdCn0='
    };
    const objectMigrationResponse: MigrationResponse = await migrationFactoryService.getMigrationService(migrationRequest.objectType).migrate(migrationRequest);
    expect(objectMigrationResponse?.unsuccessful![0].cause).toContain('not found');
});
