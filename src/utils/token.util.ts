import AuthorizationToken from '../dtos/authorization.token.dto';

interface IToken {
    base64: string;
    object: AuthorizationToken;
}

export const buildToken = (rawToken: string): IToken => {
    if (!rawToken.startsWith('Bearer ')) {
        throw new Error('Bad Authorization Token');
    }

    const bufferIn = Buffer.from(rawToken.substring(7, rawToken.length), 'base64');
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
