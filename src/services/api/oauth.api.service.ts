import axios from 'axios';
import npmlog from 'npmlog';
import https from 'https';
import { TenantTypeEnum } from '../../types/tenant.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';
import AuthorizationToken from '../../dtos/authorization.token.dto';

const NAMESPACE = 'OAuth api Service';

class OAuthService extends ApiBaseService {
    public getOAuthToken = async (tenant: TenantTypeEnum, tokenBody: AuthorizationToken): Promise<string> => {
        return new Promise(async (resolve, reject) => {
            const url = `${apiProviderUtil.getOAuthURLByEnvironment(this.environment, tenant)}`;
            npmlog.info(NAMESPACE, url);

            // TODO Replace dotenv with AWS Secrets Manager
            const clientId = process.env[`${tenant.toUpperCase()}_${this.environment.toUpperCase()}_CLIENTID`];
            const clientSecret = process.env[`${tenant.toUpperCase()}_${this.environment.toUpperCase()}_CLIENTSECRET`];
            const buffer = Buffer.from(`${clientId}:${clientSecret}`, 'utf-8');
            const authToken = buffer.toString('base64');

            axios
                .post(url, tokenBody, {
                    validateStatus: (status) => status === 200,
                    headers: { Authorization: authToken },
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
}

export default OAuthService;
