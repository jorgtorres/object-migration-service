import apiCollectionProvider from '../../../utils/api.collection.provider';
import apiEnvironmentProviderUtil from '../../../utils/api.environment.provider.util';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import mockServiceResponse from './__mocks__/services/mockService.json';
import { ObjectTypeEnum } from '../../../types/object.types';
import { rest } from 'msw';
import { ServiceTypeEnum } from '../../../types/service.types';

const cmHandlers = [
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(ObjectTypeEnum.SERVICE)}/objectId*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(mockServiceResponse));
        }
    )
];

export default cmHandlers;
