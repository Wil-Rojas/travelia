import {Router} from 'express';
import {showAvailability} from './admin.controller.js';

export const router=Router();
router.get('/',showAvailability);
