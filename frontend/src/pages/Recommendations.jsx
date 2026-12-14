import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {request} from '../api';

export default function Recommendations(){
 const [interest,setInterest]=useState('cultura'),[days,setDays]=useState(3),[countryCode,setCountryCode]=useState('');
 const [result,setResult]=useState(null),[error,setError]=useState('');
 useEffect(()=>{const controller=new AbortController();setResult(null);setError('');
   request(`/recommendations?${new URLSearchParams({interest,days:String(days),countryCode})}`,{signal:controller.signal})
     .then(setResult).catch(problem=>{if(!controller.signal.aborted)setError(problem.message)});
   return()=>controller.abort();},[interest,days,countryCode]);
 return <section className="container destination-content" aria-labelledby="recommendation-title">
   <div className="destination-main"><span className="kicker">Descubre con criterio</span>
    <h1 id="recommendation-title">Sugerencias según tus intereses</h1>
    <p>Ordenamos atractivos visibles del catálogo por su categoría. No usamos un modelo generativo ni enviamos datos personales a terceros.</p>
    <div className="recommendation-controls">
      <label>Interés <select value={interest} onChange={event=>setInterest(event.target.value)}>
        <option value="cultura">Cultura e historia</option><option value="naturaleza">Naturaleza</option><option value="aventura">Aventura</option>
      </select></label>
      <label>Días disponibles <input type="number" min="1" max="14" value={days} onChange={event=>{const count=Number(event.target.value);if(Number.isInteger(count)&&count>=1&&count<=14)setDays(count)}}/></label>
      <label>País ISO (opcional) <input maxLength="2" pattern="[A-Za-z]{2}" placeholder="PE" value={countryCode}
        onChange={event=>setCountryCode(event.target.value.replace(/[^a-z]/gi,'').toUpperCase())}/></label>
    </div>
    <p>Un día limita a una sugerencia; no equivale a un tiempo de visita ni demuestra que todas las paradas sean compatibles.</p>
    {error&&<p role="alert">{error}</p>}
    {!result&&!error&&<p role="status">Consultando el catálogo local…</p>}
    {result&&<><p role="status">{result.items.length} sugerencias disponibles. {result.notice}</p>
      {result.items.length?<ol>{result.items.map(item=><li key={item.id}><strong><Link to={item.route}>{item.name}</Link></strong> · {item.city}, {item.country} · {item.reason}. <Link to={`/planificar?add=${encodeURIComponent(item.id)}`}>Revisar en planificador</Link></li>)}</ol>:
       <p>No hay atractivos visibles de esta categoría para el país solicitado. Prueba otro interés o explora el catálogo.</p>}
      <p className="page-note">Método: {result.methodology} <Link to="/explorar">Explorar todas las fichas</Link>.</p></>}
   </div>
  </section>;
}
