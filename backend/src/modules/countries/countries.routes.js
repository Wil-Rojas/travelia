import {Router} from 'express';
import {showAvailability} from './countries.controller.js';

export const router=Router();
router.get('/',showAvailability);
