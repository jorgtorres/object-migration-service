import axios from 'axios';
import npmlog from 'npmlog';
import { CollectionTypeEnum } from '../../types/collection.types';
import ApiBaseService from './api.base.service';
import { ServiceTypeEnum } from '../../types/service.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';

const NAMESPACE = 'Auth api service';

class AuthService extends ApiBaseService {
    public loadUserRolesAndPermissions = async (): Promise<any> => {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.CM, this.tenant)}/${CollectionTypeEnum.USERS}/me`;
            npmlog.info(NAMESPACE, `${url}`);
            axios
                .get(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    switch (response.status) {
                        case 200:
                            resolve(response.data);
                            break;
                        default:
                            reject(new Error(`Error in loadUserRolesAndPermissions' ${response.status}`));
                            break;
                    }
                })
                .catch((err) => {
                    const errorObject = err?.response?.data;
                    if (errorObject) {
                        reject(errorObject);
                    } else {
                        reject(new Error(err?.message));
                    }
                });
        });
    };
}

export default AuthService;
