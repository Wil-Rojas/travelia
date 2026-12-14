import { Router } from 'express';
import * as controller from './attractions.prisma.controller.js';
import { validateZod } from '../../middlewares/validateZod.js';
import { idParamSchema, searchQuerySchema } from '../../validators/common.validator.js';
import { attractionSchema } from '../../validators/catalog.validator.js';

export const prismaRouter = Router();

prismaRouter.get('/', validateZod({ query: searchQuerySchema }, 400), controller.list);
prismaRouter.get('/:id', validateZod({ params: idParamSchema }, 400), controller.show);
prismaRouter.post('/', validateZod({ body: attractionSchema }, 400), controller.create);
prismaRouter.put(
  '/:id',
  validateZod({ params: idParamSchema, body: attractionSchema.partial() }, 400),
  controller.update
);
prismaRouter.delete('/:id', validateZod({ params: idParamSchema }, 400), controller.remove);