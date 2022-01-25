import cmHandlers from './handlers/cm/cm.handlers';
import searchHandlers from './handlers/search/search.handlers';
import ppmHandlers from './handlers/ppm/ppm.handlers';
import mmHandlers from './handlers/mm/mm.handlers';
import mcmHandlers from './handlers/mcm/mcm.handlers';

export const handlers = [...cmHandlers, ...searchHandlers, ...ppmHandlers, ...mmHandlers, ...mcmHandlers];
