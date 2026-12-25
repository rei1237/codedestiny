// Extract only display literals reachable from customer page components.
// Never treat arbitrary DOM contents, identifiers, user input or API data as editable.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {dirname,posix} from 'node:path';
import {createHash} from 'node:crypto';
import ts from 'typescript';
import {parse} from 'parse5';

const pages=execFileSync('git',['-c','core.fsmonitor=false','ls-files','app'],{encoding:'utf8',maxBuffer:8e6})
  .split(/\r?\n/).filter(p=>/^app\/(?:[^/]+\/)*page\.[jt]sx?$/.test(p) &&
  !/[\[\]]|^app\/(?:admin|api|account|auth|checkout|login|signup|dev|payment|terms[^/]*|privacy[^/]*|refund[^/]*|mini-games|ja|profile|records|reviews|points|gift|pdf|share|premium-unlock|app\/admin)\//.test(p));
const map=new Map(),modules=new Map();
const normalize=s=>s.replace(/\s+/g,' ').trim();
const sensitive=/[\x00-\x1F<>{}]|https?:|@|결제|구매|유료|무료|이용권|월정석|환불|카드 번호|약관|개인정보|동의|회원 탈퇴|구독|무제한|자동 지급|평생 이용|[₩$]|\d[\d,.]*\s*(?:원|%|개월권|회권)/;
function add(page,file,text,attr=''){
  const value=normalize(text);
  if(value.length<2||value.length>1500||!/[가-힣]/.test(value)||sensitive.test(value))return;
  const id=[file,attr,value].join('\n');
  if(!map.has(id))map.set(id,{value,attr,pages:new Set()});
  map.get(id).pages.add(page);
}
function resolve(file,source){
  if(!source.startsWith('.')&&!source.startsWith('@/'))return;
  const path=source.startsWith('@/')?source.slice(2):posix.join(dirname(file),source);
  if(!/^(app|components|src\/features)\//.test(path)||/(?:^|\/)(?:admin|auth|payment|checkout|billing|profile|private|api|records|login|reviews|account)|(?:Payment|Checkout|Login|Auth|Profile|Billing|Review|Record|StoredReading|SavedReading|ResultBody|Personal)/.test(path))return;
  for(const tail of ['.tsx','.jsx','.js','/index.tsx','/index.jsx','/index.js','']) {
    if(/\.[jt]sx?$/.test(path+tail)&&existsSync(path+tail))return path+tail;
  }
}
function inspect(file){
  if(modules.has(file))return modules.get(file);
  const data={imports:[],strings:[]};
  modules.set(file,data);
  const ast=ts.createSourceFile(file,readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
  const collect=(node,attr='')=>{
    if(ts.isStringLiteralLike(node))data.strings.push([node.text,attr]);
    if(ts.isConditionalExpression(node)){collect(node.whenTrue,attr);collect(node.whenFalse,attr);}
    if(ts.isBinaryExpression(node)&&[ts.SyntaxKind.BarBarToken,ts.SyntaxKind.QuestionQuestionToken,ts.SyntaxKind.AmpersandAmpersandToken].includes(node.operatorToken.kind))collect(node.right,attr);
  };
  function visit(n){
    if(ts.isImportDeclaration(n)&&!n.importClause?.isTypeOnly) {
      const path=resolve(file,n.moduleSpecifier.text);if(path)data.imports.push(path);
    }
    if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword&&ts.isStringLiteral(n.arguments[0])){
      const path=resolve(file,n.arguments[0].text);if(path)data.imports.push(path);
    }
    if(ts.isJsxElement(n)||ts.isJsxSelfClosingElement(n)){
      const tag=n.openingElement||n;
      if(/^(script|style|textarea|code|pre|option|select|svg|noscript)$/.test(tag.tagName.getText(ast))||
        tag.attributes.properties.some(a=>/^data-cd-(copy|image)$|^contentEditable$/.test(a.name?.getText(ast))))return;
    }
    if(ts.isJsxText(n))data.strings.push([n.text,'']);
    if(ts.isJsxExpression(n)&&n.expression&&!ts.isJsxAttribute(n.parent))collect(n.expression);
    if(ts.isJsxAttribute(n)&&n.initializer){
      const name=n.name.getText(ast);
      if(/^(placeholder|aria-label|alt|title)$/.test(name)&&ts.isStringLiteral(n.initializer))collect(n.initializer,name);
      // useImageAlt 로 옮긴 그림 설명 — alt={imgAlt('키','한국어 원문')} 의 원문을 그대로 등록한다.
      const call=name==='alt'&&n.initializer.expression;
      if(call&&ts.isCallExpression(call)&&call.expression.getText(ast)==='imgAlt'&&call.arguments[1]&&ts.isStringLiteralLike(call.arguments[1]))collect(call.arguments[1],name);
      if(/^(label|description|heading|subtitle|hint|emptyText|buttonText|cta|message|caption|children)$/.test(name))collect(n.initializer.expression||n.initializer);
    }
    if(ts.isCallExpression(n)&&/^set(Error|Message|Notice|Toast|StatusText|Warning|LoadingMessage)$/.test(n.expression.getText(ast))&&n.arguments.length)collect(n.arguments[0]);
    ts.forEachChild(n,visit);
  }
  visit(ast);
  return data;
}
for(const entry of pages){
  const page=entry.replace(/^app/,'').replace(/page\.[jt]sx?$/,'');
  const files=new Set([entry]);
  for(const file of files){
    const {imports,strings}=inspect(file);
    for(const path of imports)files.add(path);
    for(const [text,attr] of strings)add(page,file,text,attr);
  }
}
// 사업자 표기(data-cd-trans="business.*")는 lib/site-policy-config.js 정본에서만 고친다 — 편집 목록에 사본을 두지 않는다(verify:business-identity).
for(const [page,file] of [['/ggulggul/','public/ggulggul/index.html'],['/static/','index.html']]){
  function visit(n){
    if(/^(script|style|noscript|svg|select|textarea|template|head|code|pre)$/.test(n.tagName)||n.attrs?.some(a=>/^data-cd-(copy|image)$/.test(a.name)||(a.name==='data-cd-trans'&&a.value.startsWith('business.'))))return;
    if(n.nodeName==='#text')add(page,file,n.value);
    for(const {name,value} of n.attrs||[])if(/^(aria-label|placeholder|alt|title)$/.test(name))add(page,file,value,name);
    n.childNodes?.forEach(visit);
  }
  if(existsSync(file))visit(parse(readFileSync(file,'utf8')));
}
const output='lib/cms/screen-inventory.generated.json';
const rows=Array.from(map,([id,{value,attr,pages}])=>[createHash('sha256').update(id).digest('hex').slice(0,16),value,attr,[...pages].sort()]);
const json='[\n'+rows.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n';
if(process.argv.includes('--check')){
  if(readFileSync(output,'utf8').replace(/\r\n/g,'\n')!==json)throw Error('고정 문구가 변경되었습니다. node scripts/build-screen-inventory.mjs 로 목록을 갱신하세요.');
}else writeFileSync(output,json);
console.log({routes:pages.length,modules:modules.size,rows:rows.length,bytes:Buffer.byteLength(json)});
