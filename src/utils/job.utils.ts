import MigrationRequest from '../dtos/migration.request.dto';

class JobUtil {
    public verifyMigrationRequestData(migrationRequest: MigrationRequest) {
        return migrationRequest.objectType && migrationRequest.sourceEnviroment && migrationRequest.tenant && migrationRequest.targetEnviroment && migrationRequest?.objects?.length;
    }
}

export default new JobUtil();
