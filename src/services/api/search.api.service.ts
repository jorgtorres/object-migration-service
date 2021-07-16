import axios from 'axios';
import npmlog from 'npmlog';
import NotFoundError from '../../errors/not-found.error';
import { ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'SEARCH api service';

class SearchApiService extends ApiBaseService {
    public async getByObjectTypeAndName<T>(objectType: ObjectTypeEnum, name: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            const nameURIEncoded = encodeURIComponent(name);
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.SEARCH)}/content?q=TYPE:"${objectType}" AND (=name:"${nameURIEncoded}")`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    params: queryParams
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    if (response.data?.response?.numFound === 0) {
                        reject(new NotFoundError());
                    } else {
                        for (const obj of response.data?.response?.docs) {
                            if (obj.name.replace(' ', '') === name.replace(' ', '')) resolve(obj as T);
                        }
                        resolve(response.data?.response?.docs[0] as T);
                    }
                })
                .catch((err) => {
                    const errorObject = err.response.data;
                    if (errorObject) {
                        reject(new Error(`${errorObject.httpStatusCode} ${errorObject.errorCode} id:${errorObject.errorId} ${errorObject.errorMessage} ${errorObject.errorDetails.join(' ')}`));
                    } else {
                        npmlog.error(NAMESPACE, err?.message, err);
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.SEARCH)}/content?q=TYPE:"${objectType}" AND (=objectId:"${objectId}")`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    params: queryParams
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    if (response.data?.response?.numFound === 0) {
                        reject(new NotFoundError());
                    } else {
                        resolve(response.data?.response?.docs[0] as T);
                    }
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(new Error(`${errorObject.httpStatusCode} ${errorObject.errorCode} id:${errorObject.errorId} ${errorObject.errorMessage} ${errorObject.errorDetails.join(' ')}`));
                    } else {
                        npmlog.error(NAMESPACE, err?.message, err);
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getObjectsByObjectTypeAndIdAdvanced<T>(objectType: ObjectTypeEnum, query: any, expand?: string[]): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.SEARCH)}/advanced?q=TYPE:"${objectType}"`;
            if (expand && expand.length) {
                url += `&expand=${expand.join(',')}`;
            }
            npmlog.info(NAMESPACE, url);
            axios
                .post(url, query)
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve(response.data?.response?.docs as T);
                })
                .catch((err) => {
                    const errorObject = err.response.data;
                    if (errorObject) {
                        reject(new Error(`${errorObject.httpStatusCode} ${errorObject.errorCode} id:${errorObject.errorId} ${errorObject.errorMessage} ${errorObject.errorDetails.join(' ')}`));
                    } else {
                        npmlog.error(NAMESPACE, err?.message, err);
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getObjectsByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.SEARCH)}/content?q=TYPE:"${objectType}" AND objectId:"${objectId}"`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    params: queryParams
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve(response.data?.response?.docs as T);
                })
                .catch((err) => {
                    const errorObject = err.response.data;
                    if (errorObject) {
                        reject(new Error(`${errorObject.httpStatusCode} ${errorObject.errorCode} id:${errorObject.errorId} ${errorObject.errorMessage} ${errorObject.errorDetails.join(' ')}`));
                    } else {
                        npmlog.error(NAMESPACE, err?.message, err);
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getInactiveRulesByObjectType<T>(objectType: ObjectTypeEnum, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.SEARCH)}/content?q=TYPE:"${objectType}" AND (=ruleStatus:"Inactive")`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    params: queryParams
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve(response.data?.response?.docs as T);
                })
                .catch((err) => {
                    const errorObject = err.response.data;
                    if (errorObject) {
                        reject(new Error(`${errorObject.httpStatusCode} ${errorObject.errorCode} id:${errorObject.errorId} ${errorObject.errorMessage} ${errorObject.errorDetails.join(' ')}`));
                    } else {
                        npmlog.error(NAMESPACE, err?.message, err);
                        reject(new Error(err?.message));
                    }
                });
        });
    }
}

export default SearchApiService;
