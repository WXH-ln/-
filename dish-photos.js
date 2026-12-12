const dishPhotoFiles = [
  [/^(?:家常)?(?:番茄|西红柿|西紅柿)(?:炒|炒制)(?:鸡|雞)?蛋$/, 'Hunan cuisine, stir-fried tomato with eggs.jpg'],
  [/^(?:家常)?(?:(?:鸡|雞)?蛋炒[饭飯]|(?:鸡|雞)蛋[饭飯]炒[饭飯])$/, 'Egg Fried Rice from a Chinese Home.jpg'],
  [/^(?:酸辣|醋溜|醋炒)土豆[丝絲]$/, 'Hunan cuisine, vinegar potato wire.jpg'],
  [/^(?:凉拌|涼拌|蒜拌|拍|蒜香拍)黄瓜$/, 'Pai huang gua.jpg'],
  [/^(?:(?:葱姜|蔥薑)?清蒸[鱼魚]|[葱蔥][姜薑]蒸[鱼魚]|清蒸[鲈鱸][鱼魚])$/, 'Chinese Steamed Perch.jpg'],
];
const dishPhotoCache = new Map();
function commonsText(value){
  const template=document.createElement('template');
  template.innerHTML=value??'';
  return template.content.textContent.replace(/\s+/g,' ').trim();
}
function trustedPhotoUrl(value,hosts){
  try{
    const url=new URL(value);
    return url.protocol==='https:'&&hosts.includes(url.hostname)?url.href:null;
  }catch{return null;}
}
async function lookupDishPhoto(name){
  const known=dishPhotoFiles.find(([pattern])=>pattern.test(name))?.[1];
  const terms=name.replace(/[^\p{L}\p{N}\s-]/gu,' ').trim().slice(0,70);
  if(!known&&terms.length<2)return null;
  const query=new URLSearchParams({
    action:'query',format:'json',formatversion:'2',origin:'*',prop:'imageinfo',
    iiprop:'url|extmetadata|mime',iiurlwidth:'500',
    iiextmetadatafilter:'Artist|LicenseShortName|LicenseUrl',
  });
  if(known)query.set('titles','File:'+known);
  else{
    query.set('generator','search');
    query.set('gsrnamespace','6');
    query.set('gsrlimit','5');
    query.set('gsrsearch','intitle:"'+terms+'" filetype:bitmap');
  }
  const response=await fetch('https://commons.wikimedia.org/w/api.php?'+query,{signal:AbortSignal.timeout(6500)});
  if(!response.ok)return null;
  const payload=await response.json();
  const pages=(payload.query?.pages??[]).sort((a,b)=>(a.index??0)-(b.index??0));
  for(const page of pages){
    const file=page.imageinfo?.[0];
    if(!file||!['image/jpeg','image/png','image/webp'].includes(file.mime))continue;
    const image=trustedPhotoUrl(file.thumburl,['upload.wikimedia.org','thumb.wikimedia.org']);
    const source=trustedPhotoUrl(file.descriptionurl,['commons.wikimedia.org']);
    const author=commonsText(file.extmetadata?.Artist?.value);
    const license=commonsText(file.extmetadata?.LicenseShortName?.value);
    const licenseUrl=trustedPhotoUrl(file.extmetadata?.LicenseUrl?.value,['creativecommons.org','www.creativecommons.org']);
    if(image&&source&&author&&licenseUrl&&/^CC (?:BY(?:-SA)? |0)/i.test(license)){
      return {image,source,author,license,licenseUrl,title:page.title.replace(/^File:/,'')};
    }
  }
  return null;
}
function addDishPhoto(card,name){
  if(!dishPhotoCache.has(name))dishPhotoCache.set(name,lookupDishPhoto(name).catch(()=>null));
  dishPhotoCache.get(name).then(photo=>{
    if(!photo||!card.isConnected||!card.closest('dialog')?.open)return;
    const figure=make('figure','','recipe-photo');
    const image=new Image();
    image.alt=name+'的成品参考图';
    image.decoding='async';
    const caption=make('figcaption');
    const source=make('a','Wikimedia Commons');
    source.href=photo.source;source.title=photo.title;source.target='_blank';source.rel='noopener noreferrer';
    const license=make('a',photo.license);
    license.href=photo.licenseUrl;license.target='_blank';license.rel='noopener noreferrer';
    caption.append(document.createTextNode(photo.author+' · '),source,document.createTextNode(' · '),license);
    figure.append(image,caption);
    image.addEventListener('load',()=>{
      if(card.isConnected&&card.closest('dialog')?.open){
        card.append(figure);
        card.classList.add('with-photo');
      }
    },{once:true});
    image.src=photo.image;
  });
}
