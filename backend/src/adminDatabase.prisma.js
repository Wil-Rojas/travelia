import {prisma} from './config/prisma.js';

const userDto=user=>({id:String(user.id),name:[user.firstName,user.lastName].filter(Boolean).join(' '),
  email:user.email,role:user.role==='ADMINISTRADOR'?'admin':'user',is_active:Number(user.active),
  created_at:user.createdAt.toISOString()});
const noticeDto=notice=>({id:String(notice.id),title:notice.title,content:notice.content,
  is_active:Number(notice.active),created_at:notice.createdAt.toISOString(),updated_at:notice.updatedAt.toISOString()});
export async function adminStats(){
  const [users,trips,notices]=await Promise.all([prisma.user.count(),prisma.trip.count(),prisma.siteNotice.count()]);
  return {users,trips,notices};
}
export async function adminUsers(search,page){
  const where={OR:[{firstName:{contains:search}},{lastName:{contains:search}},{email:{contains:search}}]};
  const [total,users]=await Promise.all([prisma.user.count({where}),prisma.user.findMany({where,orderBy:{createdAt:'desc'},skip:(page-1)*20,take:20})]);
  return {users:users.map(userDto),total,page,pageSize:20};
}
export async function setUserActive(value,active,actorId){
  const id=Number(value),actor=Number(actorId);
  return prisma.$transaction(async tx=>{
    // El bloqueo conserva la garantía de no desactivar el último administrador.
    const admins=await tx.$queryRaw`SELECT id FROM usuarios WHERE rol='ADMINISTRADOR' AND activo=1 ORDER BY id FOR UPDATE`;
    if(!admins.some(item=>item.id===actor))return {status:403,error:'Tu cuenta ya no tiene permisos administrativos.'};
    const user=await tx.user.findUnique({where:{id}});
    if(!user)return {status:404,error:'Cuenta no encontrada.'};
    if(!active&&id===actor)return {status:409,error:'No puedes desactivar tu propia cuenta administradora.'};
    if(!active&&user.role==='ADMINISTRADOR'&&admins.length<2)return {status:409,error:'No se puede desactivar el último administrador.'};
    if(user.active===active)return {user:userDto(user)};
    const updated=await tx.user.update({where:{id},data:{active,authVersion:{increment:1}}});
    if(!active)await tx.passwordResetToken.updateMany({where:{userId:id,usedAt:null},data:{usedAt:new Date()}});
    return {user:userDto(updated)};
  });
}
export async function listNotices({publishedOnly=false,page=1}={}){
  const where=publishedOnly?{active:true}:{};
  const [total,items]=await Promise.all([prisma.siteNotice.count({where}),prisma.siteNotice.findMany({where,
    orderBy:[{updatedAt:'desc'},{id:'desc'}],take:publishedOnly?10:20,skip:publishedOnly?0:(page-1)*20})]);
  return {notices:items.map(noticeDto),total,page,pageSize:publishedOnly?10:20};
}
export async function writeNotice({id,title,content,active}){
  const notice=id?await prisma.siteNotice.findUnique({where:{id:BigInt(id)}}):null;
  if(id&&!notice)return null;
  return noticeDto(await (id?prisma.siteNotice.update({where:{id:BigInt(id)},data:{title,content,active}}):
    prisma.siteNotice.create({data:{title,content,active}})));
}
