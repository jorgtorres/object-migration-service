export interface IServer {
    port: String | Number;
    basePath: String;
}

export interface IConfig {
    profile: string;
    server: IServer;
    loglevel?: String;
    awsregion: string;
}
