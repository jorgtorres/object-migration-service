import axios from 'axios';
import npmlog from 'npmlog';
import NotFoundError from '../../errors/not-found.error';
import { ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'SEARCH api service';

class SearchApiService extends ApiBaseService {
    public async getByObjectTypeAndName<T>(objectType: ObjectTypeEnum, name: string): Promise<T> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.SEARCH)}/content?q=TYPE:"${objectType}" AND name:"${name}"`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url)
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    if (response.data?.response?.numFound === 0) {
                        reject(new NotFoundError());
                    } else {
                        resolve(response.data?.response?.docs[0] as T);
                    }
                })
                .catch((err) => {
                    npmlog.error(NAMESPACE, err?.message, err);
                    reject(new Error(err?.message));
                });
        });
    }
}

export default SearchApiService;
