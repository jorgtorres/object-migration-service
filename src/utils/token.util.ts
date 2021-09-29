import AuthorizationToken from '../dtos/authorization.token.dto';

interface IToken {
    base64: string;
    object: AuthorizationToken;
}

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

export default {
    buildToken
};
