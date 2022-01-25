import mockServices from './__mocks__/mockServices.json';
import service1 from './__mocks__/services/d0d431ea-5fa3-4dd7-86d6-b712225791dc.json';
import service2 from './__mocks__/services/8c803d87-abd7-4da4-9cd8-75c969fd4670.json';
import servicenotfound from './__mocks__/services/HRAF HMO Large saasasaices-Air-Alternative Medicine15.json';
import abbreviation1 from './__mocks__/abbreviations/Service name_Tints.json';
import plan1 from './__mocks__/plans/0f2ba0ae-59db-4b6c-9a81-100ee3cdadee.json';
import product1 from './__mocks__/products/799aa592-b180-4270-858b-0597e11ee887.json';
import template1 from './__mocks__/templates/d39adf9b-d676-475d-adb2-0c9dc0d3344e.json';
import template2 from './__mocks__/templates/c27781c4-e1c6-42a5-b60a-6e6491893fe1.json';
import showRule1 from './__mocks__/showRule/ruleStatus-Inactive-ruleDataFields.json';
import organization1 from './__mocks__/organization/organization.json';
import apiEnvironmentProviderUtil from '../../../utils/api.environment.provider.util';
import { rest } from 'msw';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ServiceTypeEnum } from '../../../types/service.types';

const searchHandlers = [
    rest.get(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.SEARCH)}/content*`, async (req, res, ctx) => {
        const query = req.url.searchParams.get('q');

        if (query) {
            if (query.startsWith(`TYPE:"template" AND (=objectId:"d39adf9b-d676-475d-adb2-0c9dc0d3344e")`)) {
                return res(ctx.status(200), ctx.json(template1));
            } else if (query.startsWith(`TYPE:"service" AND objectId: "d0d431ea-5fa3-4dd7-86d6-b712225791dc"`)) {
                return res(ctx.status(200), ctx.json(service1));
            } else if (query.startsWith(`TYPE:"abbreviation" AND component:"Service name" AND (=originalTerm:"Tints")`)) {
                return res(ctx.status(200), ctx.json(abbreviation1));
            } else if (/TYPE:"service"*/.test(query)) {
                return res(ctx.status(200), ctx.json(mockServices));
            }
        }
    }),
    rest.get(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.SEARCH)}/content*`, async (req, res, ctx) => {
        const query = req.url.searchParams.get('q');

        if (query) {
            if (query.startsWith(`TYPE:"organization" AND orgName:"anthem"`)) {
                return res(ctx.status(200), ctx.json(organization1));
            } else if (query.startsWith(`TYPE:"showRule" AND (=ruleStatus:"Inactive")`)) {
                return res(ctx.status(200), ctx.json(showRule1));
            } else if (query.startsWith(`TYPE:"template" AND (=name:"01252022074328325.docx")`)) {
                return res(ctx.status(200), ctx.json(template2));
            } else if (query.startsWith(`TYPE:"service" AND (=originalServiceName:"Maternity Delivery - not global"`)) {
                return res(ctx.status(200), ctx.json(service2));
            } else if (query.startsWith(`TYPE:"service" AND (=originalServiceName:"Tints"`)) {
                return res(ctx.status(200), ctx.json(servicenotfound));
            } else if (/TYPE:"service"*/.test(query)) {
                return res(ctx.status(200), ctx.json(mockServices));
            }
        }
    }),
    rest.get(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDSTB, ServiceTypeEnum.SEARCH)}/content*`, async (req, res, ctx) => {
        const query = req.url.searchParams.get('q');

        if (query) {
            if (query.startsWith(`TYPE:"product" AND (=name:"2020 ME2B-L-SOS-LG (WGS) PPO INN"`)) {
                return res(ctx.status(200), ctx.json(product1));
            }
        }
    }),
    rest.post(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDSTB, ServiceTypeEnum.SEARCH)}/advanced*`, async (req, res, ctx) => {
        const body: any = req?.body;

        if (body?.$query) {
            if (body?.$query.$and[0].name.$value.startsWith(`Place Services Inc.-Empire PPO_0000_20190101_20201231_00_139`)) {
                return res(ctx.status(200), ctx.json(plan1));
            }
        }
    }),
    rest.post(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.BLDINT, ServiceTypeEnum.SEARCH)}/advanced*`, async (req, res, ctx) => {
        const body: any = req?.body;

        if (body?.$query) {
            if (body?.$query.$and[0].name.$value.startsWith(`2020 ME2B-L-SOS-LG (WGS) PPO INN`)) {
                return res(ctx.status(200), ctx.json(product1));
            }
        }
    })
];

export default searchHandlers;
