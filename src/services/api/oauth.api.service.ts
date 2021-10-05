import npmlog from 'npmlog';
import { TenantTypeEnum } from '../../types/tenant.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';
import AuthorizationToken from '../../dtos/authorization.token.dto';
import SecretsAWSService from '../aws/secrets.aws.service';

const http2 = require('http2');

const NAMESPACE = 'OAuth api service';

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

        const url = `${apiProviderUtil.getOAuthURLByEnvironment(this.environment, tenant)}`;
        npmlog.info(NAMESPACE, url);

        return new Promise((resolve, reject) => {
            this.useNodeHttp2(url, tokenBody, clientSecret).then(resolve).catch(reject);
        });
    };

    public getClientSecret = async (organization: string): Promise<any> => {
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

    private useNodeHttp2 = (url: string, body: AuthorizationToken, authToken: string): Promise<string> => {
        return new Promise((resolve, reject) => {
            const { origin, pathname } = new URL(url);

            // TODO Fix certificate validation
            process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '0';

            const client = http2.connect(origin);
            client.on('error', (err: any) => {
                process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';
                reject(err);
            });

            const postBody = JSON.stringify(body);

            const req = client.request({
                rejectUnauthorized: false,
                [http2.constants.HTTP2_HEADER_PATH]: pathname,
                [http2.constants.HTTP2_HEADER_SCHEME]: 'https',
                [http2.constants.HTTP2_HEADER_METHOD]: http2.constants.HTTP2_METHOD_POST,
                [http2.constants.HTTP2_HEADER_CONTENT_TYPE]: 'application/json',
                [http2.constants.HTTP2_HEADER_CONTENT_LENGTH]: Buffer.byteLength(postBody),
                [http2.constants.HTTP2_HEADER_AUTHORIZATION]: authToken
            });

            req.setEncoding('utf8');
            req.write(postBody, 'utf8');

            let statusCode: number;

            req.on('response', (headers: any) => {
                statusCode = Number(headers[http2.constants.HTTP2_HEADER_STATUS]);
            });

            let data: string = '';

            req.on('data', (chunk: any) => {
                data += chunk;
            });

            req.on('end', () => {
                client.close();
                process.env['NODE_TLS_REJECT_UNAUTHORIZED'] = '1';

                if (statusCode === 200) {
                    npmlog.info(NAMESPACE, 'Token obtained successfully');
                    resolve(`JWT ${data}` as string);
                } else {
                    reject(data);
                }
            });

            req.end();
        });
    };
}

export default OAuthService;
