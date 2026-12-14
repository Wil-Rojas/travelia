import {useEffect,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {request} from '../api';
import {useAuth} from '../context/AuthContext';

const categories={transporte:'Transporte',alojamiento:'Alojamiento',alimentacion:'Alimentación',actividades:'Actividades',compras:'Compras',otros:'Otros'};
export default function TripBudget(){
 const {id}=useParams(),{token,user}=useAuth();
 const [budget,setBudget]=useState(null),[total,setTotal]=useState('0.00'),[currency,setCurrency]=useState('PEN'),
  [amount,setAmount]=useState(''),[original,setOriginal]=useState('PEN'),[category,setCategory]=useState('transporte'),
  [description,setDescription]=useState(''),[planned,setPlanned]=useState(false),[editing,setEditing]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{if(!token)return;let active=true;request(`/trips/${id}/budget`,{token})
   .then(data=>{if(active){setBudget(data.budget);if(data.budget){setTotal(data.budget.total);setCurrency(data.budget.currency);setOriginal(data.budget.currency)}}})
   .catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[id,token]);
 async function submit(path,method,body){setBusy(true);setError('');try{const data=await request(path,{token,method,body});
   if(data?.budget)setBudget(data.budget);return true}catch(e){setError(e.message);return false}finally{setBusy(false)}}
 if(!user)return <section className="container page-message"><h1>Presupuesto privado</h1><Link to="/acceso">Inicia sesión</Link></section>;
 return <section className="container destination-content"><div className="destination-main"><span className="kicker">Mi viaje</span><h1>Presupuesto y gastos</h1><Link to="/mis-viajes">Volver a mis viajes</Link>
 {error&&<p role="alert">{error}</p>}
 <form onSubmit={e=>{e.preventDefault();void submit(`/trips/${id}/budget`,'PUT',{total,currency})}}>
  <label>Presupuesto total <input required inputMode="decimal" value={total} onChange={e=>setTotal(e.target.value)}/></label>
  <label>Moneda ISO <input required maxLength={3} value={currency} onChange={e=>setCurrency(e.target.value.toUpperCase())}/></label>
  <button type="submit" disabled={busy}>Guardar presupuesto</button></form>
 {budget&&<><p>Gastado: {budget.spent} {budget.currency} · Previsto: {budget.planned} {budget.currency} · Saldo: {budget.balance} {budget.currency} · Utilizado: {budget.percent}%</p>
  <h2>Gastos realizados por categoría</h2><ul>{Object.entries(categories).map(([key,label])=><li key={key}>{label}: {budget.byCategory[key]} {budget.currency}</li>)}</ul>
  <h2>{editing?'Editar gasto':'Agregar gasto'}</h2><form onSubmit={async e=>{e.preventDefault();if(await submit(`/trips/${id}/expenses${editing?`/${editing}`:''}`,editing?'PUT':'POST',{amount,currency:original,category,description,planned})){setAmount('');setDescription('');setEditing(null)}}}>
   <label>Descripción <input required maxLength={240} value={description} onChange={e=>setDescription(e.target.value)}/></label>
   <label>Importe <input required inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
   <label>Moneda original <input required maxLength={3} value={original} onChange={e=>setOriginal(e.target.value.toUpperCase())}/></label>
   <label>Categoría <select value={category} onChange={e=>setCategory(e.target.value)}>{Object.entries(categories).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
   <label><input type="checkbox" checked={planned} onChange={e=>setPlanned(e.target.checked)}/> Gasto previsto, aún no realizado</label>
   <button disabled={busy} type="submit">{editing?'Guardar cambios':'Guardar gasto'}</button>{editing&&<button type="button" onClick={()=>{setEditing(null);setAmount('');setDescription('')}}>Cancelar edición</button>}</form>
  <h2>Movimientos</h2><ul>{budget.expenses.map(item=><li key={item.id}>{item.description} · {categories[item.category]} · {item.originalAmount} {item.originalCurrency} → {item.convertedAmount} {budget.currency}{item.planned?' (previsto)':''} · tasa {item.rate}{item.rateDate?` (${item.rateDate})`:''} <button type="button" onClick={()=>{setEditing(item.id);setAmount(item.originalAmount);setOriginal(item.originalCurrency);setDescription(item.description);setCategory(item.category);setPlanned(item.planned)}}>Editar</button> <button disabled={busy} type="button" onClick={()=>{void (async()=>{if(await submit(`/trips/${id}/expenses/${item.id}`,'DELETE')){const data=await request(`/trips/${id}/budget`,{token});setBudget(data.budget)}})()}}>Eliminar</button></li>)}</ul>
 </>}</div></section>;
}
