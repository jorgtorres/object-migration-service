import MigrationRequest from '../../dtos/migration.request.dto';
import MigrationResponse from '../../dtos/migration.response.dto';

export default interface IMigrationService {
    migrate(migrationRequest: MigrationRequest): Promise<MigrationResponse>;
}
