import { EnvironmentTypeEnum } from '../../types/environment.types';
import { apis } from '../../config/env.config';

abstract class ApiBaseService {
    protected enviroment!: EnvironmentTypeEnum;

    public withEnviroment(enviroment?: EnvironmentTypeEnum) {
        if (enviroment) {
            this.enviroment = enviroment;
        } else {
            const env = process.env.ENVIRONMENT?.toLowerCase();
            const apienv = apis.find((api) => env === api.name) || EnvironmentTypeEnum.BLDINT;
            this.enviroment = apienv as EnvironmentTypeEnum;
        }

        return this;
    }
}
export default ApiBaseService;
