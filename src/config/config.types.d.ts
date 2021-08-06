export interface IServer {
    port: String | Number;
    basePath: String;
}

export interface IConfig {
    environment: string;
    server: IServer;
    loglevel?: String;
}
