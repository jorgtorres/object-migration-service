import IHRFeatureFlagService from '../../dtos/featureflag.service.dto';
import { getAuthValue } from '../../middlewares/auth.middleware';
import { AuthTypeEnum } from '../../types/auth.types';

const LaunchDarkly = require('launchdarkly-node-server-sdk');

class HRFeatureFlagService implements IHRFeatureFlagService {
    client: any;

    private constructor() {}

    public static CreateAsync = async () => {
        const me = new HRFeatureFlagService();

        const userData = getAuthValue(AuthTypeEnum.userData);
        me.client = LaunchDarkly.init(userData?.environment?.sdkKey);

        await me.client.waitForInitialization();

        return me;
    };

    public async useFlag(flag: string) {
        const userData = getAuthValue(AuthTypeEnum.userData);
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
    }

    public async checkGranularFeatureFlag(flag: string, userValue: any): Promise<boolean> {
        const userData = getAuthValue(AuthTypeEnum.userData);
        const user = {
            key: userData?.environment?.key,
            custom: {
                role: userData?.user?.roles ? userData?.user?.roles : [],
                numRoles: userData?.user?.roles && userData?.user?.roles?.length
            },
            email: userData?.user?.username
        };
        const featureFlagValue = await this.client.variation(flag, user, false);
        try {
            const flagArray: string[] = JSON.parse(featureFlagValue);
            return Array.isArray(userValue) ? userValue.some((value) => flagArray.includes(value)) : flagArray.includes(userValue);
        } catch (e) {
            return featureFlagValue === userValue;
        }
    }
}

module.exports = HRFeatureFlagService.CreateAsync();
