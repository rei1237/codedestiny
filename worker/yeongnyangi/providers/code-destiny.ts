import {estimateLifeHistoryTokens,guardLifeHistoryContradiction} from '../../../lib/life-calibration/personal-history-block.mjs';
import {CHAPTER_INPUT_TOKEN_TARGET} from './input-budget';
import { jsonSchemaFromExample } from "../../lib/json-text-repair.js";
import {CONCISE_READING_VERSION,CONCISE_MIN_OUTPUT_TOKENS} from '../fortune/concise-reading';
import {withParagraphFloor} from '../fortune/reading-depth';
import { callGeminiText } from '../../lib/gemini.js';
import { GEMINI_PROSE_MODEL, isGeminiProModel, proFallbackCause, selectGeminiModel } from '../../../lib/gemini-model-policy.js';
import { isUnbilledGeminiFailure } from '../../../lib/gemini-provider-errors.mjs';
import { tokensRequiredForChars } from '../../lib/llm-budget.js';
import { FortuneError, type FortuneLLMRequest, type LLMProvider } from '../fortune/shared/contracts';
import { messages } from '../fortune/shared/prompt';
import { getEnv } from '../../lib/env.js';
import { CHAPTER_TIMEOUT_MS } from '../chapter-delivery-contract.js';
import { chapterResponseCache } from './response-cache';

// Gemini's responseSchema uses the OpenAPI subset, not JSON Schema.
function providerSchema(value: any): any {
  if(Array.isArray(value))return value.map(providerSchema);
  if(!value || typeof value!=='object')return value;
  // Gemini rejects empty enum values before generation. Empty legacy fields
  // remain a prompt and application-validation contract, not a provider enum.
  return Object.fromEntries(Object.entries(value).filter(([key,item])=>key!=='additionalProperties' && !(key==='enum' && Array.isArray(item) && item.includes(''))).map(([key,item])=>[key,providerSchema(item)]));
}

/** A request-body (schema) 400 before generation; the same rule as fusionSchemaRejected (worker/lib/fusion-fortune.js). */
export function schemaRejected(response:any):boolean{
  return Boolean(response&&!response.ok&&(response.providerCode==='GEMINI_INVALID_REQUEST'||(!response.providerCode&&Number(response.status)===400)));
}
/** 2.1b: the chapter schema without its optional practice plan (practice-plan.ts), or null when it has none. */
export function withoutPracticeSchema(schema:any):any{
  if(!schema?.properties?.practice)return null;
  const {practice:_practice,...properties}=schema.properties;
  return {...schema,properties,...(Array.isArray(schema.required)?{required:schema.required.filter((key:string)=>key!=='practice')}:{})};
}

/** 2.1g: the same schema without its paragraph floor (reading-depth.ts), or null when every `paragraphs` array asks for one item. */
export function withoutParagraphFloor(schema:any):any{
  return Number(schema?.properties?.blocks?.items?.properties?.paragraphs?.minItems)>1?withParagraphFloor(schema,1):null;
}

// Gemini 2.5 thinking tokens eat into maxOutputTokens (lib/llm-client.ts), so the cap adds the thinking budget on top.
export const CHAPTER_THINKING_BUDGET=1024;
// A Flash call needs at least this much of the attempt's time to be worth sending after a Pro refusal.
const PRO_FALLBACK_MIN_MS=60000;
// A Pro call stops this long before the attempt's timeout, so a Pro timeout still leaves Flash a full call in
// the same attempt (S9-Y). 240s tiers: Pro 150s (above TUNA_PRO_MIN_CALL_MS), then Flash up to 90s.
const PRO_FLASH_RESERVE_MS=90000;

export function chapterOutputTokenBudget(requested?: number, version?: string): number {
  const declared=Number(requested);
  // StructuredChapterProvider already budgets the target, headings and assigned
  // answers. Preserve that allowance instead of raising every chapter to 6,000
  // characters. Old callers without a declared budget keep the old allowance.
  const content=Number.isFinite(declared)&&declared>0
    ? Math.max(version===CONCISE_READING_VERSION?CONCISE_MIN_OUTPUT_TOKENS:8192,Math.ceil(declared))
    : Math.max(8192,tokensRequiredForChars(6000));
  return content+CHAPTER_THINKING_BUDGET;
}

export class CodeDestinyProvider implements LLMProvider {
  receipt?: {provider:string;model:string;finishReason:string;inputTokens:number|null;cachedInputTokens?:number;outputTokens:number|null;estimated:boolean|null;thinkingTokens:number|null;durationMs:number;maxOutputTokens:number;status:number|null;modelFallback?:string;unbilled?:true;usedLifeHistory?:true};
  constructor(private env: Record<string, unknown>, private logContext: Record<string, unknown> = {},
    private cacheContext: {owner?:string;skipRead?:boolean;historyReader?:()=>Promise<any>}={},
    // The order's tier timeout (chapterTimeoutMs); orders without the policy marker keep CHAPTER_TIMEOUT_MS.
    private timeoutMs = CHAPTER_TIMEOUT_MS,
    // Only server-classified synthesis chapters can opt into Pro.
    // The question analysis stays on the default model because it runs with a zero thinking budget.
    private model?: string, private reasoningTask?: 'tuna-synthesis') {}
  async analyzeQuestion(system: string, data: string): Promise<string> {
    if(getEnv(this.env,'LLM_DRY_RUN')==='true'||!getEnv(this.env,'GEMINIF_API_KEY'))throw new FortuneError('LLM_NOT_CONFIGURED',503);
    const response=await callGeminiText(this.env,data,{
      systemPrompt:system,temperature:0,maxOutputTokens:4096,thinkingBudget:0,timeoutMs:15000,
      maxProviderAttempts:1,fallbackToWorkersAI:false,responseMimeType:'application/json',taskType:'yeongnyangi-ask-analysis',
      responseSchema:jsonSchemaFromExample({questions:[{questionId:'',category:'',needsTiming:false}]}),
      logContext:{...this.logContext,sectionGroup:'question-analysis'},
      cache:chapterResponseCache(this.env,this.cacheContext.owner,this.logContext.requestId,'question-analysis',this.cacheContext.skipRead),
    });
    if(!response.ok&&response.error==='LLM_CONTENT_BLOCKED')throw new FortuneError('LLM_CONTENT_BLOCKED',422);
    if(!response.ok||response.isMock||!response.text||response.truncated||/^(MAX_TOKENS|LENGTH)$/.test(response.finishReason||''))throw new FortuneError('ASK_ANALYSIS_FAILED',502);
    return response.text;
  }
  async generate(request: FortuneLLMRequest) {
    const startedAt=Date.now();
    // No fixture or paid-provider fallback is selected by request parameters.
    if (getEnv(this.env,'LLM_DRY_RUN') === 'true' || !getEnv(this.env,'GEMINIF_API_KEY')) throw new FortuneError('LLM_NOT_CONFIGURED',503);
    const cap=chapterOutputTokenBudget(request.maxOutputTokens,request.outputBudgetVersion);
    // The system instructions already travel in systemPrompt. Send the user
    // payload once, without embedding and escaping the whole message array.
    let payload=messages(request)[1].content;
    if(request.deliveryContract || request.outputBudgetVersion===CONCISE_READING_VERSION){
      // The actual responseSchema carries the same output contract below. Keep
      // each fact/rule once and avoid escaping the entire domain JSON as text.
      const {OUTPUT_SCHEMA:_schema,...data}=JSON.parse(payload);
      data.DOMAIN_CONTEXT=JSON.parse(request.domainRules);
      payload=JSON.stringify(data);
    }
    let history:any=null;
    const send=async (model:string|undefined,reasoningTask:'tuna-synthesis'|undefined,timeoutMs:number,outputSchema:any=request.outputSchema)=>{
      history = this.cacheContext.historyReader ? await this.cacheContext.historyReader() : null;
      let text = payload;
      if (history) {
        const enriched = JSON.stringify({...JSON.parse(payload),personalHistory:history.block});
        const total = estimateLifeHistoryTokens(request.system + enriched + JSON.stringify(request.outputSchema));
        if (total <= CHAPTER_INPUT_TOKEN_TARGET) text = enriched;
        else history = null;
      }
      return callGeminiText(this.env, text, {
      ...(history ? {optionalPrompt:{baseline:payload,allow:async()=>Boolean(await this.cacheContext.historyReader?.()),onOmitted:()=>{history=null;}}} : {}),
      locale:request.locale || 'ko',
      // The persona sets the speech level; keep the shared Korean directive from forcing 존댓말 over it.
      outputRegister:'persona',
      // The chapter lease reserves another 90 seconds for analysis, validation and persisted reread.
      maxOutputTokens:cap,thinkingBudget:CHAPTER_THINKING_BUDGET,timeoutMs,
      ...(model?{model}:{}),reasoningTask,
      preserveTermination:true,
      // The durable chapter counter owns retries. Hidden provider retries would
      // multiply calls behind one recorded attempt and delay queue recovery.
      maxProviderAttempts:1,
      systemPrompt:request.system,responseMimeType:'application/json',responseSchema:providerSchema(outputSchema),fallbackToWorkersAI:false,
      taskType:'yeongnyangi-chapter',
      cache:history ? undefined : chapterResponseCache(this.env,this.cacheContext.owner,this.logContext.requestId,String(this.logContext.sectionGroup),this.cacheContext.skipRead),
      logContext:this.logContext,
    });
    };
    const pro=isGeminiProModel(selectGeminiModel(this.model,this.reasoningTask));
    const firstTimeoutMs=pro&&this.timeoutMs-PRO_FLASH_RESERVE_MS>=PRO_FALLBACK_MIN_MS?this.timeoutMs-PRO_FLASH_RESERVE_MS:this.timeoutMs;
    let response=await send(this.model,this.reasoningTask,firstTimeoutMs);
    // Pro refused before writing (retired 404, 429, 5xx) or timed out inside its reserve-capped call: the same
    // attempt sends the prompt to Flash. The receipt still moves later attempts to Flash (tunaProUnavailable).
    const cause=proFallbackCause(selectGeminiModel(this.model,this.reasoningTask),response);
    const remaining=this.timeoutMs-(Date.now()-startedAt);
    const modelFallback=cause&&remaining>=PRO_FALLBACK_MIN_MS?cause:'';
    if(modelFallback){
      console.warn('[yeongnyangi-model-fallback]',JSON.stringify({requestId:this.logContext.requestId,sectionGroup:this.logContext.sectionGroup,cause}));
      response=await send(GEMINI_PROSE_MODEL,undefined,remaining);
    }
    const model=modelFallback?GEMINI_PROSE_MODEL:this.model;
    // 2.1b: a 400 on the schema is refused before generation, so the same attempt sends the chapter again with a lighter one:
    // first without the paragraph floor (2.1g; the prompt still names the count), then without the practice plan. The chapter
    // is never lost to its schema (principle 17).
    let schema=request.outputSchema;
    for(const [dropped,lighter] of [['paragraphs',withoutParagraphFloor],['practice',withoutPracticeSchema]] as const){
      const plain=schemaRejected(response)?lighter(schema):null;
      const left=this.timeoutMs-(Date.now()-startedAt);
      if(!plain||left<PRO_FALLBACK_MIN_MS)continue;
      schema=plain;
      console.warn('[yeongnyangi-schema-fallback]',JSON.stringify({requestId:this.logContext.requestId,sectionGroup:this.logContext.sectionGroup,dropped,status:'status' in response?response.status:null}));
      response=await send(model,modelFallback?undefined:this.reasoningTask,left,plain);
    }
    if(!response.ok&&response.error==='LLM_CONTENT_BLOCKED')throw new FortuneError('LLM_CONTENT_BLOCKED',422);
    this.receipt={provider:response.provider || 'gemini',model:response.model || model || 'gemini-2.5-flash',
      finishReason:response.finishReason || '',inputTokens:response.usage?.inputTokens ?? null,...(response.usage?.cachedInputTokens?{cachedInputTokens:response.usage.cachedInputTokens}:{}),outputTokens:response.usage?.outputTokens ?? null,
      estimated:response.usage?Boolean(response.usage.estimated):null,thinkingTokens:response.usage?.thinkingTokens ?? null,
      durationMs:Date.now()-startedAt,maxOutputTokens:cap,...(history?{usedLifeHistory:true as const}:{}),status:'status' in response?response.status:null,...(modelFallback?{modelFallback}:{}),
      // Gemini refused before writing (429, 5xx, retired 404): failChapter hands the attempt back (capped).
      ...(!response.ok&&isUnbilledGeminiFailure(response)?{unbilled:true as const}:{})};
    if (!response.ok || response.isMock || !response.text) {
      const code='error' in response ? String(response.error) : '';
      // Spend-cap and billing outages travel as the audit detail so the hold alert names the cause.
      const outage='providerCode' in response?String(response.providerCode||''):'';
      console.warn('[yeongnyangi-provider]',JSON.stringify({code:code.replace(/[^A-Za-z0-9_]/g,'').slice(0,80),status:'status' in response?response.status:null,...(outage?{outage}:{})}));
      const failure=new FortuneError(/timeout|deadline/i.test(code)?'FORTUNE_PROVIDER_TIMEOUT':'FORTUNE_PROVIDER_FAILED',502,outage||undefined);
      // countTokens refused the input before generation; a pinned chapter rebuilds itself smaller (chapter.ts, 2-6b).
      throw code==='LLM_INPUT_TOKEN_LIMIT_EXCEEDED'?Object.assign(failure,{inputLimitExceeded:true}):failure;
    }
    // The cut text travels with the error: the service delivers it only when every section survives (S9-Y).
    if(response.truncated || /^(MAX_TOKENS|LENGTH)$/i.test(response.finishReason || ''))
      throw Object.assign(new FortuneError('CHAPTER_TRUNCATED',502),{truncatedText:response.text});
    let result=response.text;
    if(history){
      try{
        const body=JSON.parse(result);
        const guard=(text:string)=>guardLifeHistoryContradiction(text,history.facts).text;
        if(Array.isArray(body.blocks))for(const block of body.blocks){
          if(Array.isArray(block?.paragraphs))block.paragraphs=block.paragraphs.map((p:unknown)=>typeof p==='string'?guard(p):p);
        }
        if(typeof body.advice==='string')body.advice=guard(body.advice);
        result=JSON.stringify(body);
      } catch { /* Keep the existing validator and recovery path for malformed JSON. */ }
    }
    return {result,provider:response.provider || 'gemini',model:response.model || model || 'gemini-2.5-flash'};
  }
}
