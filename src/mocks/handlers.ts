import cmHandlers from './handlers/cm/cm.handlers';
import searchHandlers from './handlers/search/search.handlers';
import ppmHandlers from './handlers/ppm/ppm.handlers';

export const handlers = [...cmHandlers, ...searchHandlers, ...ppmHandlers];
