export interface IServer {
    port: string | Number;
    basePath: string;
    serviceName: string;
}

export interface IConfig {
    profile: string;
    server: IServer;
    loglevel?: string;
    awsregion: string;
    unsecuredUrls: string[];
}
