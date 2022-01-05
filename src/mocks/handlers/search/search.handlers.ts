import mockServices from './__mocks__/mockServices.json';
import plan1 from './__mocks__/services/d0d431ea-5fa3-4dd7-86d6-b712225791dc.json';
import plan2 from './__mocks__/services/8c803d87-abd7-4da4-9cd8-75c969fd4670.json';
import plannotfound from './__mocks__/services/HRAF HMO Large saasasaices-Air-Alternative Medicine15.json';
import abbreviation1 from './__mocks__/abbreviations/Service name - HRAF HMO Large saasasaices-Air-Alternative Medicine15.json';
import apiEnvironmentProviderUtil from '../../../utils/api.environment.provider.util';
import { rest } from 'msw';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ServiceTypeEnum } from '../../../types/service.types';

const customHandlers = [
    rest.get(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.SEARCH)}/content*`, async (req, res, ctx) => {
        const query = req.url.searchParams.get('q');

        if (query) {
            if (query.startsWith(`TYPE:"service" AND objectId: "d0d431ea-5fa3-4dd7-86d6-b712225791dc"`)) {
                return res(ctx.status(200), ctx.json(plan1));
            } else if (query.startsWith(`TYPE:"abbreviation" AND component:"Service name" AND (=originalTerm:"HRAF HMO Large saasasaices-Air-Alternative Medicine15")`)) {
                return res(ctx.status(200), ctx.json(abbreviation1));
            } else if (/TYPE:"group"*/.test(query)) {
                return res(ctx.status(200), ctx.json(mockServices));
            }
        }
    }),
    rest.get(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.SEARCH)}/content*`, async (req, res, ctx) => {
        const query = req.url.searchParams.get('q');

        if (query) {
            if (query.startsWith(`TYPE:"service" AND (=originalServiceName:"Maternity Delivery - not global-Office Visits-NA-NA"`)) {
                return res(ctx.status(200), ctx.json(plan2));
            } else if (query.startsWith(`TYPE:"service" AND (=originalServiceName:"HRAF HMO Large saasasaices-Air-Alternative Medicine15"`)) {
                return res(ctx.status(200), ctx.json(plannotfound));
            } else if (/TYPE:"group"*/.test(query)) {
                return res(ctx.status(200), ctx.json(mockServices));
            }
        }
    })
];

export default customHandlers;
