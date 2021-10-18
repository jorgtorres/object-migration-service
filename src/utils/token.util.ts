import AuthorizationToken from '../dtos/authorization.token.dto';
import { errors } from '../errors/errors';
import NotFoundError from '../errors/not-found.error';
import npmlog from 'npmlog';

interface IToken {
    base64: string;
    object: AuthorizationToken;
}

const NAMESPACE = 'Token utils';

/**
 * Decodes and replaces the token roles with admin role
 * @param originalToken original authorization token from the authorization header
 * @returns Token with new role, base64 encoded and object
 */
export const buildToken = (originalToken: string): IToken => {
    if (!originalToken.startsWith('Bearer ')) {
        throw new Error('Bad Authorization Token');
    }

    const bufferIn = Buffer.from(originalToken.substring(7, originalToken.length), 'base64');
    const tokenObject = JSON.parse(bufferIn.toString('utf-8'));
    tokenObject.roles = ['HRSuperAdmin'];
    const bufferOut = Buffer.from(JSON.stringify(tokenObject), 'utf-8');

    return {
        base64: `Bearer ${bufferOut.toString('base64')}`,
        object: tokenObject
    };
};

/**
 * Decodes the token information
 * @param token original authorization token from the authorization header
 * @returns Decoded Token
 */
export const decodeBearerToken = (token: string): AuthorizationToken => {
    try {
        const base64String = token.split(' ')[1];
        const decodedToken = Buffer.from(base64String, 'base64').toString('utf-8');
        return JSON.parse(decodedToken);
    } catch (err) {
        npmlog.error(NAMESPACE, `Error parsing bearer token: ${token}`);
        throw new NotFoundError(errors.TOKEN_ERROR);
    }
};

export default {
    buildToken,
    decodeBearerToken
};
