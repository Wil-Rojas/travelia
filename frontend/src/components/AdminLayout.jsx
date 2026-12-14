import {Outlet} from 'react-router-dom';
import {Compass} from 'lucide-react';
import '../pages/admin.css';

export default function AdminLayout(){
  return <div className="admin-shell">
  <a className="skip-link" href="#admin-main">Saltar al contenido administrativo</a>
   <header className="admin-brand"><span className="travelia-brand"><Compass size={24}/> TRAVELIA<span className="brand-period">.</span></span><span>Administración</span></header>
  <main id="admin-main"><Outlet/></main>
  </div>;
}
