import { getAuthValue } from '../../middlewares/auth.middleware';

const LaunchDarkly = require('launchdarkly-node-server-sdk');

class HRFeatureFlagService {
    client: any;

    private constructor() {}

    public static CreateAsync = async () => {
        const me = new HRFeatureFlagService();

        const userData = getAuthValue('userData');
        me.client = LaunchDarkly.init(userData?.environment?.sdkKey);

        await me.client.waitForInitialization();

        return me;
    };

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
            const featureFlagValue = await this.client.variation(flag, user, false);
            return featureFlagValue;
        } catch (err) {
            throw err;
        }
    }
}

module.exports = HRFeatureFlagService.CreateAsync();
