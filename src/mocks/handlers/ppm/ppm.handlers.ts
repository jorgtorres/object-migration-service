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
    ),
    rest.post(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDSTB, ServiceTypeEnum.PPM)}/${apiCollectionProvider.getCollectionByObjectType(ObjectTypeEnum.PLAN)}`,
        async (req, res, ctx) => {
            const body: any = req.body;
            if (body.objectId === '0f2ba0ae-59db-4b6c-9a81-100ee3cdadee') {
                return res(ctx.status(409), ctx.json({ httpStatusCode: 409 }));
            }
            if (body.objectId === '3b5c57c6-22f3-448c-b62f-97c9a32f1abc') {
                return res(ctx.status(400), ctx.json({ httpStatusCode: 400, errorDetails: ['product does not exists'] }));
            }
            return res(ctx.status(200), ctx.json('518ff5aa-2689-4247-907e-28c3b8117350'));
        }
    ),
    rest.post(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDSTB, ServiceTypeEnum.PPM)}/unlock/${apiCollectionProvider.getCollectionByObjectType(ObjectTypeEnum.PLAN)}*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(''));
        }
    ),
    rest.patch(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDSTB, ServiceTypeEnum.PPM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.PLAN
        )}/3b5c57c6-22f3-448c-b62f-97c9a32f1abc*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(''));
        }
    ),
    rest.patch(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDSTB, ServiceTypeEnum.PPM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.PLAN
        )}/0f2ba0ae-59db-4b6c-9a81-100ee3cdadee*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(''));
        }
    ),
    rest.patch(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDSTB, ServiceTypeEnum.PPM)}/${apiCollectionProvider.getCollectionByObjectType(ObjectTypeEnum.PRODUCT)}*`,
        async (req, res, ctx) => {
            return res(ctx.status(500), ctx.json(''));
        }
    )
];

export default ppmHandlers;
