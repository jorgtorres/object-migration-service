import SecretsManager from 'aws-sdk/clients/secretsmanager';
import npmlog from 'npmlog';
import config from '../../config/app.config';

const client = new SecretsManager({
    region: config.awsregion
});

const NAMESPACE = 'Secrets aws service';
const defaultPrefix = '/p2a/object-migration-service/';

class SecretsAWSService {
    /**
     * Get secret value from AWS Secrets Manager
     * @param secretName Secret name to retrieve
     * @param prefix Secret name prefix
     * @returns Secret value
     */
    public getSecretValue = async (secretName: string, prefix: string = defaultPrefix): Promise<string> => {
        npmlog.info(NAMESPACE, `Get Secret: ${prefix}${secretName}`);

        try {
            const data: any = await client.getSecretValue({ SecretId: `${prefix}${secretName}` }).promise();

            if ('SecretString' in data) {
                return data.SecretString;
            }

            return Buffer.from(data.SecretBinary, 'base64').toString('ascii');
        } catch (err: any) {
            throw err.message ?? err;
        }
    };
}

export default SecretsAWSService;
