import { EnvironmentTypeEnum } from '../types/enviroment.types';
import { ServiceTypeEnum } from '../types/service.types';

class EnviromentProvider {
    public getURLByEnviroment(enviroment: EnvironmentTypeEnum, service: ServiceTypeEnum): string {
        switch (enviroment) {
            case EnvironmentTypeEnum.BLDINT:
                return `http://internal-bldint-ALB-64501044.us-east-1.elb.amazonaws.com/${service}`;

            case EnvironmentTypeEnum.DEVINT:
                return `http://internal-devint-alb-2059530125.us-east-1.elb.amazonaws.com/${service}`;

            case EnvironmentTypeEnum.BLDSTB:
                return `http://internal-bldstb-ALB-215830497.us-east-1.elb.amazonaws.com/${service}`;

            case EnvironmentTypeEnum.SANDBOX:
                return `http://internal-sandboxdocgenALB-345276583.us-east-1.elb.amazonaws.com/${service}`;

            case EnvironmentTypeEnum.DEMO:
                return `http://internal-demo-ALB-1635384250.us-east-1.elb.amazonaws.com/${service}`;

            case EnvironmentTypeEnum.TEST:
                return `http://internal-test-services-alb-727236723.us-east-1.elb.amazonaws.com/${service}`;

            case EnvironmentTypeEnum.LOCAL:
                return `http://127.0.0.1/${service}`;

            case EnvironmentTypeEnum.STAGE:
                return `http://internal-docgenstagealb-197225228.us-east-1.elb.amazonaws.com/${service}`;

            default:
                return `http://internal-bldint-ALB-64501044.us-east-1.elb.amazonaws.com/${service}`;
        }
    }
}

export default new EnviromentProvider();
