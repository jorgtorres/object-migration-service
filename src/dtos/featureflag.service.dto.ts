export default interface IHRFeatureFlagService {
    useFlag: (flag: string) => any;
    checkGranularFeatureFlag: (flag: string, userValue: any) => Promise<boolean>;
}
