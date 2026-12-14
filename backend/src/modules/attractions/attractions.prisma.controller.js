// Controladores de la futura API persistente: activar solo después del cutover seguro.
import * as service from './attractions.prisma.service.js';

const respond = (action, successStatus = 200) => async (req,res) => {
  try {
    const data = await action(req);
    return res.status(successStatus).json({success:true,message:'Operación realizada correctamente',data});
  } catch (error) {
    const status = {P2002:409,P2003:409,P2025:404}[error.code] ||
      ([400,404,409].includes(error.status) ? error.status : 500);
    if (status === 500) console.error('CRUD Prisma attractions:', error.code || error.name);
    return res.status(status).json({success:false,message:status === 500 ? 'Error interno' :
      error.code ? ({P2002:'Restricción única',P2003:'Referencia no válida',P2025:'Atractivo no encontrado'}[error.code]) : error.message});
  }
};
export const list = respond(req => service.getAll(req.query));
export const show = respond(req => service.getById(req.params.id));
export const create = respond(req => service.create(req.body),201);
export const update = respond(req => service.update(req.params.id,req.body));
export const remove = respond(req => service.remove(req.params.id));
