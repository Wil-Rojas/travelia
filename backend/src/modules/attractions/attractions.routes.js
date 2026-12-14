import {Router} from 'express';
import {showAvailability, list, show, create, update, remove} from './attractions.controller.js';

export const router=Router();
router.get('/',showAvailability);
export const crudRouter=Router();
crudRouter.get('/',list);
crudRouter.get('/:id',show);
crudRouter.post('/',create);
crudRouter.put('/:id',update);
crudRouter.delete('/:id',remove);
