import type {ReadingLocale} from './fortune/reading-locale';

// This support reply is saved with the order and must use its purchase language.
export const blockedFollowupNotice:Record<ReadingLocale,string>={
  ko:'이 질문에는 안전하게 답하기 어려워요. 다른 질문으로 상담을 이어갈 수 있어요.',
  en:'I can’t safely answer this question. You can continue the reading with a different question.',
  ja:'この質問には安全にお答えすることが難しいです。別の質問で相談を続けられます。',
  'zh-CN':'这个问题我很难安全地回答。你可以换个问题，继续这次咨询。',
  'zh-TW':'這個問題我很難安全地回答。你可以換個問題，繼續這次諮詢。',
  vi:'Mình khó có thể trả lời câu hỏi này một cách an toàn. Bạn có thể tiếp tục buổi tư vấn bằng một câu hỏi khác.',
  hi:'इस सवाल का सुरक्षित जवाब देना मेरे लिए मुश्किल है। आप कोई दूसरा सवाल पूछकर बातचीत जारी रख सकते हैं।',
  es:'No puedo responder a esta pregunta de forma segura. Puedes continuar la consulta con otra pregunta.',
  fr:'Je ne peux pas répondre à cette question en toute sécurité. Tu peux poursuivre la consultation avec une autre question.',
  de:'Diese Frage kann ich nicht sicher beantworten. Du kannst die Beratung mit einer anderen Frage fortsetzen.',
  nl:'Ik kan deze vraag niet op een veilige manier beantwoorden. Je kunt het gesprek voortzetten met een andere vraag.',
  ms:'Saya sukar menjawab soalan ini dengan selamat. Anda boleh meneruskan sesi ini dengan soalan lain.',
};
