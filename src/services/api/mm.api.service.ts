import axios from 'axios';
import npmlog from 'npmlog';
import HRError from '../../errors/hr-error.error';
import { ServiceTypeEnum } from '../../types/service.types';
import apiProviderUtil from '../../utils/api.environment.provider.util';
import ApiBaseService from './api.base.service';

const NAMESPACE = 'MM api service';

class MMApiService extends ApiBaseService {
    public extractContentControls(templateId: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const url = `${apiProviderUtil.getURLByEnvironment(this.environment, ServiceTypeEnum.MM, this.sourceEnvironment, this.tenant)}/Template/ExtractContentControls/${templateId}?IsAsync=false`;
            npmlog.info(NAMESPACE, url);
            axios
                .get(url, {
                    headers: { Authorization: this.authToken }
                })
                .then((response) => {
                    switch (response.status) {
                        case 200:
                        case 201:
                            resolve(response.data as string);
                            break;
                        default:
                            reject(new Error());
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
}

export default MMApiService;
