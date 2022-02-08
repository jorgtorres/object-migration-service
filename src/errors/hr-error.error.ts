import { buildHRErrorMessage } from '../utils/error.utils';
import BaseError from './base.error';

export default class HRError extends BaseError {
    httpStatus: string;
    httpStatusCode: number;
    errorCode: string;
    errorMessage: string;
    errorId: string;
    errorDetails: Array<any>;
    error?: string;
    data?: Array<any>;

    constructor(hrError: any) {
        super(hrError?.httpStatusCode, buildHRErrorMessage(hrError));
        this.httpStatus = hrError?.httpStatus;
        this.httpStatusCode = hrError?.httpStatusCode;
        this.errorCode = hrError?.errorCode;
        this.errorMessage = hrError?.errorMessage;
        this.errorId = hrError?.errorId;
        this.errorDetails = hrError?.errorDetails;
        this.data = hrError?.data;

        Error.captureStackTrace(this, this.constructor);
    }
}
