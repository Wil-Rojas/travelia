import * as service from './attractions.service.js';

export function showAvailability(_req,res){res.json(service.availability());}
function respond(res, action, status = 200) {
  try { return res.status(status).json({success:true,message:'Operación realizada correctamente',data:action()}); }
  catch (error) {
    if (![400,404].includes(error.status)) console.error('CRUD académico attractions:', error.name);
    return res.status([400,404].includes(error.status) ? error.status : 500).json({success:false,message:[400,404].includes(error.status) ? error.message : 'Error interno'});
  }
}
export const list = (req,res) => respond(res, () => service.getAll(req.query));
export const show = (req,res) => respond(res, () => service.getById(req.params.id));
export const create = (req,res) => respond(res, () => service.create(req.body), 201);
export const update = (req,res) => respond(res, () => service.update(req.params.id, req.body));
export const remove = (req,res) => respond(res, () => service.remove(req.params.id));
