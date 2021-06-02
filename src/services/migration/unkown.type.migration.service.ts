import MigrationRequest from '../../dtos/migration.request.dto';
import MigrationResponse from '../../dtos/migration.response.dto';
import IMigrationService from './migration.service';

class UnknownTypeMigrationService implements IMigrationService {
    public migrate = async (migrationRequest: MigrationRequest): Promise<MigrationResponse> => {
        return new Promise((resolve, reject) => {
            reject();
        });
    };
}

export default new UnknownTypeMigrationService();
