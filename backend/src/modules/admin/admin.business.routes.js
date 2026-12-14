import {adminRouter} from '../../admin.js';
const {listNotices}=await import(process.env.TRAVELIA_PRISMA_BACKEND==='true'?'../../adminDatabase.prisma.js':'../../adminDatabase.js');

export function mountAdmin(app,{route,authenticate,safeUser}){
 app.use('/api/admin',adminRouter({route,authenticate,safeUser}));
 app.get('/api/notices',route(async(_req,res)=>res.json(await listNotices({publishedOnly:true}))));
}
