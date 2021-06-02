interface IResponse {
    numFound: number;
    docs: any[];
}
export interface ISearch {
    response: IResponse;
    errorDetails?: string[];
}
