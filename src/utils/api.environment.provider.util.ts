import { EnvironmentTypeEnum } from '../types/environment.types';
import { ServiceTypeEnum } from '../types/service.types';
import { TenantTypeEnum } from '../types/tenant.types';
import { apis, serviceList } from '../config/env.config';

class EnvironmentProvider {
    public getURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum, tenant?: TenantTypeEnum): string {
        const baseUrl = apis.find((api) => api.name === environment)?.url!;
        const serviceUrl = serviceList.find((s) => s.name === service)?.url!;

        if (!tenant) return baseUrl + serviceUrl;

        switch (environment) {
            case EnvironmentTypeEnum.SANDBOX:
                return `https://${environment}2-${tenant}.highroads.com/gateway/${service}`;
            default:
                return baseUrl + serviceUrl;
        }
    }

    public getOAuthURLByEnvironment(environment: EnvironmentTypeEnum, tenant: TenantTypeEnum) {
        return apis.find((api) => api.name === environment)!.oauthUrl!.replace('%{tenant}', tenant);
    }
}

export default new EnvironmentProvider();
