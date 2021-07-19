import axios from 'axios';
import { createWriteStream, write } from 'fs';
import npmlog from 'npmlog';
import AlreadyExistsError from '../../errors/already-exists.error';
import NotFoundError from '../../errors/not-found.error';
import { IObjectLockedStatus, ObjectTypeEnum, ITemplate, IObjectBase } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiCollectionProvider from '../../utils/api.collection.provider';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'CM api service';

class CMApiService extends ApiBaseService {
    public getByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, expansionLevel?: number, expand?: string[]): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}`;
            let first = false;
            if (expansionLevel) {
                url += `${'?lvl=' + expansionLevel}`;
                first = true;
            }

            if (expand && expand.length) {
                url += `${first ? '&' : '?'}expand=${expand.join(',')}`;
            }

            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    validateStatus: (status) => status === 404 || status === 200
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    switch (response.status) {
                        case 200:
                            resolve(response.data as T);
                            break;
                        case 404:
                            reject(new NotFoundError(response.data?.errorDetails));
                            break;
                    }
                })
                .catch((err: any) => {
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

    public unlockObjectIfItsLockedByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string): Promise<any> {
        return new Promise<void>((resolve, reject) => {
            this.getLockedStatusByObjectTypeAndId(objectType, objectId)
                .then((lockedStatus: IObjectLockedStatus) => {
                    if (!lockedStatus.isLocked) {
                        resolve();
                    } else {
                        this.unlockObjectByObjectTypeAndId(objectType, objectId)
                            .then(() => resolve())
                            .catch((err) => {
                                npmlog.error(NAMESPACE, err?.message, err);
                                reject(err.message);
                            });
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

    public getLockedStatusByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string): Promise<IObjectLockedStatus> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}/status`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url)
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve(response.data as IObjectLockedStatus);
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

    public unlockObjectByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}/unlock`;
            npmlog.info(NAMESPACE, url);
            axios
                .post(url)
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

    public getObjectContentByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string, outputPath: string): Promise<any> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}/content`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    responseType: 'stream'
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    switch (response.status) {
                        case 200:
                            if (response.headers['content-type'].includes('.docx')) {
                                outputPath += '.docx';
                            }
                            const writer = createWriteStream(outputPath);
                            response.data.pipe(writer);
                            let error: any = null;
                            writer.on('error', (err) => {
                                error = err;
                                writer.close();
                                reject(err);
                            });
                            writer.on('close', () => {
                                if (!error) {
                                    resolve({
                                        'content-type': response.headers['content-type'],
                                        'content-length': response.headers['content-length'],
                                        name: outputPath
                                    });
                                }
                            });
                            break;
                        default:
                            reject(new NotFoundError(response.statusText));
                            break;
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

    public createObjectByObjectType(objectType: ObjectTypeEnum, object: any): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}`;
            npmlog.info(NAMESPACE, url);
            axios
                .post(url, object, {
                    validateStatus: (status) => status === 409 || status === 200 || status === 201
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    switch (response.status) {
                        case 200:
                        case 201:
                            resolve(response.data as string);
                        case 409:
                            reject(new AlreadyExistsError(response.data?.errorDetails));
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

    public updateBinaryByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string, object: any): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}`;
            npmlog.info(NAMESPACE, url, objectId);
            axios
                .post(url, object.getBuffer(), {
                    headers: object.getHeaders()
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve(response.data as string);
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

    public updateBinaryByObjectType(objectType: ObjectTypeEnum, object: any): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}`;
            npmlog.info(NAMESPACE, url);
            axios
                .post(url, object.getBuffer(), {
                    headers: object.getHeaders()
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve(response.data as string);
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

    public patchObjectByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string, object: IObjectBase): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}`;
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

    public createAssociation(objectType: ObjectTypeEnum, associationType: ObjectTypeEnum, objectIdSource: string, objectIdDestination: string): Promise<void> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/`;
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
                    const errorObject = err.response.data;
                    if (errorObject) {
                        reject(new Error(`${errorObject.httpStatusCode} ${errorObject.errorCode} id:${errorObject.errorId} ${errorObject.errorMessage} ${errorObject.errorDetails.join(' ')}`));
                    } else {
                        const errorObject = err.response.data;
                        if (errorObject) {
                            reject(new Error(`${errorObject.httpStatusCode} ${errorObject.errorCode} id:${errorObject.errorId} ${errorObject.errorMessage} ${errorObject.errorDetails.join(' ')}`));
                        } else {
                            npmlog.error(NAMESPACE, err?.message, err);
                            reject(new Error(err?.message));
                        }
                    }
                });
        });
    }

    public removeAssociation(objectType: ObjectTypeEnum, associationType: ObjectTypeEnum, objectIdSource: string, objectIdDestination: string): Promise<void> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/`;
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

export default CMApiService;
