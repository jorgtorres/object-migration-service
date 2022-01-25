import { rest } from 'msw';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ServiceTypeEnum } from '../../../types/service.types';
import apiEnvironmentProviderUtil from '../../../utils/api.environment.provider.util';

const mcmHandlers = [
    rest.patch(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.MCM)}/templates*`, async (req, res, ctx) => {
        return res(ctx.status(200), ctx.json({}));
    })
];

export default mcmHandlers;
