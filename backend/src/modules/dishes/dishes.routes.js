import {Router} from 'express';
import {showAvailability} from './dishes.controller.js';

export const router=Router();
router.get('/',showAvailability);
