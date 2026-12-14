import {cache,fetchJson} from '../integrations.js';

const ROOT='https://api.frankfurter.dev/v2';
const DAY=24*60*60_000;
const code=value=>typeof value==='string'&&/^[A-Za-z]{3}$/.test(value)?value.toUpperCase():null;
const validDate=value=>{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const parsed=new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf())&&parsed.toISOString().slice(0,10)===value&&value<=new Date().toISOString().slice(0,10);
};
const bad=message=>Object.assign(new Error(message),{status:400});

export async function currencies(){
  return cache('frankfurter:currencies',DAY,async()=>{
    const body=await fetchJson(`${ROOT}/currencies`);
    if(!Array.isArray(body)||!body.length)throw new Error('Frankfurter no devolvió el catálogo de monedas.');
    const items=body.filter(item=>item?.type==='currency'&&code(item.iso_code)&&typeof item.name==='string'&&item.name.trim())
      .map(item=>({code:item.iso_code.toUpperCase(),name:item.name,symbol:typeof item.symbol==='string'?item.symbol:null,
        startDate:item.start_date||null,endDate:item.end_date||null})).sort((a,b)=>a.code.localeCompare(b.code));
    if(!items.length)throw new Error('Frankfurter no devolvió monedas válidas.');
    return items;
  });
}

export async function conversion({base,quote,amount,date}={}){
  const from=code(base),to=code(quote),value=Number(amount);
  if(!from||!to)throw bad('Selecciona códigos ISO de moneda de tres letras.');
  if(typeof amount==='boolean'||amount==null||String(amount).trim()===''||!Number.isFinite(value)||value<=0||value>1_000_000_000)
    throw bad('Ingresa una cantidad mayor que cero y no superior a 1 000 000 000.');
  if(date!=null&&date!==''&&!validDate(date))throw bad('Selecciona una fecha histórica válida que no sea futura.');
  const list=await currencies();
  if(!list.some(item=>item.code===from)||!list.some(item=>item.code===to))throw bad('Moneda no disponible en Frankfurter.');
  // Para la misma moneda no se afirma una tasa publicada por el proveedor.
  if(from===to)return {base:from,quote:to,amount:value,converted:value,rate:1,date:null,source:'identity',reference:true};
  const dateQuery=date?`?date=${date}`:'';
  const key=`frankfurter:rate:${from}:${to}:${date||'latest'}`;
  let body;
  try {body=await cache(key,date?DAY:60*60_000,async()=>{
    const result=await fetchJson(`${ROOT}/rate/${from}/${to}${dateQuery}`);
    if(result?.base!==from||result?.quote!==to||!validDate(result.date)||date&&result.date>date||
      typeof result.rate!=='number'||!Number.isFinite(result.rate)||result.rate<=0)
      throw new Error('Frankfurter devolvió una tasa incompleta o incompatible.');
    return result;
  });}
  catch(error){if([400,404,422].includes(error.status))throw bad('No existe una tasa para estas monedas y fecha.');throw error;}
  if(!Number.isFinite(value*body.rate)||value*body.rate>1_000_000_000_000)throw bad('La conversión supera el límite admitido.');
  return {base:from,quote:to,amount:value,converted:Math.round((value*body.rate+Number.EPSILON)*100)/100,
    rate:body.rate,date:body.date,source:'frankfurter',reference:true};
}
