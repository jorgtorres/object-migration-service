import npmlog from 'npmlog';
import ApiBaseService from './api.base.service';
import CMApiService from './cm.api.service';
import { ObjectTypeEnum } from '../../types/object.types';
import UserResponse from '../../dtos/user/userResponse.dto';
import HRError from '../../errors/hr-error.error';

const NAMESPACE = 'Auth api service';

class AuthService extends ApiBaseService {
    public loadUserData = async (): Promise<UserResponse> => {
        return new Promise((resolve, reject) => {
            const CM = new CMApiService().withProfile(this.authToken!);

            CM.getByObjectTypeAndId<UserResponse>(ObjectTypeEnum.USER, 'me')
                .then((userData: UserResponse) => {
                    resolve(userData);
                })
                .catch((err: Error) => {
                    npmlog.error(NAMESPACE, 'Failed to load user data', err?.message || err);
                    reject(err);
                });
        });
    };
}

export default AuthService;
