import MigrationRequest from '../dtos/migration.request.dto';
import BaseError from './base.error';

export default class MigrationError extends BaseError {
    migrationRequest: MigrationRequest;
    jobObjectId: string;
    error: string;

    constructor(migrationRequest: MigrationRequest, jobObjectId: string, error: string) {
        super(500, error);
        this.migrationRequest = migrationRequest;
        this.jobObjectId = jobObjectId;
        this.error = error;

        Error.captureStackTrace(this, this.constructor);
    }
}
