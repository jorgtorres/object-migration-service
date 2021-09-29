import axios from 'axios';
import npmlog from 'npmlog';
import https from 'https';
import { TenantTypeEnum } from '../../types/tenant.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';
import AuthorizationToken from '../../dtos/authorization.token.dto';
import SecretsAWSService from '../aws/secrets.aws.service';

const NAMESPACE = 'OAuth api Service';

class OAuthService extends ApiBaseService {
    /**
     * Get a gateway token from the oauth gateway service
     * @param tenant Tenant from request body
     * @param tokenBody Authorization token in object form
     * @returns JWT gateway token as string
     */
    public getOAuthToken = async (tenant: TenantTypeEnum, tokenBody: AuthorizationToken): Promise<string> => {
        const clientSecret = await this.getClientSecret(tokenBody.organization);
        if (clientSecret.error) throw clientSecret.error;

        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getOAuthURLByEnvironment(this.environment, tenant)}`;
            npmlog.info(NAMESPACE, url);

            axios
                .post(url, tokenBody, {
                    validateStatus: (status) => status === 200,
                    headers: { Authorization: clientSecret },
                    httpsAgent: new https.Agent({
                        rejectUnauthorized: false // To suppress certificate error
                    })
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'TOKEN', response.data);
                    resolve(`JWT ${response.data}` as string);
                })
                .catch((err) => {
                    reject(err?.message ?? err);
                });
        });
    };

    private getClientSecret = async (organization: string): Promise<any> => {
        try {
            const SS = new SecretsAWSService();
            const secret = await SS.getSecretValue(`${this.environment}/clientsecrets/${organization}`);
            const secretPair = JSON.parse(secret);
            const buffer = Buffer.from(`${secretPair.id}:${secretPair.secret}`, 'utf-8');
            return buffer.toString('base64');
        } catch (err: any) {
            return { error: err?.message ?? err };
        }
    };
}

export default OAuthService;
