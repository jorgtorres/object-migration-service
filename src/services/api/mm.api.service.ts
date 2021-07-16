import axios from 'axios';
import npmlog from 'npmlog';
import AlreadyExistsError from '../../errors/already-exists.error';
import { IPackage, IRxOption, ObjectTypeEnum } from '../../types/object.types';
import { ServiceTypeEnum } from '../../types/service.types';
import apiCollectionProvider from '../../utils/api.collection.provider';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'MM api service';

class MMApiService extends ApiBaseService {
    public extractContentControls(templateId: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.enviroment, ServiceTypeEnum.MM)}/api/v1/Template/ExtractContentControls/${templateId}?IsAsync=false`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url)
                .then((response) => {
                    npmlog.info(NAMESPACE, 'response', response.status, response.data);
                    console.log('Extract Content', `Http ${response.status}`);
                    switch (response.status) {
                        case 200:
                        case 201:
                            resolve(response.data as string);
                            break;
                        default:
                            console.log(`Error Finalizing Template ${response.status}`);
                            reject(new Error());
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
}

export default MMApiService;
