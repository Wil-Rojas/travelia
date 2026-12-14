// Reglas locales reproducibles. No consulta clima, dinero, operadores ni modelos generativos.
export const interests={cultura:['Cultura','Historia'],naturaleza:['Naturaleza'],aventura:['Aventura']};
export function recommendFromCatalog(places,{interest='cultura',countryCode='',days=3}={}){
 if(!Object.hasOwn(interests,interest)||!Number.isSafeInteger(days)||days<1||days>14||
    (countryCode&&!/^[A-Z]{2}$/.test(countryCode)))throw Object.assign(new Error('Filtros de recomendación inválidos.'),{status:400});
 const categories=interests[interest];
 // No elegir ciudades sin etiqueta de interés, ni inferir gastronomía de un restaurante.
 const candidates=places.filter(place=>place&&!place.preview&&place.category!=='Ciudad'&&
   categories.includes(place.category)&&(!countryCode||place.country_code===countryCode));
 const ranked=candidates.sort((a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured))||
   a.name.localeCompare(b.name,'es')||a.id.localeCompare(b.id));
 return {interest,countryCode:countryCode||null,days,items:ranked.slice(0,Math.min(days,10)).map(item=>({
   id:item.id,name:item.name,category:item.category,city:item.city,country:item.country,countryCode:item.country_code,
   reason:`Categoría ${item.category} del catálogo visible`,source:'Catálogo TRAVELIA',
   route:`/destinos/${encodeURIComponent(item.id)}`})),
   methodology:'Orden determinista por categoría e indicador local destacado, luego nombre. El número de días limita la cantidad de sugerencias, NO calcula tiempos de visita, desplazamiento ni viabilidad.',
   notice:'Sugerencias algorítmicas, no itinerario ni actividad confirmada. Sin precios, clima, horarios ni reservas verificados.'};
}
