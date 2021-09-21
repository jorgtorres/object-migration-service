import MigrationRequest from '../dtos/migration.request.dto';
import { EnvironmentTypeEnum } from '../types/environment.types';
import OAuthService from '../services/api/oauth.api.service';
import { buildToken } from './token.util';

/**
 * Adds authorization tokens to the migration request
 * @param request original migration request to be mutated
 * @param originalToken original authorization token from the authorization header
 */
export const mutateAuthToken = async (request: MigrationRequest, originalToken: string) => {
    try {
        const { sourceEnvironment, tenant, targetEnvironment } = request;
        const authToken = buildToken(originalToken);
        request.userToken = authToken.base64;

        if (sourceEnvironment === EnvironmentTypeEnum.SANDBOX || targetEnvironment === EnvironmentTypeEnum.SANDBOX) {
            const OS = new OAuthService().withProfile(request.userToken);
            const oauthToken = await OS.getOAuthToken(tenant, authToken.object);
            request.oAuthToken = oauthToken;
        }
    } catch (err: any) {
        throw err?.message ?? err;
    }
};

export default {
    mutateAuthToken
};
