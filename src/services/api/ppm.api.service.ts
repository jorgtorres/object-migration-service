import axios, { AxiosResponse } from 'axios';
import npmlog from 'npmlog';
import AlreadyExistsError from '../../errors/already-exists.error';
import HRError from '../../errors/hr-error.error';
import { CollectionTypeEnum } from '../../types/collection.types';
import { MethodTypeEnum } from '../../types/method.types';
import { IPlan, IProduct, IService, ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import apiCollectionProvider from '../../utils/api.collection.provider';
import ApiBaseService from './api.base.service';
import { buildError } from '../../utils/error.utils';

const NAMESPACE = 'PPM api service';

class PPMApiService extends ApiBaseService {
    public createPlan(plan: IPlan): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.PPM, this.sourceEnvironment, this.tenant)}/${CollectionTypeEnum.PLANS}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.POST}: ${url}`);
            axios
                .post(url, plan, {
                    validateStatus: (status) => status === 409 || status === 200,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status);
                    if (response.status > 400) {
                        const errorObject = response?.data;
                        reject(new HRError(errorObject));
                    } else {
                        resolve(response.data as string);
                    }
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public createProduct(product: IProduct): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.PPM, this.sourceEnvironment, this.tenant)}/${CollectionTypeEnum.PRODUCTS}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.POST}: ${url}`);
            axios
                .post(url, product, {
                    validateStatus: (status) => status === 409 || status === 200,
                    headers: { Authorization: this.authToken }
                })
                .then((response: AxiosResponse<any>) => {
                    this.ppmServiceResponse(response, resolve, reject);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public createService(service: IService): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.PPM, this.sourceEnvironment, this.tenant)}/${CollectionTypeEnum.SERVICES}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.POST}: ${url}`);
            axios
                .post(url, service, {
                    validateStatus: (status) => status === 409 || status === 200,
                    headers: { Authorization: this.authToken }
                })
                .then((response: AxiosResponse<any>) => {
                    this.ppmServiceResponse(response, resolve, reject);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public patchPlan(objectId: string, plan: IPlan): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.PPM, this.sourceEnvironment, this.tenant)}/${CollectionTypeEnum.PLANS}/${objectId}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.PATCH}: ${url}`);
            axios
                .patch(url, plan, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status);
                    resolve(response.data as string);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public patchProduct(objectId: string, product: IProduct): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.PPM, this.sourceEnvironment, this.tenant)}/${CollectionTypeEnum.PRODUCTS}/${objectId}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.PATCH}: ${url}`);
            axios
                .patch(url, product, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status);
                    resolve(response.data as string);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public unlockObjectByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.PPM, this.sourceEnvironment, this.tenant)}/unlock/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}/${objectId}`;
            npmlog.info(NAMESPACE, url);
            axios
                .post(url, {}, { headers: { Authorization: this.authToken } })
                .then((response) => {
                    resolve();
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    private ppmServiceResponse(response: AxiosResponse<any>, resolve: any, reject: any) {
        npmlog.info(NAMESPACE, 'response', response.status);
        switch (response.status) {
            case 200:
                resolve(response.data as string);
                break;
            case 409:
                reject(new AlreadyExistsError(response.data?.errorDetails));
                break;
        }
    }
}

export default PPMApiService;
