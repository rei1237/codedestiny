import type {ReadingLocale} from '@/worker/yeongnyangi/fortune/reading-locale';
import {nativeSymbolicCopy} from '@/lib/fortune/symbolic-copy-data';
import {resultStateCopy} from './result-state-copy';
type Labels={title:string;remaining:string;history:string;uncounted:string;continueThread:string;continueHint:string;scope:string;support:string};
const labels:Record<Exclude<ReadingLocale,'ko'>,Labels>={
 en:{title:'Follow-up questions',remaining:'Questions remaining',history:'Conversation history',uncounted:'This reply did not use a question.',continueThread:'Continue in a new conversation',continueHint:'Your earlier messages stay available. Your draft and remaining questions carry over.',scope:'You can ask about another concern. If it needs a new calculation, we’ll let you know. Clarifying a meaning or adding missing details does not use a question.',support:'Contact support'},
 ja:{title:'追加の質問',remaining:'残りの質問数',history:'相談履歴',uncounted:'この返信は質問回数に含まれません。',continueThread:'新しい会話で続ける',continueHint:'これまでの会話は読み返せます。下書きと残りの質問回数は引き継がれます。',scope:'別の悩みも質問できます。新しい計算が必要なときは先にお知らせします。意味の確認や情報の補足は回数に含まれません。',support:'サポートに問い合わせる'},
 'zh-CN':{title:'继续提问',remaining:'剩余提问次数',history:'对话记录',uncounted:'这条回复未扣除提问次数。',continueThread:'在新对话中继续',continueHint:'之前的对话仍可查看，问题草稿和剩余次数会一并保留。',scope:'也可以聊其他困扰。如果需要重新计算，我们会先说明。确认含义或补充资料不占提问次数。',support:'联系支持'},
 'zh-TW':{title:'繼續提問',remaining:'剩餘提問次數',history:'對話紀錄',uncounted:'這則回覆未扣除提問次數。',continueThread:'在新的對話中繼續',continueHint:'之前的對話仍可查看，問題草稿和剩餘次數會一併保留。',scope:'也可以聊其他困擾。如果需要重新計算，我們會先說明。確認意思或補充資料不占提問次數。',support:'聯絡客服'},
 vi:{title:'Câu hỏi tiếp theo',remaining:'Số câu hỏi còn lại',history:'Lịch sử trò chuyện',uncounted:'Phản hồi này không tính vào số câu hỏi của bạn.',continueThread:'Tiếp tục trong cuộc trò chuyện mới',continueHint:'Bạn vẫn có thể đọc lại cuộc trò chuyện trước. Bản nháp và số câu hỏi còn lại được giữ nguyên.',scope:'Bạn có thể hỏi về vấn đề khác. Nếu cần tính toán mới, chúng tôi sẽ báo trước. Việc hỏi rõ ý hoặc bổ sung thông tin không tính vào số câu hỏi.',support:'Liên hệ hỗ trợ'},
 hi:{title:'आगे के सवाल',remaining:'बचे हुए सवाल',history:'बातचीत का इतिहास',uncounted:'इस जवाब के लिए कोई सवाल नहीं गिना गया।',continueThread:'नई बातचीत में जारी रखें',continueHint:'आप पुरानी बातचीत फिर से पढ़ सकते हैं। आपका मसौदा और बचे हुए सवाल नई बातचीत में भी रहेंगे।',scope:'आप किसी और चिंता के बारे में भी पूछ सकते हैं। अगर नई गणना ज़रूरी होगी, तो हम पहले बताएँगे। मतलब समझने या जानकारी जोड़ने पर कोई सवाल नहीं गिना जाता।',support:'सहायता से संपर्क करें'},
 es:{title:'Preguntas de seguimiento',remaining:'Preguntas disponibles',history:'Historial de la conversación',uncounted:'Esta respuesta no ha consumido ninguna pregunta.',continueThread:'Continuar en una conversación nueva',continueHint:'Podrás volver a leer los mensajes anteriores. Se mantienen tu borrador y las preguntas disponibles.',scope:'Puedes plantear otra inquietud. Te avisaremos si hace falta un cálculo nuevo. Aclarar el significado o aportar información no consume una pregunta.',support:'Contactar con soporte'},
 fr:{title:'Questions complémentaires',remaining:'Questions restantes',history:'Historique de la conversation',uncounted:'Cette réponse n’a utilisé aucune question.',continueThread:'Poursuivre dans une nouvelle conversation',continueHint:'Les échanges précédents restent consultables. Votre brouillon et les questions restantes sont conservés.',scope:'Vous pouvez aborder un autre sujet. Nous vous préviendrons si un nouveau calcul est nécessaire. Une clarification ou un complément d’information ne consomme aucune question.',support:'Contacter l’assistance'},
 de:{title:'Anschlussfragen',remaining:'Verbleibende Fragen',history:'Gesprächsverlauf',uncounted:'Diese Antwort wurde nicht auf deine Fragen angerechnet.',continueThread:'In einem neuen Gespräch fortfahren',continueHint:'Frühere Beiträge bleiben lesbar. Dein Entwurf und deine übrigen Fragen werden übernommen.',scope:'Du kannst auch ein anderes Anliegen ansprechen. Wir sagen dir, wenn eine neue Berechnung nötig ist. Nachfragen zur Bedeutung und ergänzende Angaben verbrauchen keine Frage.',support:'Support kontaktieren'},
 nl:{title:'Vervolgvragen',remaining:'Resterende vragen',history:'Gespreksgeschiedenis',uncounted:'Dit antwoord telt niet mee als vraag.',continueThread:'Verdergaan in een nieuw gesprek',continueHint:'Je kunt eerdere berichten blijven lezen. Je concept en resterende vragen gaan mee.',scope:'Je mag ook een ander onderwerp aansnijden. We zeggen het als een nieuwe berekening nodig is. Iets verduidelijken of informatie aanvullen kost geen vraag.',support:'Contact opnemen'},
 ms:{title:'Soalan susulan',remaining:'Baki soalan',history:'Sejarah perbualan',uncounted:'Jawapan ini tidak menggunakan kuota soalan anda.',continueThread:'Teruskan dalam perbualan baharu',continueHint:'Mesej terdahulu masih boleh dibaca. Draf dan baki soalan anda dibawa ke perbualan baharu.',scope:'Anda juga boleh bertanya tentang perkara lain. Kami akan beritahu jika pengiraan baharu diperlukan. Meminta penjelasan atau menambah maklumat tidak menggunakan kuota soalan.',support:'Hubungi sokongan'},
};
export function conversationCopy(locale:ReadingLocale='ko',advisor='영냥이'){
 if(locale==='ko')return {
  title:'이 상담에 이어 질문하기', entryTitle:advisor+'에게 더 물어보세요', entryLink:'추가 질문 이어가기', history:'상담 기록',
  count:(n:number,total:number)=>`포함된 추가 질문 ${total}회 중 ${n}회 남았어요.`, complete:'상담을 마쳤어요. 기존 결과와 대화는 계속 다시 볼 수 있어요.',
  usage:'추가 질문 사용 현황',step:(n:number,done:boolean,active:boolean)=>`${n}번째 질문 · ${done?'답변 완료':active?'지금 질문하기':'남은 질문'}`,
  archived:(n:number,count:number)=>`이전 대화 ${n} · 답변 ${count}개`,question:'나의 질문',answer:advisor+'의 답변',uncounted:'추가 질문 횟수에서 제외했어요.',newReading:'새 상담 범위 확인하기',
  continueTitle:'새 대화에서 이어가는 편이 정확해요',continueHint:'상담 맥락이 길어져 이전 대화는 읽기 전용으로 보관할게요. 남은 추가 질문 횟수와 작성한 질문은 그대로 이어집니다.',continueButton:'새 대화에서 이어가기',continueBusy:'새 대화를 준비하고 있어요',
  composeTitle:(n:number)=>`${n}번째 추가 질문을 들려주세요`,composeIntro:'이번 상담에서 궁금한 점을 모두 짚어보세요. 답변을 받은 뒤에도 남은 질문을 계속 이어갈 수 있어요.',suggestionsLabel:'추가 질문 시작 문장',suggestions:['방금 설명한 흐름에서 제가 먼저 바꿔볼 행동은 무엇인가요?','말해준 선택 기준을 제 상황에 적용하는 예를 더 들어줄 수 있나요?','이번 상담에서 특히 주의하라고 한 부분을 조금 더 설명해 주세요.'],
  input:advisor+'에게 이어서 묻기',placeholder:'결과에서 궁금했던 부분과 지금 상황을 함께 적어주세요.',scope:'다른 고민도 물어볼 수 있어요. 저장된 상담 근거로 답하기 어렵거나 새 계산이 필요하면 먼저 안내해요. 의미 확인과 정보 보충은 횟수에서 제외해요.',
  send:'질문 보내기',busy:'답변을 정리하고 있어요',retry:'같은 질문 다시 확인하기',waiting:'기존 상담을 살펴보며 답변을 정리하고 있어요.',error:'답변을 확인하지 못했어요. 같은 질문으로 다시 확인해 주세요.',continueError:'새 대화를 준비하지 못했어요. 기존 상담은 그대로 보관되어 있어요.',
  supportBefore:'잘못된 답변의 정정·결제·이용권·결과 열람 문제는 남은 횟수와 관계없이 ',support:'지원 문의',supportAfter:'로 알려 주세요.',
  // 2-7 이어 묻기 추천: 누르면 그 질문으로 바로 보낸다(추가 질문 1회 사용).
  quickTitle:advisor+'에게 이어서 묻기',quickLabel:'이번 상담에서 이어 물어볼 질문',quickGo:'바로 묻기',quickHint:'누르면 그 질문으로 바로 답을 받아요 · 추가 질문 1회를 써요',quickOwn:'직접 적어서 묻기',
 };
 const t=labels[locale],common=nativeSymbolicCopy(locale),state=resultStateCopy(locale);
 return {
  title:t.title,entryTitle:t.title,entryLink:t.title,history:t.history,count:(n:number,total:number)=>`${t.remaining} · ${n} / ${total}`,complete:common.complete,
  usage:t.remaining,step:(n:number,done:boolean,active:boolean)=>`${n} · ${done?common.saved:active?common.question:t.remaining}`,
  archived:(n:number,count:number)=>`${t.history} ${n} · ${common.answer} (${count})`,question:common.question,answer:common.answer,uncounted:t.uncounted,newReading:common.other,
  continueTitle:t.continueThread,continueHint:t.continueHint,continueButton:t.continueThread,continueBusy:common.busy,
  composeTitle:(n:number)=>`${t.title} · ${n}`,composeIntro:'',suggestionsLabel:'',suggestions:[],input:common.question,placeholder:common.questionHint,scope:t.scope,
  send:common.followupSubmit,busy:common.busy,retry:state.retry,waiting:common.busy,error:common.error,continueError:common.error,supportBefore:'',support:t.support,supportAfter:'',
  // Suggestions are Korean-only (the server never offers them for other locales); the keys keep one shape.
  quickTitle:t.title,quickLabel:t.title,quickGo:common.followupSubmit,quickHint:'',quickOwn:common.question,
 };
}
