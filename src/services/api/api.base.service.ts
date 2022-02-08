import config from '../../config/config';
import MigrationRequest from '../../dtos/migration.request.dto';
import { TenantTypeEnum } from '../../types/tenant.types';
import { EnvironmentTypeEnum } from '../../types/environment.types';
import { apis } from '../../config/env.config';

abstract class ApiBaseService {
    protected environment!: EnvironmentTypeEnum;
    protected sourceEnvironment!: EnvironmentTypeEnum;
    protected authToken?: string;
    protected tenant?: TenantTypeEnum;

    /**
     * Injects authToken, environment and tenant to the service based on environment param
     * @param environment Environment to dictate which auth token to use
     * @param request Request that contains authorization tokens
     * @returns API Service
     */
    public withEnvironment(environment: EnvironmentTypeEnum, request: MigrationRequest) {
        const { userToken, oAuthToken, tenant } = request;

        const foundApi = apis.find((api) => api.name === environment);
        const sourceApi = apis.find((api) => api.name === request.sourceEnvironment);
        this.authToken = foundApi!.useExternal || sourceApi!.useExternal ? oAuthToken : userToken;

        this.environment = environment;
        this.sourceEnvironment = request.sourceEnvironment;
        this.tenant = tenant;
        return this;
    }

    /**
     * Injects environment and authToken based on running profile
     * @param token Authorization token
     * @returns API Service
     */
    public withProfile(token: string) {
        const env = config.profile.toLowerCase();
        const apienv = apis.find((api) => env === api.name)!.name ?? EnvironmentTypeEnum.BLDINT;
        this.environment = apienv as EnvironmentTypeEnum;
        this.authToken = token;

        return this;
    }
}

export default ApiBaseService;
