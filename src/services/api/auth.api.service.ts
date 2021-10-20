import npmlog from 'npmlog';
import ApiBaseService from './api.base.service';
import CMApiService from './cm.api.service';
import { ObjectTypeEnum } from '../../types/object.types';

const NAMESPACE = 'Auth api service';

class AuthService extends ApiBaseService {
    public loadUserData = async (): Promise<any> => {
        return new Promise((resolve, reject) => {
            const CM = new CMApiService().withProfile(this.authToken!);

            CM.getByObjectTypeAndId(ObjectTypeEnum.USER, 'me')
                .then((userData: any) => {
                    resolve(userData);
                })
                .catch((err: any) => {
                    npmlog.error(NAMESPACE, 'Failed to load user data', err?.message || err);
                    reject(err?.message ?? err);
                });
        });
    };
}

export default AuthService;
