export const apis = [
    {
        name: 'bldint',
        url: 'http://bldint.highroads.local',
        externalUrl: 'https://bldint-ALB-out-340144008.us-east-1.elb.amazonaws.com',
        oauthUrl: 'https://bldint-%{tenant}.highroads.local/gateway/oauth-service/oauth'
    },
    {
        name: 'devint',
        url: 'http://devint.highroads.local',
        externalUrl: 'http://Devint-ALB-out-519534324.us-east-1.elb.amazonaws.com',
        oauthUrl: 'https://devint-%{tenant}.highroads.local/gateway/oauth-service/oauth'
    },
    {
        name: 'bldstb',
        url: 'http://bldstb.highroads.local'
    },
    {
        name: 'test',
        url: 'http://test.highroads.local',
        externalUrl: 'https://test-ALB-1774954924.us-east-1.elb.amazonaws.com'
    },
    {
        name: 'sandbox',
        url: 'http://sandbox.highroads.local',
        // externalUrl: 'https://SBX-ALB-367695871.us-east-1.elb.amazonaws.com'
        externalUrl: 'https://%{environment}2-%{tenant}.highroads.com/gateway'
    },
    {
        name: 'stage',
        url: 'http://stage.highroads.local',
        externalUrl: 'https://stage-ALB-446886403.us-east-1.elb.amazonaws.com'
    },
    {
        name: 'prod',
        url: 'http://prod.highroads.local',
        externalUrl: 'https://prod-ALB-693380635.us-east-1.elb.amazonaws.com'
    }
];

export const serviceList = [
    { name: 'agm', url: `/agm` },
    { name: 'bulkedit', url: `/bulkedit` },
    { name: 'cm', url: `/cm` },
    { name: 'datafeed', url: `/datafeed` },
    { name: 'datamart', url: `/datamart` },
    { name: 'docgen', url: `/docgen/api/v1/Document/Version` },
    { name: 'etl', url: `/etl` },
    { name: 'gateway', url: `/gateway`, https: true },
    { name: 'gdm', url: `/gdm` },
    { name: 'job', url: `/job` },
    { name: 'mcm', url: `/mcm` },
    { name: 'mm', url: `/mm/api/v1` },
    { name: 'nm', url: `/nm` },
    { name: 'p2aui', url: `/app/`, https: true, useExternal: true },
    { name: 'pmui', url: `/product-manager-u`, https: true },
    { name: 'ppm', url: `/ppm` },
    { name: 'reports', url: `/reports` },
    { name: 'revisionsmanager', url: `/revisionsmanager` },
    { name: 'rules', url: `/rules` },
    { name: 'rules-engine', url: `/rules-engine` },
    { name: 'search', url: `/search` },
    { name: 'translation', url: `/translation` },
    { name: 'uimm', url: `/uimm` },
    { name: 'users', url: `/users` }
];
