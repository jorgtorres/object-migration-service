import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { IService, ObjectTypeEnum } from '../../../types/object.types';
import { TenantTypeEnum } from '../../../types/tenant.types';
import CMApiService from '../cm.api.service';

it('calls axios and return service by criteria', async () => {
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
    const sourceCMApiService = new CMApiService().withEnvironment(EnvironmentTypeEnum.BLDINT, migrationRequest);
    const sourceService: IService = await sourceCMApiService.getByObjectTypeAndId<IService>(migrationRequest.objectType, 'd0d431ea-5fa3-4dd7-86d6-b712225791dc', 2);
    expect(sourceService).not.toBeNull();
});
