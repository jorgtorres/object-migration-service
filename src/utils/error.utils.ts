import HRError from '../errors/hr-error.error';

export const buildHRErrorMessage = (hrError: HRError): string => {
    return [hrError?.errorMessage || hrError?.error, ...(hrError.errorDetails || [])].join(', ');
};

export const buildError = (err: any) => {
    const errorObject = err?.response?.data;
    if (errorObject) {
        return new HRError(errorObject);
    } else {
        return new Error(err?.message);
    }
};
