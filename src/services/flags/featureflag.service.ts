import { getAuthValue } from '../../middlewares/auth.middleware';

const LaunchDarkly = require('launchdarkly-node-server-sdk');

class HRFeatureFlagService {
    client: any;
    user: any;

    constructor() {
        const userData = getAuthValue('userData');
        this.client = LaunchDarkly.init(userData?.environment?.sdkKey);
        this.user = {
            key: userData?.environment?.key,
            custom: {
                role: userData?.user?.roles ? userData?.user?.roles : [],
                numRoles: userData?.user?.roles && userData?.user?.roles?.length
            },
            email: userData?.user?.username
        };
    }

    public async useFlag(flag: string) {
        try {
            await this.client.waitForInitialization();
            const featureFlagValue = await this.client.variation(flag, this.user, false);
            return featureFlagValue;
        } catch (err) {
            throw err;
        }
    }
}

export default HRFeatureFlagService;
