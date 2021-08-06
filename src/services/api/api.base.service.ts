import { EnvironmentTypeEnum } from '../../types/environment.types';
import { apis } from '../../config/env.config';

abstract class ApiBaseService {
    protected environment!: EnvironmentTypeEnum;

    public withEnvironment(environment?: EnvironmentTypeEnum) {
        if (environment) {
            this.environment = environment;
        } else {
            const env = process.env.ENVIRONMENT?.toLowerCase();
            const apienv = apis.find((api) => env === api.name) || EnvironmentTypeEnum.BLDINT;
            this.environment = apienv as EnvironmentTypeEnum;
        }

        return this;
    }
}
export default ApiBaseService;
