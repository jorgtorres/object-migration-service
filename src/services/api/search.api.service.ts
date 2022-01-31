import axios, { AxiosResponse } from 'axios';
import { errors } from '../../errors/errors';
import npmlog from 'npmlog';
import NotFoundError from '../../errors/not-found.error';
import { ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import { MethodTypeEnum } from '../../types/method.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';
import { AbbreviationSearchObject, ServiceSearchObject } from '../../dtos/search.response.dto';
import { buildError } from '../../utils/error.utils';

const NAMESPACE = 'SEARCH api service';

class SearchApiService extends ApiBaseService {
    public async getServiceByCriteria<T>(criteria: ServiceSearchObject): Promise<T> {
        return new Promise((resolve, reject) => {
            let searchCriteria = `AND (=originalServiceName:"${encodeURIComponent(criteria.originalServiceName)}")`;
            searchCriteria += ` AND (=category:"${encodeURIComponent(criteria.category)}")`;
            searchCriteria += ` AND (=subCategory:"${encodeURIComponent(criteria.subCategory)}")`;
            searchCriteria += ` AND (=level:"${encodeURIComponent(criteria.level)}")`;

            const url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.sourceEnvironment, this.tenant)}?q=TYPE:"service" ${searchCriteria}`;
            axios
                .get(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    this.searchApiResponse(response, resolve, reject);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public async getAbbreviationByCriteria<T>(criteria: AbbreviationSearchObject): Promise<T> {
        return new Promise((resolve, reject) => {
            let searchCriteria = `AND component:"${encodeURIComponent(criteria.component)}"`;
            searchCriteria += ` AND (=originalTerm:"${encodeURIComponent(criteria.originalTerm)}")`;
            const url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.sourceEnvironment, this.tenant)}?q=TYPE:"abbreviation" ${searchCriteria}`;
            axios
                .get(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    this.searchAbbreviationApiResponse(response, resolve, reject);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public async getByObjectTypeAndName<T>(objectType: ObjectTypeEnum, name: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            const nameURIEncoded = encodeURIComponent(name);
            const url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.sourceEnvironment, this.tenant)}?q=TYPE:"${objectType}" AND (=name:"${nameURIEncoded}")`;
            npmlog.info(NAMESPACE, `${url} ${queryParams ? JSON.stringify(queryParams) : ''}`);
            axios
                .get(url, {
                    params: queryParams,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    this.searchApiResponse(response, resolve, reject);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public async getByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.sourceEnvironment, this.tenant)}?q=TYPE:"${objectType}" AND (=objectId:"${objectId}")`;
            npmlog.info(NAMESPACE, `${url} ${queryParams ? JSON.stringify(queryParams) : ''}`);
            axios
                .get(url, {
                    params: queryParams,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    this.searchApiResponse(response, resolve, reject);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public async getObjectsByObjectTypeAndIdAdvanced<T>(objectType: ObjectTypeEnum, query: any, expand?: string[]): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.SEARCH, this.sourceEnvironment, this.tenant)}/advanced?q=TYPE:"${objectType}"`;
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
                    reject(buildError(err));
                });
        });
    }

    public async getObjectsByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.sourceEnvironment, this.tenant)}?q=TYPE:"${objectType}" AND objectId:"${objectId}"`;
            npmlog.info(NAMESPACE, `${url} ${queryParams ? JSON.stringify(queryParams) : ''}`);
            axios
                .get(url, {
                    params: queryParams,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    if (response.status === 200) {
                        resolve(response.data?.response?.docs as T);
                    } else {
                        reject(new Error(`Error in getObjectsByObjectTypeAndId ${response.status}`));
                    }
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public async getInactiveRulesByObjectType<T>(objectType: ObjectTypeEnum, queryParams?: any): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.sourceEnvironment, this.tenant)}?q=TYPE:"${objectType}" AND (=ruleStatus:"Inactive")`;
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
                    reject(buildError(err));
                });
        });
    }

    public async getOrganization(queryParams?: any): Promise<any> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getSearchURLByEnvironment(this.environment, this.sourceEnvironment, this.tenant)}?q=TYPE:"organization" AND orgName:"${this.tenant}"`;
            npmlog.info(NAMESPACE, `${url} ${queryParams ? JSON.stringify(queryParams) : ''}`);
            const params = queryParams ?? { start: 0, rows: 2000, sort: 'name', associationExpansionLevel: 0 };
            axios
                .get(url, {
                    params: params,
                    headers: {
                        'content-type': 'application/json',
                        Authorization: 'Bearer eyAib3JnYW5pemF0aW9uIiA6ICJwMmEuY29tIiwKICAidXNlcm5hbWUiIDogImFkbWluQHAyYS5jb20iLAogICJyb2xlcyIgOiBbICJIUlN1cGVyQWRtaW4iIF0KfQ=='
                    }
                })
                .then((response) => {
                    resolve(response.data?.response?.docs);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    private searchApiResponse(response: AxiosResponse<any>, resolve: any, reject: any) {
        if (response.data?.response?.numFound === 0) {
            reject(new NotFoundError(errors.OBJECT_NOT_FOUND));
        } else {
            resolve(response.data?.response?.docs[0]);
        }
    }

    private searchAbbreviationApiResponse(response: AxiosResponse<any>, resolve: any, reject: any) {
        if (response.data?.response?.numFound === 0) {
            reject(new NotFoundError(errors.OBJECT_NOT_FOUND + ' - abbreviation could not be found'));
        } else if (response.data?.response?.numFound > 1) {
            reject(new NotFoundError(errors.OBJECT_NOT_FOUND + ' - more than one abbreviation found'));
        } else {
            resolve(response.data?.response?.docs[0]);
        }
    }
}

export default SearchApiService;
