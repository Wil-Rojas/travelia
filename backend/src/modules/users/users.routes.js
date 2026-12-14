import {Router} from 'express';
import {showAvailability} from './users.controller.js';

export const router=Router();
router.get('/',showAvailability);
