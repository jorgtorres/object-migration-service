import { EnvironmentTypeEnum } from '../types/environment.types';
import { ServiceTypeEnum } from '../types/service.types';

class EnviromentProvider {
    public getURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum): string {
        return `http://${environment}.highroads.local/${service}`;
    }
}

export default new EnviromentProvider();
