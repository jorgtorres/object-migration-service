import { EnvironmentTypeEnum } from '../types/environment.types';
import { ServiceTypeEnum } from '../types/service.types';
import { apis, serviceList } from '../config/env.config';

class EnvironmentProvider {
    public getURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum, local?: boolean): string {
        //if (config.environment == Environment.DEVELOPEMENT) {
        return apis.find((api) => api.name === environment)?.url! + serviceList.find((s) => s.name === service)?.url!;
        /*} else {
            const baseApi = apis.find((api) => api.name === environment);
            return (baseApi?.externalUrl! || baseApi?.url!) + serviceList.find((s) => s.name === service)?.url!;
        }*/
    }
}

export default new EnvironmentProvider();
