import {prisma} from '../../config/prisma.js';
import {Prisma} from '../../../generated/prisma/client.js';
import {conversion} from '../../providers/frankfurter.js';

const bad=(message,status=400)=>Object.assign(new Error(message),{status});
const positive=value=>/^[1-9]\d*$/.test(String(value))&&Number.isSafeInteger(Number(value))?Number(value):null;
const money=value=>typeof value==='string'&&/^(?:0|[1-9]\d{0,11})(?:\.\d{1,2})?$/.test(value)?new Prisma.Decimal(value):null;
const iso=value=>typeof value==='string'&&/^[A-Z]{3}$/.test(value)?value:null;
const categories=['transporte','alojamiento','alimentacion','actividades','compras','otros'];
const encodeExpense=expense=>({id:expense.id,category:expense.category,description:expense.description,
  planned:expense.planned,originalCurrency:expense.originalCurrency,originalAmount:expense.originalAmount.toFixed(2),
  convertedAmount:expense.convertedAmount.toFixed(2),rate:expense.appliedRate.toString(),
  rateDate:expense.rateDate?.toISOString().slice(0,10)||null,createdAt:expense.createdAt});
async function trip(owner,id){
  const key=positive(id),userId=positive(owner);
  if(!key||!userId)throw bad('Viaje no disponible.',404);
  const row=await prisma.trip.findFirst({where:{id:key,userId}});
  if(!row)throw bad('Viaje no disponible.',404);
  return row;
}
function currency(value){
  if(!iso(value)||!Intl.supportedValuesOf('currency').includes(value))throw bad('Ingresa un código ISO 4217 válido.');
  return value;
}
export async function listFavorites(owner,{q='',category='',page='1'}={}){
  const userId=positive(owner),number=positive(page);
  if(!userId||!number||number>1000||typeof q!=='string'||q.length>80||!['','pais','ciudad','atractivo'].includes(category))throw bad('Filtro inválido.');
  const where={userId,...(category==='pais'?{countryId:{not:null}}:category==='ciudad'?{cityId:{not:null}}:category==='atractivo'?{attractionId:{not:null}}:{})};
  const matches=await prisma.favorite.findMany({where,include:{country:true,city:{include:{country:true}},
    attraction:{include:{city:{include:{country:true}}}}},orderBy:{createdAt:'desc'}});
  const text=q.trim().toLocaleLowerCase('es');
  const rows=matches.filter(row=>!text||[row.country?.name,row.city?.name,row.attraction?.name,
    row.city?.country.name,row.attraction?.city.country.name].some(value=>value?.toLocaleLowerCase('es').includes(text)));
  return {total:rows.length,page:number,favorites:rows.slice((number-1)*20,number*20).map(row=>({
    id:row.id,key:row.targetKey,lookupKey:row.city?.externalKey||row.attraction?.externalKey||row.targetKey,
    type:row.countryId?'pais':row.cityId?'ciudad':'atractivo',
    iso:row.country?.isoCode||null,
    name:row.country?.name||row.city?.name||row.attraction?.name,
    country:row.country?.name||row.city?.country.name||row.attraction?.city.country.name,
    createdAt:row.createdAt}))};
}
async function favoriteTarget(key){
  if(typeof key!=='string'||key.length>80)return null;
  let data;
  if(/^p-(?:[1-9]\d*|[A-Z]{2})$/.test(key)){
    const record=await prisma.country.findFirst({where:{...(key.length===4?{isoCode:key.slice(2)}:{id:positive(key.slice(2))}),active:true}});
    if(record)data={countryId:record.id,targetKey:`p-${record.id}`};
  }else if(/^c-[1-9]\d*$/.test(key)){
    const record=await prisma.city.findFirst({where:{id:positive(key.slice(2)),active:true,country:{active:true}}});
    if(record)data={cityId:record.id,targetKey:`c-${record.id}`};
  }else if(/^a-[1-9]\d*$/.test(key)){
    const record=await prisma.attraction.findFirst({where:{id:positive(key.slice(2)),active:true,city:{active:true,country:{active:true}}}});
    if(record)data={attractionId:record.id,targetKey:`a-${record.id}`};
  }else if(/^(?:ow|geo)-[a-z0-9-]{1,76}$/.test(key)){
    const city=await prisma.city.findFirst({where:{externalKey:key,active:true,country:{active:true}}});
    if(city)data={cityId:city.id,targetKey:`c-${city.id}`};
    else {const attraction=await prisma.attraction.findFirst({where:{externalKey:key,active:true,city:{active:true,country:{active:true}}}});
      if(attraction)data={attractionId:attraction.id,targetKey:`a-${attraction.id}`};}
  }
  return data||null;
}
export async function favoriteStatus(owner,key){
  const userId=positive(owner),target=userId?await favoriteTarget(key):null;
  if(!target)return {favorite:null};
  const found=await prisma.favorite.findUnique({where:{userId_targetKey:{userId,targetKey:target.targetKey}},select:{id:true,targetKey:true}});
  return {favorite:found};
}
export async function saveFavorite(owner,key){
  const userId=positive(owner);
  if(!userId)throw bad('Destino inválido.');
  const data=await favoriteTarget(key);
  if(!data)throw bad('Solo se guardan destinos locales visibles con referencia persistente.',404);
  return prisma.favorite.upsert({where:{userId_targetKey:{userId,targetKey:data.targetKey}},update:{},create:{userId,...data}});
}
export async function deleteFavorite(owner,id){
  const userId=positive(owner),key=positive(id);
  if(!userId||!key)throw bad('Favorito no disponible.',404);
  const removed=await prisma.favorite.deleteMany({where:{id:key,userId}});
  if(!removed.count)throw bad('Favorito no disponible.',404);
}
export async function getBudget(owner,id){
  const row=await trip(owner,id);
  const budget=await prisma.tripBudget.findUnique({where:{tripId:row.id},include:{expenses:{orderBy:{createdAt:'desc'}}}});
  if(!budget)return {budget:null};
  const total=budget.total,spent=budget.expenses.filter(item=>!item.planned)
    .reduce((sum,item)=>sum.plus(item.convertedAmount),new Prisma.Decimal(0));
  const planned=budget.expenses.filter(item=>item.planned)
    .reduce((sum,item)=>sum.plus(item.convertedAmount),new Prisma.Decimal(0));
  const byCategory=Object.fromEntries(categories.map(key=>[key,budget.expenses.filter(item=>item.category===key&&!item.planned)
    .reduce((sum,item)=>sum.plus(item.convertedAmount),new Prisma.Decimal(0)).toFixed(2)]));
  return {budget:{currency:budget.currency,total:total.toFixed(2),spent:spent.toFixed(2),
    planned:planned.toFixed(2),balance:total.minus(spent).toFixed(2),
    percent:total.isZero()?'0.00':spent.div(total).mul(100).toDecimalPlaces(2).toFixed(2),
    byCategory,expenses:budget.expenses.map(encodeExpense)}};
}
export async function saveBudget(owner,id,input){
  const row=await trip(owner,id),total=money(input?.total),code=currency(input?.currency);
  if(!total)throw bad('Ingresa un presupuesto no negativo con dos decimales como máximo.');
  return prisma.$transaction(async tx=>{
    const existing=await tx.tripBudget.findUnique({where:{tripId:row.id},include:{_count:{select:{expenses:true}}}});
    if(existing&&existing.currency!==code&&existing._count.expenses)throw bad('Elimina los gastos antes de cambiar la moneda base.');
    await tx.tripBudget.upsert({where:{tripId:row.id},update:{total,currency:code},create:{tripId:row.id,total,currency:code}});
  });
}
export async function saveExpense(owner,id,input,expenseId=null){
  const row=await trip(owner,id);
  const budget=await prisma.tripBudget.findUnique({where:{tripId:row.id}});
  if(!budget)throw bad('Primero configura el presupuesto.');
  const originalAmount=money(input?.amount),originalCurrency=currency(input?.currency);
  if(!originalAmount||originalAmount.lte(0)||!categories.includes(input?.category)||
     typeof input?.description!=='string'||!input.description.trim()||input.description.length>240||typeof input.planned!=='boolean')
    throw bad('Gasto inválido.');
  if(expenseId){const existing=await prisma.tripExpense.findFirst({where:{id:positive(expenseId)||0,budgetId:budget.id}});
    if(!existing)throw bad('Gasto no disponible.',404);}
  // Consultar tasa solo después de verificar propietario; nunca confiar en una tasa del cliente.
  const quote=originalCurrency===budget.currency?{rate:1,date:null}:
    await conversion({base:originalCurrency,quote:budget.currency,amount:'1',date:input.date||undefined});
  const appliedRate=new Prisma.Decimal(String(quote.rate));
  const data={budgetId:budget.id,category:input.category,description:input.description.trim(),planned:input.planned,
    originalCurrency,originalAmount,convertedAmount:originalAmount.mul(appliedRate).toDecimalPlaces(2),
    appliedRate,rateDate:quote.date?new Date(`${quote.date}T00:00:00Z`):null};
  if(expenseId){const changed=await prisma.tripExpense.updateMany({where:{id:positive(expenseId),budgetId:budget.id},data});
    if(!changed.count)throw bad('Gasto no disponible.',404);return;}
  return prisma.tripExpense.create({data});
}
export async function deleteExpense(owner,id,expenseId){
  const row=await trip(owner,id),key=positive(expenseId);
  if(!key)throw bad('Gasto no disponible.',404);
  const result=await prisma.tripExpense.deleteMany({where:{id:key,budget:{tripId:row.id}}});
  if(!result.count)throw bad('Gasto no disponible.',404);
}
