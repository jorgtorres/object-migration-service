import axios from 'axios';
import { errors } from '../../errors/errors';
import npmlog from 'npmlog';
import NotFoundError from '../../errors/not-found.error';
import { ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import { MethodTypeEnum } from '../../types/method.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';
import HRError from '../../errors/hr-error.error';
import { AbbreviationSearchObject, ServiceSearchObject } from '../../dtos/search.response.dto';

const NAMESPACE = 'SEARCH api service';

class SearchApiService extends ApiBaseService {
    public async getServiceByCriteria<T>(criteria: ServiceSearchObject): Promise<T> {
        return new Promise((resolve, reject) => {
            let searchCriteria = ` AND (=naoriginalServiceName:"${encodeURIComponent(criteria.originalServiceName)}")`;
            searchCriteria += ` AND (=category:"${encodeURIComponent(criteria.category)}")`;
            searchCriteria += ` AND (=subCategory:"${encodeURIComponent(criteria.subCategory)}")`;
            searchCriteria += ` AND (=level:"${encodeURIComponent(criteria.level)}")`;

            const url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.tenant)}?q=TYPE:"service" ${searchCriteria}`;
            axios
                .get(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    if (response.data?.response?.numFound === 0) {
                        reject(new NotFoundError(errors.OBJECT_NOT_FOUND));
                    } else {
                        resolve(response.data?.response?.docs[0] as T);
                    }
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(new HRError(errorObject));
                    } else {
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getAbbreviationByCriteria<T>(criteria: AbbreviationSearchObject): Promise<T> {
        return new Promise((resolve, reject) => {
            let searchCriteria = ` AND (=component:"${criteria.component}")`;
            searchCriteria += ` AND (=originalTerm:"${criteria.originalTerm}")`;
            const url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.tenant)}?q=TYPE:"abbreviation" ${searchCriteria}`;
            axios
                .get(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    if (response.data?.response?.numFound === 0) {
                        reject(new NotFoundError(errors.OBJECT_NOT_FOUND));
                    } else {
                        resolve(response.data?.response?.docs[0] as T);
                    }
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(new HRError(errorObject));
                    } else {
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getByObjectTypeAndName<T>(objectType: ObjectTypeEnum, name: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            const nameURIEncoded = encodeURIComponent(name);
            const url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.tenant)}?q=TYPE:"${objectType}" AND (=name:"${nameURIEncoded}")`;
            npmlog.info(NAMESPACE, `${url} ${queryParams ? JSON.stringify(queryParams) : ''}`);
            axios
                .get(url, {
                    params: queryParams,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    if (response.data?.response?.numFound === 0) {
                        reject(new NotFoundError(errors.OBJECT_NOT_FOUND));
                    } else {
                        resolve(response.data?.response?.docs[0] as T);
                    }
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(new HRError(errorObject));
                    } else {
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.tenant)}?q=TYPE:"${objectType}" AND (=objectId:"${objectId}")`;
            npmlog.info(NAMESPACE, `${url} ${queryParams ? JSON.stringify(queryParams) : ''}`);
            axios
                .get(url, {
                    params: queryParams,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    if (response.data?.response?.numFound === 0) {
                        reject(new NotFoundError(errors.OBJECT_NOT_FOUND));
                    } else {
                        resolve(response.data?.response?.docs[0] as T);
                    }
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(new HRError(errorObject));
                    } else {
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getObjectsByObjectTypeAndIdAdvanced<T>(objectType: ObjectTypeEnum, query: any, expand?: string[]): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.SEARCH, this.tenant)}/advanced?q=TYPE:"${objectType}"`;
            if (expand && expand.length) {
                url += `&expand=${expand.join(',')}`;
            }
            npmlog.info(NAMESPACE, `${MethodTypeEnum.POST}: ${url}`);
            axios
                .post(url, query, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    resolve(response.data?.response?.docs as T);
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(new HRError(errorObject));
                    } else {
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getObjectsByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.tenant)}?q=TYPE:"${objectType}" AND objectId:"${objectId}"`;
            npmlog.info(NAMESPACE, `${url} ${queryParams ? JSON.stringify(queryParams) : ''}`);
            axios
                .get(url, {
                    params: queryParams,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    switch (response.status) {
                        case 200:
                            resolve(response.data?.response?.docs as T);
                            break;
                        default:
                            reject(new Error(`Error in getObjectsByObjectTypeAndId ${response.status}`));
                            break;
                    }
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(new HRError(errorObject));
                    } else {
                        reject(new Error(err?.message));
                    }
                });
        });
    }

    public async getInactiveRulesByObjectType<T>(objectType: ObjectTypeEnum, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.tenant)}?q=TYPE:"${objectType}" AND (=ruleStatus:"Inactive")`;
            npmlog.info(NAMESPACE, `${url} ${queryParams ? JSON.stringify(queryParams) : ''}`);
            axios
                .get(url, {
                    params: queryParams,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    resolve(response.data?.response?.docs as T);
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(new HRError(errorObject));
                    } else {
                        reject(new Error(err?.message));
                    }
                });
        });
    }
}

export default SearchApiService;
