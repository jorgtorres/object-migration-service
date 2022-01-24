import { EnvironmentTypeEnum } from '../types/environment.types';
import { ServiceTypeEnum } from '../types/service.types';
import { TenantTypeEnum } from '../types/tenant.types';
import { apis, serviceList } from '../config/env.config';

class EnvironmentProvider {
    public getURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum, tenant?: TenantTypeEnum): string {
        const foundApi = apis.find((api) => api.name === environment)!;
        const serviceUrl = serviceList.find((s) => s.name === service)?.url!;

        if (!tenant) return foundApi.url + serviceUrl;

        if (foundApi.useExternal) {
            return foundApi.externalUrl!.replace('%{tenant}', tenant) + serviceUrl;
        } else {
            return foundApi.url + serviceUrl;
        }
    }

    public getSearchURLByEnvironment(environment: EnvironmentTypeEnum, tenant?: TenantTypeEnum): string {
        const baseUrl = this.getURLByEnvironment(environment, ServiceTypeEnum.SEARCH, tenant);
        const foundApi = apis.find((api) => api.name === environment);

        return foundApi!.useExternal ? baseUrl : `${baseUrl}/content`;
    }

    public getOAuthURLByEnvironment(environment: EnvironmentTypeEnum, tenant: TenantTypeEnum) {
        return apis.find((api) => api.name === environment)!.oauthUrl!.replace('%{tenant}', tenant);
    }
}

export default new EnvironmentProvider();
