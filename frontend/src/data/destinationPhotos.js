import {mediaForDestination,verifiedWorldMedia} from './media';

// Una búsqueda por nombre en Unsplash no prueba que la fotografía sea del destino.
// Solo se usan archivos con ubicación y origen comprobables; la API /photos sigue
// disponible para las funcionalidades existentes, pero no se publica sin curación.
const empty = {status:'empty',source:'unavailable',loading:false,hero:null,card:null,gallery:[],message:'No hay fotografía verificada para este lugar.'};

export function useDestinationPhotos(destination){
  if(!destination)return empty;
  const local=mediaForDestination(destination);
  if(local)return {status:'local',source:'local',loading:false,hero:local.hero,card:local.card||local.hero,gallery:local.gallery||[],message:''};
  const world=verifiedWorldMedia(destination);
  if(world)return {status:'local',source:'commons',loading:false,hero:world,card:world,gallery:[],message:''};
  // Un URL libre en la BD (o el primer resultado de una búsqueda de imágenes)
  // no garantiza la identidad del lugar: no mostrarlo sin evidencia verificable.
  return empty;
}
