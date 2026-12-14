import {useEffect,useState} from 'react';
import {Link,Navigate} from 'react-router-dom';
import {useAdminAuth} from '../context/AdminAuthContext';
import './admin.css';

const EMPTY_NOTICE={title:'',content:'',is_active:false};
export default function AdminPanel(){
 const auth=useAdminAuth();
 if(!auth.user||auth.user.role!=='admin')return <Navigate to="/admin/login" replace/>;
 return <Panel key={auth.token} {...auth}/>;
}

function Panel({token,user,logout,request}){
 const [tab,setTab]=useState('dashboard'),[stats,setStats]=useState(null);
 const [catalogType,setCatalogType]=useState('countries'),[catalogData,setCatalogData]=useState({items:[],total:0});
 const [catalogStatus,setCatalogStatus]=useState(null),[cityQuery,setCityQuery]=useState(''),[cityCountry,setCityCountry]=useState('PE');
 const [catalogSearch,setCatalogSearch]=useState(''),[catalogVisibility,setCatalogVisibility]=useState('all');
 const [catalogCountry,setCatalogCountry]=useState(''),[catalogRegion,setCatalogRegion]=useState('');
 const [search,setSearch]=useState(''),[page,setPage]=useState(1),[data,setData]=useState({users:[],notices:[],total:0});
 const [form,setForm]=useState({...EMPTY_NOTICE}),[editId,setEditId]=useState('');
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [error,setError]=useState(''),[message,setMessage]=useState(''),[reload,setReload]=useState(0),[denied,setDenied]=useState(false);
 function handleError(err){setError(err.message);if(err.status===401||err.status===403)setDenied(true);}
 useEffect(()=>{
  let active=true;setLoading(true);setError('');
  const timer=setTimeout(async()=>{
   try{
    const counts=await request('/admin/stats',{token});
    const [result,status]=tab==='catalog'?await Promise.all([
       request(`/admin/catalog/${catalogType}?${new URLSearchParams({page:String(page),search:catalogSearch.trim(),visibility:catalogType==='weather'?'all':catalogVisibility,
        ...(catalogType==='countries'&&catalogRegion?{region:catalogRegion}:{}),
        ...(['cities','attractions','experiences','dishes','weather'].includes(catalogType)&&catalogCountry?{country:catalogCountry.trim().toUpperCase()}:{})})}`,{token}),request('/admin/catalog/status',{token})
    ]):[tab==='dashboard'?null:await request(`/admin/${tab}?page=${page}${tab==='users'?`&search=${encodeURIComponent(search)}`:''}`,{token}),null];
    if(active){setStats(counts);if(result){if(tab==='catalog')setCatalogData(result);else setData(result);}if(status)setCatalogStatus(status);}
   }catch(err){if(active)handleError(err);}
   finally{if(active)setLoading(false);}
   },tab==='users'||tab==='catalog'?300:0);
  return()=>{active=false;clearTimeout(timer);};
   },[tab,page,search,catalogType,catalogSearch,catalogVisibility,catalogCountry,catalogRegion,reload,token,request]);
 function changeTab(value){setTab(value);setPage(1);setMessage('');setError('');setForm({...EMPTY_NOTICE});setEditId('');}
 async function changeActive(account){
  if(!window.confirm(`¿${account.is_active?'Desactivar':'Activar'} la cuenta de ${account.name}?`))return;
  setBusy(true);setError('');setMessage('');
  try{
   await request(`/admin/users/${encodeURIComponent(account.id)}/active`,{method:'PATCH',token,body:{is_active:!Number(account.is_active)}});
   setMessage(account.is_active?'Cuenta desactivada. Sus sesiones y enlaces de recuperación fueron invalidados.':'Cuenta activada. Puede volver a iniciar sesión.');setReload(v=>v+1);
  }catch(err){handleError(err);}finally{setBusy(false);}
 }
 async function saveNotice(event){
  event.preventDefault();setBusy(true);setError('');setMessage('');
  try{
   await request(`/admin/notices${editId?`/${editId}`:''}`,{method:editId?'PUT':'POST',token,body:form});
   setMessage(form.is_active?'Aviso guardado y publicado.':'Aviso guardado sin publicar.');setForm({...EMPTY_NOTICE});setEditId('');setPage(1);setReload(v=>v+1);
  }catch(err){handleError(err);}finally{setBusy(false);}
 }
 async function publish(notice){
  setBusy(true);setError('');setMessage('');
  try{
   await request(`/admin/notices/${notice.id}`,{method:'PUT',token,body:{title:notice.title,content:notice.content,is_active:!Number(notice.is_active)}});
   setMessage(notice.is_active?'Aviso retirado del sitio público.':'Aviso publicado.');setReload(v=>v+1);
  }catch(err){handleError(err);}finally{setBusy(false);}
 }
 async function syncCatalog(kind){
  setBusy(true);setError('');setMessage('');
  try{
   const result=await request(`/admin/catalog/sync/${kind}`,{method:'POST',token,
    ...(kind==='cities'?{body:{search:cityQuery.trim(),countryCode:cityCountry.trim().toUpperCase()}}:{})});
    setMessage(`${result.source}: ${result.received} registros recibidos, ${result.created} nuevos.${result.skippedHidden?` ${result.skippedHidden} ocultos omitidos.`:''} Los cambios existentes se conservaron.`);
   setReload(value=>value+1);
  }catch(err){handleError(err);}finally{setBusy(false)}
 }
 async function toggleCatalog(item){
  setBusy(true);setError('');setMessage('');
  try{await request(`/admin/catalog/${catalogType}/${item.id}/active`,{method:'PATCH',token,body:{active:!item.active}});
   setMessage('Visibilidad actualizada.');setReload(value=>value+1);
  }catch(err){handleError(err);}finally{setBusy(false)}
 }
  return <section className="container admin-panel">
   <header className="admin-heading"><div><span className="kicker">Administración</span><h1>Panel de control</h1><p>Hola, {user.name}. Catálogo internacional, usuarios, viajes y avisos con datos de MariaDB.</p></div><div className="admin-actions"><Link to="/" className="btn btn-outline">Visitar página pública</Link><button type="button" className="btn btn-outline" onClick={logout}>Cerrar sesión del panel</button></div></header>
  <nav className="admin-tabs" aria-label="Secciones de administración">
    {[['dashboard','Dashboard'],['users','Usuarios'],['catalog','Catálogo e integraciones'],['notices','Avisos']].map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} disabled={busy||denied} onClick={()=>changeTab(id)}>{label}</button>)}
  </nav>
  {error&&<div role="alert" className="form-error">{error}</div>}
  {message&&<div role="status" className="form-success">{message}</div>}
  {denied?<p>Tu acceso ya no es válido. <Link to="/admin/login" onClick={logout}>Volver a iniciar sesión</Link></p>:<>
   {loading&&<p role="status">Cargando datos…</p>}
   {!loading&&error&&<button type="button" className="btn btn-outline" onClick={()=>setReload(v=>v+1)}>Reintentar</button>}
   {tab==='dashboard'&&stats&&<div className="admin-stats">{[['users','Usuarios'],['trips','Viajes'],['notices','Avisos']].map(([id,label])=><article key={id}><h2>{label}</h2><strong>{stats[id]}</strong></article>)}</div>}
   {tab==='catalog'&&catalogStatus&&<section aria-label="Catálogo e integraciones">
      <div className="admin-stats">{Object.entries(catalogStatus.counts).map(([key,count])=><article key={key}><h2>{({countries:'Países',cities:'Ciudades',attractions:'Atractivos',categories:'Categorías',experiences:'Experiencias',dishes:'Gastronomía',weather:'Climas',trips:'Viajes privados',itineraries:'Paradas privadas',favorites:'Favoritos (total agregado)',verifiedCityIdentities:'Identidades GeoNames verificadas',recordsWithImageUrl:'Registros con URL de foto (sin verificar)'})[key]}</h2><strong>{count}</strong></article>)}</div>
       <h2>Integraciones</h2><div className="admin-integrations">{Object.entries(catalogStatus.integrations).map(([key,provider])=><article key={key}><h3>{provider.provider}</h3><p>{provider.readOnly?`${provider.configured===false?(key==='geonames'?'Usuario GeoNames requerido. ':'Contacto verificable requerido; servicio inactivo. '):''}Consulta bajo demanda; sin sincronización ni escritura automática`:provider.configured===undefined?'Servicio público o sin clave propia':provider.configured?'Clave configurada; respuesta no garantizada':'Sin clave configurada'}</p><p>{provider.readOnly?'Última consulta correcta en este proceso':'Último dato guardado'}: {provider.lastSync?new Date(provider.lastSync).toLocaleString('es-PE'):'No registrado'}</p>{provider.readOnly&&<p>Consultas iniciadas en este proceso: {provider.requests}; fallos: {provider.errors}. {provider.lastErrorAt?`Último fallo: ${new Date(provider.lastErrorAt).toLocaleString('es-PE')}.`:''} Caché no contabilizada como consulta. {provider.scope||''}</p>}{provider.lastProvider&&<p>Instancia de la última respuesta: {provider.lastProvider}. {provider.alternatives||''}</p>}{provider.instances&&Object.entries(provider.instances).map(([name,instance])=><p key={name}>{name}: {instance.requests} intentos HTTP, {instance.errors} fallos; {instance.circuitOpenUntil&&new Date(instance.circuitOpenUntil)>new Date()?`pausa hasta ${new Date(instance.circuitOpenUntil).toLocaleTimeString('es-PE')}`:'sin pausa activa'}.</p>)}<p>{provider.lastError?`Último error: ${provider.lastError}`:'Sin error registrado en este proceso; no equivale a disponibilidad en vivo.'}</p></article>)}</div>
    <div className="admin-actions"><button type="button" className="btn btn-outline" disabled={busy} onClick={()=>syncCatalog('countries')}>Sincronizar países (FIRST.org)</button>
     <label>Ciudad <input className="field-input" value={cityQuery} maxLength={80} onChange={event=>setCityQuery(event.target.value)} placeholder="Ej.: Cusco"/></label>
     <label>País ISO <input className="field-input" value={cityCountry} maxLength={2} onChange={event=>setCityCountry(event.target.value)} aria-label="Código ISO del país"/></label>
     <button type="button" className="btn btn-outline" disabled={busy||cityQuery.trim().length<2} onClick={()=>syncCatalog('cities')}>Sincronizar ciudades (geocodificación)</button></div>
    <p>La sincronización no reactiva registros ni sustituye ediciones existentes. Los viajes se cuentan sin mostrar itinerarios ajenos.</p>
    <div className="admin-catalog-filters">
     <label>Registros del catálogo<select className="field-input" id="catalog-type" value={catalogType} onChange={event=>{setCatalogType(event.target.value);setCatalogSearch('');setCatalogVisibility('all');setCatalogCountry('');setCatalogRegion('');setPage(1)}}>{[['countries','Países'],['cities','Ciudades'],['categories','Categorías'],['attractions','Atractivos'],['experiences','Experiencias'],['dishes','Gastronomía'],['weather','Clima']].map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
     <label>Buscar registros<input className="field-input" type="search" value={catalogSearch} maxLength={120} placeholder={catalogType==='countries'?'Nombre o código ISO':'Nombre del registro'} onChange={event=>{setCatalogSearch(event.target.value);setPage(1)}}/></label>
     {catalogType!=='weather'&&<label>Visibilidad<select className="field-input" value={catalogVisibility} onChange={event=>{setCatalogVisibility(event.target.value);setPage(1)}}><option value="all">Todos</option><option value="visible">Visibles</option><option value="hidden">Ocultos</option></select></label>}
     {catalogType==='countries'&&<label>Región<select className="field-input" value={catalogRegion} onChange={event=>{setCatalogRegion(event.target.value);setPage(1)}}><option value="">Todas las regiones</option>{['África','América del Norte','América Central y el Caribe','América del Sur','Asia','Europa','Oceanía','No especificado'].map(region=><option key={region}>{region}</option>)}</select></label>}
     {['cities','attractions','experiences','dishes','weather'].includes(catalogType)&&<label>País (ISO)<input className="field-input" value={catalogCountry} maxLength={2} placeholder="PE" onChange={event=>{setCatalogCountry(event.target.value.replace(/[^a-zA-Z]/g,'').toUpperCase());setPage(1)}}/></label>}
    </div>
    {!loading&&<><p role="status">{catalogData.total} registros encontrados</p><div className="admin-table-wrap"><table><caption className="sr-only">Registros del catálogo turístico</caption><thead><tr><th scope="col">Registro</th><th scope="col">País / región</th><th scope="col">Origen</th><th scope="col">Actualizado</th><th scope="col">Estado</th><th scope="col">Acción</th></tr></thead><tbody>{catalogData.items.map(item=><tr key={item.id}><td>{item.isoCode&&/^[A-Z]{2}$/.test(item.isoCode)&&<img src={`https://flagcdn.com/w40/${item.isoCode.toLowerCase()}.png`} alt="" width="25" loading="lazy"/>} {item.name||item.title||item.condition}{item.isoCode?` (${item.isoCode})`:''}{item.city?.name?` · ${item.city.name}`:''}</td><td>{item.country?.name||item.city?.country?.name||item.continent||'—'}</td><td>{item.provider||'Catálogo local'}</td><td>{item.lastSyncedAt||item.updatedAt?new Date(item.lastSyncedAt||item.updatedAt).toLocaleString('es-PE'):'Sin registro'}</td><td>{item.active===undefined?'Lectura guardada':item.active?'Visible':'Oculto'}</td><td>{item.active===undefined?'Solo lectura':<button className="btn btn-outline" type="button" disabled={busy} onClick={()=>toggleCatalog(item)}>{item.active?'Ocultar':'Mostrar'}</button>}</td></tr>)}</tbody></table></div>{!catalogData.items.length&&<p className="admin-empty">No hay registros para estos filtros. Los proveedores no entregan automáticamente experiencias ni gastronomía verificadas.</p>}<p>Banderas: <a href="https://flagpedia.net" target="_blank" rel="noreferrer">Flagpedia / FlagCDN</a> (consulta las licencias de cada imagen).</p></>}
   </section>}
   {tab==='users'&&<section aria-label="Gestión de usuarios">
    <label className="field-label" htmlFor="admin-search">Buscar usuarios por nombre o correo</label><input className="field-input" id="admin-search" type="search" maxLength={120} value={search} disabled={busy} onChange={e=>{setSearch(e.target.value);setPage(1)}}/>
    {!loading&&<><p>{data.total} cuentas encontradas</p><div className="admin-table-wrap"><table><caption className="sr-only">Usuarios registrados</caption><thead><tr><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Rol</th><th scope="col">Estado</th><th scope="col">Acción</th></tr></thead><tbody>{(data.users||[]).map(account=><tr key={account.id}><td>{account.name}</td><td>{account.email}</td><td>{account.role==='admin'?'Administrador':'Usuario'}</td><td>{Number(account.is_active)===1?'Activa':'Inactiva'}</td><td><button type="button" className="btn btn-outline" disabled={busy||account.id===user.id} onClick={()=>changeActive(account)} aria-label={account.id===user.id?'Tu cuenta':`${account.is_active?'Desactivar':'Activar'} cuenta de ${account.name}`}>{account.id===user.id?'Tu cuenta':account.is_active?'Desactivar':'Activar'}</button></td></tr>)}</tbody></table></div>{!data.users?.length&&<p>No encontramos usuarios con esa búsqueda.</p>}</>}
   </section>}
   {tab==='notices'&&<section aria-label="Gestión de avisos">
    <h2>{editId?'Editar aviso':'Nuevo aviso'}</h2>
    <form className="auth-form admin-notice-form" onSubmit={saveNotice}>
     <fieldset disabled={busy}>
      <div className="auth-field"><label htmlFor="notice-title">Título del aviso</label><input id="notice-title" required minLength={3} maxLength={160} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></div>
      <div className="auth-field"><label htmlFor="notice-content">Contenido del aviso</label><textarea className="field-input" id="notice-content" required minLength={3} maxLength={5000} rows={4} value={form.content} onChange={e=>setForm({...form,content:e.target.value})}/></div>
      <label className="admin-checkbox"><input type="checkbox" checked={form.is_active} onChange={e=>setForm({...form,is_active:e.target.checked})}/> Publicar en el sitio</label>
      <div className="admin-actions"><button className="btn btn-primary" type="submit">{busy?'Guardando…':editId?'Guardar cambios':'Crear aviso'}</button>{editId&&<button className="btn btn-outline" type="button" onClick={()=>{setEditId('');setForm({...EMPTY_NOTICE})}}>Cancelar edición</button>}</div>
     </fieldset>
    </form>
    {!loading&&<><h2>Avisos guardados ({data.total})</h2><div className="admin-notices">{(data.notices||[]).map(notice=><article key={notice.id}><h3>{notice.title}</h3><p className="admin-notice-content">{notice.content}</p><p>{Number(notice.is_active)===1?'Publicado':'Sin publicar'}</p><div className="admin-actions"><button className="btn btn-outline" type="button" disabled={busy} onClick={()=>{setEditId(notice.id);setForm({title:notice.title,content:notice.content,is_active:Number(notice.is_active)===1});document.getElementById('notice-title')?.focus()}}>Editar aviso</button><button className="btn btn-outline" type="button" disabled={busy} onClick={()=>publish(notice)}>{notice.is_active?'Retirar aviso':'Publicar aviso'}</button></div></article>)}</div>{!data.notices?.length&&<p>Todavía no hay avisos guardados.</p>}</>}
   </section>}
   {tab!=='dashboard'&&!loading&&<nav className="admin-pagination" aria-label="Paginación"><button type="button" className="btn btn-outline" disabled={busy||page===1} onClick={()=>setPage(p=>p-1)}>Anterior</button><span>Página {page} de {Math.max(1,Math.ceil((tab==='catalog'?catalogData:data).total/20))}</span><button type="button" className="btn btn-outline" disabled={busy||page*20>=(tab==='catalog'?catalogData:data).total} onClick={()=>setPage(p=>p+1)}>Siguiente</button></nav>}
  </>}
 </section>;
}
