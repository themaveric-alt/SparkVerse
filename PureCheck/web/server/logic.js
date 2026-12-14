function normalizeProduct(p){
 const n=p.nutriments||{}, c=p.categories_tags||[];
 const drink=c.some(k=>/beverages|soft-drinks|waters|juices/.test(k));
 return {name:p.product_name||p.code,brand:p.brands||'',code:p.code,ingredients:p.ingredients_text_en||'',photo:/^https:\/\/images.openfoodfacts.org\//.test(p.image_front_small_url)?p.image_front_small_url:'',claims:(p.labels_tags||[]).map(k=>({'en:gluten-free':'Gluten free','en:palm-oil-free':'Palm oil free'}[k])).filter(Boolean),nutrition:drink?{}:{Sugars:n.sugars_100g,Salt:n.salt_100g,'Saturated fat':n['saturated-fat_100g']},source:'Open Food Facts'};
}
function decode(input){
 if(typeof input.ingredients!=='string'||input.ingredients.length>6000)throw Error('Use up to 6,000 characters.');
 const label=input.ingredients.replace(/^\s*ingredients\s*:\s*/i,'').trim();
 const list=[...new Set(label.replace(/_/g,'').split(/[,;\n()[\]]/).map(s=>s.trim().replace(/^[\s:.]+|[.\s]+$/g,'')).filter(s=>s&&!/^\d+(?:[.,]\d+)?\s*%$/.test(s)))];
 if(!list.length||list.length>150)throw Error('Enter between 1 and 150 ingredients.');
 const name=String(input.name||'Untitled label').trim().slice(0,90)||'Untitled label';
 const watch=[],safe=[],unknown=[],seen=new Set();let penalty=0;
 for(const raw of list){
  const key=raw.toLowerCase().replace(/\d+(?:[.,]\d+)?\s*%/g,'').replace(/^(?:emulsifier|flavouring|stabiliser|preservative)\s*:\s*/,'').trim();
  const f=rules.find(([aliases])=>aliases.split('|').includes(key));
  if(!f){unknown.push([raw,'No reviewed entry for this wording. Its effect cannot be inferred from the name alone.']);continue}
  (f[2]?watch:safe).push([raw,f[1]]);if(!seen.has(f[0])){penalty+=f[2];seen.add(f[0])}
 }
 const claims=Array.isArray(input.claims)?input.claims:[];
 const palm=/\bpalm(?:\s+(?:kernel|fruit))?\s+(?:oil|fat)|\bpalm olein/i.test(label);
 const gluten=/\b(wheat|barley|rye|spelt|semolina)\b/i.test(label);
 const tags=[palm?'Palm oil · Contains':claims.includes('Palm oil free')?'Palm oil · Free (label claim)':'Palm oil · Unclear',gluten?'Gluten · Contains':claims.includes('Gluten free')?'Gluten · Free (label claim)':'Gluten · Unclear'];
 for(const [k,title,limit] of [['Sugars','Sugar',22.5],['Salt','Sodium',1.5],['Saturated fat','Saturated fat',5]]){
 const v=input.nutrition?.[k];if(v!=null&&v!==''){const n=Number(v);if(!Number.isFinite(n)||n<0||n>100)throw Error('Nutrition values must be 0–100 g per 100 g.');if(n>limit)penalty+=15;tags.push(title+(n>limit?' · High':' · Below high threshold'))}
 else tags.push(title+' · Amount unknown')
 }
 const additives=list.filter(k=>/\be[ -]?\d{3,4}|emulsifier|lecithin|pectin|sulfite|sulphite|sorbitol|maltitol|preservative/i.test(k));tags.push('Additives · '+(additives.length?additives.length+' identified':'None identified'));
 const score=unknown.length?null:Math.max(0,100-penalty),status=score===null?'Incomplete label review':score<=50?'High concern':score<94?'Worth a look':'Low concern';
 const card=[name,status+'  /  '+(score===null?'Unscored':score+' of 100'),...tags.slice(0,2),...watch.slice(0,2).map(x=>'Watch · '+x[0]),...safe.slice(0,2).map(x=>'Lower concern · '+x[0]),'LabelField · Ingredient awareness only'].join('\n');
 return {name,brand:String(input.brand||'').slice(0,120),code:String(input.code||'').slice(0,14),source:input.source==='Open Food Facts'?input.source:'Package label',score,status,tags,watch,safe,unknown,card};
}
async function catalogSearch(q){
 const code=/^(?:\d{8}|\d{12,14})$/.test(q),fields='code,product_name,brands,image_front_small_url,ingredients_text_en,nutriments,labels_tags,categories_tags';
 const url=code?'https://world.openfoodfacts.org/api/v2/product/'+q+'.json?fields='+fields:'https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=12&fields='+fields+'&search_terms='+encodeURIComponent(q);
 const backup=featured.map(normalizeProduct).filter(p=>code?p.code===q:(p.name+' '+p.brand).toLowerCase().includes(q.toLowerCase()));
 try{const r=await fetch(url,{headers:{'User-Agent':'LabelField/2.0 (labelfield-decoder.flashycube4.chatgpt.site)'},signal:AbortSignal.timeout(6500)});if(!r.ok)throw Error();const j=await r.json();const hits=(code?[j.product]:j.products||[]).filter(p=>p?.ingredients_text_en).map(normalizeProduct);return {items:hits.length?hits:backup,cached:!hits.length&&backup.length>0}}
 catch{return {items:backup,cached:true}}
}
