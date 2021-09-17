import SecretsManager from 'aws-sdk/clients/secretsmanager';
import npmlog from 'npmlog';

const region = 'us-east-1';

const client = new SecretsManager({
    region: region
});

const NAMESPACE = 'Secrets aws service';
const defaultPrefix = 'clientPairs/';

class SecretsAWSService {
    public getSecretValue = async (secretName: string, prefix: string = defaultPrefix): Promise<string> => {
        const response: any = await client.getSecretValue({ SecretId: `${prefix}${secretName}` }).promise();
        npmlog.info(NAMESPACE, `Get Secret: ${prefix}${secretName}`);

        if ('SecretString' in response) {
            return response.SecretString;
        }

        return Buffer.from(response.SecretBinary, 'base64').toString('ascii');
    };
}

export default SecretsAWSService;

// TODO Implement this code in oauth.api.service.ts
// let clientSecret = '';

// try {
//     const SS = new SecretsAWSService();
//     clientSecret = await SS.getSecretValue(tenant);
//     console.log('clientSecret', clientSecret);
// } catch (err: any) {
//     reject(new Error(err));
// }
