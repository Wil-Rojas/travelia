import {lazy,Suspense,useEffect,useState} from 'react';
import {Link,NavLink,Route,Routes,useLocation,Navigate,Outlet} from 'react-router-dom';
import {ArrowRight,Menu,X,LogOut,UserRound,Compass,Search,ChevronDown,MapPin} from 'lucide-react';
import {useAuth} from './context/AuthContext';
import {useAdminAuth} from './context/AdminAuthContext';
import Home from './pages/Home';
const Explore=lazy(()=>import('./pages/Explore'));
const Destination=lazy(()=>import('./pages/Destination'));
const Planner=lazy(()=>import('./pages/Planner'));
const SavedTrips=lazy(()=>import('./pages/SavedTrips'));
const Favorites=lazy(()=>import('./pages/Favorites'));
const TripBudget=lazy(()=>import('./pages/TripBudget'));
const AuthPage=lazy(()=>import('./pages/AuthPage'));
const PasswordRecovery=lazy(()=>import('./pages/PasswordRecovery'));
const AdminLogin=lazy(()=>import('./pages/AdminLogin'));
const AdminPanel=lazy(()=>import('./pages/AdminPanel'));
const Recommendations=lazy(()=>import('./pages/Recommendations'));
const Gastronomy=lazy(()=>import('./pages/Gastronomy'));
import SiteNotices from './components/SiteNotices';
import AdminLayout from './components/AdminLayout';
import CurrencyConverter from './components/CurrencyConverter';

function Header(){
 const [open,setOpen]=useState(false);
  const {user,logout}=useAuth();
  const {user:adminUser,logout:logoutAdmin}=useAdminAuth();
  const activeUser=user||adminUser;
  const canOpenPanel=user?.role==='admin'||adminUser?.role==='admin';
  const signOut=()=>{void logoutAdmin();logout();};
 const loc=useLocation();
   const nav=[['/','Inicio'],['/explorar','Destinos'],['/#experiencias','Experiencias'],['/gastronomia','Gastronomía'],['/planificar','Planifica tu viaje'],['/monedas','Monedas']];

 useEffect(()=>{setOpen(false)},[loc.pathname,loc.hash]);
 useEffect(()=>{
  const onKey=event=>{if(event.key==='Escape')setOpen(false)};
  window.addEventListener('keydown',onKey);
  return()=>window.removeEventListener('keydown',onKey);
 },[]);

  return <header className="site-header travelia-header">
   <div className="container travelia-topbar">
    <Link to="/" className="travelia-brand" onClick={()=>setOpen(false)} aria-label="TRAVELIA, inicio"><span className="brand-symbol"><Compass size={22}/></span><span>TRAVELIA<span className="brand-period">.</span></span></Link>
    <span className="topbar-note">El mundo está por descubrir.</span>
     <div className="topbar-actions"><Link to="/explorar" aria-label="Buscar destinos"><Search size={19}/><span>Buscar</span></Link><Link to="/favoritos">Favoritos</Link><Link to="/mis-viajes">Mis viajes</Link><Link className="topbar-plan" to="/planificar">Crear un viaje <ArrowRight size={15}/></Link>{canOpenPanel&&<Link to="/admin">Panel administrativo</Link>}{activeUser?<div className="user-pill"><UserRound size={16}/><span>{activeUser.name.split(' ')[0]}</span><button type="button" onClick={signOut} className="logout-btn" aria-label="Cerrar sesión"><LogOut size={15}/></button></div>:<Link to="/acceso">Ingresar</Link>}</div>
    <button type="button" className="nav-hamburger" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="main-nav" aria-label={open?'Cerrar menú':'Abrir menú'}>{open?<X/>:<Menu/>}</button>
   </div>
   <div className="travelia-navrow"><div className="container travelia-navinner">
    <nav id="main-nav" className={`nav-links ${open?'open':''}`} aria-label="Navegación principal">
      {nav.map(([to,label])=>to==='/explorar'||to==='/#experiencias'?<div className="nav-dropdown" key={to}><NavLink to={to} onClick={()=>setOpen(false)}>{label} <ChevronDown size={14}/></NavLink><div className="nav-dropdown-panel">{(to==='/explorar'?[['/explorar','Todos los destinos'],['/explorar?continente=Am%C3%A9rica%20del%20Sur','América del Sur'],['/explorar?continente=Europa','Europa'],['/explorar?continente=Asia','Asia'],['/explorar?continente=%C3%81frica','África'],['/explorar?continente=Ocean%C3%ADa','Oceanía']]:[['/#experiencias','Ver experiencias'],['/explorar?categoria=Cultura','Cultura e historia'],['/explorar?categoria=Naturaleza','Naturaleza'],['/explorar?categoria=Aventura','Aventura'],['/explorar?categoria=Ciudad','Turismo urbano']]).map(([url,text])=><Link to={url} onClick={()=>setOpen(false)} key={url}>{text}</Link>)}</div></div>:to.includes('#')?<Link key={to} to={to} onClick={()=>setOpen(false)}>{label}</Link>:<NavLink key={to} end={to==='/'} to={to} onClick={()=>setOpen(false)} className={({isActive})=>isActive?'active':''}>{label}</NavLink>)}
     <div className="nav-mobile-actions">
      {canOpenPanel&&<Link className="btn btn-outline" to="/admin" onClick={()=>setOpen(false)}>Panel administrativo</Link>}
      <Link className="btn btn-primary" to="/mis-viajes" onClick={()=>setOpen(false)}>Mis viajes</Link>
      {activeUser?<button type="button" className="btn btn-outline" onClick={()=>{signOut();setOpen(false)}}><LogOut size={16}/> Cerrar sesión</button>:<Link className="btn btn-outline" to="/acceso" onClick={()=>setOpen(false)}>Iniciar sesión</Link>}
    </div>
   </nav>
    <span className="nav-location"><MapPin size={14}/> Explora sin fronteras</span>
   </div></div>
 </header>;
}

function Footer(){
  const {user}=useAuth();
  const {user:adminUser}=useAdminAuth();
  return <footer className="footer">
  <div className="container footer-main">
    <div className="footer-brand-block">
     <Link to="/" className="travelia-brand footer-wordmark"><Compass size={24}/> TRAVELIA<span className="brand-period">.</span></Link>
      <p>El mundo está por descubrir. Explora nuevos destinos, descubre culturas y diseña tu próxima aventura.</p>
   </div>
   <div className="footer-col">
    <h3>Explorar</h3>
    <Link to="/explorar">Destinos</Link>
      <Link to="/#experiencias">Experiencias</Link><Link to="/gastronomia">Gastronomía</Link>
      <Link to="/planificar">Planificador</Link><Link to="/recomendaciones">Sugerencias por intereses</Link><Link to="/monedas">Conversor de monedas</Link>
   </div>
   <div className="footer-col">
    <h3>Tu cuenta</h3>
     <Link to="/mis-viajes">Mis viajes</Link>
      <Link to="/favoritos">Favoritos</Link>
     <Link to="/acceso">Iniciar sesión</Link>
      <Link to={user?.role==='admin'||adminUser?.role==='admin'?'/admin':'/admin/login'}>{user?.role==='admin'||adminUser?.role==='admin'?'Panel administrativo':'Admin'}</Link>
   </div>
  </div>
  <div className="container footer-bottom">
    <span>© {new Date().getFullYear()} TRAVELIA · Proyecto académico, Universidad Andina del Cusco.</span>
     <span>Fotografías: Wikimedia Commons y Unsplash · Mapas: OpenStreetMap · Clima: OpenWeather</span>
  </div>
 </footer>;
}

function PublicLayout(){
 return <>
  <a className="skip-link" href="#main">Saltar al contenido</a>
  <Header/>
   <main id="main">
    <SiteNotices/>
    <Outlet/>
   </main>
   <Footer/>
  </>;
}

function RouteMetadata(){
  const {pathname}=useLocation();
  useEffect(()=>{
    const privatePath=/^\/(?:admin|mis-viajes|favoritos|planificar|acceso|recuperar|restablecer|viajes)(?:\/|$)/.test(pathname)||
      pathname.startsWith('/destinos/preview-');
    let robots=document.querySelector('meta[name="robots"]');
    if(!robots){robots=document.createElement('meta');robots.name='robots';document.head.appendChild(robots)}
    robots.content=privatePath?'noindex,nofollow':'index,follow';
    document.title=pathname==='/'?'TRAVELIA | El mundo está por descubrir':
      `${({'/explorar':'Destinos','/gastronomia':'Gastronomía','/recomendaciones':'Sugerencias por intereses','/monedas':'Monedas','/planificar':'Planifica tu viaje','/favoritos':'Favoritos','/mis-viajes':'Mis viajes','/admin':'Administración'})[pathname]||
        (pathname.startsWith('/destinos/')?'Destino':'TRAVELIA')} | TRAVELIA`;
  },[pathname]);
  return null;
}

export default function App(){
  return <><RouteMetadata/><Suspense fallback={<div className="container page-loading" role="status">Cargando sección…</div>}><Routes>
   <Route path="/admin" element={<AdminLayout/>}>
    <Route path="login" element={<AdminLogin/>}/>
    <Route index element={<AdminPanel/>}/>
    <Route path="*" element={<Navigate to="/admin/login" replace/>}/>
   </Route>
   <Route element={<PublicLayout/>}>
    <Route path="/" element={<Home/>}/>
      <Route path="/explorar" element={<Explore/>}/>
      <Route path="/gastronomia" element={<Gastronomy/>}/>
     <Route path="/recomendaciones" element={<Recommendations/>}/>
    <Route path="/destinos/:id" element={<Destination/>}/>
     <Route path="/planificar" element={<Planner/>}/>
     <Route path="/monedas" element={<section className="container currency-page"><h1>Conversor de monedas</h1><CurrencyConverter/></section>}/>
     <Route path="/mis-viajes" element={<SavedTrips/>}/>
     <Route path="/favoritos" element={<Favorites/>}/>
     <Route path="/mis-viajes/:id/presupuesto" element={<TripBudget/>}/>
     <Route path="/acceso" element={<AuthPage/>}/>
      <Route path="/recuperar-contrasena" element={<PasswordRecovery key="forgot"/>}/>
      <Route path="/restablecer-contrasena" element={<PasswordRecovery key="reset" reset/>}/>
    <Route path="*" element={<section className="container page-message"><span className="kicker">Página no encontrada</span><h1>Esa ruta no existe.</h1><p>Vuelve al inicio o revisa el catálogo de destinos.</p><Link to="/" className="btn btn-primary">Ir al inicio <ArrowRight size={16}/></Link></section>}/>
   </Route>
   </Routes></Suspense></>;
}
