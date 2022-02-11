export const apis = [
    {
        name: 'bldint',
        useExternal: false,
        url: 'http://bldint.highroads.local',
        externalUrl: 'https://bldint-%{tenant}.highroads.local/gateway',
        oauthUrl: 'https://bldint-%{tenant}.highroads.local/gateway/oauth-service/oauth'
    },
    {
        name: 'devint',
        useExternal: false,
        url: 'http://devint.highroads.local',
        externalUrl: 'https://devint-%{tenant}.highroads.local/gateway',
        oauthUrl: 'https://devint-%{tenant}.highroads.local/gateway/oauth-service/oauth'
    },
    {
        name: 'bldstb',
        useExternal: false,
        url: 'http://bldstb.highroads.local',
        externalUrl: 'https://bldstb-%{tenant}.highroads.local/gateway',
        oauthUrl: 'https://bldstb-%{tenant}.highroads.local/gateway/oauth-service/oauth'
    },
    {
        name: 'test',
        useExternal: true,
        url: 'http://test.highroads.local',
        externalUrl: 'https://test-%{tenant}.highroads.com/gateway',
        oauthUrl: 'https://test-%{tenant}.highroads.com/gateway/oauth-service/oauth'
    },
    {
        name: 'sandbox',
        useExternal: false,
        url: 'http://sandbox.highroads.local',
        externalUrl: 'https://sandbox2-%{tenant}.highroads.com/gateway',
        oauthUrl: 'https://sandbox2-%{tenant}.highroads.com/gateway/oauth-service/oauth'
    },
    {
        name: 'stage',
        useExternal: true,
        url: 'http://stage.highroads.local',
        externalUrl: 'https://stage-%{tenant}.highroads.com/gateway',
        oauthUrl: 'https://stage-%{tenant}.highroads.com/gateway/oauth-service/oauth'
    },
    {
        name: 'prod',
        useExternal: true,
        url: 'http://prod.highroads.local',
        externalUrl: 'https://prod-%{tenant}.highroads.com/gateway',
        oauthUrl: 'https://prod-%{tenant}.highroads.com/gateway/oauth-service/oauth'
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
