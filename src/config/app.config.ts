import dotenv from 'dotenv';
import { EnvironmentTypeEnum } from '../types/environment.types';
import { IServer, IConfig } from './config.types';

dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

const server: IServer = {
    port: process.env.PORT || 8080,
    basePath: process.env.BASE_PATH || 'object-migration'
};

const config: IConfig = {
    profile: process.env.PROFILE || EnvironmentTypeEnum.BLDINT,
    server,
    loglevel: process.env.LOG_LEVEL || 'info'
};

export default config;
