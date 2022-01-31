import { RequestHandler } from 'express';
import npmlog from 'npmlog';

const NAMESPACE = 'Health Check Controller';

class HealthCheckController {
    public check: RequestHandler = async (req, res, next) => {
        npmlog.info(NAMESPACE, `Health check`);
        res.status(200).json({
            'Implementation-Title': 'Object Migration Service',
            'Implementation-Build': 'UNKNOWN',
            'Implementation-Version': 'UNKNOWN',
            BuildTime: 'UNKNOWN'
        });
    };
}

export default new HealthCheckController();
