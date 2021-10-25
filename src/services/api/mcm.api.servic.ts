import axios from 'axios';
import npmlog from 'npmlog';
import AlreadyExistsError from '../../errors/already-exists.error';
import HRError from '../../errors/hr-error.error';
import { MethodTypeEnum } from '../../types/method.types';
import { IPackage, IRxOption, ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiCollectionProvider from '../../utils/api.collection.provider';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'MCM api service';

class MCMApiService extends ApiBaseService {
    public createPackageRxOption(object: IPackage | IRxOption): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.MCM, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(object.objectType)}`;
            npmlog.info(NAMESPACE, url, object);
            axios
                .post(url, object, {
                    validateStatus: (status) => status === 409 || status === 201,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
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
                    reject(new Error(err?.message));
                });
        });
    }

    public patchPackageRxOption(objectId: string, object: IPackage | IRxOption): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.MCM, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(object.objectType)}/${objectId}`;
            npmlog.info(NAMESPACE, url, objectId, object);
            axios
                .patch(url, object, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    resolve();
                })
                .catch((err) => {
                    reject(new Error(err?.message));
                });
        });
    }

    public patchObject(objectType: ObjectTypeEnum, objectId: string, object: any): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.MCM, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.PATCH}: ${url}`);
            axios
                .patch(url, object, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    switch (response.status) {
                        case 200:
                        case 201:
                        case 204:
                            npmlog.info(NAMESPACE, `Successfully patched ${objectType} with object ID ${objectId}`);
                            resolve(response.data);
                            break;
                        default:
                            reject(new Error(`Patching failed for object ${objectType} with object ID ${objectId}`));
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

    public removeAssociation(objectType: ObjectTypeEnum, associationType: ObjectTypeEnum, objectIdSource: string, objectIdDestination: string): Promise<void> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.MCM, this.tenant)}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectIdSource}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(associationType)}/${objectIdDestination}`;
            npmlog.info(NAMESPACE, url, objectIdSource, objectIdDestination);
            axios
                .delete(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    resolve();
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

    public createAssociation(objectType: ObjectTypeEnum, associationType: ObjectTypeEnum, objectIdSource: string, objectIdDestination: string): Promise<void> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.MCM, this.tenant)}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectIdSource}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(associationType)}/${objectIdDestination}`;
            npmlog.info(NAMESPACE, url, objectIdSource, objectIdDestination);
            axios
                .post(
                    url,
                    {
                        targetIds: [objectIdDestination]
                    },
                    {
                        headers: { Authorization: this.authToken }
                    }
                )
                .then((response) => {
                    resolve();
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

export default MCMApiService;
