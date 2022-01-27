import apiCollectionProvider from '../../../utils/api.collection.provider';
import apiEnvironmentProviderUtil from '../../../utils/api.environment.provider.util';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import service1 from './__mocks__/services/d0d431ea-5fa3-4dd7-86d6-b712225791dc-1.json';
import service2 from './__mocks__/services/417d6e0b-38d1-405b-9b4d-c8a294753adf.json';
import service3 from './__mocks__/services/583861bb-e6b1-4abc-a1bf-fd91f1b237b7.json';
import plan1 from './__mocks__/plans/fc61443d-7878-467a-848f-eb886f4b646e.json';
import plan2 from './__mocks__/plans/0f2ba0ae-59db-4b6c-9a81-100ee3cdadee.json';
import plan3 from './__mocks__/plans/3b5c57c6-22f3-448c-b62f-97c9a32f1abc.json';
import product1 from './__mocks__/products/799aa592-b180-4270-858b-0597e11ee887.json';
import template1 from './__mocks__/templates/c27781c4-e1c6-42a5-b60a-6e6491893fe1.json';
import template1dataFields from './__mocks__/templates/c27781c4-e1c6-42a5-b60a-6e6491893fe1-datafields.json';
import template2dataFields from './__mocks__/templates/cc2aaed3-2aa1-438c-addd-95bf9ece700f-dataFields.json';
import template1templateSources from './__mocks__/templates/c27781c4-e1c6-42a5-b60a-6e6491893fe1-templateSources.json';
import template2templateSources from './__mocks__/templates/d39adf9b-d676-475d-adb2-0c9dc0d3344e-templateSources.json';
import template3templateSources from './__mocks__/templates/cc2aaed3-2aa1-438c-addd-95bf9ece700f-templateSources.json';
import template4templateSources from './__mocks__/templates/56bf8bd9-1a81-4e8a-ab63-1aff5e88d90c-templateSources.json';
import template2 from './__mocks__/templates/d39adf9b-d676-475d-adb2-0c9dc0d3344e.json';
import service1status from './__mocks__/services/8c803d87-abd7-4da4-9cd8-75c969fd4670-status.json';
import servicenotfound from './__mocks__/services/2908b47c-45e2-4fbe-9290-70f487a94c29.json';
import { ObjectTypeEnum } from '../../../types/object.types';
import { rest } from 'msw';
import { ServiceTypeEnum } from '../../../types/service.types';

const cmHandlers = [
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/d0d431ea-5fa3-4dd7-86d6-b712225791dc*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(service1));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/8c803d87-abd7-4da4-9cd8-75c969fd4670/status`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(service1status));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/2908b47c-45e2-4fbe-9290-70f487a94c29`,
        async (req, res, ctx) => {
            return res(ctx.status(404), ctx.json(servicenotfound));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/417d6e0b-38d1-405b-9b4d-c8a294753adf*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(service2));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.SERVICE
        )}/583861bb-e6b1-4abc-a1bf-fd91f1b237b7*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(service3));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.PLAN
        )}/fc61443d-7878-467a-848f-eb886f4b646e*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(plan1));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.PLAN
        )}/0f2ba0ae-59db-4b6c-9a81-100ee3cdadee*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(plan2));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.PLAN
        )}/3b5c57c6-22f3-448c-b62f-97c9a32f1abc*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(plan3));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDSTB, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.PRODUCT
        )}/799aa592-b180-4270-858b-0597e11ee887/status*`,
        async (req, res, ctx) => {
            return res(
                ctx.status(200),
                ctx.json({
                    lockedAt: null,
                    isLocked: false,
                    lockedBy: null
                })
            );
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.PRODUCT
        )}/799aa592-b180-4270-858b-0597e11ee887*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(product1));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.TEMPLATE
        )}/d39adf9b-d676-475d-adb2-0c9dc0d3344e/content*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.set('content-length', '1234'), ctx.json('{}'));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.TEMPLATE
        )}/56bf8bd9-1a81-4e8a-ab63-1aff5e88d90c/content*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.set('content-length', '1234'), ctx.json('{}'));
        }
    ),
    rest.post(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.TEMPLATE
        )}/c27781c4-e1c6-42a5-b60a-6e6491893fe1*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(template1));
        }
    ),
    rest.post(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.TEMPLATE
        )}/cc2aaed3-2aa1-438c-addd-95bf9ece700f*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json(template1));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.TEMPLATE
        )}/c27781c4-e1c6-42a5-b60a-6e6491893fe1*`,
        async (req, res, ctx) => {
            const expand = req.url.searchParams.get('expand');
            if (expand) {
                if (expand.startsWith('dataFields')) return res(ctx.status(200), ctx.json(template1dataFields));
                if (expand.startsWith('templateSources')) return res(ctx.status(200), ctx.json(template1templateSources));
            }
            return res(ctx.status(200), ctx.json(template1));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.TEMPLATE
        )}/cc2aaed3-2aa1-438c-addd-95bf9ece700f*`,
        async (req, res, ctx) => {
            const expand = req.url.searchParams.get('expand');
            if (expand) {
                if (expand.startsWith('dataFields')) return res(ctx.status(200), ctx.json(template2dataFields));
                if (expand.startsWith('templateSources')) return res(ctx.status(200), ctx.json(template3templateSources));
            }
            return res(ctx.status(200), ctx.json(template1));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.TEMPLATE
        )}/d39adf9b-d676-475d-adb2-0c9dc0d3344e*`,
        async (req, res, ctx) => {
            const expand = req.url.searchParams.get('expand');
            if (expand) {
                if (expand.startsWith('templateSources')) return res(ctx.status(200), ctx.json(template2templateSources));
            }
            return res(ctx.status(200), ctx.json(template2));
        }
    ),
    rest.get(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(
            ObjectTypeEnum.TEMPLATE
        )}/56bf8bd9-1a81-4e8a-ab63-1aff5e88d90c*`,
        async (req, res, ctx) => {
            const expand = req.url.searchParams.get('expand');
            if (expand) {
                if (expand.startsWith('templateSources')) return res(ctx.status(200), ctx.json(template4templateSources));
            }
            return res(ctx.status(200), ctx.json(template2));
        }
    ),
    rest.patch(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(ObjectTypeEnum.TEMPLATE_SOURCE)}*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json({}));
        }
    ),
    rest.patch(
        `${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(ObjectTypeEnum.TEMPLATE)}*`,
        async (req, res, ctx) => {
            return res(ctx.status(200), ctx.json({}));
        }
    )
];

export default cmHandlers;
