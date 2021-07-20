import axios from 'axios';
import npmlog from 'npmlog';
import AlreadyExistsError from '../../errors/already-exists.error';
import { IObjectBase, IPackage, IRxOption, ITemplate, ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiCollectionProvider from '../../utils/api.collection.provider';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'MCM api service';

class MCMApiService extends ApiBaseService {
    public createPackageRxOption(object: IPackage | IRxOption): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.MCM)}/${apiCollectionProvider.getCollectionByObjectType(object.objectType)}`;
            npmlog.info(NAMESPACE, url, object);
            axios
                .post(url, object, {
                    validateStatus: (status) => status === 409 || status === 201
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    switch (response.status) {
                        case 201:
                            resolve(response.data as string);
                            break;
                        case 409:
                            reject(new AlreadyExistsError(response.data?.errorDetails));
                            break;
                    }
                })
                .catch((err) => {
                    npmlog.error(NAMESPACE, err?.message, err);
                    reject(new Error(err?.message));
                });
        });
    }

    public patchPackageRxOption(objectId: string, object: IPackage | IRxOption): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.MCM)}/${apiCollectionProvider.getCollectionByObjectType(object.objectType)}/${objectId}`;
            npmlog.info(NAMESPACE, url, objectId, object);
            axios
                .patch(url, object)
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve();
                })
                .catch((err) => {
                    npmlog.error(NAMESPACE, err?.message, err);
                    reject(new Error(err?.message));
                });
        });
    }

    public patchObject(objectType: ObjectTypeEnum, objectId: string, object: any): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.MCM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}`;
            npmlog.info(NAMESPACE, url, objectId, object);
            axios
                .patch(url, object)
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve();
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

    public removeAssociation(objectType: ObjectTypeEnum, associationType: ObjectTypeEnum, objectIdSource: string, objectIdDestination: string): Promise<void> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.MCM)}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectIdSource}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(associationType)}/${objectIdDestination}`;
            npmlog.info(NAMESPACE, url, objectIdSource, objectIdDestination);
            axios
                .delete(url)
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve();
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

    public createAssociation(objectType: ObjectTypeEnum, associationType: ObjectTypeEnum, objectIdSource: string, objectIdDestination: string): Promise<void> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.MCM)}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectIdSource}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(associationType)}/${objectIdDestination}`;
            npmlog.info(NAMESPACE, url, objectIdSource, objectIdDestination);
            axios
                .post(url, {
                    targetIds: [objectIdDestination]
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve();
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
}

export default MCMApiService;
