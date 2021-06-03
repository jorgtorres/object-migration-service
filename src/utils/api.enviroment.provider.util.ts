import { EnvironmentTypeEnum } from '../types/enviroment.types';
import { ServiceTypeEnum } from '../types/service.types';

class EnviromentProvider {
    public getURLByEnviroment(enviroment: EnvironmentTypeEnum, service: ServiceTypeEnum): string {
        return `http://${enviroment}.highroads.local/${service}`;
    }
}

export default new EnviromentProvider();
