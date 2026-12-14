import {useEffect,useRef,useState} from 'react';
import {request} from '../api';

export default function CurrencyConverter(){
  const [currencies,setCurrencies]=useState([]),[base,setBase]=useState('PEN'),[quote,setQuote]=useState('USD');
  const [amount,setAmount]=useState('100'),[date,setDate]=useState(''),[result,setResult]=useState(null);
  const [error,setError]=useState(''),[loading,setLoading]=useState(false);
  const pending=useRef(null);
  useEffect(()=>{let active=true;
    request('/currency/currencies').then(data=>{if(active)setCurrencies(data.currencies)})
      .catch(err=>{if(active)setError(err.message)});
    return()=>{active=false;pending.current?.abort()};
  },[]);
  const change=setter=>event=>{pending.current?.abort();setLoading(false);setter(event.target.value);setResult(null);setError('')};
  async function convert(event){
    event.preventDefault();setResult(null);setError('');setLoading(true);
    const controller=new AbortController();pending.current=controller;
    try{
      const params=new URLSearchParams({base,quote,amount,...(date?{date}:{})});
      const data=await request(`/currency/convert?${params}`,{signal:controller.signal});
      if(pending.current===controller)setResult(data);
    }catch(err){if(err.name!=='AbortError'&&pending.current===controller)setError(err.message)}
    finally{if(pending.current===controller){setLoading(false);pending.current=null}}
  }
  return <section className="planner-card" aria-label="Conversor de monedas">
    <h2>Conversor de monedas</h2>
    <p>Compara importes para orientar tu presupuesto. Tasas de referencia de <a href="https://frankfurter.dev/" target="_blank" rel="noreferrer">Frankfurter</a>, no cotizaciones bancarias instantáneas; no incluyen comisiones.</p>
    <form onSubmit={convert} className="currency-form">
      <label>Cantidad <input className="field-input" type="number" min="0.01" max="1000000000" step="any" required value={amount} onChange={change(setAmount)}/></label>
      <label>Desde <select className="field-input" value={base} onChange={change(setBase)} disabled={!currencies.length}>
        {currencies.length?currencies.map(item=><option key={item.code} value={item.code}>{item.code} — {item.name}</option>):<option>Cargando monedas…</option>}
      </select></label>
      <label>Hacia <select className="field-input" value={quote} onChange={change(setQuote)} disabled={!currencies.length}>
        {currencies.length?currencies.map(item=><option key={item.code} value={item.code}>{item.code} — {item.name}</option>):<option>Cargando monedas…</option>}
      </select></label>
      <label>Fecha histórica (opcional) <input className="field-input" type="date" max={new Date().toISOString().slice(0,10)} value={date} onChange={change(setDate)}/></label>
      <button className="btn btn-primary" type="submit" disabled={loading||!currencies.length}>{loading?'Consultando…':'Convertir'}</button>
    </form>
    {error&&<p role="alert" className="form-error">{error}</p>}
    {result&&<p role="status" className="api-notice">{result.amount.toLocaleString('es-PE')} {result.base} ≈ {result.converted.toLocaleString('es-PE',{maximumFractionDigits:2})} {result.quote}. {result.date?`Tipo de referencia: 1 ${result.base} = ${result.rate} ${result.quote}, fecha efectiva ${result.date}.`:'Misma moneda; no se consultó un tipo de cambio.'} No es una cotización bancaria.</p>}
  </section>;
}
