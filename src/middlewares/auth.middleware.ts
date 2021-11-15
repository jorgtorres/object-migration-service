import AuthorizationError from '../errors/authorization.error';
import AuthService from '../services/api/auth.api.service';
import { createNamespace } from 'cls-hooked';
import config from '../config/app.config';
import { decodeBearerToken } from '../utils/token.util';
import { errors } from '../errors/errors';
import { hasRole } from '../utils/security.util';
import MigrationRequest from '../dtos/migration.request.dto';
import { NextFunction, Request, RequestHandler, Response } from 'express';
import npmlog from 'npmlog';
import { v4 as uuidv4 } from 'uuid';

const NAMESPACE = 'Authorization middleware';

const context = createNamespace(`${config.server.serviceName}:${uuidv4()}`);

const authorizationMiddleware: RequestHandler = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    context.bindEmitter(req);
    context.bindEmitter(res);

    console.info('Unsecured urls are ${config.unsecuredUrls}');

    if(config.unsecuredUrls.find(u => u === req.url)) {
        console.info('Turning off Authoriziation for ${req.url}');
        next();
        return;
    }
    try {
        const migrationRequest = req.body as MigrationRequest;

        const authToken = req.headers.authorization as string;

        if (!authToken) {
            npmlog.error(NAMESPACE, `Auth token not found for request.`);
            npmlog.error(NAMESPACE, `Headers: ${JSON.stringify(req.headers)}`);
            throw new AuthorizationError(errors.NOT_AUTHORIZED);
        }

        const decodedToken = decodeBearerToken(authToken);

        const username = decodedToken.username;
        const roles = decodedToken.roles;

        const domain = decodedToken.organization;
        const tenant = domain.substring(0, domain.indexOf('.'));

        const AUTH = new AuthService().withProfile(req.headers.authorization as string);
        const userData = await AUTH.loadUserData();

        hasRole(migrationRequest, userData);

        context.run(() => {
            context.set('username', username);
            context.set('roles', roles);
            context.set('tenant', tenant);
            context.set('userData', userData);
            context.set('bearerToken', authToken);
            next();
        });
    } catch (err: any) {
        npmlog.error(NAMESPACE, err);
        next(err);
    }
};

export const getAuthValue = (key: string) => {
    return context.get(key);
};

export const setAuthValue = (key: string, value: string) => {
    return context.set(key, value);
};

export default authorizationMiddleware;
