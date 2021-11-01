import HRError from '../errors/hr-error.error';

export const buildHRErrorMessage = (hrError: HRError): string => {
    return [hrError?.errorMessage || hrError, ...(hrError.errorDetails || [])].join(', ');
};
