import dotenv from 'dotenv';
import Enviroment from '../enviroment';
import { IServer, IConfig } from './config.types';

dotenv.config({ path: `.env.${process.env.NODE_ENV}` });

const server: IServer = {
    port: process.env.PORT || 8080,
    basePath: process.env.BASE_PATH || 'object-migration'
};

const config: IConfig = {
    enviroment: process.env.NODE_ENV || Enviroment.DEVELOPEMENT,
    server,
    loglevel: process.env.LOG_LEVEL || 'info'
};

export default config;
