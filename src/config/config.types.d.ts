export interface IServer {
    port: String | Number;
    basePath: String;
}

export interface IConfig {
    enviroment: string;
    server: IServer;
    loglevel?: String;
}
