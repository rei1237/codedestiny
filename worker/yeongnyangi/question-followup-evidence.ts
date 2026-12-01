import type {Evidence} from './fortune/shared/contracts';

// Repeated chart values and table headings are sent once. The projection has
// already removed private inputs. Fact IDs remain visible for normal citations.
export function compactFollowupEvidence(input:Evidence[]) {
  const facts:Evidence[]=JSON.parse(JSON.stringify(input));
  const frequency=new Map<string,number>();
  const shapes=new Map<string,number>();
  const serialized=new WeakMap<object,string>();
  let reservedMarker=false;

  function count(value:unknown) {
    if(typeof value==='string'&&/^#\d+$/.test(value))reservedMarker=true;
    if(!value||(typeof value!=='object'&&typeof value!=='string'))return;
    const encoded=JSON.stringify(value);
    if(encoded.length>=16)frequency.set(encoded,(frequency.get(encoded)||0)+1);
    if(typeof value!=='object')return;
    serialized.set(value,encoded);
    if(Array.isArray(value)){
      if(typeof value[0]==='string'&&/^@\d+$/.test(value[0]))reservedMarker=true;
    }else{
      const shape=JSON.stringify(Object.keys(value));
      shapes.set(shape,(shapes.get(shape)||0)+1);
    }
    Object.values(value).forEach(count);
  }
  facts.forEach(fact=>count(fact.value));
  // A future engine may supply a literal matching the wire notation.
  if(reservedMarker)return {evidence:facts};

  const references=new Map<string,number>();
  const values:unknown[]=[];
  const schemaIds=new Map<string,number>();
  const fields:string[][]=[];
  function expand(value:unknown):unknown {
    if(Array.isArray(value))return value.map(pack);
    if(!value||typeof value!=='object')return value;
    const names=Object.keys(value),shape=JSON.stringify(names);
    if(shape.length>=16&&(shapes.get(shape)||0)>=3){
      let id=schemaIds.get(shape);
      if(id===undefined){
        id=fields.length;
        schemaIds.set(shape,id);
        fields.push(names);
      }
      return ['@'+id,...Object.values(value).map(pack)];
    }
    return Object.fromEntries(Object.entries(value).map(([key,child])=>[key,pack(child)]));
  }
  function pack(value:unknown):unknown {
    if(!value||(typeof value!=='object'&&typeof value!=='string'))return value;
    const encoded=typeof value==='object'?serialized.get(value)!:JSON.stringify(value);
    if((frequency.get(encoded)||0)<2)return expand(value);
    let id=references.get(encoded);
    if(id===undefined){
      const entry=expand(value);
      id=values.length;
      values.push(entry);
      references.set(encoded,id);
    }
    return '#'+id;
  }
  const evidence=facts.map(fact=>({...fact,value:pack(fact.value)}));
  return {evidence,evidenceDictionary:{version:'shared-values-v1',fields,values,
    guide:'"#3"은 values[3]의 값을 가리킨다. ["@2", A, B]는 fields[2]에 적힌 필드 순서대로 A, B를 담은 계산 행이다. 배열 순서, 시점, 체계를 지켜 읽고 sources에는 원래 evidence의 id만 사용한다.'}};
}
