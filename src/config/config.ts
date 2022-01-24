import { EnvironmentTypeEnum } from '../types/environment.types';
import { IServer, IConfig } from './config.types';

const server: IServer = {
    port: process.env.PORT || 8080,
    basePath: process.env.BASE_PATH || 'object-migration',
    serviceName: process.env.SERVICE_NAME_OVERRIDE || 'object-migration-service'
};

const splitIntoArray = () => `${process.env.UNSECURED_URLS}`.split(",").map(u => u.trim());

const config: IConfig = {
    server,
    profile: process.env.PROFILE || EnvironmentTypeEnum.BLDINT,
    loglevel: process.env.LOG_LEVEL || 'info',
    awsregion: process.env.AWS_REGION || 'us-east-1',
    unsecuredUrls: splitIntoArray() || ['/object-migration/health']
};

export default config;
