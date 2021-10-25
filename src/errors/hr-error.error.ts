import BaseError from './base.error';

export default class HRError extends BaseError {
    httpStatus: string;
    httpStatusCode: number;
    errorCode: string;
    errorMessage: string;
    errorId: string;
    errorDetails: Array<any>;
    data?: Array<any>;

    constructor(hrError: any) {
        super(hrError?.httpStatusCode, [hrError?.errorMessage, ...(hrError.errorDetails || [])].join(', '));
        this.httpStatus = hrError?.httpStatus;
        this.httpStatusCode = hrError?.httpStatusCode;
        this.errorCode = hrError?.errorCode;
        this.errorMessage = hrError?.errorMessage;
        this.errorId = hrError?.errorId;
        this.errorDetails = hrError?.errorDetails;
        this.data = hrError?.data;
    }
}
