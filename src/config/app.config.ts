import dotenv from 'dotenv';
import { EnvironmentTypeEnum } from '../types/environment.types';
import { IServer, IConfig } from './config.types';

dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

const server: IServer = {
    port: process.env.PORT || 8080,
    basePath: process.env.BASE_PATH || 'object-migration',
    serviceName: process.env.SERVICE_NAME_OVERRIDE || 'object-migration-service'
};

const config: IConfig = {
    server,
    profile: process.env.PROFILE || EnvironmentTypeEnum.BLDINT,
    loglevel: process.env.LOG_LEVEL || 'info',
    awsregion: process.env.AWS_REGION || 'us-east-1',
    unsecuredUrls: process.env.UNSECURED_URLS || "/object-migration/health-check"
};

export default config;
