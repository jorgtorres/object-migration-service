import npmlog from 'npmlog';
import config from './config/app.config';

const NAMESPACE = 'APP';

const server = require('./server').listen(config.server.port, () => npmlog.info(NAMESPACE, `Service is running on ${config.server.port} port`));
