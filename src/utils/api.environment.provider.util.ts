import { EnvironmentTypeEnum } from '../types/environment.types';
import { ServiceTypeEnum } from '../types/service.types';
import { TenantTypeEnum } from '../types/tenant.types';
import { apis, serviceList } from '../config/env.config';

class EnvironmentProvider {
    public getURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum, tenant?: TenantTypeEnum): string {
        const api = apis.find((api) => api.name === environment)!;
        const serviceUrl = serviceList.find((s) => s.name === service)?.url!;

        if (!tenant) return api.url + serviceUrl;

        if (api.useExternal) {
            return api.externalUrl!.replace('%{tenant}', tenant) + serviceUrl;
        } else {
            return api.url + serviceUrl;
        }
    }

    public getSearchURLByEnvironment(environment: EnvironmentTypeEnum, tenant?: TenantTypeEnum): string {
        const baseUrl = this.getURLByEnvironment(environment, ServiceTypeEnum.SEARCH, tenant);
        const api = apis.find((api) => api.name === environment);

        return api!.useExternal ? baseUrl : `${baseUrl}/content`;
    }

    public getOAuthURLByEnvironment(environment: EnvironmentTypeEnum, tenant: TenantTypeEnum) {
        return apis.find((api) => api.name === environment)!.oauthUrl!.replace('%{tenant}', tenant);
    }
}

export default new EnvironmentProvider();
