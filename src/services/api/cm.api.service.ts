import axios from 'axios';
import { createWriteStream } from 'fs';
import npmlog from 'npmlog';
import AlreadyExistsError from '../../errors/already-exists.error';
import NotFoundError from '../../errors/not-found.error';
import { MethodTypeEnum } from '../../types/method.types';
import { IObjectLockedStatus, ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiCollectionProvider from '../../utils/api.collection.provider';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import { buildError, buildHRErrorMessage } from '../../utils/error.utils';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'CM api service';

class CMApiService extends ApiBaseService {
    public updateUserAccess(): Promise<any> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${ServiceTypeEnum.USERS}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.PUT}: ${url}`);
            axios
                .put(url, {}, { headers: { Authorization: this.authToken } })
                .then(resolve)
                .catch((err) => {
                    reject(err);
                });
        });
    }

    public getByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, expansionLevel?: number, expand?: string[]): Promise<T> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}/${objectId}`;
            let first = false;
            if (expansionLevel !== null && expansionLevel !== undefined) {
                url += `${'?lvl=' + expansionLevel}`;
                first = true;
            }

            if (expand && expand.length) {
                url += `${first ? '&' : '?'}expand=${expand.join(',')}`;
            }

            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    validateStatus: (status) => status <= 404,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    if (response.status > 400) {
                        reject(new NotFoundError(buildHRErrorMessage(response?.data)));
                    } else {
                        resolve(response.data as T);
                    }
                })
                .catch((err: any) => {
                    reject(buildError(err));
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
                                reject(err.message);
                            });
                    }
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public getLockedStatusByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string): Promise<IObjectLockedStatus> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}/${objectId}/status`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    resolve(response.data as IObjectLockedStatus);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public unlockObjectByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}/${objectId}/unlock`;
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

    public getObjectContentByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string, outputPath: string): Promise<any> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}/${objectId}/content`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    responseType: 'stream',
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    if (response.status === 200) {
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
                    } else {
                        reject(new NotFoundError(buildHRErrorMessage(response?.data)));
                    }
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public createObjectByObjectType(objectType: ObjectTypeEnum, object: any): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.POST}: ${url}`);
            axios
                .post(url, object, {
                    validateStatus: (status) => status === 409 || status === 200 || status === 201,
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    switch (response.status) {
                        case 200:
                        case 201:
                            resolve(response.data as string);
                            break;
                        case 409:
                            reject(new AlreadyExistsError(response.data?.errorDetails));
                            break;
                    }
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public updateBinaryByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string, object: any): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}/${objectId}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.POST}: ${url}`);
            axios
                .post(url, object.getBuffer(), {
                    headers: {
                        ...object.getHeaders(),
                        Authorization: this.authToken
                    }
                })
                .then((response) => {
                    resolve(response.data as string);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public updateBinaryByObjectType(objectType: ObjectTypeEnum, object: any): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.POST}: ${url}`);
            axios
                .post(url, object.getBuffer(), {
                    headers: {
                        ...object.getHeaders(),
                        Authorization: this.authToken
                    }
                })
                .then((response) => {
                    resolve(response.data as string);
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public patchObjectByObjectTypeAndId(objectType: ObjectTypeEnum, objectId: string, object: any): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/${apiCollectionProvider.getCollectionByObjectType(
                objectType
            )}/${objectId}`;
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
                            resolve();
                            break;
                        case 409:
                            reject(new AlreadyExistsError(response.data?.errorDetails));
                            break;
                        default:
                            reject(new Error(response.data?.errorDetails));
                            break;
                    }
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }

    public createAssociation(objectType: ObjectTypeEnum, associationType: ObjectTypeEnum, objectIdSource: string, objectIdDestination: string): Promise<void> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectIdSource}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(associationType)}/${objectIdDestination}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.POST}: ${url}`);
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
                    reject(buildError(err));
                });
        });
    }

    public removeAssociation(objectType: ObjectTypeEnum, associationType: ObjectTypeEnum, objectIdSource: string, objectIdDestination: string): Promise<void> {
        return new Promise((resolve, reject) => {
            let url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.sourceEnvironment, this.tenant)}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectIdSource}/`;
            url += `${apiCollectionProvider.getCollectionByObjectType(associationType)}/${objectIdDestination}`;
            npmlog.info(NAMESPACE, `${MethodTypeEnum.DELETE}: ${url}`);
            axios
                .delete(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    resolve();
                })
                .catch((err) => {
                    reject(buildError(err));
                });
        });
    }
}

export default CMApiService;
