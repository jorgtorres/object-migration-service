import dotenv from 'dotenv';
import Environment from '../environment';
import { IServer, IConfig } from './config.types';

dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

const server: IServer = {
    port: process.env.PORT || 8080,
    basePath: process.env.BASE_PATH || 'object-migration'
};

const config: IConfig = {
    environment: process.env.NODE_ENV || Environment.DEVELOPEMENT,
    server,
    loglevel: process.env.LOG_LEVEL || 'info'
};

export default config;
