import {useEffect,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {ArrowRight,ArrowLeft,Search,MapPin,Compass,Mountain,Landmark,Footprints,Utensils,Building2,Globe2,Pause,Play} from 'lucide-react';
import {request} from '../api';
import {DestinationCard,EmptyState} from '../components/Common';
import PlaceAutocomplete from '../components/PlaceAutocomplete';
import {destinationMedia,siteMedia} from '../data/media';
import {worldMedia} from '../data/media';
import {continentNames,continentFor} from '../data/continents';

const slides=[
  {image:worldMedia.paris,eyebrow:'Francia · París',title:'El mundo está por descubrir.',description:'Explora nuevos destinos, descubre culturas y diseña tu próxima aventura.'},
  {image:worldMedia.tokyo,eyebrow:'Japón · Tokio',title:'Cada ciudad tiene una historia.',description:'Busca lugares reales de todo el mundo con nuestros servicios de exploración geográfica.'},
  {image:worldMedia.rio,eyebrow:'Brasil · Río de Janeiro',title:'Viaja más allá de lo conocido.',description:'Descubre destinos y organiza un recorrido a tu ritmo.'}
];
const experiences=[
 {label:'Cultura',category:'Cultura',icon:Landmark,image:destinationMedia.cusco.hero,copy:'Ciudades y sitios que conservan historias para seguir explorando.'},
 {label:'Historia',category:'Cultura',icon:Compass,image:destinationMedia['machu-picchu'].hero,copy:'Una mirada al pasado a través de los destinos del catálogo.'},
 {label:'Naturaleza',category:'Naturaleza',icon:Mountain,image:destinationMedia['valle-sagrado'].hero,copy:'Paisajes abiertos para recorrer con tiempo y curiosidad.'},
 {label:'Aventura',category:'Aventura',icon:Footprints,image:destinationMedia.huaraz.hero,copy:'Montañas y rutas para quienes disfrutan moverse.'},
 {label:'Gastronomía',category:'Ciudad',icon:Utensils,image:siteMedia.ceviche,copy:'La cocina local es una forma de acercarse a cada destino.'},
 {label:'Arquitectura',category:'Cultura',icon:Building2,image:destinationMedia.arequipa.hero,copy:'Espacios construidos que cuentan otras formas de vivir.'},
 {label:'Turismo urbano',category:'Ciudad',icon:Globe2,image:destinationMedia.lima.hero,copy:'Barrios, plazas y nuevas perspectivas de la ciudad.'}
];
const worldCities=[
 {name:'París',country:'Francia',image:worldMedia.paris},
 {name:'Tokio',country:'Japón',query:'Tokyo',image:worldMedia.tokyo},
 {name:'Roma',country:'Italia',query:'Rome',image:worldMedia.rome},
 {name:'Río de Janeiro',country:'Brasil',image:worldMedia.rio}
];

export default function Home(){
 const navigate=useNavigate(),location=useLocation();
 const [slide,setSlide]=useState(0),[paused,setPaused]=useState(false);
 const [selected,setSelected]=useState(0),[query,setQuery]=useState('');
 const [destinations,setDestinations]=useState([]),[countries,setCountries]=useState([]),[error,setError]=useState('');
 useEffect(()=>{let active=true;Promise.all([request('/destinations'),request('/countries')]).then(([catalog,countryList])=>{if(active){setDestinations(catalog.destinations||[]);setCountries(countryList.countries||[]);}}).catch(err=>{if(active)setError(err.message)});return()=>{active=false};},[]);
 useEffect(()=>{if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'smooth'});},[location.hash]);
 useEffect(()=>{if(paused||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;const timer=setInterval(()=>setSlide(current=>(current+1)%slides.length),6500);return()=>clearInterval(timer);},[paused]);
 const change=delta=>{setSlide(current=>(current+delta+slides.length)%slides.length);setPaused(true)};
 const featured=destinations.filter(item=>item.featured).slice(0,4);
 const experience=experiences[selected];
 const search=event=>{event.preventDefault();navigate(`/explorar${query.trim()?`?buscar=${encodeURIComponent(query.trim())}`:''}`)};
 return <>
  <section className="travelia-hero" aria-label="Descubre TRAVELIA">
   {slides.map((item,index)=><div key={item.title} className={`travelia-slide ${index===slide?'active':''}`} aria-hidden={index!==slide}><img src={item.image.src} alt={index===slide?item.image.alt:''} fetchPriority={index===0?'high':'auto'} loading={index===0?'eager':'lazy'}/></div>)}
   <div className="travelia-hero-shade"/>
   <div className="container travelia-hero-copy" key={slide}><span className="travelia-eyebrow">{slides[slide].eyebrow}</span><h1>{slides[slide].title}</h1><p>{slides[slide].description}</p><div className="hero-buttons"><Link to="/explorar" className="btn btn-primary">Explorar destinos <ArrowRight size={18}/></Link><Link to="/planificar" className="btn btn-light">Planificar mi viaje</Link></div></div>
     <div className="container hero-bottom"><div className="hero-controls"><button type="button" aria-label="Imagen anterior" onClick={()=>change(-1)}><ArrowLeft size={19}/></button>{slides.map((item,index)=><button type="button" key={item.title} className={`hero-dot ${slide===index?'active':''}`} aria-label={`Mostrar imagen ${index+1}`} aria-current={slide===index?'true':undefined} onClick={()=>{setSlide(index);setPaused(true)}}/>)}<button type="button" aria-label="Imagen siguiente" onClick={()=>change(1)}><ArrowRight size={19}/></button><button type="button" aria-label={paused?'Reanudar carrusel':'Pausar carrusel'} onClick={()=>setPaused(!paused)}>{paused?<Play size={17}/>:<Pause size={17}/>}</button></div><a className="hero-caption" href={slides[slide].image.photoUrl} target="_blank" rel="noreferrer">Foto: {slides[slide].image.author} · {slides[slide].image.license} / Wikimedia Commons</a></div>
  </section>

  <section className="container travelia-search-panel" aria-label="Buscar destinos"><div><span className="kicker">El viaje empieza aquí</span><h2>¿Qué lugar te gustaría conocer?</h2></div><form onSubmit={search} className="home-search-form"><label htmlFor="home-search">Busca un país, una ciudad o un lugar</label><div className="home-search-row"><Search size={20}/><input id="home-search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Por ejemplo: Cusco, Perú o Madrid"/><button type="submit" className="btn btn-primary">Buscar <ArrowRight size={17}/></button></div></form><div className="home-autocomplete"><span>O elige una sugerencia real:</span><PlaceAutocomplete inputId="home-place" onSelect={place=>{if(place)navigate(`/explorar?buscar=${encodeURIComponent(place.name)}`)}}/></div></section>

   <section className="travelia-section container" id="paises"><div className="travelia-section-head"><div><span className="kicker">Continente → país → ciudad</span><h2>Un mundo de lugares por explorar.</h2><p>Selecciona una región y busca ciudades o atractivos según los datos disponibles. La lista de países no implica que cada uno tenga una ficha turística.</p></div><Link to="/explorar" className="text-arrow">Ver todos los destinos <ArrowRight size={17}/></Link></div><div className="country-grid"><Link to="/explorar?pais=Francia" className="country-feature"><img src={worldMedia.paris.src} alt={worldMedia.paris.alt} loading="lazy"/><span>París, Francia <small>Buscar lugares disponibles</small></span><ArrowRight size={24}/><span className="country-image-credit">Foto: {worldMedia.paris.author} · {worldMedia.paris.license}</span></Link><div className="country-directory"><span className="kicker">Elige tu región</span><h3>De un continente a una ciudad.</h3><p>Las búsquedas conectan con el catálogo y los proveedores geográficos del proyecto.</p><div className="country-links">{continentNames.map(name=><Link to={`/explorar?continente=${encodeURIComponent(name)}`} key={name}><MapPin size={15}/>{name}<ArrowRight size={15}/></Link>)}</div><p className="country-availability">Países reconocidos: {countries.filter(country=>country.continent||continentFor(country.code)).length}. Consulta la disponibilidad real al explorar.</p><Link className="text-arrow" to="/explorar">Explorar países y ciudades <ArrowRight size={17}/></Link></div></div></section>

    <section className="travelia-section container world-cities" aria-label="Buscar ciudades del mundo"><div className="travelia-section-head"><div><span className="kicker">Fotografía con lugar identificado</span><h2>Cuatro ciudades. Infinitas posibilidades.</h2><p>Fotografías de lugares reales; cada enlace inicia una búsqueda, no promete una ficha turística completa.</p></div></div><div className="world-city-grid">{worldCities.map(({name,country,query=name,image})=><article className="world-city" key={name}><Link to={`/explorar?buscar=${encodeURIComponent(query)}&pais=${encodeURIComponent(country)}`}><img src={image.src} alt={image.alt} loading="lazy"/><span className="world-city-caption"><small>{country}</small><strong>{name}</strong><span>Buscar lugares disponibles <ArrowRight size={15}/></span></span></Link><span className="world-city-credit"><a href={image.photoUrl} target="_blank" rel="noreferrer">{image.author} / Wikimedia Commons</a> · <a href={image.licenseUrl} target="_blank" rel="noreferrer">{image.license}</a></span></article>)}</div></section>

  <section className="travelia-experiences" id="experiencias"><div className="container"><div className="travelia-section-head"><div><span className="kicker">Viaja por lo que te mueve</span><h2>Cada destino guarda una experiencia por descubrir.</h2></div></div><div className="experience-tabs" role="group" aria-label="Tipos de experiencias">{experiences.map(({label,icon:Icon},index)=><button key={label} type="button" className={selected===index?'active':''} aria-pressed={selected===index} onClick={()=>setSelected(index)}><Icon size={22}/>{label}</button>)}</div><div className="experience-featured" key={experience.label}><div className="experience-featured-image"><img src={experience.image.src} alt={experience.image.alt} loading="lazy"/></div><div className="experience-featured-copy"><span className="kicker">{experience.label}</span><h3>Viaja a través de {experience.label.toLowerCase()}.</h3><p>{experience.copy}</p><p className="experience-hint">Explora destinos del catálogo relacionados con esta temática. Las experiencias aún no tienen fichas independientes.</p><Link to={`/explorar?categoria=${encodeURIComponent(experience.category)}`} className="btn btn-primary">Ver destinos relacionados <ArrowRight size={17}/></Link></div></div></div></section>

   <section className="travelia-section container" id="destacados"><div className="travelia-section-head"><div><span className="kicker">Lugares para empezar</span><h2>Destinos del catálogo.</h2><p>Selección real de lugares guardados; busca más ciudades del mundo en Explorar.</p></div><Link className="text-arrow" to="/explorar">Ver el catálogo <ArrowRight size={17}/></Link></div>{featured.length?<div className="travelia-destinations">{featured.map(item=><DestinationCard key={item.id} destination={item}/>)}</div>:<EmptyState role={error?'alert':undefined} title={error?'No se pudieron cargar los destinos':'Cargando destinos'} desc={error||'Consultando el catálogo...'}/>}</section>

   <section id="gastronomia" className="gastronomy-banner"><div className="gastronomy-banner-image"><img src={siteMedia.ceviche.src} alt={siteMedia.ceviche.alt} loading="lazy"/></div><div className="gastronomy-banner-copy"><span className="kicker">Gastronomía por país</span><h2>Sabores que cuentan historias.</h2><p>Explora preparaciones y bebidas registradas en Wikidata. Consulta cada fuente antes de interpretar su clasificación o composición.</p><Link to="/gastronomia" className="text-arrow">Explorar gastronomía <ArrowRight size={18}/></Link><small>Fotografía: {siteMedia.ceviche.author} / Unsplash</small></div></section>

  <section className="travelia-plan-banner"><div className="container travelia-plan-inner"><span className="kicker">Diseña tu ruta</span><h2>Tu próximo viaje comienza aquí.</h2><p>Elige tus destinos, organiza las paradas, consulta el recorrido y guarda tu itinerario para volver a él cuando quieras.</p><Link className="btn btn-primary" to="/planificar">Crear mi viaje <ArrowRight size={18}/></Link></div></section>
 </>;
}
