import { EnvironmentTypeEnum } from '../types/environment.types';
import { ServiceTypeEnum } from '../types/service.types';
import config from '../config/app.config';
import { apis, serviceList } from '../config/env.config';
import Enviroment from '../enviroment';

class EnviromentProvider {
    public getURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum, local?: boolean): string {
        if (config.enviroment == Enviroment.DEVELOPEMENT) {
            return apis.find((api) => api.name === environment)?.url! + serviceList.find((s) => s.name === service)?.url!;
        } else {
            const baseApi = apis.find((api) => api.name === environment);
            return (baseApi?.externalUrl! || baseApi?.url!) + serviceList.find((s) => s.name === service)?.url!;
        }
    }
}

export default new EnviromentProvider();
