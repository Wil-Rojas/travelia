// Wikimedia y la instancia comunitaria Overpass requieren una identidad contactable.
export function tourismUserAgent(){
  const email=String(process.env.TRAVELIA_API_CONTACT_EMAIL||'').trim();
  if(!/^[^\s@()<>]+@[^\s@()<>]+\.[A-Za-z]{2,}$/.test(email)||email.length>254)return null;
  // El repositorio público identifica el software, pero no sustituye un contacto atendido.
  return `TRAVELIA/1.0 (https://github.com/yhampier-boop/travelia; ${email})`;
}
