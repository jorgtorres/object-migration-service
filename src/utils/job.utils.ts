import MigrationRequest from '../dtos/migration.request.dto';

class JobUtil {
    public verifyMigrationRequestData(migrationRequest: MigrationRequest) {
        return migrationRequest.objectType && migrationRequest.sourceEnvironment && migrationRequest.tenant && migrationRequest.targetEnvironment && migrationRequest?.objects?.length;
    }
}

export default new JobUtil();
