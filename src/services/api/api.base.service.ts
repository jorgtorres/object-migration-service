import config from '../../config/app.config';
import MigrationRequest from '../../dtos/migration.request.dto';
import { TenantTypeEnum } from '../../types/tenant.types';
import { EnvironmentTypeEnum } from '../../types/environment.types';
import { apis } from '../../config/env.config';

abstract class ApiBaseService {
    protected environment!: EnvironmentTypeEnum;
    protected authToken?: string;
    protected tenant?: TenantTypeEnum;

    public withEnvironment(environment: EnvironmentTypeEnum, request: MigrationRequest) {
        const { userToken, oAuthToken } = request;
        this.authToken = environment === EnvironmentTypeEnum.SANDBOX ? oAuthToken : userToken;

        this.environment = environment;
        this.tenant = request.tenant;
        return this;
    }

    public withProfile(token: string) {
        const env = config.profile.toLowerCase();
        const apienv = apis.find((api) => env === api.name)!.name ?? EnvironmentTypeEnum.BLDINT;
        this.environment = apienv as EnvironmentTypeEnum;
        this.authToken = token;

        return this;
    }
}

export default ApiBaseService;
