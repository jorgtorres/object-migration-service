import { rest } from 'msw';
import { EnvironmentTypeEnum } from '../../../types/environment.types';
import { ServiceTypeEnum } from '../../../types/service.types';
import apiEnvironmentProviderUtil from '../../../utils/api.environment.provider.util';
import extractContentControls from './__mocks__/extractContentControls.json';

const mmHandlers = [
    rest.get(`${apiEnvironmentProviderUtil.getURLByEnvironment(EnvironmentTypeEnum.DEVINT, ServiceTypeEnum.MM)}/Template/ExtractContentControls*`, async (req, res, ctx) => {
        return res(ctx.status(200), ctx.json(extractContentControls));
    })
];

export default mmHandlers;
