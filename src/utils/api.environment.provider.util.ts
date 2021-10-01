import { EnvironmentTypeEnum } from '../types/environment.types';
import { ServiceTypeEnum } from '../types/service.types';
import { TenantTypeEnum } from '../types/tenant.types';
import { apis, serviceList } from '../config/env.config';

class EnvironmentProvider {
    public getURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum, tenant?: TenantTypeEnum): string {
        const base = apis.find((api) => api.name === environment)!;
        const serviceUrl = serviceList.find((s) => s.name === service)?.url!;

        if (!tenant) return base.url + serviceUrl;

        switch (environment) {
            case EnvironmentTypeEnum.SANDBOX:
                return base.externalUrl!.replace('%{environment}', environment).replace('%{tenant}', tenant) + serviceUrl;
            // return `https://${environment}2-${tenant}.highroads.com/gateway/${service}`;
            default:
                return base.url + serviceUrl;
        }
    }

    public getSearchURLByEnvironment(environment: EnvironmentTypeEnum, service: ServiceTypeEnum, tenant?: TenantTypeEnum): string {
        const baseUrl = this.getURLByEnvironment(environment, service, tenant);

        switch (environment) {
            case EnvironmentTypeEnum.SANDBOX:
                return baseUrl;
            default:
                return `${baseUrl}/content`;
        }
    }

    public getOAuthURLByEnvironment(environment: EnvironmentTypeEnum, tenant: TenantTypeEnum) {
        return apis.find((api) => api.name === environment)!.oauthUrl!.replace('%{tenant}', tenant);
    }
}

export default new EnvironmentProvider();
