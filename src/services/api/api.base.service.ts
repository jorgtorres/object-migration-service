import { EnvironmentTypeEnum } from '../../types/environment.types';

abstract class ApiBaseService {
    protected enviroment!: EnvironmentTypeEnum;

    public withEnviroment(enviroment: EnvironmentTypeEnum) {
        this.enviroment = enviroment;
        return this;
    }
}
export default ApiBaseService;
