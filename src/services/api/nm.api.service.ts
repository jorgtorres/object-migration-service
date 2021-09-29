import axios from 'axios';
import npmlog from 'npmlog';
import AlreadyExistsError from '../../errors/already-exists.error';
import { CollectionTypeEnum } from '../../types/collection.types';
import { INetworkDetail, IProduct, IRatingArea } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'NM api service';

class NMApiService extends ApiBaseService {
    public createNetworkDetail(networkDetail: INetworkDetail): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.NM, this.tenant)}/${CollectionTypeEnum.NETWORK_DETAILS}`;
            npmlog.info(NAMESPACE, url, networkDetail);
            axios
                .post(url, networkDetail, {
                    validateStatus: (status) => status === 409 || status === 201,
                    headers: { Authorization: this.authToken }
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
                    reject(new Error(err?.message));
                });
        });
    }

    public patchNetworkDetail(objectId: string, networkDetail: INetworkDetail): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.NM, this.tenant)}/${CollectionTypeEnum.NETWORK_DETAILS}/${objectId}`;
            npmlog.info(NAMESPACE, url, objectId, networkDetail);
            axios
                .patch(url, networkDetail, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve();
                })
                .catch((err) => {
                    reject(new Error(err?.message));
                });
        });
    }

    public createRatingArea(ratingArea: IRatingArea): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.NM, this.tenant)}/${CollectionTypeEnum.RATING_AREAS}`;
            npmlog.info(NAMESPACE, url, ratingArea);
            axios
                .post(url, ratingArea, {
                    validateStatus: (status) => status === 409 || status === 201,
                    headers: { Authorization: this.authToken }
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
                    reject(new Error(err?.message));
                });
        });
    }

    public patchRatingArea(objectId: string, ratingArea: IRatingArea): Promise<void> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.NM, this.tenant)}/${CollectionTypeEnum.RATING_AREAS}/${objectId}`;
            npmlog.info(NAMESPACE, url, objectId, ratingArea);
            axios
                .patch(url, ratingArea, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    resolve();
                })
                .catch((err) => {
                    reject(new Error(err?.message));
                });
        });
    }
}

export default NMApiService;
