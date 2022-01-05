import apiCollectionProvider from '../../../utils/api.collection.provider';
import apiEnvironmentProviderUtil from '../../../utils/api.environment.provider.util';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ObjectTypeEnum } from '../../../types/object.types';
import { rest } from 'msw';
import { ServiceTypeEnum } from '../../../types/service.types';

const ppmHandlers = [
    rest.post(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.PPM)}/${apiCollectionProvider.getCollectionByObjectType(ObjectTypeEnum.SERVICE)}`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json('417d6e0b-38d1-405b-9b4d-c8a294753adf'));
        }
    )
];

export default ppmHandlers;
