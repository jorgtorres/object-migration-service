import apiCollectionProvider from '../../../utils/api.collection.provider';
import apiEnvironmentProviderUtil from '../../../utils/api.environment.provider.util';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import plan from './__mocks__/services/d0d431ea-5fa3-4dd7-86d6-b712225791dc-1.json';
import plan2 from './__mocks__/services/417d6e0b-38d1-405b-9b4d-c8a294753adf.json';
import plan1status from './__mocks__/services/8c803d87-abd7-4da4-9cd8-75c969fd4670-status.json';
import plannotfound from './__mocks__/services/2908b47c-45e2-4fbe-9290-70f487a94c29.json';
import { ObjectTypeEnum } from '../../../types/object.types';
import { rest } from 'msw';
import { ServiceTypeEnum } from '../../../types/service.types';

const cmHandlers = [
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/d0d431ea-5fa3-4dd7-86d6-b712225791dc*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(plan));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/8c803d87-abd7-4da4-9cd8-75c969fd4670/status`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(plan1status));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/2908b47c-45e2-4fbe-9290-70f487a94c29`,
        async (req, res, ctx) => {
            return res(ctx.status(404), ctx.json(plannotfound));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/417d6e0b-38d1-405b-9b4d-c8a294753adf*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(plan2));
        }
    )
];

export default cmHandlers;
