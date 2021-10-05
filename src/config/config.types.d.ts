export interface IServer {
    port: string | Number;
    basePath: string;
}

export interface IConfig {
    profile: string;
    server: IServer;
    loglevel?: string;
    awsregion: string;
}
