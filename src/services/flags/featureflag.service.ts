import { getAuthValue } from '../../middlewares/auth.middleware';

const LaunchDarkly = require('launchdarkly-node-server-sdk');

class HRFeatureFlagService {
    client: any;

    constructor() {
        const userData = getAuthValue('userData');
        this.client = LaunchDarkly.init(userData?.environment?.sdkKey);
    }

    public async useFlag(flag: string) {
        try {
            const userData = getAuthValue('userData');
            const user = {
                key: userData?.environment?.key,
                custom: {
                    role: userData?.user?.roles ? userData?.user?.roles : [],
                    numRoles: userData?.user?.roles && userData?.user?.roles?.length
                },
                email: userData?.user?.username
            };
            await this.client.waitForInitialization();
            const featureFlagValue = await this.client.variation(flag, user, false);
            return featureFlagValue;
        } catch (err) {
            throw err;
        }
    }
}

module.exports = new HRFeatureFlagService();
