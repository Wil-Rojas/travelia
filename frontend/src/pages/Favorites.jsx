import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Heart} from 'lucide-react';
import {request} from '../api';
import {useAuth} from '../context/AuthContext';

export function FavoriteButton({destination}){
 const {user,token}=useAuth(),[favorite,setFavorite]=useState(null),[error,setError]=useState('');
 const key=destination?.id;
 useEffect(()=>{let active=true;setFavorite(null);if(token&&/^(?:[ca]-[1-9]\d*|(?:ow|geo)-[a-z0-9-]{1,76})$/.test(key||''))
   request(`/favorites/status?key=${encodeURIComponent(key)}`,{token}).then(result=>{if(active)setFavorite(result.favorite)}).catch(()=>{});
   return()=>{active=false};},[token,key]);
 if(!/^(?:[ca]-[1-9]\d*|(?:ow|geo)-[a-z0-9-]{1,76})$/.test(key||''))return null;
 async function toggle(){try{setError('');if(favorite){await request(`/favorites/${favorite.id}`,{method:'DELETE',token});setFavorite(null)}
   else {const row=await request('/favorites',{method:'POST',token,body:{key}});setFavorite(row)}}catch(e){setError(e.message)}}
 return <div><button type="button" className="btn btn-outline full" onClick={toggle} disabled={!user} aria-pressed={Boolean(favorite)}><Heart size={17}/>{favorite?'Quitar de favoritos':'Guardar en favoritos'}</button>
   {!user&&<Link to="/acceso">Inicia sesión para guardar</Link>}{error&&<p role="alert">{error}</p>}</div>;
}
export function CountryFavoriteButton({code}){
 const {user,token}=useAuth(),[saved,setSaved]=useState(null),[error,setError]=useState('');
 useEffect(()=>{if(!token||!code)return;let active=true;request(`/favorites/status?key=p-${encodeURIComponent(code)}`,{token})
  .then(data=>{if(active)setSaved(data.favorite)}).catch(()=>{});
  return()=>{active=false}},[token,code]);
 async function toggle(){try{setError('');if(saved){await request(`/favorites/${saved.id}`,{token,method:'DELETE'});setSaved(null)}
   else setSaved(await request('/favorites',{token,method:'POST',body:{key:`p-${code}`}}));}
   catch(e){setError(e.message)}}
  return <div className="country-favorite-action">{user?<button className="btn btn-outline" type="button" onClick={toggle} aria-pressed={Boolean(saved)}><Heart size={17}/>{saved?'Quitar país de favoritos':'Guardar país en favoritos'}</button>:<Link className="btn btn-outline" to="/acceso"><Heart size={17}/> Inicia sesión para guardar este país</Link>}{error&&<p role="alert">{error}</p>}</div>;
}
export default function Favorites(){
 const {user,token}=useAuth(),[result,setResult]=useState({favorites:[],total:0}),[query,setQuery]=useState(''),
  [category,setCategory]=useState(''),[page,setPage]=useState(1),[error,setError]=useState('');
 useEffect(()=>{if(!token)return;let active=true;
  request(`/favorites?${new URLSearchParams({q:query,category,page})}`,{token}).then(data=>{if(active){setResult(data);setError('')}})
   .catch(e=>{if(active)setError(e.message)});return()=>{active=false};},[token,query,category,page]);
 async function remove(row){try{await request(`/favorites/${row.id}`,{method:'DELETE',token});setResult(current=>({...current,total:current.total-1,favorites:current.favorites.filter(item=>item.id!==row.id)}))}catch(e){setError(e.message)}}
 return <section className="container destination-content"><div className="destination-main"><span className="kicker">Tu cuenta</span><h1>Mis favoritos</h1>
  {!user?<p>Inicia sesión para consultar tus destinos. <Link to="/acceso?next=%2Ffavoritos">Acceder</Link></p>:<>
  <label>Buscar favoritos <input value={query} maxLength={80} onChange={e=>{setQuery(e.target.value);setPage(1)}}/></label>
  <label>Tipo <select value={category} onChange={e=>{setCategory(e.target.value);setPage(1)}}><option value="">Todos</option><option value="pais">Países</option><option value="ciudad">Ciudades</option><option value="atractivo">Atractivos</option></select></label>
   {error&&<p role="alert">{error}</p>}<p>{result.total} favoritos</p><ul>{result.favorites.map(row=><li key={row.id}><Link to={row.type==='pais'?'/explorar':`/destinos/${row.lookupKey}`}>{row.name} · {row.country}</Link>{row.type!=='pais'&&<Link to={`/planificar?add=${encodeURIComponent(row.lookupKey)}`}> Agregar a un viaje</Link>} <button type="button" onClick={()=>remove(row)}>Quitar</button></li>)}</ul>
  <button disabled={page===1} onClick={()=>setPage(page-1)}>Anterior</button> {page} <button disabled={page*20>=result.total} onClick={()=>setPage(page+1)}>Siguiente</button></>}
 </div></section>;
}
