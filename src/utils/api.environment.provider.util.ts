import { EnvironmentTypeEnum } from '../types/environment.types';
import { ServiceTypeEnum } from '../types/service.types';

class EnviromentProvider {
    public getURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum, local?: boolean): string {
        //if (local) return `http://localhost:8080/${service}`;
        return `http://${environment}.highroads.local/${service}`;
    }
}

export default new EnviromentProvider();
