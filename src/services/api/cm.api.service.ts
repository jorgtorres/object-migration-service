import axios from 'axios';
import npmlog from 'npmlog';
import NotFoundError from '../../errors/not-found.error';
import { IObjectLockedStatus, ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiCollectionProvider from '../../utils/api.collection.provider';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'CM api service';

class CMApiService extends ApiBaseService {
    public getByObjectTypeAndId<T>(objectType: ObjectTypeEnum, objectId: string, expansionLevel?: number): Promise<T> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.CM)}/${apiCollectionProvider.getCollectionByObjectType(objectType)}/${objectId}${
                expansionLevel ? '?lvl=' + expansionLevel : ''
            }`;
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
                    npmlog.error(NAMESPACE, err?.message, err);
                    reject(new Error(err?.message));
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
                    npmlog.error(NAMESPACE, err?.message, err);
                    reject(err.message);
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
                    npmlog.error(NAMESPACE, err?.message, err);
                    reject(new Error(err?.message));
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
                    npmlog.error(NAMESPACE, err?.message, err);
                    reject(new Error(err?.message));
                });
        });
    }
}

export default CMApiService;
