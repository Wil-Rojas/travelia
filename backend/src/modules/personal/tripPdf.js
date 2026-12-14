import PDFDocument from 'pdfkit';

// No HTML remoto ni fotografías de procedencia incierta en documentos privados.
export function renderTripPdf(res,trip,budget){
  const doc=new PDFDocument({size:'A4',margin:48,info:{Title:`TRAVELIA - ${trip.title}`,Author:'TRAVELIA'}});
  res.set('Content-Type','application/pdf');
  res.set('Content-Disposition',`attachment; filename="travelia-viaje-${trip.id}.pdf"`);
  res.set('Cache-Control','private, no-store');
  doc.pipe(res);
  const title=(text,size=13)=>{if(doc.y>700)doc.addPage();doc.moveDown(.6).font('Helvetica-Bold').fontSize(size).fillColor('#224b44').text(text).fillColor('#222222').font('Helvetica').fontSize(10)};
  doc.font('Helvetica-Bold').fontSize(24).fillColor('#224b44').text('TRAVELIA.');
  doc.font('Helvetica').fontSize(10).fillColor('#222222').text('Itinerario privado · información registrada por el viajero');
  title(trip.title,18);
  doc.text(`Fechas: ${trip.start_date||'No indicadas'} — ${trip.end_date||'No indicadas'}`);
  doc.text(`Transporte: ${trip.transport_mode||'No indicado'}`);
  if(trip.route_source&&trip.route_source!=='demo'&&trip.route_source!=='unavailable'){
    doc.text(`Ruta (${trip.route_source}): ${trip.route_total_km??'—'} km · ${trip.route_total_minutes??'—'} min`);
  }else doc.text('Distancias y tiempos de ruta: no disponibles como datos verificados.');
  title('Paradas y días');
  let currentDay=null;
  for(const stop of trip.stops){
    if(doc.y>690)doc.addPage();
    if(currentDay!==stop.visit_date){currentDay=stop.visit_date;doc.font('Helvetica-Bold').text(`Día: ${currentDay||'Sin fecha asignada'}`);}
    doc.font('Helvetica-Bold').text(`${stop.position}. ${stop.name}`).font('Helvetica');
    doc.text(`${stop.visit_date||'Sin fecha'} · ${stop.region||''}, ${stop.country||''}`);
    if(stop.duration_min!=null)doc.text(`Tiempo registrado: ${stop.duration_min} min`);
    if(stop.notes)doc.text(`Notas: ${stop.notes}`);
    const segment=trip.segments?.find(item=>item.position===stop.position);
    if(segment&&!segment.is_demo&&trip.route_source!=='demo'&&trip.route_source!=='unavailable')
      doc.text(`Tramo disponible: ${segment.estimated_distance_km??'—'} km · ${segment.estimated_minutes??'—'} min`);
  }
  if(!trip.stops.length)doc.text('No se han registrado paradas.');
  title('Presupuesto y gastos');
  if(budget){
    doc.text(`Total: ${budget.total} ${budget.currency} · gastado: ${budget.spent} · previsto: ${budget.planned} · saldo: ${budget.balance}`);
    for(const expense of budget.expenses){
      if(doc.y>700)doc.addPage();
      doc.text(`${expense.description} (${expense.category}${expense.planned?', previsto':''}): ${expense.originalAmount} ${expense.originalCurrency} = ${expense.convertedAmount} ${budget.currency}`);
      if(expense.rateDate)doc.text(`Frankfurter v2 · tasa ${expense.rate} · referencia ${expense.rateDate}`);
    }
  }else doc.text('Sin presupuesto registrado.');
  title('Fuentes y avisos');
  doc.text('Paradas, notas, fechas e importes: datos del viajero. Tasas convertidas: Frankfurter v2, fecha efectiva indicada en cada gasto.');
  doc.text('Rutas cuando se registraron: fuente indicada arriba; ninguna ruta DEMO se presenta como real. Clima histórico no archivado en el viaje: no disponible para esta exportación.');
  doc.end();
}
