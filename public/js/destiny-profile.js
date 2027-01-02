/* ═══════════════════════════════════════════════════════════════
   Destiny Profile Manager  ·  v1.0
   Deep Space & Sacred Gold — 생년월일 & 장소 기반 시차 보정 프로필
   Namespace: FORTUNE_APP_USER_PROFILES
   CustomEvent: 'destinyProfileChanged' → 사주 엔진 자동 연동
═══════════════════════════════════════════════════════════════ */
(function() {
  'use strict';

  /* 출생지 드롭다운에서 저장된 좌표에 '가장 가까운' 도시 옵션을 선택한다.
     모든 한국 도시가 option.value='Asia/Seoul'로 동일하고, 인접 도시(예: 대구 128.60°E·부산 129.08°E)는
     경도 차가 1도 미만이라, 과거의 "경도차<1도 첫 매칭"은 목록에서 앞선 도시로 오선택됐다(대구 선택→부산).
     tz가 일치하는 옵션 중 경도(+위도) 거리가 최소인 옵션을 고르므로 특정 도시 하드코딩 없이 전 지역이 정확히 복원된다. */
  function _dpSelectBirthPlaceOption(countrySel, tz, lng, lat) {
    if (!countrySel || !tz) return false;
    var targetLng = Number(lng);
    var hasLng = isFinite(targetLng);
    var targetLat = Number(lat);
    var hasLat = isFinite(targetLat);
    var bestIdx = -1;
    var bestScore = Infinity;
    var tzFallbackIdx = -1;
    for (var i = 0; i < countrySel.options.length; i++) {
      var opt = countrySel.options[i];
      if (opt.value !== tz) continue;
      if (tzFallbackIdx < 0) tzFallbackIdx = i;
      if (!hasLng) continue;
      var optLng = parseFloat(opt.getAttribute('data-long'));
      if (!isFinite(optLng)) continue;
      var score = Math.abs(optLng - targetLng);
      if (hasLat) {
        var optLat = parseFloat(opt.getAttribute('data-lat'));
        if (isFinite(optLat)) score += Math.abs(optLat - targetLat);
      }
      if (score < bestScore) { bestScore = score; bestIdx = i; }
    }
    var chosen = bestIdx >= 0 ? bestIdx : tzFallbackIdx;
    if (chosen < 0) return false;
    countrySel.selectedIndex = chosen;
    try { countrySel.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
    if (typeof window._cdSyncBirthCountryDisplay === 'function') window._cdSyncBirthCountryDisplay();
    return true;
  }

  /* ── 스토리지 키 ── */
  var NS       = 'FORTUNE_APP_USER_PROFILES';
  var KEY_LIST = NS + '.list';
  var KEY_CURR = NS + '.current';
  var KEY_SCOPE_HINT  = NS + '.scope';
  var KEY_LEGACY_OWNER = NS + '.legacyOwner';
  var KEY_LIST_PREFIX = NS + '.list::';
  var KEY_CURR_PREFIX = NS + '.current::';
  var KEY_META_PREFIX = NS + '.meta::';
  var KEY_POLICY_PREFIX = NS + '.policy::';
  var PROFILE_POLICY_TTL_MS = 10 * 60 * 1000;
  var _dpScopedStorageReadyScope = '';
  var _dpProfileMemoryScope = '';
  var _dpProfiles = [];
  var _dpCurrentId = '';
  /* 2026-10-11: 프로필 카드 추가·수정·삭제는 무료이고 개수 상한이 없다(서버 정본
     worker/lib/profile-card-mutation-policy.js). featureKey 는 정책 변경 전에 결제된 요청을
     모바일 복귀로 마저 끝낼 때 서버 요청 본문에만 싣는다. */
  var PROFILE_CARD_MANAGE_FEATURE_KEY = 'profile-card-manage';
  var DP_PROFILE_DELETE_GATE_MARKER = 'profile-delete-confirm-gate-v20261011-free';
  var ACTIVE_PROFILE_CACHE_KEY = 'code-destiny.activeProfileCache.v1';
  var ACTIVE_PROFILE_ID_KEY = 'code-destiny.activeProfileId';
  var GUEST_PROFILE_KEY = 'codeDestiny:guestProfile';
  var _dpProfileMenuLastTouchAt = 0;
  var _dpProfileMenuPointerHandledAt = 0;
  var _dpProfileMenuSyntheticEvent = false;
  /* 추가와 수정이 같은 폼·저장 버튼을 공유하므로, 지금이 어느 쪽인지는 이 플래그 하나로만 정한다.
     "현재 프로필이 있는가"로 유도하면 카드가 1장이라도 있는 순간 영구 수정 모드가 되어
     추가 진입점이 사라진다(fd25c7cd9 회귀). 비어 있으면 생성, 값이 있으면 그 id를 수정한다. */
  var _dpProfileEditTargetId = '';
  var DP_TEXT_TRANSLATIONS = {
    ko: {
      lifeCalibrationNudge: '한 걸음 더: 지난 좋았던 해·힘들었던 해 남기기',
      apiCooldown: '서버 응답이 불안정하여 잠시 대기 중입니다. 잠시 후 다시 시도해 주세요.',
      apiConnectionFailed: 'API 연결에 실패했습니다. 잠시 후 다시 시도해 주세요.',
      networkError: '네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.',
      passAppliedOverlay: '이용권이 적용되었습니다.\n이번 콘텐츠는 보유한 이용권으로 무료 이용됩니다.\n추가 결제 없이 바로 열어드릴게요.',
      monthlyAppliedOverlay: '월정석 사용이 완료되었습니다.\n보유한 월정석으로 이번 콘텐츠를 이용합니다.\n바로 열어드릴게요.',
      paymentCompleteOverlay: '결제가 완료되었습니다.\n콘텐츠를 여는 중입니다.\n잠시만 기다려 주세요.',
      // 단건 결제 리다이렉트 복귀(모바일·카카오페이 새 탭) 전용. {method} 는 결제수단 이름.
      // 🔴 복귀 단계는 아무것도 자동으로 열지 않으므로 paymentCompleteOverlay("여는 중")를 쓰지 않는다.
      directResumeConfirming: '{method} 결제 결과를 확인하고 열람 권한을 저장하고 있어요.\n중복 결제를 시도하지 말아 주세요.',
      directResumeConfirmingGeneric: '결제 결과를 확인하고 열람 권한을 저장하고 있어요.\n중복 결제를 시도하지 말아 주세요.',
      directResumePending: '결제 상태와 열람 권한을 확인하고 있어요.\n확인이 끝나면 상담을 이어갑니다.',
      directResumeComplete: '{method} 결제가 확인되었습니다.\n콘텐츠를 다시 누르면 추가 결제 없이 바로 열립니다.',
      directResumeCompleteGeneric: '결제가 확인되었습니다.\n콘텐츠를 다시 누르면 추가 결제 없이 바로 열립니다.',
      // 자동 재개가 없거나 실패했을 때 남는 지속 카드. 사용자가 누를 때까지 사라지지 않는다 —
      // 4초 안내는 복귀 직후 화면을 보고 있지 않은 사용자에게는 없는 것과 같았다.
      directResumeCardTitle: '결제가 완료되었습니다',
      directResumeRecoveryTitle: "결제 상태를 확인하고 있어요",
      directResumeConsultationUnconfirmedTitle: "결제는 확인됐지만 상담을 바로 열지 못했어요",
      directResumeConsultationUnconfirmedDesc: "다시 결제하지 말고 같은 주문을 다시 확인해 주세요.",
      directResumeRecoveryOpen: "같은 주문 다시 확인하기",
      directResumeCardDesc: '추가 결제 없이 바로 열 수 있어요.',
      directResumeCardOpen: '「{feature}」 지금 열기',
      directResumeCardOpenGeneric: '지금 열기',
      directResumeCardDismiss: '닫기',
      directStatusLibrary: '보관함에서 확인하기',
      directStatusRetryingTitle: '상담을 이어서 준비하고 있어요',
      directStatusRetryingDesc: '다시 결제하지 않아도 돼요. 완성되면 보관함에 저장돼요.',
      directStatusFailedTitle: '상담을 끝까지 만들지 못했어요',
      directStatusFailedDesc: '다시 결제하지 않아도 돼요. 화면의 안내나 보관함에서 이어서 확인해 주세요.',
      directStatusRefundingTitle: '결제를 되돌리고 있어요',
      directStatusRefundedTitle: '환불이 완료됐어요',
      directStatusRefundedDesc: '같은 주문의 처리 내역은 보관함에서 확인할 수 있어요.',
      directStatusRefundingDesc: '상담을 완성하지 못해 환불을 진행하고 있어요. 처리 상태는 보관함에서 확인할 수 있어요.',
      directStatusCancelledTitle: '결제를 취소했어요',
      directStatusCancelledDesc: '천천히 골라도 괜찮아요. 따뜻한 차 한 잔 준비해 둘게요.',
      directStatusCancelledYeongnyangiDesc: '영냥이는 여기서 기다릴게요. 편할 때 다시 와요.',
      directStatusPaymentFailedTitle: '결제가 완료되지 않았어요',
      directStatusSupportCode: '문의 코드: {code}',
      // 프로필 선택 지급(출생 기반 전환 전 주문의 지급 보류 해소). {name} 은 프로필 이름.
      birthClaimTitle: '결제한 콘텐츠를 열 프로필을 골라 주세요',
      birthClaimDesc: '결제는 확인됐어요. 고른 프로필의 생년월일로 열람 권한을 드려요. 다시 결제하지 않아도 돼요.',
      birthClaimPickPartner: '상대 프로필도 골라 주세요.',
      birthClaimNoProfile: '저장된 프로필이 없어요. 프로필을 먼저 저장한 뒤 다시 들어와 주세요.',
      birthClaimConfirm: '「{name}」 프로필의 생년월일로 열람 권한을 적용할까요?\n적용한 뒤에는 바꿀 수 없어요.',
      birthClaimDone: '선택한 프로필로 열람 권한을 적용했어요.',
      birthClaimFailed: '열람 권한을 적용하지 못했어요. 잠시 후 다시 시도해 주세요.',
      directResumeFailed: '{method} 결제를 마치지 못했어요. 필요하면 다시 시도하거나 다른 결제 수단을 이용해 주세요.',
      directResumeFailedGeneric: '결제를 마치지 못했어요. 필요하면 다시 시도하거나 다른 결제 수단을 이용해 주세요.',
      directResumeError: '결제 상태를 확인하지 못했어요.\n다시 확인하기를 눌러 같은 주문으로 이어가 주세요.',
      subscriptionIncluded: '이용권으로 추가 결제 없이 이용합니다.',
      serviceTermDisclaimer: '결제 완료 후 즉시 서비스가 제공됩니다. 구매한 서비스는 결제가 확인되는 순간부터 이용이 시작됩니다.',
      openProfileList: '프로필 목록 열기',
      profileCardManage: '프로필 카드 관리',
      loginRequiredConfirm: '🔒 프로필 카드는 로그인 후에만 생성할 수 있습니다.\n로그인 페이지로 이동할까요?',
      close: '닫기',
      profileAddNew: '＋ 새 프로필 카드',
      profileAddNewAria: '새 프로필 카드 추가',
      profileSaveEdit: '프로필 카드 수정',
      profileSaveCreate: '프로필 카드 생성',
      profileSaveFirst: '이 정보를 나의 운명 카드에 저장',
      profileEditingNotice: '✎ 선택한 카드를 수정하는 중입니다 · 새로 만들려면 [＋ 새 프로필 카드]를 눌러 주세요',
      profileEditBirthLockNotice: '생년월일·시각·양음력·성별을 바꾸면 이 카드로 열어 둔 결과가 잠길 수 있습니다. 원래 출생정보로 되돌리면 다시 열립니다.',
      profileEditConfirm: '이 카드의 정보를 수정할까요?\n생년월일·시각·성별·출생지를 다시 확인해 주세요.',
      profileCreateConfirm: '새 프로필 카드를 만들까요?\n생년월일·시각·성별·출생지를 다시 확인해 주세요.',
      profileEditAria: '프로필 카드 수정',
      profileDeleteAria: '프로필 카드 삭제',
      profileEmptyTitle: '아직 저장된 프로필 카드가 없어요.',
      profileEmptyHint: '생년월일과 태어난 시각을 입력해 첫 카드를 만들어 보세요.',
      levelRewardGuest: '레벨 보상 · 로그인 후 지급',
    },
    en: {
      lifeCalibrationNudge: 'One more step: note your good and hard years',
      apiCooldown: 'The server response is unstable, so we are waiting briefly. Please try again soon.',
      apiConnectionFailed: 'API connection failed. Please try again soon.',
      networkError: 'A network error occurred. Please try again soon.',
      passAppliedOverlay: 'Your pass has been applied.\nThis content is free with your current pass.\nIt will open without any extra payment.',
      monthlyAppliedOverlay: 'Your Moonstones have been used.\nThis content is unlocked with your Moonstones.\nOpening it now.',
      paymentCompleteOverlay: 'Payment complete.\nOpening your content now.\nPlease wait a moment.',
      directResumeConfirming: 'Confirming your {method} payment and saving your access.\nPlease do not pay again.',
      directResumeConfirmingGeneric: 'Confirming your payment and saving your access.\nPlease do not pay again.',
      directResumePending: 'We are checking your payment and access.\nYour consultation will resume once confirmed.',
      directResumeComplete: 'Your {method} payment is confirmed.\nTap the content again to open it with no extra charge.',
      directResumeCompleteGeneric: 'Your payment is confirmed.\nTap the content again to open it with no extra charge.',
      directResumeCardTitle: 'Payment complete',
      directResumeRecoveryTitle: "Checking your payment",
      directResumeConsultationUnconfirmedTitle: "Your payment is confirmed, but we could not open the reading",
      directResumeConsultationUnconfirmedDesc: "Check the same order again without making another payment.",
      directResumeRecoveryOpen: "Check this order again",
      directResumeCardDesc: 'You can open it right away at no extra charge.',
      directResumeCardOpen: 'Open “{feature}” now',
      directResumeCardOpenGeneric: 'Open now',
      directResumeCardDismiss: 'Close',
      directStatusLibrary: 'Check your library',
      directStatusRetryingTitle: 'We are continuing your consultation',
      directStatusRetryingDesc: 'You do not need to pay again. It will be saved in your library when complete.',
      directStatusFailedTitle: 'We could not finish your consultation',
      directStatusFailedDesc: 'You do not need to pay again. Follow the on-screen guidance or check your library to continue.',
      directStatusRefundingTitle: 'Your payment is being refunded',
      directStatusRefundedTitle: 'Your refund is complete',
      directStatusRefundedDesc: 'Check the order status in your library.',
      directStatusRefundingDesc: 'We could not complete your consultation and are processing a refund. Check its status in your library.',
      directStatusCancelledTitle: 'Payment cancelled',
      directStatusCancelledDesc: 'You were not charged. You can try again whenever you are ready.',
      directStatusPaymentFailedTitle: 'Payment was not completed',
      directStatusSupportCode: 'Support code: {code}',
      birthClaimTitle: 'Choose a profile for your purchase',
      birthClaimDesc: 'Your payment is confirmed. Access is granted for the birth date of the profile you choose. No need to pay again.',
      birthClaimPickPartner: 'Now choose the partner profile.',
      birthClaimNoProfile: 'No saved profiles yet. Save a profile first, then come back.',
      birthClaimConfirm: 'Apply access using the birth date of “{name}”?\nThis cannot be changed later.',
      birthClaimDone: 'Access applied to the selected profile.',
      birthClaimFailed: 'Could not apply access. Please try again shortly.',
      directResumeFailed: 'Your {method} payment did not finish. Try again or use another payment method if you need to.',
      directResumeFailedGeneric: 'Your payment did not finish. Try again or use another payment method if you need to.',
      directResumeError: 'We could not confirm your payment status.\nSelect Check again to resume the same order.',
      subscriptionIncluded: 'Using your pass with no additional payment.',
      serviceTermDisclaimer: 'The service is provided immediately upon payment completion. Your purchased service begins the moment payment is confirmed.',
      openProfileList: 'Open profile list',
      profileCardManage: 'Manage profile cards',
      loginRequiredConfirm: '🔒 Profile cards can only be created after login.\nMove to the login page?',
      close: 'Close',
      profileAddNew: '＋ New profile card',
      profileAddNewAria: 'Add a new profile card',
      profileSaveEdit: 'Update profile card',
      profileSaveCreate: 'Create profile card',
      profileSaveFirst: 'Save this as my destiny card',
      profileEditingNotice: '✎ Editing the selected card — tap [＋ New profile card] to start a fresh one instead',
      profileEditBirthLockNotice: 'Changing the birth date, time, calendar type, or gender may lock results you unlocked with this card. Restoring the original birth details unlocks them again.',
      profileEditConfirm: 'Update this card?\nPlease double-check the birth date, time, gender, and birthplace.',
      profileCreateConfirm: 'Create a new profile card?\nPlease double-check the birth date, time, gender, and birthplace.',
      profileEditAria: 'Update this profile card',
      profileDeleteAria: 'Delete this profile card',
      profileEmptyTitle: "You don't have any profile cards yet.",
      profileEmptyHint: 'Enter your birth date and time to create your first one.',
      levelRewardGuest: 'Level rewards · granted after you sign in',
    },
    ja: {
      lifeCalibrationNudge: 'もう一歩：良かった年・大変だった年を残す',
      apiCooldown: 'サーバー応答が不安定なため、しばらく待機しています。少し後でもう一度お試しください。',
      apiConnectionFailed: 'API接続に失敗しました。少し後でもう一度お試しください。',
      networkError: 'ネットワークエラーが発生しました。少し後でもう一度お試しください。',
      passAppliedOverlay: '利用券が適用されました。\nこのコンテンツはお持ちの利用券で無料で利用できます。\n追加決済なしですぐに開きます。',
      monthlyAppliedOverlay: '月精石の使用が完了しました。\nこのコンテンツはお持ちの月精石で利用します。\nすぐに開きます。',
      paymentCompleteOverlay: '決済が完了しました。\nコンテンツを開いています。\n少々お待ちください。',
      directResumeConfirming: '{method}の決済結果を確認し、閲覧権限を保存しています。\n二重決済はしないでください。',
      directResumeConfirmingGeneric: '決済結果を確認し、閲覧権限を保存しています。\n二重決済はしないでください。',
      directResumePending: '決済状況と閲覧権限を確認しています。\n確認が終わると相談を再開します。',
      directResumeComplete: '{method}の決済が確認されました。\nコンテンツをもう一度押すと追加決済なしで開きます。',
      directResumeCompleteGeneric: '決済が確認されました。\nコンテンツをもう一度押すと追加決済なしで開きます。',
      directResumeCardTitle: '決済が完了しました',
      directResumeRecoveryTitle: "お支払いを確認しています",
      directResumeConsultationUnconfirmedTitle: "お支払いは確認できましたが、鑑定をすぐに開けませんでした",
      directResumeConsultationUnconfirmedDesc: "再度支払わずに、同じ注文をご確認ください。",
      directResumeRecoveryOpen: "同じ注文を再確認",
      directResumeCardDesc: '追加決済なしですぐに開けます。',
      directResumeCardOpen: '「{feature}」を今すぐ開く',
      directResumeCardOpenGeneric: '今すぐ開く',
      directResumeCardDismiss: '閉じる',
      directStatusLibrary: 'ライブラリで確認する',
      directStatusRetryingTitle: '相談を引き続き準備しています',
      directStatusRetryingDesc: '再度お支払いいただく必要はありません。完成するとライブラリに保存されます。',
      directStatusFailedTitle: '相談を最後まで作成できませんでした',
      directStatusFailedDesc: '再度お支払いいただく必要はありません。画面の案内やライブラリで続きをご確認ください。',
      directStatusRefundingTitle: '返金を進めています',
      directStatusRefundedTitle: '返金が完了しました',
      directStatusRefundedDesc: '同じ注文の処理状況はライブラリで確認できます。',
      directStatusRefundingDesc: '相談を完成できなかったため、返金を進めています。処理状況はライブラリで確認できます。',
      directStatusCancelledTitle: '決済をキャンセルしました',
      directStatusCancelledDesc: '決済されていません。必要なときにもう一度お進みください。',
      directStatusPaymentFailedTitle: '決済が完了しませんでした',
      directStatusSupportCode: 'お問い合わせコード：{code}',
      birthClaimTitle: '購入したコンテンツを開くプロフィールを選んでください',
      birthClaimDesc: '決済は確認済みです。選んだプロフィールの生年月日で閲覧権限を付与します。再度お支払いいただく必要はありません。',
      birthClaimPickPartner: 'お相手のプロフィールも選んでください。',
      birthClaimNoProfile: '保存されたプロフィールがありません。プロフィールを保存してから再度お越しください。',
      birthClaimConfirm: '「{name}」の生年月日で閲覧権限を適用しますか？\n適用後は変更できません。',
      birthClaimDone: '選んだプロフィールに閲覧権限を適用しました。',
      birthClaimFailed: '閲覧権限を適用できませんでした。しばらくしてから再度お試しください。',
      directResumeFailed: '{method}の決済を完了できませんでした。必要に応じてもう一度お試しいただくか、別のお支払い方法をご利用ください。',
      directResumeFailedGeneric: '決済を完了できませんでした。必要に応じてもう一度お試しいただくか、別のお支払い方法をご利用ください。',
      directResumeError: '決済状況を確認できませんでした。\n再確認ボタンから同じ注文で続けてください。',
      subscriptionIncluded: '利用券で追加決済なしに利用します。',
      serviceTermDisclaimer: '決済完了後、サービスが即座に提供されます。購入したサービスは、決済が確認された時点から利用が開始されます。',
      openProfileList: 'プロフィール一覧を開く',
      profileCardManage: 'プロフィールカード管理',
      loginRequiredConfirm: '🔒 プロフィールカードはログイン後にのみ作成できます。\nログインページへ移動しますか？',
      close: '閉じる',
      profileAddNew: '＋ 新しいカードを作る',
      profileAddNewAria: '新しいプロフィールカードを追加',
      profileSaveEdit: 'プロフィールカードを編集',
      profileSaveCreate: 'プロフィールカードを作成',
      profileSaveFirst: 'この情報を運命カードに保存',
      profileEditingNotice: '✎ 選択したカードを編集中です。新しく作るには［＋ 新しいカードを作る］をタップしてください',
      profileEditBirthLockNotice: '生年月日・時刻・暦（陽暦/陰暦）・性別を変えると、このカードで開いた結果がロックされる場合があります。元の出生情報に戻すと再び開きます。',
      profileEditConfirm: 'このカードの情報を更新しますか？\n生年月日・時刻・性別・出生地をもう一度ご確認ください。',
      profileCreateConfirm: '新しいプロフィールカードを作成しますか？\n生年月日・時刻・性別・出生地をもう一度ご確認ください。',
      profileEditAria: 'プロフィールカードを編集',
      profileDeleteAria: 'プロフィールカードを削除',
      profileEmptyTitle: '保存されたプロフィールカードはまだありません。',
      profileEmptyHint: '生年月日と出生時刻を入力して、最初のカードを作ってみましょう。',
      levelRewardGuest: 'レベル報酬 · ログイン後に付与',
    },
    'zh-CN': {
      lifeCalibrationNudge: '再走一步：记下顺利与艰难的年份',
      apiCooldown: '服务器响应不稳定，正在短暂等待。请稍后再试。',
      apiConnectionFailed: 'API 连接失败。请稍后再试。',
      networkError: '发生网络错误。请稍后再试。',
      passAppliedOverlay: '已应用使用券。\n本内容可使用当前持有的使用券免费查看。\n无需额外付款，将立即开启。',
      monthlyAppliedOverlay: '月精石使用完成。\n本内容将使用您持有的月精石。\n即将为您开启。',
      paymentCompleteOverlay: '支付完成。\n正在为您开启内容。\n请稍候。',
      directResumeConfirming: '正在确认{method}支付结果并保存访问权限。\n请勿重复支付。',
      directResumeConfirmingGeneric: '正在确认支付结果并保存访问权限。\n请勿重复支付。',
      directResumePending: '正在确认支付状态和访问权限。\n确认后将继续咨询。',
      directResumeComplete: '{method}支付已确认。\n再次点击内容即可直接打开，无需额外付费。',
      directResumeCompleteGeneric: '支付已确认。\n再次点击内容即可直接打开，无需额外付费。',
      directResumeCardTitle: '支付已完成',
      directResumeRecoveryTitle: "正在确认支付状态",
      directResumeConsultationUnconfirmedTitle: "已确认付款，但暂时无法打开解读",
      directResumeConsultationUnconfirmedDesc: "请重新查看同一订单，无需再次付款。",
      directResumeRecoveryOpen: "重新确认此订单",
      directResumeCardDesc: '无需额外付费，可以立即打开。',
      directResumeCardOpen: '立即打开「{feature}」',
      directResumeCardOpenGeneric: '立即打开',
      directResumeCardDismiss: '关闭',
      directStatusLibrary: '在记录库中查看',
      directStatusRetryingTitle: '正在继续准备您的咨询',
      directStatusRetryingDesc: '无需再次支付。完成后会保存到记录库。',
      directStatusFailedTitle: '未能完成您的咨询',
      directStatusFailedDesc: '无需再次支付。请按照页面提示或在记录库中查看后续处理。',
      directStatusRefundingTitle: '正在办理退款',
      directStatusRefundedTitle: '退款已完成',
      directStatusRefundedDesc: '您可以在记录库中查看该订单的处理情况。',
      directStatusRefundingDesc: '由于未能完成咨询，我们正在办理退款。您可以在记录库中查看处理状态。',
      directStatusCancelledTitle: '已取消支付',
      directStatusCancelledDesc: '未产生扣款。需要时可以重新操作。',
      directStatusPaymentFailedTitle: '支付未完成',
      directStatusSupportCode: '咨询代码：{code}',
      birthClaimTitle: '请选择用于打开已购内容的档案',
      birthClaimDesc: '付款已确认。将按所选档案的出生日期授予查看权限，无需再次付款。',
      birthClaimPickPartner: '请再选择对方的档案。',
      birthClaimNoProfile: '还没有保存的档案。请先保存档案后再回来。',
      birthClaimConfirm: '要按「{name}」的出生日期授予查看权限吗？\n授予后无法更改。',
      birthClaimDone: '已为所选档案授予查看权限。',
      birthClaimFailed: '未能授予查看权限，请稍后再试。',
      directResumeFailed: '{method}支付未能完成。如有需要，请重试或改用其他支付方式。',
      directResumeFailedGeneric: '支付未能完成。如有需要，请重试或改用其他支付方式。',
      directResumeError: '暂时无法确认支付状态。\n请点击再次确认，继续处理同一订单。',
      subscriptionIncluded: '使用券已生效，无需额外付款。',
      serviceTermDisclaimer: '付款完成后，服务将立即提供。购买的服务在付款确认的那一刻开始使用。',
      openProfileList: '打开个人资料列表',
      profileCardManage: '管理个人资料卡',
      loginRequiredConfirm: '🔒 个人资料卡只能在登录后创建。\n要前往登录页面吗？',
      close: '关闭',
      profileAddNew: '＋ 新建资料卡',
      profileAddNewAria: '新建个人资料卡',
      profileSaveEdit: '修改个人资料卡',
      profileSaveCreate: '创建个人资料卡',
      profileSaveFirst: '将此信息存为我的命运卡',
      profileEditingNotice: '✎ 正在编辑所选卡片 · 若要新建，请点击［＋ 新建资料卡］',
      profileEditBirthLockNotice: '修改出生日期、时辰、阴阳历或性别后，用这张卡片解锁的结果可能会被锁定。改回原来的出生信息即可重新解锁。',
      profileEditConfirm: '要修改这张卡片的信息吗？\n请再次确认出生日期、时辰、性别与出生地。',
      profileCreateConfirm: '要新建一张个人资料卡吗？\n请再次确认出生日期、时辰、性别与出生地。',
      profileEditAria: '修改个人资料卡',
      profileDeleteAria: '删除个人资料卡',
      profileEmptyTitle: '还没有已保存的个人资料卡。',
      profileEmptyHint: '输入出生日期与时辰，创建你的第一张卡片。',
      levelRewardGuest: '等级奖励 · 登录后发放',
    },
    'zh-TW': {
      lifeCalibrationNudge: '再走一步：記下順利與艱難的年份',
      apiCooldown: '伺服器回應不穩定，正在短暫等待。請稍後再試。',
      apiConnectionFailed: 'API 連線失敗。請稍後再試。',
      networkError: '發生網路錯誤。請稍後再試。',
      passAppliedOverlay: '已套用使用券。\n本內容可使用目前持有的使用券免費查看。\n無需額外付款，將立即開啟。',
      monthlyAppliedOverlay: '月精石使用完成。\n本內容將使用您持有的月精石。\n即將為您開啟。',
      paymentCompleteOverlay: '付款完成。\n正在為您開啟內容。\n請稍候。',
      directResumeConfirming: '正在確認{method}付款結果並儲存閱覽權限。\n請勿重複付款。',
      directResumeConfirmingGeneric: '正在確認付款結果並儲存閱覽權限。\n請勿重複付款。',
      directResumePending: '正在確認付款狀態與閱覽權限。\n確認後將繼續諮詢。',
      directResumeComplete: '{method}付款已確認。\n再次點擊內容即可直接開啟，無需額外付費。',
      directResumeCompleteGeneric: '付款已確認。\n再次點擊內容即可直接開啟，無需額外付費。',
      directResumeCardTitle: '付款已完成',
      directResumeRecoveryTitle: "正在確認付款狀態",
      directResumeConsultationUnconfirmedTitle: "已確認付款，但暫時無法開啟解讀",
      directResumeConsultationUnconfirmedDesc: "請重新查看同一筆訂單，無須再次付款。",
      directResumeRecoveryOpen: "重新確認此訂單",
      directResumeCardDesc: '無需額外付費，可以立即開啟。',
      directResumeCardOpen: '立即開啟「{feature}」',
      directResumeCardOpenGeneric: '立即開啟',
      directResumeCardDismiss: '關閉',
      directStatusLibrary: '在紀錄庫中查看',
      directStatusRetryingTitle: '正在繼續準備您的諮詢',
      directStatusRetryingDesc: '無需再次付款。完成後會儲存至紀錄庫。',
      directStatusFailedTitle: '未能完成您的諮詢',
      directStatusFailedDesc: '無需再次付款。請按照頁面提示或在紀錄庫中查看後續處理。',
      directStatusRefundingTitle: '正在辦理退款',
      directStatusRefundedTitle: '退款已完成',
      directStatusRefundedDesc: '您可以在紀錄庫中查看該訂單的處理情況。',
      directStatusRefundingDesc: '由於未能完成諮詢，我們正在辦理退款。您可以在紀錄庫中查看處理狀態。',
      directStatusCancelledTitle: '已取消付款',
      directStatusCancelledDesc: '未產生扣款。需要時可以重新操作。',
      directStatusPaymentFailedTitle: '付款未完成',
      directStatusSupportCode: '諮詢代碼：{code}',
      birthClaimTitle: '請選擇用於開啟已購內容的檔案',
      birthClaimDesc: '付款已確認。將依所選檔案的出生日期授予檢視權限，無需再次付款。',
      birthClaimPickPartner: '請再選擇對方的檔案。',
      birthClaimNoProfile: '尚無已儲存的檔案。請先儲存檔案後再回來。',
      birthClaimConfirm: '要依「{name}」的出生日期授予檢視權限嗎？\n授予後無法變更。',
      birthClaimDone: '已為所選檔案授予檢視權限。',
      birthClaimFailed: '未能授予檢視權限，請稍後再試。',
      directResumeFailed: '{method}付款未能完成。如有需要，請重試或改用其他付款方式。',
      directResumeFailedGeneric: '付款未能完成。如有需要，請重試或改用其他付款方式。',
      directResumeError: '暫時無法確認付款狀態。\n請點選再次確認，繼續處理同一訂單。',
      subscriptionIncluded: '使用券已生效，無需額外付款。',
      serviceTermDisclaimer: '付款完成後，服務將立即提供。購買的服務在付款確認的那一刻開始使用。',
      openProfileList: '開啟個人資料列表',
      profileCardManage: '管理個人資料卡',
      loginRequiredConfirm: '🔒 個人資料卡只能在登入後建立。\n要前往登入頁面嗎？',
      close: '關閉',
      profileAddNew: '＋ 新增命盤卡',
      profileAddNewAria: '新增個人資料卡',
      profileSaveEdit: '修改個人資料卡',
      profileSaveCreate: '建立個人資料卡',
      profileSaveFirst: '將此資訊存為我的命運卡',
      profileEditingNotice: '✎ 正在編輯所選卡片 · 若要新建，請點擊［＋ 新增命盤卡］',
      profileEditBirthLockNotice: '修改出生日期、時辰、陰陽曆或性別後，用這張卡片解鎖的結果可能會被鎖定。改回原本的出生資訊即可重新解鎖。',
      profileEditConfirm: '要修改這張卡片的資訊嗎？\n請再次確認出生日期、時辰、性別與出生地。',
      profileCreateConfirm: '要新增一張個人資料卡嗎？\n請再次確認出生日期、時辰、性別與出生地。',
      profileEditAria: '修改個人資料卡',
      profileDeleteAria: '刪除個人資料卡',
      profileEmptyTitle: '尚未有已儲存的個人資料卡。',
      profileEmptyHint: '輸入出生日期與時辰，建立你的第一張卡片。',
      levelRewardGuest: '等級獎勵 · 登入後發放',
    },
  };

  function _dpTextLang() {
    var lang = 'ko';
    try {
      if (typeof window !== 'undefined' && typeof window.cdGetCurrentLanguage === 'function') lang = window.cdGetCurrentLanguage();
      else if (typeof window !== 'undefined' && window.localStorage) lang = window.localStorage.getItem('cd_lang') || lang;
    } catch (_) {}
    lang = String(lang || 'ko').toLowerCase();
    if (lang === 'zh' || lang === 'zh-cn' || lang === 'zh-hans') return 'zh-CN';
    if (lang === 'zh-tw' || lang === 'zh-hant' || lang === 'zh-hk') return 'zh-TW';
    if (lang.indexOf('ja') === 0) return 'ja';
    if (lang.indexOf('en') === 0) return 'en';
    return 'ko';
  }

  function _dpText(key) {
    var table = DP_TEXT_TRANSLATIONS[_dpTextLang()] || DP_TEXT_TRANSLATIONS.en;
    return table[key] || DP_TEXT_TRANSLATIONS.en[key] || 'Translation pending';
  }

  function _dpReadAuthUser() {
    try {
      var raw = localStorage.getItem('fortune_auth_user') || '';
      var parsed = raw ? JSON.parse(raw) : null;
      var safe = _dpSanitizeAuthUser(parsed);
      if (!safe) return null;
      var normalized = JSON.stringify(safe);
      if (raw !== normalized) localStorage.setItem('fortune_auth_user', normalized);
      return safe;
    } catch (e) {
      return null;
    }
  }

  function _dpIsAuthRequiredResult(result) {
    var data = result && result.data && typeof result.data === 'object' ? result.data : {};
    var error = data.error && typeof data.error === 'object' ? data.error : {};
    var code = String(data.code || error.code || result && result.code || '').trim().toUpperCase();
    return Number(result && result.status || 0) === 401
      || code === 'AUTH_REQUIRED'
      || code === 'LOGIN_REQUIRED'
      || code === 'NOT_LOGGED_IN'
      || code === 'TOKEN_EXPIRED';
  }

  function _dpResolveIdScope(user) {
    var scopeRaw = user && (user.id || user.userId || user._id || user.uid);
    return String(scopeRaw || '').trim().toLowerCase();
  }

  function _dpIsActiveMembershipStatusValue(value) {
    var status = String(value || '').trim().toLowerCase();
    return status === 'active'
      || status === 'paid'
      || status === 'current'
      || status === 'subscribed'
      || status === 'trialing'
      || status === 'success'
      || status === 'registered'
      || status === 'registering'
      || status === 'enrolled'
      || status === 'enabled'
      || status === 'valid'
      || status === 'ok'
      || status === 'complete'
      || status === 'completed'
      || status === 'confirmed'
      || status === 'approved'
      || status === '\uB4F1\uB85D\uC911'
      || status === '\uC774\uC6A9\uC911'
      || status === '\uC720\uD6A8'
      || status === '\uC644\uB8CC';
  }

  function _dpHasFutureMembershipExpiry(value) {
    if (!value) return false;
    var expiresAt = new Date(value);
    return isFinite(expiresAt.getTime()) && expiresAt.getTime() > Date.now();
  }

  function _dpSanitizeAuthUser(user) {
    if (!user || typeof user !== 'object') return null;
    var safe = {};
    if (user.id) safe.id = String(user.id);
    if (user.userId) safe.userId = String(user.userId);
    if (user._id) safe._id = String(user._id);
    if (user.uid) safe.uid = String(user.uid);
    if (user.name) safe.name = String(user.name);
    if (user.email) safe.email = String(user.email);
    if (user.userEmail) safe.userEmail = String(user.userEmail);
    if (user.role) safe.role = String(user.role);
    if (user.plan) safe.plan = String(user.plan);
    if (typeof user.hasLocalAuth === 'boolean') safe.hasLocalAuth = user.hasLocalAuth;
    var points = Number(user.points);
    if (Number.isFinite(points) && points >= 0) safe.points = points;
    if (user.profileSubscription && typeof user.profileSubscription === 'object') {
      var tierValue = String(user.profileSubscription.tier || user.profileSubscription.passTier || user.profileSubscription.plan || user.profileSubscription.planId || user.profileSubscription.productId || user.plan || 'free');
      var activeValue = Boolean(
        user.profileSubscription.isActive
        || user.profileSubscription.isSubscribed
        || user.profileSubscription.active
        || user.profileSubscription.enabled
        || user.profileSubscription.valid
        || user.profileSubscription.registered
        || _dpIsActiveMembershipStatusValue(user.profileSubscription.status)
        || _dpIsActiveMembershipStatusValue(user.profileSubscription.subscriptionStatus)
        || _dpIsActiveMembershipStatusValue(user.profileSubscription.membershipStatus)
        || _dpIsActiveMembershipStatusValue(user.profileSubscription.lastBillingStatus)
        || _dpHasFutureMembershipExpiry(user.profileSubscription.expiresAt)
      );
      safe.profileSubscription = {
        tier: tierValue,
        isActive: activeValue,
        isSubscribed: activeValue,
        expiresAt: user.profileSubscription.expiresAt || null,
      };
      var passLimit = Number(user.profileSubscription.passLimit || user.profileSubscription.freeLimit || user.profileSubscription.maxFreeCoinLimit || user.profileSubscription.maxCoveredCoin);
      var tierKey = String(safe.profileSubscription.tier || '').toLowerCase();
      var policyPassLimit = tierKey.indexOf('vvip') >= 0 ? 100 : (tierKey.indexOf('premium') >= 0 ? 50 : (tierKey.indexOf('standard') >= 0 ? 30 : 0));
      if (policyPassLimit > 0) {
        safe.profileSubscription.passLimit = policyPassLimit;
        safe.profileSubscription.freeLimit = policyPassLimit;
        safe.profileSubscription.maxCoveredCoin = policyPassLimit;
      } else if (Number.isFinite(passLimit) && passLimit > 0) {
        safe.profileSubscription.passLimit = Math.floor(passLimit);
        safe.profileSubscription.freeLimit = Math.floor(passLimit);
        safe.profileSubscription.maxCoveredCoin = Math.floor(passLimit);
      }
      if (user.profileSubscription.passTier) safe.profileSubscription.passTier = String(user.profileSubscription.passTier);
      var profileLimit = _dpReadProfileLimitValue(user.profileSubscription);
      if (Number.isFinite(profileLimit) && profileLimit >= 0) safe.profileSubscription.profileLimit = Math.floor(profileLimit);
      if (user.profileSubscription.plan) safe.profileSubscription.plan = String(user.profileSubscription.plan);
      if (user.profileSubscription.planId) safe.profileSubscription.planId = String(user.profileSubscription.planId);
      if (user.profileSubscription.productId) safe.profileSubscription.productId = String(user.profileSubscription.productId);
      if (user.profileSubscription.status) safe.profileSubscription.status = String(user.profileSubscription.status);
    }
    if (user.profilePolicySnapshot && typeof user.profilePolicySnapshot === 'object') {
      var policySnapshot = _dpNormalizeProfilePolicySnapshot(user.profilePolicySnapshot, 'auth_user');
      if (policySnapshot) safe.profilePolicySnapshot = policySnapshot;
    }
    return Object.keys(safe).length ? safe : null;
  }

  function _dpWriteAuthUser(user) {
    try {
      var safe = _dpSanitizeAuthUser(user);
      if (!safe) {
        localStorage.removeItem('fortune_auth_user');
        return null;
      }
      localStorage.setItem('fortune_auth_user', JSON.stringify(safe));
      return safe;
    } catch (e) {
      return null;
    }
  }

  function _dpResolveProfileScope(user) {
    var scope = _dpResolveIdScope(user);
    if (!scope && typeof _dpSessionVerify !== 'undefined' && _dpSessionVerify && _dpSessionVerify.ok && _dpSessionVerify.userId) {
      scope = String(_dpSessionVerify.userId).trim().toLowerCase();
    }
    return scope || 'guest';
  }

  function _dpGetProfileScope() {
    return _dpResolveProfileScope(_dpReadAuthUser());
  }

  function _dpGetScopedListKey(scope) {
    return KEY_LIST_PREFIX + String(scope || 'guest');
  }

  function _dpGetScopedCurrentKey(scope) {
    return KEY_CURR_PREFIX + String(scope || 'guest');
  }

  /* "아직 서버에 못 보낸 전환" 을 재부팅 너머로 들고 가는 키. 선택을 영구히 우선하는 장치가 아니라
     미전송 쓰기를 완료시키는 장치다 — 서버가 확정 답변을 주면 즉시 비운다. */
  function _dpGetScopedPendingCurrentKey(scope) {
    return KEY_CURR_PREFIX + 'pending::' + String(scope || 'guest');
  }

  function _dpGetScopedMetaKey(scope) {
    return KEY_META_PREFIX + String(scope || 'guest');
  }

  function _dpGetScopedPolicyKey(scope) {
    return KEY_POLICY_PREFIX + String(scope || 'guest');
  }

  function _dpNormalizeProfilePolicySnapshot(snapshot, source) {
    if (!snapshot || typeof snapshot !== 'object') return null;
    var tier = _dpNormalizeTier(snapshot.tier || snapshot.passTier || snapshot.plan || 'free');
    var active = !!snapshot.isActive && tier !== 'free';
    var rawLimit = snapshot.maxProfileCount;
    if (rawLimit == null) rawLimit = snapshot.profileLimit;
    if (rawLimit == null) rawLimit = snapshot.maxProfiles;
    var resolvedLimit = _dpResolveProfileLimit(tier, rawLimit);
    if (!active) resolvedLimit = 1;
    var fetchedAt = Number(snapshot.fetchedAt);
    if (!isFinite(fetchedAt) || fetchedAt <= 0) fetchedAt = Date.now();
    var ttlMs = Number(snapshot.ttlMs);
    if (!isFinite(ttlMs) || ttlMs <= 0) ttlMs = PROFILE_POLICY_TTL_MS;
    return {
      tier: tier,
      isActive: active,
      profileLimit: resolvedLimit,
      maxProfileCount: resolvedLimit,
      unlimited: _dpIsUnlimitedProfileLimit(resolvedLimit),
      expiresAt: snapshot.expiresAt || null,
      fetchedAt: Math.floor(fetchedAt),
      ttlMs: Math.floor(ttlMs),
      source: String(snapshot.source || source || 'client')
    };
  }

  function _dpWriteProfilePolicySnapshot(scope, snapshot) {
    var normalized = _dpNormalizeProfilePolicySnapshot(snapshot, 'client');
    if (!normalized) return null;
    try {
      localStorage.setItem(_dpGetScopedPolicyKey(scope || _dpGetProfileScope()), JSON.stringify(normalized));
    } catch (e) {}
    return normalized;
  }

  function _dpReadProfilePolicySnapshot(scope) {
    var safeScope = String(scope || _dpGetProfileScope() || 'guest');
    try {
      var raw = localStorage.getItem(_dpGetScopedPolicyKey(safeScope)) || '';
      if (!raw) return null;
      var snapshot = _dpNormalizeProfilePolicySnapshot(JSON.parse(raw), 'cache');
      if (!snapshot) return null;
      if (Date.now() - snapshot.fetchedAt > snapshot.ttlMs) snapshot.stale = true;
      return snapshot;
    } catch (e) {
      try { localStorage.removeItem(_dpGetScopedPolicyKey(safeScope)); } catch (_) {}
      return null;
    }
  }

  function _dpApplyProfilePolicySnapshot(snapshot, source) {
    var normalized = _dpNormalizeProfilePolicySnapshot(snapshot, source);
    if (!normalized) return false;
    var scope = _dpGetProfileScope();
    _dpWriteProfilePolicySnapshot(scope, normalized);
    _dpSubTier = normalized.tier;
    _dpSubIsActive = normalized.isActive;
    _dpSubProfileLimit = normalized.maxProfileCount;
    _dpSubScope = scope;
    _dpWriteSubCache(normalized.tier, normalized.isActive, normalized.maxProfileCount, normalized.expiresAt);
    return true;
  }

  function _dpIsLoggedInScope(scope) {
    var safeScope = String(scope || _dpGetProfileScope() || 'guest').trim().toLowerCase();
    return !!safeScope && safeScope !== 'guest';
  }

  function _dpGetScopedActiveProfileIdKey(scope) {
    return ACTIVE_PROFILE_ID_KEY + '::' + String(scope || 'guest');
  }

  function _dpGetScopedActiveProfileCacheKey(scope) {
    return ACTIVE_PROFILE_CACHE_KEY + '::' + String(scope || 'guest');
  }

  function _dpGetAuthTokenCacheHint() {
    var token = '';
    try {
      token = String(_dpReadStoredAuthToken() || '').trim();
    } catch (e) {}
    if (!token) return '';
    return [token.length, token.slice(0, 8), token.slice(-16)].join(':');
  }

  function _dpReadStoredProfileState(scope) {
    var safeScope = String(scope || 'guest');
    try {
      var raw = localStorage.getItem(_dpGetScopedListKey(safeScope)) || '';
      var profiles = raw ? _dpNormalizeProfiles(JSON.parse(raw)) : [];
      var currentId = String(localStorage.getItem(_dpGetScopedCurrentKey(safeScope)) || '');
      return {
        profiles: profiles,
        currentId: _dpResolveCurrentIdFromProfiles(profiles, currentId)
      };
    } catch (e) {
      try {
        localStorage.removeItem(_dpGetScopedListKey(safeScope));
        localStorage.removeItem(_dpGetScopedCurrentKey(safeScope));
        localStorage.removeItem(_dpGetScopedMetaKey(safeScope));
      } catch (_) {}
      return { profiles: [], currentId: '' };
    }
  }

  /* "이 스코프는 서버 상태를 받아 저장한 적이 있다"를 판별한다.
     🔴 카드 0장은 "없음이 확정"이고, 저장분이 아예 없는 것은 "아직 모름"이다. 지금까지 저장 계층이
     둘을 구분하지 못해(_dpReadStoredProfileState 는 둘 다 profiles: [] 를 돌려준다) 카드가 0장인
     계정은 재진입·인증 이벤트마다 "아직 모름"으로 취급돼 **로딩 카드로 되돌아갔다.**
     메타 키는 _dpWriteStoredProfileState 가 성공적으로 상태를 쓸 때만 남으므로 그 구분이 이미
     저장돼 있다 — 새 저장 키를 만들지 않고 그것을 읽는다. */
  function _dpHasSyncedScopeState(scope) {
    try {
      return !!localStorage.getItem(_dpGetScopedMetaKey(String(scope || 'guest')));
    } catch (e) {
      return false;
    }
  }

  function _dpWriteStoredProfileState(scope, profiles, currentId) {
    var safeScope = String(scope || 'guest');
    try {
      var normalized = _dpNormalizeProfiles(profiles);
      var resolvedCurrentId = _dpResolveCurrentIdFromProfiles(normalized, currentId);
      localStorage.setItem(_dpGetScopedListKey(safeScope), JSON.stringify(normalized));
      localStorage.setItem(_dpGetScopedCurrentKey(safeScope), resolvedCurrentId);
      localStorage.setItem(_dpGetScopedMetaKey(safeScope), JSON.stringify({
        scope: safeScope,
        tokenHint: safeScope === 'guest' ? '' : _dpGetAuthTokenCacheHint(),
        savedAt: Date.now()
      }));
      localStorage.setItem(_dpGetScopedActiveProfileIdKey(safeScope), resolvedCurrentId);
      var active = _dpPickProfileFromPayload(normalized, resolvedCurrentId);
      if (active) {
        var activePayload = JSON.stringify(active);
        localStorage.setItem(_dpGetScopedActiveProfileCacheKey(safeScope), activePayload);
        try { sessionStorage.setItem(_dpGetScopedActiveProfileCacheKey(safeScope), activePayload); } catch (_) {}
      } else {
        localStorage.removeItem(_dpGetScopedActiveProfileCacheKey(safeScope));
        try { sessionStorage.removeItem(_dpGetScopedActiveProfileCacheKey(safeScope)); } catch (_) {}
      }
    } catch (e) {}
  }

  function _dpClearLegacyProfileStorage() {
    try {
      var directKeys = [KEY_LIST, KEY_CURR, KEY_SCOPE_HINT, KEY_LEGACY_OWNER];
      for (var i = 0; i < directKeys.length; i += 1) localStorage.removeItem(directKeys[i]);
    } catch (e) {}
  }

  function _dpClearGlobalProfileBridge() {
    /* 계정·스코프가 바뀌는 경계다. 편집 대상 id는 이전 계정의 것이므로 반드시 버린다. */
    _dpProfileEditTargetId = '';
    try {
      localStorage.removeItem(ACTIVE_PROFILE_ID_KEY);
      localStorage.removeItem(ACTIVE_PROFILE_CACHE_KEY);
      localStorage.removeItem('FORTUNE_APP_USER_PROFILE');
      localStorage.removeItem('FORTUNE_APP_VEDIC_PAYLOAD');
      localStorage.removeItem('OLYMPUS_ORACLE_PROFILE');
      sessionStorage.removeItem(ACTIVE_PROFILE_CACHE_KEY);
      sessionStorage.removeItem('FORTUNE_APP_USER_PROFILE');
      sessionStorage.removeItem('FORTUNE_APP_VEDIC_PAYLOAD');
      sessionStorage.removeItem('OLYMPUS_ORACLE_PROFILE');
    } catch (e) {}
  }

  function _dpToProfileInt(value, fallback) {
    var n = parseInt(value, 10);
    return isFinite(n) ? n : fallback;
  }

  function _dpHasValidProfileDate(year, month, day) {
    if (!isFinite(year) || !isFinite(month) || !isFinite(day)) return false;
    var dt = new Date(Date.UTC(year, month - 1, day));
    return dt.getUTCFullYear() === year && dt.getUTCMonth() + 1 === month && dt.getUTCDate() === day;
  }

  function _dpBuildProfileBirthDateValue(year, month, day) {
    year = _dpToProfileInt(year, NaN);
    month = _dpToProfileInt(month, NaN);
    day = _dpToProfileInt(day, NaN);
    if (!_dpHasValidProfileDate(year, month, day)) return '';
    return String(year).padStart(4, '0') + '-' + _dpPad2(month) + '-' + _dpPad2(day);
  }

  function _dpNormalizeBirthDateInputValue(value) {
    var raw = String(value || '').trim();
    if (!raw) return '';
    var digits = raw.replace(/\D/g, '');
    if (digits.length !== 8) return raw;
    return _dpBuildProfileBirthDateValue(digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)) || raw;
  }

  function _dpNormalizeProfile(profile) {
    if (!profile || typeof profile !== 'object') return null;
    var next = Object.assign({}, profile);
    var id = String(next.id || next.profileId || '').trim();
    if (id) {
      next.id = id;
      next.profileId = id;
    }

    var birth = next.birth && typeof next.birth === 'object' ? Object.assign({}, next.birth) : {};
    var dateText = typeof next.birthDate === 'string' ? next.birthDate : '';
    if (!dateText && typeof next.birthIso === 'string') dateText = String(next.birthIso).split(/[T\s]/)[0] || '';
    var parsedDate = null;
    if (dateText) {
      var dateParts = dateText.indexOf('-') >= 0 || dateText.indexOf('/') >= 0
        ? dateText.split(/[-/]/)
        : [dateText.slice(0, 4), dateText.slice(4, 6), dateText.slice(6, 8)];
      if (dateParts.length >= 3) {
        parsedDate = {
          year: _dpToProfileInt(dateParts[0], NaN),
          month: _dpToProfileInt(dateParts[1], NaN),
          day: _dpToProfileInt(dateParts[2], NaN)
        };
      }
    }

    var timeUnknown = typeof birth.timeUnknown === 'boolean' ? birth.timeUnknown : (next.timeUnknown === true || next.birthTimeUnknown === true);
    var timeText = typeof next.birthTime === 'string' ? next.birthTime : '';
    if (!timeText && typeof next.birthIso === 'string') {
      var isoTime = String(next.birthIso).split(/[T\s]/)[1] || '';
      if (isoTime) timeText = isoTime;
    }
    var parsedTime = null;
    if (timeText) {
      var timeParts = timeText.split(':');
      if (timeParts.length >= 2) {
        parsedTime = {
          hour: _dpToProfileInt(timeParts[0], NaN),
          minute: _dpToProfileInt(timeParts[1], NaN)
        };
      }
    }

    var year = _dpToProfileInt(birth.year != null ? birth.year : (next.birthYear != null ? next.birthYear : parsedDate && parsedDate.year), NaN);
    var month = _dpToProfileInt(birth.month != null ? birth.month : (next.birthMonth != null ? next.birthMonth : parsedDate && parsedDate.month), NaN);
    var day = _dpToProfileInt(birth.day != null ? birth.day : (next.birthDay != null ? next.birthDay : parsedDate && parsedDate.day), NaN);

    if (_dpHasValidProfileDate(year, month, day)) {
      var hour = _dpToProfileInt(birth.hour != null ? birth.hour : (next.birthHour != null ? next.birthHour : parsedTime && parsedTime.hour), null);
      var minute = _dpToProfileInt(birth.minute != null ? birth.minute : (next.birthMinute != null ? next.birthMinute : parsedTime && parsedTime.minute), null);
      if (hour < 0 || hour > 23) hour = null;
      if (minute < 0 || minute > 59) minute = null;
      var calType = String(birth.calType || next.calType || next.calendarType || 'solar').trim();
      if (calType !== 'lunar' && calType !== 'lunar_leap') calType = 'solar';

      next.birth = Object.assign({}, birth, {
        year: year,
        month: month,
        day: day,
        hour: timeUnknown ? null : hour,
        minute: timeUnknown ? null : minute,
        timeUnknown: timeUnknown,
        calType: calType
      });
      next.birthYear = year;
      next.birthMonth = month;
      next.birthDay = day;
      next.timeUnknown = next.birthTimeUnknown = timeUnknown;
      next.birthHour = timeUnknown ? null : hour;
      next.birthMinute = timeUnknown ? null : minute;
      next.calType = calType;
      next.birthDate = year + '-' + _dpPad2(month) + '-' + _dpPad2(day);
      next.birthTime = timeUnknown || hour == null || minute == null ? '' : _dpPad2(hour) + ':' + _dpPad2(minute);
      next.birthIso = next.birthDate + ' ' + next.birthTime;
    }

    return next;
  }

  function _dpNormalizeProfiles(profiles) {
    if (!Array.isArray(profiles)) return [];
    return profiles.map(_dpNormalizeProfile).filter(function(profile) {
      return profile && typeof profile === 'object';
    });
  }

  function _dpReadJsonStore(store, key) {
    try {
      var raw = store && store.getItem ? store.getItem(key) : '';
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function _dpPickProfileFromPayload(payload, requestedId) {
    if (!payload) return null;
    var targetId = String(requestedId || '').trim();
    if (Array.isArray(payload)) {
      var normalizedList = _dpNormalizeProfiles(payload);
      if (targetId) {
        for (var i = 0; i < normalizedList.length; i += 1) {
          if (_dpGetProfileId(normalizedList[i]) === targetId) return normalizedList[i];
        }
      }
      return normalizedList[0] || null;
    }
    if (typeof payload !== 'object') return null;
    var nested = payload.profile || payload.currentProfile || payload.destinyProfile || payload.payload;
    if (nested && nested !== payload) {
      var nestedProfile = _dpPickProfileFromPayload(nested, targetId);
      if (nestedProfile) return nestedProfile;
    }
    var normalized = _dpNormalizeProfile(payload);
    return normalized && (normalized.birth || normalized.birthDate || normalized.birthYear) ? normalized : null;
  }

  function _dpResolveCurrentProfileForSaju(profileId) {
    var requestedId = String(profileId || '').trim();
    var current = DPStorage.current();
    if (current && (!requestedId || _dpGetProfileId(current) === requestedId)) return current;

    var list = DPStorage.list();
    var listed = _dpPickProfileFromPayload(list, requestedId);
    if (listed) return listed;

    var scope = _dpGetProfileScope();
    var loggedIn = _dpIsLoggedInScope(scope);
    var cacheId = requestedId;
    try {
      cacheId = cacheId || String(localStorage.getItem(_dpGetScopedActiveProfileIdKey(scope)) || '').trim();
      if (!loggedIn) cacheId = cacheId || String(localStorage.getItem(ACTIVE_PROFILE_ID_KEY) || '').trim();
    } catch (e) {}

    var globalProfile = null;
    try {
      globalProfile = window.__cdCurrentDestinyProfile || window.__cdActiveBirthProfile || null;
    } catch (e2) {}
    var fromGlobal = _dpPickProfileFromPayload(globalProfile, cacheId);
    if (fromGlobal) return fromGlobal;

    var stores = [];
    try { stores.push(localStorage); } catch (e3) {}
    try { stores.push(sessionStorage); } catch (e4) {}
    var keys = loggedIn
      ? [_dpGetScopedActiveProfileCacheKey(scope)]
      : [_dpGetScopedActiveProfileCacheKey(scope), GUEST_PROFILE_KEY, ACTIVE_PROFILE_CACHE_KEY, 'FORTUNE_APP_USER_PROFILE', 'FORTUNE_APP_VEDIC_PAYLOAD', 'OLYMPUS_ORACLE_PROFILE'];
    for (var si = 0; si < stores.length; si += 1) {
      for (var ki = 0; ki < keys.length; ki += 1) {
        var cached = _dpPickProfileFromPayload(_dpReadJsonStore(stores[si], keys[ki]), cacheId);
        if (cached) return cached;
      }
    }
    return null;
  }

  function _dpResolveCurrentIdFromProfiles(profiles, currentId) {
    var requested = String(currentId || '').trim();
    if (requested) {
      for (var i = 0; i < profiles.length; i += 1) {
        var rowId = _dpGetProfileId(profiles[i]);
        if (rowId === requested) return rowId;
      }
    }
    return profiles.length ? _dpGetProfileId(profiles[0]) : '';
  }

  function _dpGetProfileId(profile) {
    return String((profile && (profile.id || profile.profileId)) || '').trim();
  }

  function _dpPublishCurrentProfile() {
    try {
      var current = DPStorage.current();
      if (current) window.__cdCurrentDestinyProfile = current;
      else delete window.__cdCurrentDestinyProfile;
      /* 이 전역이 "언제" 채워지는지는 소비처가 알 수 없다 — init()은 defer 스크립트라
         인라인 스크립트의 DOMContentLoaded 핸들러보다 늦게 돌 수 있고, 로그인 사용자는
         서버 동기화 뒤에야 카드가 생긴다. 그래서 공개 시점을 알리는 신호를 따로 쏜다.
         기존 'destinyProfileChanged'(사주·자미두수·숙요 엔진이 듣는다)를 재사용하지 않는 이유는,
         그쪽은 "사용자가 카드를 바꿨다"는 뜻이라 공개마다 쏘면 그 엔진들이 재분석을 돈다. */
      document.dispatchEvent(new CustomEvent('cd:profile-card-published', {
        detail: { profile: current || null }
      }));
    } catch (e) {}
  }

  function _dpSetProfileState(scope, profiles, currentId) {
    var nextScope = String(scope || 'guest');
    var activeScope = _dpGetProfileScope();
    if (nextScope !== activeScope) {
      if (_dpProfileMemoryScope !== activeScope) {
        _dpProfileMemoryScope = activeScope;
        _dpProfiles = [];
        _dpCurrentId = '';
        _dpPublishCurrentProfile();
      }
      _dpClearLegacyProfileStorage();
      return false;
    }
    _dpProfileMemoryScope = nextScope;
    _dpProfiles = _dpNormalizeProfiles(profiles);
    _dpCurrentId = _dpResolveCurrentIdFromProfiles(_dpProfiles, currentId);
    _dpClearLegacyProfileStorage();
    if (_dpIsLoggedInScope(nextScope)) _dpClearGlobalProfileBridge();
    _dpWriteStoredProfileState(nextScope, _dpProfiles, _dpCurrentId);
    _dpPublishCurrentProfile();
    return true;
  }

  function _dpEnsureScopedStorageReady() {
    var scope = _dpGetProfileScope();
    if (_dpScopedStorageReadyScope !== scope || _dpProfileMemoryScope !== scope) {
      _dpScopedStorageReadyScope = scope;
      _dpProfileMemoryScope = scope;
      var cached = _dpReadStoredProfileState(scope);
      _dpProfiles = cached.profiles;
      _dpCurrentId = cached.currentId;
      _dpPublishCurrentProfile();
    }
    _dpClearLegacyProfileStorage();

    return scope;
  }

  /* ──────────────────────────────────────────
     1. Storage Module
  ────────────────────────────────────────── */
  var DPStorage = {
    list: function() {
      _dpEnsureScopedStorageReady();
      return _dpProfiles.slice();
    },
    save: function(profiles) {
      var scope = _dpEnsureScopedStorageReady();
      _dpSetProfileState(scope, profiles, _dpCurrentId);
    },
    current: function() {
      try {
        _dpEnsureScopedStorageReady();
        var id = String(_dpCurrentId || '').trim();
        if (!id) return null;
        return _dpProfiles.find(function(p) { return _dpGetProfileId(p) === id; }) || null;
      } catch(e) { return null; }
    },
    setCurrent: function(id) {
      _dpEnsureScopedStorageReady();
      try {
        var scope = _dpEnsureScopedStorageReady();
        var baseCurrentId = _dpCurrentId;
        _dpCurrentId = _dpResolveCurrentIdFromProfiles(_dpProfiles, id || '');
        if (_dpCurrentId) _dpMarkPendingCurrentProfile(_dpCurrentId);
        _dpWriteStoredProfileState(scope, _dpProfiles, _dpCurrentId);
        _dpPublishCurrentProfile();
        _dpSetCurrentOnServerDebounced(_dpCurrentId, baseCurrentId);
      } catch(e) {}
    },
    add: function(profile) {
      var scope = _dpEnsureScopedStorageReady();
      var list = DPStorage.list();
      profile.id = 'dp_' + Date.now();
      profile.createdAt = new Date().toISOString();
      profile.ownerScope = scope;
      if (list.length === 0) DPStorage.setCurrent(profile.id);
      list.push(profile);
      DPStorage.save(list);
      return profile;
    },
    remove: function(id) {
      var scope = _dpEnsureScopedStorageReady();
      var targetId = String(id || '').trim();
      var list = DPStorage.list().filter(function(p) {
        return _dpGetProfileId(p) !== targetId;
      });
      _dpSetProfileState(scope, list, _dpCurrentId === targetId ? (list.length ? _dpGetProfileId(list[0]) : '') : _dpCurrentId);
    },
    update: function(id, patch) {
      var scope = _dpEnsureScopedStorageReady();
      var targetId = String(id || '').trim();
      var list = DPStorage.list().map(function(p) {
        return String((p && (p.id || p.profileId)) || '').trim() === targetId ? Object.assign({}, p, patch) : p;
      });
      _dpSetProfileState(scope, list, _dpCurrentId || id);
    }
  };

  /* ──────────────────────────────────────────
     1-S. 서버 동기화 (로그인 상태 전용)
     생년월일·출생시간·성별 정보는 운세 서비스 제공 목적에 한해 서버에 저장됩니다.
  ────────────────────────────────────────── */
  function _dpReadStoredAuthToken() {
    try {
      return localStorage.getItem('fortune_auth_token') || sessionStorage.getItem('fortune_auth_token') || '';
    } catch (e) {
      return '';
    }
  }

  function _dpGetAuthToken() {
    return _dpReadStoredAuthToken();
  }

  /* 앱(Capacitor) 런타임인가.
     앱은 https://localhost 출처에서 돌고 API 는 https://code-destiny.com 으로 나간다. */
  function _dpIsMobileAppRuntime() {
    /* 🔴 판별 정본은 js/core/app-context.js 하나다(docs/app-audit/APP_UIUX_SPEC.md §2). */
    try {
      var ctx = window.__cdAppContext;
      if (ctx && typeof ctx.isApp === 'function') return ctx.isApp();
    } catch (e) {}
    /* 정본 미로딩 폴백 — 정본과 같은 신호만 본다. `!!window.Capacitor` 로 넓히지 말 것(과대판정). */
    try {
      if (window.__CODE_DESTINY_RUNTIME_TARGET === 'mobile-app') return true;
      if (document.documentElement
        && document.documentElement.getAttribute('data-runtime-target') === 'mobile-app') return true;
      var cap = window.Capacitor;
      return !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
    } catch (e) {
      return false;
    }
  }

  function _dpBuildAuthHeaders(baseHeaders) {
    var headers = Object.assign({}, baseHeaders || {});
    /* 앱에서는 Authorization 을 직접 붙인다.
       웹은 index-inline-runtime.js 의 전역 fetch 패치가 "동일 출처 + /api/" 조건에서 토큰을 주입해 준다.
       앱은 출처(https://localhost)와 API(https://code-destiny.com)가 달라 그 조건이 거짓이고,
       세션 쿠키도 SameSite=Lax 라 교차 사이트로 전송되지 않는다 — 그래서 여기서 붙이지 않으면
       모든 프로필 호출이 게스트로 취급된다("로그인했는데 로그인 필요" 증상의 원인).
       후보 base 는 전부 자사 도메인(상대경로/localhost/code-destiny.com/워커)이라 유출 위험이 없다.
       웹 동작을 바꾸지 않기 위해 앱 런타임에서만 붙인다. */
    if (!headers.Authorization && !headers.authorization && _dpIsMobileAppRuntime()) {
      var token = _dpGetAuthToken();
      if (token) {
        headers.Authorization = 'Bearer ' + token;
        headers['X-Code-Destiny-Runtime'] = 'mobile-app';
      }
    }
    return headers;
  }

  /* 앱은 리프레시 쿠키를 받지도 보내지도 못한다(SameSite=Lax + https://localhost 출처).
     서버가 JSON 본문으로 내려준 리프레시 토큰을 여기서 헤더로 되돌려 보낸다.
     worker/routes/auth.js 의 APP_REFRESH_TOKEN_HEADER 와 짝을 이룬다. */
  var _DP_REFRESH_TOKEN_KEY = 'fortune_auth_refresh_token';

  function _dpBuildRefreshHeaders() {
    var headers = _dpBuildAuthHeaders();
    if (!_dpIsMobileAppRuntime()) return headers;
    try {
      var refreshToken = String(localStorage.getItem(_DP_REFRESH_TOKEN_KEY) || '').trim();
      if (refreshToken) headers['X-Code-Destiny-Refresh-Token'] = refreshToken;
    } catch (e) { /* 저장소 실패는 무시 — 쿠키 경로가 남아 있는 웹은 영향 없다 */ }
    return headers;
  }

  /* 서버는 갱신할 때마다 리프레시 토큰을 회전시킨다. 새 토큰을 갈아끼우지 않으면
     다음 갱신이 이미 회전된 토큰을 보내 재사용 탐지에 걸리고 전 세션이 폐기된다. */
  function _dpPersistAppRefreshToken(refreshToken) {
    if (!_dpIsMobileAppRuntime()) return;
    var token = String(refreshToken || '').trim();
    if (!token) return;
    try { localStorage.setItem(_DP_REFRESH_TOKEN_KEY, token); } catch (e) { /* noop */ }
  }

  var _DP_DEFAULT_API_WORKER_ORIGIN = 'https://code-destiny-web.bulegyung.workers.dev';
  var _DP_LOCAL_DEV_API_ORIGIN = '';
  var _DP_FETCH_TIMEOUT_MS = 20000;
  // 프로필 부트스트랩이 끊겼을 때 로딩 카드를 강제로 걷어내는 상한. 22s는 과도(스피너 오래 노출) —
  // 프로필 도착 즉시 렌더(인증검증 비대기)+서버 병렬화로 실제 로드가 빨라졌으므로 10s로 낮춘다.
  var PROFILE_LOADING_FAILSAFE_MS = 10000;
  var _dpRefreshSessionInFlight = null;
  var _dpApiInFlightGet = Object.create(null);
  var _dpApiCooldownUntil = Object.create(null);

  function _dpIsWorkerFallbackSafePath(pathname) {
    var path = String(pathname || '');
    if (!path || path.indexOf('/api/') !== 0) return false;
    if (path === '/api/auth/refresh' || path === '/api/auth/logout' || path === '/api/auth/login' || path === '/api/auth/register') {
      return false;
    }
    if (path.indexOf('/api/auth/oauth/') === 0) return false;
    if (path === '/api/auth/me') return true;
    if (path.indexOf('/api/profile') === 0) return true;
    return path.indexOf('/api/fortune/pig-coin/') === 0
      || path.indexOf('/api/billing/') === 0
      || path.indexOf('/api/payments/') === 0
      || path.indexOf('/api/subscription/') === 0;
  }

  function _dpIsWorkersDevHost(hostname) {
    var host = String(hostname || '').trim().toLowerCase();
    if (!host) return false;
    try {
      if (host.indexOf('://') >= 0) host = new URL(host).hostname.toLowerCase();
    } catch (_) {}
    return host === 'workers.dev' || host.slice(-12) === '.workers.dev';
  }

  function _dpIsLocalDevHost(hostname) {
    var host = String(hostname || '').trim().toLowerCase();
    if (!host) return false;
    try {
      if (host.indexOf('://') >= 0) host = new URL(host).hostname.toLowerCase();
    } catch (_) {}
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1';
  }

  function _dpNormalizeApiBase(rawBase) {
    var base = String(rawBase || '').trim();
    if (!base) return '';
    var normalized = base.replace(/\/+$/, '');
    try {
      var currentHost = (window && window.location && window.location.hostname) || '';
      if (_dpIsWorkersDevHost(normalized) && !_dpIsWorkersDevHost(currentHost)) return '';
    } catch (_) {}
    return normalized;
  }

  function _dpJoinApiUrl(base, pathname) {
    var path = String(pathname || '');
    if (path.charAt(0) !== '/') path = '/' + path;
    var normalizedBase = _dpNormalizeApiBase(base);
    return normalizedBase ? (normalizedBase + path) : path;
  }

  (function _dpSanitizeStoredApiBase() {
    try {
      var stored = String(localStorage.getItem('fortune_api_base_url') || '').trim();
      if (!stored) return;
      var normalized = _dpNormalizeApiBase(stored);
      if (!normalized) {
        localStorage.removeItem('fortune_api_base_url');
        return;
      }
      if (normalized !== stored) localStorage.setItem('fortune_api_base_url', normalized);
    } catch (_) {}
  })();

  // /api/me/* 는 워커에서 /api/auth/me/* 로 재작성돼 CSRF 동일출처 가드를 그대로 탄다. 비민감으로
  // 두면 아래 _dpBuildApiCandidates 가 저장된 base 를 상대경로보다 먼저 시도하고 workers.dev 폴백까지
  // 붙여, 교차출처 요청이 403 "Invalid auth request origin."으로 돌아왔다.
  function _dpIsAuthSensitivePath(pathname) {
    var path = String(pathname || '');
    return path.indexOf('/api/auth/') === 0
      || path.indexOf('/api/me/') === 0
      || path.indexOf('/api/user/') === 0
      || path.indexOf('/api/fortune/pig-coin/') === 0
      || path.indexOf('/api/billing/') === 0
      || path.indexOf('/api/payments/') === 0
      || path.indexOf('/api/subscription/') === 0;
  }

  function _dpShouldAllowWorkerFallback(pathname, options) {
    var opts = options || {};
    if (opts.allowWorkerFallback === true) return true;
    if (opts.allowWorkerFallback === false) return false;

    if (!_dpIsAuthSensitivePath(pathname)) return true;
    try {
      if (_dpIsWorkersDevHost(window.location.hostname || '')) return true;
    } catch (_) {}
    return _dpIsWorkerFallbackSafePath(pathname);
  }

  function _dpIsSameOriginBase(base) {
    var normalized = _dpNormalizeApiBase(base);
    if (!normalized) return true;
    try {
      return normalized === _dpNormalizeApiBase(window.location.origin || '');
    } catch (_) {
      return false;
    }
  }

  function _dpShouldTryRefresh(pathname, options) {
    var opts = options || {};
    if (opts.retryOn401 === false) return false;
    /* 🔴 쓰기는 기본적으로 401 재시도를 하지 않는다(결제 POST 재발사 위험). 절대값 대입이고 서버
       CAS 로 재실행이 흡수되는 **멱등 쓰기만** 호출부가 명시적으로 옵트인한다. 이 플래그를
       다른 비-GET 요청에 붙이지 말 것. 승인된 옵트인: /api/profile/current PATCH(절대값 대입),
       /api/billing/checkout(서버 prepare 가 {userId, idempotencyKey, paymentType} 멱등 업서트 —
       같은 키 재전송 = 같은 주문), /api/billing/confirm(서버 멱등 alreadyUnlocked — 401 로 버리면
       돈만 빠지고 지급이 안 되는 방향이라 재시도가 의무). coin-gate 는 옵트인 금지. */
    if (opts.refreshOn401 === true) return true;
    var path = String(pathname || '');
    if (!_dpIsAuthSensitivePath(path)) return false;
    if (path === '/api/auth/refresh') return false;
    if (path === '/api/auth/login') return false;
    if (path === '/api/auth/register') return false;
    if (path === '/api/auth/logout') return false;
    if (path === '/api/auth/oauth/complete') return false;
    return true;
  }

  function _dpBuildApiCandidates(pathname, options) {
    var path = String(pathname || '');
    if (path.charAt(0) !== '/') path = '/' + path;
    var opts = options || {};
    var authSensitive = _dpIsAuthSensitivePath(path);
    var allowWorkerFallback = _dpShouldAllowWorkerFallback(path, opts);
    var isLocalDevHost = false;
    try { isLocalDevHost = _dpIsLocalDevHost((window && window.location && window.location.hostname) || ''); } catch (_) {}

    var out = [];
    var seen = Object.create(null);

    function pushBase(rawBase) {
      var normalized = _dpNormalizeApiBase(rawBase);
      var url = _dpJoinApiUrl(normalized, path);
      if (seen[url]) return;
      seen[url] = true;
      out.push({ base: normalized, url: url });
    }

    if (authSensitive) {
      if (isLocalDevHost) {
        pushBase('');
        try { pushBase((window && window.location && window.location.origin) || ''); } catch (_) {}
        try { pushBase((window && window.__CD_API_BASE_URL) || ''); } catch (_) {}
        try { pushBase((window && window.CODE_DESTINY_API_BASE_URL) || ''); } catch (_) {}
        try { pushBase((window && window.__CF_PAGES_API_BASE_URL) || ''); } catch (_) {}
      }
      pushBase('');
      try { pushBase((window && window.location && window.location.origin) || ''); } catch (_) {}
      if (!isLocalDevHost) {
        try { pushBase(localStorage.getItem('fortune_api_base_url') || ''); } catch (_) {}
        try { pushBase((window && window.__CD_API_BASE_URL) || ''); } catch (_) {}
        try { pushBase((window && window.CODE_DESTINY_API_BASE_URL) || ''); } catch (_) {}
        try { pushBase((window && window.__CF_PAGES_API_BASE_URL) || ''); } catch (_) {}
      }
      if (allowWorkerFallback) pushBase(_DP_DEFAULT_API_WORKER_ORIGIN);
    } else {
      if (isLocalDevHost) {
        pushBase('');
        try { pushBase((window && window.location && window.location.origin) || ''); } catch (_) {}
        try { pushBase((window && window.__CD_API_BASE_URL) || ''); } catch (_) {}
        try { pushBase((window && window.CODE_DESTINY_API_BASE_URL) || ''); } catch (_) {}
        try { pushBase((window && window.__CF_PAGES_API_BASE_URL) || ''); } catch (_) {}
      } else {
        try { pushBase(localStorage.getItem('fortune_api_base_url') || ''); } catch (_) {}
      }
      try { pushBase((window && window.__CD_API_BASE_URL) || ''); } catch (_) {}
      try { pushBase((window && window.CODE_DESTINY_API_BASE_URL) || ''); } catch (_) {}
      try { pushBase((window && window.__CF_PAGES_API_BASE_URL) || ''); } catch (_) {}
      pushBase('');
      try { pushBase((window && window.location && window.location.origin) || ''); } catch (_) {}
      if (allowWorkerFallback) pushBase(_DP_DEFAULT_API_WORKER_ORIGIN);
    }

    return out.length ? out : [{ base: '', url: path }];
  }

  function _dpFetchWithTimeout(url, init, timeoutMs) {
    var ms = Number(timeoutMs);
    if (!isFinite(ms) || ms <= 0) ms = _DP_FETCH_TIMEOUT_MS;
    ms = Math.max(2000, Math.min(60000, Math.floor(ms)));

    if (typeof AbortController === 'undefined') {
      return fetch(url, init);
    }

    var controller = new AbortController();
    var requestInit = Object.assign({}, init || {}, { signal: controller.signal });
    var timeoutId = setTimeout(function() {
      try { controller.abort(); } catch (_) {}
    }, ms);

    return fetch(url, requestInit).finally(function() {
      clearTimeout(timeoutId);
    });
  }

  function _dpLooksLikeHtmlResponse(response, bodyText) {
    var contentType = '';
    try {
      contentType = String((response && response.headers && response.headers.get('Content-Type')) || '').toLowerCase();
    } catch (_) {}
    if (contentType.indexOf('text/html') >= 0) return true;

    var text = String(bodyText || '').trim().toLowerCase();
    if (!text) return false;
    return text.indexOf('<!doctype') === 0 || text.charAt(0) === '<';
  }

  function _dpRememberApiBase(base) {
    var normalized = _dpNormalizeApiBase(base);
    if (!normalized) {
      try {
        var currentIsWorkers = _dpIsWorkersDevHost((window && window.location && window.location.hostname) || '');
        if (!currentIsWorkers) localStorage.removeItem('fortune_api_base_url');
      } catch (_) {}
      return;
    }
    try { localStorage.setItem('fortune_api_base_url', normalized); } catch (_) {}
    try {
      window.CODE_DESTINY_API_BASE_URL = normalized;
      window.__CF_PAGES_API_BASE_URL = normalized;
      window.__CD_API_BASE_URL = normalized;
    } catch (_) {}
  }

  function _dpReadApiPayload(response) {
    return response.clone().json()
      .then(function(data) {
        return { data: data, text: '', parsed: true };
      })
      .catch(function() {
        return response.clone().text()
          .then(function(text) {
            return { data: null, text: text, parsed: false };
          })
          .catch(function() {
            return { data: null, text: '', parsed: false };
          });
      });
  }

  function _dpRefreshAuthSessionSilently(options) {
    var opts = options || {};
    if (_dpRefreshSessionInFlight) return _dpRefreshSessionInFlight;

    _dpRefreshSessionInFlight = (function() {
      var refreshCandidates = _dpBuildApiCandidates('/api/auth/refresh', {
        allowWorkerFallback: false,
        retryOn401: false,
      });

      function attempt(index) {
        if (index >= refreshCandidates.length) return Promise.resolve(false);

        var candidate = refreshCandidates[index];
        return _dpFetchWithTimeout(candidate.url, {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          /* /refresh 는 워커의 동일 출처 가드를 지난다(worker/routes/auth.js requiresSameOriginAuthGuard).
             앱은 교차 출처라 X-Code-Destiny-Runtime 헤더가 없으면 403 으로 막혀
             401 이후 자동 세션 갱신이 통째로 죽는다(isMobileAppAuthRequest 면제 조건).
             리프레시 토큰도 쿠키로 오지 않으므로 앱에서는 헤더로 실어 보낸다. */
          headers: _dpBuildRefreshHeaders(),
        }, opts.timeoutMs)
          .then(function(response) {
            if (!response.ok) {
              if (response.status >= 500 && index < refreshCandidates.length - 1) return attempt(index + 1);
              return false;
            }

            return response.json().catch(function() { return null; }).then(function(payload) {
              if (!payload || payload.ok !== true) return false;
              /* 앱은 이 토큰이 유일한 자격증명이다(쿠키가 오지 않는다) — 지우지 않고 갱신한다. */
              if (_dpIsMobileAppRuntime()) {
                if (payload.accessToken) {
                  try { localStorage.setItem('fortune_auth_token', String(payload.accessToken)); } catch (_) {}
                }
                _dpPersistAppRefreshToken(payload.refreshToken);
              } else {
                try { localStorage.removeItem('fortune_auth_token'); } catch (_) {}
              }
              if (payload && payload.user) _dpPersistSessionUser(payload.user);
              return true;
            });
          })
          .catch(function() {
            if (index < refreshCandidates.length - 1) return attempt(index + 1);
            return false;
          });
      }

      return attempt(0).finally(function() {
        _dpRefreshSessionInFlight = null;
      });
    })();

    return _dpRefreshSessionInFlight;
  }

  function _dpShouldDedupeGet(pathname, method) {
    if (String(method || '').toUpperCase() !== 'GET') return false;
    var path = String(pathname || '');
    return path.indexOf('/api/profile') === 0
      || path.indexOf('/api/subscription/me') === 0
      || path.indexOf('/api/fortune/pig-coin/profile-subscription/status') === 0
      || path.indexOf('/api/billing/balance') === 0
      || path.indexOf('/api/auth/me') === 0
      /* 정확히 일치만 — /equip(POST)·/character-preview 는 제외. renderMasterCard()가 연달아 불리면
         카드가 다시 마운트될 때마다 이 GET 을 새로 보낸다(이전 요청은 취소하지 않는다). 2026-10-31 장애 때
         한 브라우저가 같은 순간에 20개 가까이 보냈다 → in-flight 병합과 503 뒤 쿨다운으로 흡수한다. */
      || path === '/api/rpg/characters';
  }

  function _dpShouldApplyCooldown(pathname, method) {
    return _dpShouldDedupeGet(pathname, method);
  }

  function _dpCooldownKey(pathname) {
    return String(pathname || '').trim().toLowerCase();
  }

  function _dpReadCooldown(pathname) {
    var key = _dpCooldownKey(pathname);
    if (!key) return 0;
    return Number(_dpApiCooldownUntil[key] || 0);
  }

  function _dpMarkCooldown(pathname, status, looksHtml) {
    var key = _dpCooldownKey(pathname);
    if (!key) return;
    var code = Number(status || 0);
    var ms = 0;
    if (looksHtml) ms = 6000;
    else if (code === 0) ms = 3500;
    else if (code >= 503) ms = 5000;
    else if (code >= 500) ms = 2600;
    if (ms <= 0) return;
    _dpApiCooldownUntil[key] = Date.now() + ms;
  }

  function _dpClearCooldown(pathname) {
    var key = _dpCooldownKey(pathname);
    if (!key) return;
    delete _dpApiCooldownUntil[key];
  }

  function _dpIsTransientResult(result) {
    var status = Number(result && result.status || 0);
    return status === 0 || status === 503 || status === 504;
  }

  function _dpRunTransientRetry(operation, options, normalize) {
    var opts = options || {};
    var maxRetries = Math.max(0, Math.min(2, Number(opts.maxTransientRetries == null ? 2 : opts.maxTransientRetries)));
    var retryCount = 0;
    var delayMs = Math.max(150, Number(opts.transientRetryDelayMs || 700));

    function run() {
      return Promise.resolve().then(operation).then(function(raw) {
        return typeof normalize === 'function' ? normalize(raw) : raw;
      }, function(error) {
        return {
          ok: false,
          status: 0,
          data: {
            code: 'NETWORK_ERROR',
            message: _dpText('networkError'),
            error: String((error && error.message) || error || 'network_error'),
          },
          payload: {
            code: 'NETWORK_ERROR',
            message: _dpText('networkError'),
          },
          error: error,
        };
      }).then(function(result) {
        if (!opts.retryTransient || !_dpIsTransientResult(result) || retryCount >= maxRetries) return result;
        retryCount += 1;
        return new Promise(function(resolve) {
          setTimeout(resolve, delayMs * retryCount);
        }).then(run);
      });
    }

    return run();
  }

  function _dpClientSource(pathname) {
    return String(pathname || '').indexOf('/api/billing/coin-gate') === 0
      ? 'feature:coin-gate'
      : 'legacy:destiny-profile';
  }

  function _dpFetchJsonWithFallback(pathname, init, options) {
    var opts = options || {};
    var method = String(((init && init.method) || 'GET')).toUpperCase();
    var requestInit = Object.assign({}, init || {});
    requestInit.method = method;
    requestInit.credentials = 'include';
    if (!requestInit.cache) requestInit.cache = 'no-store';
    var traceHeaders = new Headers(requestInit.headers || {});
    if (!traceHeaders.has('X-Code-Destiny-Client')) traceHeaders.set('X-Code-Destiny-Client', _dpClientSource(pathname));
    requestInit.headers = traceHeaders;

    var cooldownEnabled = _dpShouldApplyCooldown(pathname, method);
    if (cooldownEnabled) {
      var cooldownUntil = _dpReadCooldown(pathname);
      if (cooldownUntil > Date.now()) {
        return Promise.resolve({
          ok: false,
          status: 503,
          data: {
            code: 'SERVICE_UNAVAILABLE',
            message: _dpText('apiCooldown')
          },
          response: null,
          base: '',
          url: _dpJoinApiUrl('', pathname),
          looksHtml: false,
        });
      }
    }

    var dedupeKey = _dpShouldDedupeGet(pathname, method) ? (method + ':' + String(pathname || '')) : '';
    if (dedupeKey && _dpApiInFlightGet[dedupeKey]) return _dpApiInFlightGet[dedupeKey];

    var candidates = _dpBuildApiCandidates(pathname, opts);
    var lastResult = null;

    function runRetryOnce(candidate) {
      return new Promise(function(resolve) {
        setTimeout(resolve, 180);
      }).then(function() {
        return _dpFetchWithTimeout(candidate.url, requestInit, opts.timeoutMs);
      });
    }

    function attempt(index) {
      if (index >= candidates.length) {
        return Promise.resolve(lastResult || {
          ok: false,
          status: 503,
          data: { message: _dpText('apiConnectionFailed') },
          response: null,
          base: '',
          url: _dpJoinApiUrl('', pathname),
          looksHtml: false,
        });
      }

      var candidate = candidates[index];
      return _dpFetchWithTimeout(candidate.url, requestInit, opts.timeoutMs)
        .catch(function(error) {
          if (method === 'GET') {
            return runRetryOnce(candidate).catch(function() { throw error; });
          }
          throw error;
        })
        .then(function(response) {
          return _dpReadApiPayload(response).then(function(parsed) {
            var data = parsed && parsed.data;
            var looksHtml = !parsed.parsed && _dpLooksLikeHtmlResponse(response, parsed.text);
            var payload = (data && typeof data === 'object') ? data : {};

            if (looksHtml) {
              payload.code = String(payload.code || 'INVALID_RESPONSE_FORMAT');
              if (!payload.message) payload.message = '서버 응답 형식이 올바르지 않습니다. 잠시 후 다시 시도해 주세요.';
            }

            var result = {
              ok: response.ok && !looksHtml,
              status: response.status,
              data: payload,
              response: response,
              base: candidate.base,
              url: candidate.url,
              looksHtml: looksHtml,
            };

            lastResult = result;

            /* GET 은 종전대로 인증민감 경로에서 자동 갱신한다. 비-GET 은 refreshOn401 로 옵트인한
               멱등 쓰기만 여기 들어온다 — 액세스 쿠키(30분)가 만료되면 쓰기는 스스로 회복할 방법이
               없어 로그인 유지 내내 401 이 되기 때문이다. */
            if (response.status === 401
                && (method === 'GET' || opts.refreshOn401 === true)
                && _dpShouldTryRefresh(pathname, opts)) {
              return _dpRefreshAuthSessionSilently({ timeoutMs: opts.timeoutMs }).then(function(refreshed) {
                if (!refreshed) return result;
                return _dpFetchWithTimeout(candidate.url, requestInit, opts.timeoutMs)
                  .then(function(retryResponse) {
                    return _dpReadApiPayload(retryResponse).then(function(retryParsed) {
                      var retryData = retryParsed && retryParsed.data;
                      var retryLooksHtml = !retryParsed.parsed && _dpLooksLikeHtmlResponse(retryResponse, retryParsed.text);
                      var retryPayload = (retryData && typeof retryData === 'object') ? retryData : {};
                      if (retryLooksHtml) {
                        retryPayload.code = String(retryPayload.code || 'INVALID_RESPONSE_FORMAT');
                        if (!retryPayload.message) retryPayload.message = '서버 응답 형식이 올바르지 않습니다. 잠시 후 다시 시도해 주세요.';
                      }

                      var retryResult = {
                        ok: retryResponse.ok && !retryLooksHtml,
                        status: retryResponse.status,
                        data: retryPayload,
                        response: retryResponse,
                        base: candidate.base,
                        url: candidate.url,
                        looksHtml: retryLooksHtml,
                      };

                      lastResult = retryResult;
                      if (retryResult.ok) {
                        _dpClearCooldown(pathname);
                        _dpRememberApiBase(candidate.base);
                      } else if (cooldownEnabled) {
                        _dpMarkCooldown(pathname, retryResponse.status, retryLooksHtml);
                      }
                      return retryResult;
                    });
                  })
                  .catch(function() {
                    return result;
                  });
              });
            }

            if (result.ok) {
              _dpClearCooldown(pathname);
              _dpRememberApiBase(candidate.base);
              return result;
            }

            if (cooldownEnabled) _dpMarkCooldown(pathname, response.status, looksHtml);
            var hasNext = method === 'GET' && index < candidates.length - 1;
            /* 후보 베이스 순회는 "이 API 주소가 틀렸다"를 위한 장치다. 그런데 워커가 내는 JSON 503은
               "DB가 잠시 아프다"는 degraded 신호이고, 후보(상대경로·origin·workers.dev)는 전부 같은
               워커·같은 클러스터로 가므로 순회해봐야 똑같이 503이다. 요청·콘솔오류·DB부하만 후보 수만큼
               배가된다(홈 진입 1회 블립이 3배로 보이던 원인). 셸의 shouldTryNextCandidate 와 정책을 맞춘다.
               Cloudflare/Pages 가 내는 503 은 HTML 이라 looksHtml 로 잡혀 종전대로 폴백한다. */
            var retryable = looksHtml
              || response.status === 404
              || response.status === 0
              || (response.status >= 500 && response.status !== 503);
            if (hasNext && retryable) return attempt(index + 1);

            return result;
          });
        })
        .catch(function(error) {
          lastResult = {
            ok: false,
            status: 0,
            data: {
              code: 'NETWORK_ERROR',
              message: _dpText('networkError'),
              error: String((error && error.message) || error || 'network_error'),
            },
            response: null,
            base: candidate.base,
            url: candidate.url,
            looksHtml: false,
          };

          if (cooldownEnabled) _dpMarkCooldown(pathname, 0, false);
          if (method === 'GET' && index < candidates.length - 1) return attempt(index + 1);
          return lastResult;
        });
    }

    var requestPromise = _dpRunTransientRetry(function() {
      return attempt(0);
    }, opts);
    if (dedupeKey) {
      _dpApiInFlightGet[dedupeKey] = requestPromise.finally(function() {
        delete _dpApiInFlightGet[dedupeKey];
      });
      return _dpApiInFlightGet[dedupeKey];
    }

    return requestPromise;
  }

  function _dpHasSessionHint() {
    try {
      if (_dpGetProfileScope() !== 'guest') return true;
    } catch (e) {}
    // js/core/auth-hint.js 단일 정본에 위임한다(index.html · user-session-cache.ts 와 로직을 공유) —
    // 사본을 새로 만들지 말 것.
    try {
      return Boolean(window.__cdAuthHint && window.__cdAuthHint.hasAuthHint());
    } catch (e2) {}
    return false;
  }

  /* 가입 직후 1회성 힌트 소비.
     쓰는 쪽은 app/components/auth/AuthShell.tsx 의 markFreshSignup — 키·형식이 그쪽과 같아야 한다.
     서버의 handleRegister 는 ProfileCard 를 한 장도 만들지 않으므로 "방금 가입했다" = "카드 0장 확정"
     이고, 그래서 /api/profile 왕복을 기다리지 않고 곧바로 작성 유도 빈 카드를 그릴 수 있다.
     안전장치 3겹: ①현재 스코프와 id 가 같아야 하고 ②60초를 넘기면 무시하며 ③읽는 즉시 지운다.
     🔴 이 힌트는 렌더 "시작"만 앞당긴다 — _dpLoadFromServer 는 그대로 돌아 서버 결과로 정정하므로,
     힌트가 틀려도 카드가 있는 계정은 1왕복 안에 제 카드를 되찾는다. */
  var FRESH_SIGNUP_HINT_KEY = 'cd_fresh_signup_v1';
  var FRESH_SIGNUP_HINT_TTL_MS = 60000;

  function _dpConsumeFreshSignupHint(scope) {
    var raw = '';
    try {
      raw = sessionStorage.getItem(FRESH_SIGNUP_HINT_KEY) || '';
      if (raw) sessionStorage.removeItem(FRESH_SIGNUP_HINT_KEY);
    } catch (e) { return false; }
    if (!raw) return false;
    try {
      var hint = JSON.parse(raw);
      if (!hint || typeof hint !== 'object') return false;
      var hintScope = String(hint.scope || '').trim().toLowerCase();
      if (!hintScope || hintScope !== String(scope || '').trim().toLowerCase()) return false;
      var at = Number(hint.at);
      if (!isFinite(at) || at <= 0) return false;
      return (Date.now() - at) <= FRESH_SIGNUP_HINT_TTL_MS;
    } catch (e2) {
      return false;
    }
  }

  var _dpSessionVerify = {
    checkedAt: 0,
    ok: false,
    userId: '',
    signature: '',
    pending: null
  };

  // checkedAt 을 셸의 공유 세션 시계에 묶는다. 셸이 있는 페이지에서는 헤더 프로브·코인 세션검증과
  // 같은 시계를 보게 되어 "방금 물어봤다"가 셋 모두에게 적용된다.
  // 🔴 이 파일은 셸 없는 독립 정적 페이지에서도 로드된다 — 그때는 __cdSessionSource 가 없고
  //    종전처럼 자기 필드를 그대로 쓴다(동작 변화 없음).
  try {
    if (typeof window !== 'undefined' && window.__cdSessionSource && typeof window.__cdSessionSource.bind === 'function') {
      window.__cdSessionSource.bind(_dpSessionVerify);
    }
  } catch (_dpClockErr) {}

  // 🔴 실패 TTL 이 2000ms 라 9개 호출부가 2초마다 /api/auth/me 를 재발사했고, DB 장애 중에는
  // 그게 /api/profile 과 짝을 이뤄 503 폭주의 박자를 만들었다. 인프라 실패는 곧 복구되지 않으므로
  // 확정 미인증(401/403)보다 훨씬 길게 잡는다.
  function _dpGetSessionVerifyTtlMs(state) {
    if (state && state.ok) return 30000;
    if (state && state.indeterminate === true) return 15000;
    return 2000;
  }

  function _dpGetSessionHintSignature() {
    var scope = '';
    var hasRoleCookie = false;
    var roleCookieValue = '';
    var hasToken = false;
    var tokenHint = '';
    var userHint = '';
    try {
      scope = _dpGetProfileScope();
    } catch (e) {}
    try {
      var roleMatch = String(document.cookie || '').match(/(?:^|;\s*)fortune_auth_role=([^;]*)/);
      hasRoleCookie = !!(roleMatch && roleMatch[1]);
      roleCookieValue = hasRoleCookie ? String(decodeURIComponent(roleMatch[1] || '')).trim().toLowerCase() : '';
    } catch (e2) {}
    try {
      var token = String(_dpReadStoredAuthToken() || '').trim();
      hasToken = !!token;
      tokenHint = token ? token.slice(-16) : '';
    } catch (e3) {}
    try {
      var user = _dpReadAuthUser();
      userHint = String((user && (user.id || user.userId || user._id || user.uid)) || '').trim().toLowerCase();
    } catch (e4) {}
    return [scope, hasRoleCookie ? '1' : '0', roleCookieValue, hasToken ? '1' : '0', tokenHint, userHint].join('|');
  }

  function _dpPersistSessionUser(user) {
    if (!user || typeof user !== 'object') return;
    try {
      var merged = _dpReadAuthUser() || {};
      if (typeof merged !== 'object' || merged === null) merged = {};
      merged.id = user.id || merged.id;
      merged.userId = user.userId || merged.userId;
      merged._id = user._id || merged._id;
      merged.uid = user.uid || merged.uid;
      merged.name = user.name || merged.name;
      merged.email = user.email || user.emailAddress || merged.email;
      merged.userEmail = user.userEmail || user.email || user.emailAddress || merged.userEmail;
      merged.phoneNumber = user.phoneNumber || user.phone || merged.phoneNumber;
      merged.phone = user.phone || user.phoneNumber || merged.phone;
      merged.role = user.role || merged.role || 'user';
      var points = Number(user.points);
      if (isFinite(points) && points >= 0) merged.points = points;
      _dpWriteAuthUser(merged);
    } catch (e) {}
  }

  function _dpMarkSessionVerify(ok, userId) {
    _dpSessionVerify.checkedAt = Date.now();
    _dpSessionVerify.ok = !!ok;
    _dpSessionVerify.userId = ok ? String(userId || '') : '';
    _dpSessionVerify.indeterminate = false;
    _dpSessionVerify.signature = _dpGetSessionHintSignature();
  }

  // 인프라 실패로 판정을 못한 경우: 직전 ok/userId 는 그대로 두고 재발사 간격만 늘린다
  // (_dpGetSessionVerifyTtlMs). 로그인 상태를 인프라 오류로 잃지 않게 하는 것이 핵심이다.
  function _dpMarkSessionVerifyIndeterminate() {
    _dpSessionVerify.checkedAt = Date.now();
    _dpSessionVerify.indeterminate = true;
    _dpSessionVerify.signature = _dpGetSessionHintSignature();
  }

  function _dpVerifyLoginSession(forceRefresh, options) {
    var force = !!forceRefresh;
    var allowIndeterminate = !!(options && options.allowIndeterminate);
    function sessionResult() {
      return !!_dpSessionVerify.ok || (allowIndeterminate && _dpSessionVerify.indeterminate === true && _dpHasSessionHint());
    }
    var now = Date.now();
    var signature = _dpGetSessionHintSignature();
    var ttlMs = _dpGetSessionVerifyTtlMs(_dpSessionVerify);
    if (!force
      && _dpSessionVerify.checkedAt
      && _dpSessionVerify.signature === signature
      && (now - _dpSessionVerify.checkedAt < ttlMs)) {
      return Promise.resolve(sessionResult());
    }
    if (_dpSessionVerify.pending) return _dpSessionVerify.pending.then(function() { return sessionResult(); });
    if (!_dpHasSessionHint() && !force) {
      _dpMarkSessionVerify(false, '');
      return Promise.resolve(false);
    }

    _dpSessionVerify.pending = _dpFetchJsonWithFallback('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: _dpBuildAuthHeaders()
    }, {
      allowWorkerFallback: false,
      retryOn401: true,
      timeoutMs: _DP_FETCH_TIMEOUT_MS,
    }).then(function(result) {
      if (!result.ok) {
        if (_dpIsAuthRequiredResult(result) && _dpIsSameOriginBase(result.base)) {
          try { localStorage.removeItem('fortune_auth_token'); } catch (_) {}
          try { localStorage.removeItem('fortune_auth_user'); } catch (_) {}
          return null;
        }
        // 확정 미인증이 아닌 실패(503/500/네트워크)는 "미확정"이다 — 짧은 TTL 로 재발사하지 않는다.
        return { __dpAuthIndeterminate: true };
      }
      return (result.data && typeof result.data === 'object') ? result.data : null;
    }).then(function(payload) {
      if (payload && payload.__dpAuthIndeterminate === true) {
        // 직전 판정을 보존한다(ok/userId 유지) — 인프라 실패로 로그인 상태를 잃으면 안 된다.
        // checkedAt·indeterminate 만 갱신해 재발사 간격을 늘린다.
        _dpMarkSessionVerifyIndeterminate();
        return sessionResult();
      }
      var user = payload && payload.user ? payload.user : null;
      var userId = String((user && (user.id || user.userId || user._id || user.uid)) || '').trim();
      var ok = !!userId;
      if (ok) {
        /* 웹은 세션 확인이 끝나면 쿠키가 정본이므로 localStorage 토큰을 지운다.
           앱에는 그 쿠키가 없다(SameSite=Lax + 교차 출처) — 여기서 지우면 첫 성공 직후
           유일한 자격증명이 사라져 다음 호출부터 다시 401 이 된다. 앱에서는 보존한다. */
        if (!_dpIsMobileAppRuntime()) {
          try { localStorage.removeItem('fortune_auth_token'); } catch (_) {}
        }
        _dpPersistSessionUser(user);
        // 🔴 이 응답의 profileSubscription 으로 이용권 스냅샷을 채운다. 예전에는 진입 직후 스냅샷이
        // 비어 있어서 셸의 setTimeout(0) 워밍이 /api/subscription/status 를 한 번 더 냈는데, 그 응답은
        // 여기 있는 것과 같은 users 문서의 같은 필드다. 셸이 없는 독립 정적 페이지에서도 같은 효과를
        // 얻으려면 이쪽에도 있어야 한다(셸과 같은 저장키라 중복 호출이 아니라 같은 값의 재기록이다).
        // degraded 응답은 tier:"free" 라 쓰면 이용권 보유자가 무료로 굳는다 — 반드시 걸러낸다.
        if (payload.degraded !== true && payload.code !== 'AUTH_ME_DEGRADED'
          && user.profileSubscription && typeof user.profileSubscription === 'object') {
          try { _dpWriteSubscriptionSnapshot(user.profileSubscription, 'auth-me'); } catch (_) {}
        }
      }
      _dpMarkSessionVerify(ok, userId);
      return ok;
    }).catch(function() {
      // 네트워크 오류·타임아웃은 확정 미인증이 아니다 — 직전 판정을 유지한다.
      _dpMarkSessionVerifyIndeterminate();
      return sessionResult();
    }).finally(function() {
      _dpSessionVerify.pending = null;
    });

    return _dpSessionVerify.pending;
  }

  // 명시적인 이용권 선택은 최종 coin-gate POST 전에 인증 복구가 끝날 때까지 기다린다.
  // 재진입 직후에는 쿠키 세션은 유효하지만 이 독립 런타임의 메모리/로컬 스냅샷이 아직 비어 있을 수 있다.
  // 이 상태의 첫 401을 payment_required로 바꾸면 이용권 보유자를 상점으로 보내므로, 인증이 미확정이면
  // 결제창을 유지하고 재시도 가능한 오류로 표면화한다.
  var _DP_PASS_AUTH_PREPARE_BUDGET_MS = 1500;

  async function _dpPrepareMembershipPassAuth() {
    try {
      // allowIndeterminate:true \uB85C sessionResult() \uC758 3\uAC12 \uD310\uC815\uC744 \uCF20\uB2E4 \u2014
      //   ok || (indeterminate && hasHint)  =>  "\uBAA8\uB984 + \uD754\uC801 \uC788\uC74C"\uC740 \uD1B5\uACFC\uC2DC\uD0A8\uB2E4.
      // \uC608\uC0B0\uC744 \uB118\uACA8\uB3C4 \uB9C9\uC9C0 \uC54A\uB294\uB2E4(\uC608\uC5F4\uC774\uC9C0 \uAC8C\uC774\uD2B8\uAC00 \uC544\uB2C8\uB2E4).
      var authenticated = await Promise.race([
        _dpVerifyLoginSession(true, { allowIndeterminate: true }),
        new Promise(function (resolve) {
          setTimeout(function () { resolve(_dpHasSessionHint()); }, _DP_PASS_AUTH_PREPARE_BUDGET_MS);
        })
      ]);
      if (authenticated) return { ready: true };
      return { ready: false, code: 'AUTH_REQUIRED', message: '\uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.' };
    } catch (_authPreparationError) {
      // \uB358\uC9C4 \uAC83\uC740 "\uBAA8\uB984"\uC774\uB2E4. \uD754\uC801\uC774 \uC788\uC73C\uBA74 \uC11C\uBC84\uAC00 \uD310\uC815\uD558\uAC8C \uB450\uACE0, \uC5C6\uC744 \uB54C\uB9CC \uB85C\uADF8\uC778\uC744 \uC694\uAD6C\uD55C\uB2E4.
      if (_dpHasSessionHint()) return { ready: true, degraded: true };
      return { ready: false, code: 'AUTH_REQUIRED', message: '\uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.' };
    }
  }

  function _dpHasLoginSession() {
    var now = Date.now();
    var ttlMs = _dpGetSessionVerifyTtlMs(_dpSessionVerify);
    if (_dpSessionVerify.ok
      && _dpSessionVerify.checkedAt
      && _dpSessionVerify.signature === _dpGetSessionHintSignature()
      && (now - _dpSessionVerify.checkedAt < ttlMs)) {
      return true;
    }
    return _dpHasSessionHint();
  }
  // 다른 JS 모듈에서도 사용할 수 있도록 전역 노출
  window.__dpHasLoginSession = _dpHasLoginSession;
  // Result access requires a verified session, never a local login hint.
  var _dpResultVerifiedAt = 0, _dpResultVerifiedSignature = '';
  window.__dpVerifyResultSession = async function() {
    if (_dpResultVerifiedAt && Date.now() - _dpResultVerifiedAt < 1500
      && _dpResultVerifiedSignature === _dpGetSessionHintSignature()) return 'authenticated';
    var result = await _dpFetchJsonWithFallback('/api/auth/me', {
      method: 'GET', credentials: 'include', cache: 'no-store',
      headers: _dpBuildAuthHeaders({ 'x-code-destiny-cache-refresh': '1' })
    }, { allowWorkerFallback: false, retryOn401: true, timeoutMs: _DP_FETCH_TIMEOUT_MS });
    if (!result.ok) return _dpIsAuthRequiredResult(result) ? 'guest' : 'unavailable';
    var payload = result.data;
    if (!payload || payload.degraded) return 'unavailable';
    if (!payload.user || payload.authenticated === false) return 'guest';
    _dpResultVerifiedAt = Date.now();
    _dpResultVerifiedSignature = _dpGetSessionHintSignature();
    return 'authenticated';
  };

  // Exact-scope Olympus handoff: fresh read only, no cached verdict or refresh fallback.
  window.__dpVerifyOlympusSession = async function(expectedScope) {
    if (!expectedScope || expectedScope !== _dpGetProfileScope()) return false;
    var version = _dpProfileFortuneEntryVersion;
    var identity = _dpProfileFortuneIdentity();
    try {
      var candidates = _dpBuildApiCandidates('/api/auth/me', { allowWorkerFallback: false });
      if (!candidates.length) return false;
      var response = await _dpFetchWithTimeout(candidates[0].url, {
        method: 'GET', credentials: 'include', cache: 'no-store',
        headers: _dpBuildAuthHeaders({ 'x-code-destiny-cache-refresh': '1' })
      }, _DP_FETCH_TIMEOUT_MS);
      if (!response.ok) return false;
      var payload = await response.json();
      return !!(payload && payload.ok !== false
        && !payload.degraded && payload.code !== 'AUTH_ME_DEGRADED' && payload.authenticated === true
        && _dpResolveIdScope(payload.user) === expectedScope
        && version === _dpProfileFortuneEntryVersion && identity === _dpProfileFortuneIdentity());
    } catch (_) { return false; }
  };

  var _dpSetCurrentTimer = null;
  var _dpPendingSwitchBaseId = null;
  var _dpLoadFromServerPending = null;
  var _dpLastServerSyncAt = 0;
  var _dpProfileServerReadyNotified = false;
  var _dpPendingCurrentProfileId = '';
  var _dpPendingCurrentProfileUntil = 0;

  function _dpFindProfileById(profiles, id) {
    var targetId = String(id || '').trim();
    if (!targetId || !Array.isArray(profiles)) return null;
    for (var i = 0; i < profiles.length; i += 1) {
      if (_dpGetProfileId(profiles[i]) === targetId) return profiles[i];
    }
    return null;
  }

  /* 24시간은 안전판일 뿐이다. 정상 흐름에서는 서버가 확정 답변을 주는 즉시 비워진다. */
  var _DP_PENDING_CURRENT_TTL_MS = 24 * 60 * 60 * 1000;
  var _dpPendingCurrentLoaded = false;

  function _dpLoadPersistedPendingCurrent() {
    if (_dpPendingCurrentLoaded) return;
    _dpPendingCurrentLoaded = true;
    try {
      var raw = localStorage.getItem(_dpGetScopedPendingCurrentKey(_dpGetProfileScope()));
      if (!raw) return;
      var parsed = JSON.parse(raw);
      var storedId = String((parsed && parsed.id) || '').trim();
      var storedUntil = Number((parsed && parsed.until) || 0);
      if (!storedId || !storedUntil || Date.now() > storedUntil) {
        localStorage.removeItem(_dpGetScopedPendingCurrentKey(_dpGetProfileScope()));
        return;
      }
      _dpPendingCurrentProfileId = storedId;
      _dpPendingCurrentProfileUntil = storedUntil;
    } catch (_pendingLoadError) {}
  }

  function _dpMarkPendingCurrentProfile(id) {
    var nextId = String(id || '').trim();
    if (!nextId) return;
    _dpPendingCurrentLoaded = true;
    _dpPendingCurrentProfileId = nextId;
    _dpPendingCurrentProfileUntil = Date.now() + _DP_PENDING_CURRENT_TTL_MS;
    try {
      localStorage.setItem(
        _dpGetScopedPendingCurrentKey(_dpGetProfileScope()),
        JSON.stringify({ id: nextId, until: _dpPendingCurrentProfileUntil })
      );
    } catch (_pendingSaveError) {}
  }

  function _dpClearPendingCurrentProfile(id) {
    var targetId = String(id || '').trim();
    _dpLoadPersistedPendingCurrent();
    if (!targetId || _dpPendingCurrentProfileId === targetId) {
      _dpPendingCurrentProfileId = '';
      _dpPendingCurrentProfileUntil = 0;
      try { localStorage.removeItem(_dpGetScopedPendingCurrentKey(_dpGetProfileScope())); } catch (_pendingClearError) {}
    }
  }

  function _dpResolveServerCurrentId(currentId, profiles) {
    _dpLoadPersistedPendingCurrent();
    if (_dpPendingCurrentProfileId) {
      if (Date.now() > _dpPendingCurrentProfileUntil) {
        _dpClearPendingCurrentProfile();
      } else if (_dpFindProfileById(profiles, _dpPendingCurrentProfileId)) {
        /* 아직 서버에 반영 못 한 내 선택이 서버 목록에 살아 있으면 그것을 화면의 정본으로 쓴다.
           목록에 없으면(생성 취소·삭제) 아래 분기가 스스로 정리한다 — 이 자가치유는 유지 필수. */
        return _dpPendingCurrentProfileId;
      } else {
        _dpClearPendingCurrentProfile();
      }
    }
    return currentId || '';
  }

  function _dpNotifyProfileServerReady(detail) {
    if (_dpProfileServerReadyNotified) return;
    _dpProfileServerReadyNotified = true;
    var payload = Object.assign({
      ok: false,
      loaded: false,
      reason: 'unknown',
      at: Date.now()
    }, detail || {});
    window.__cdDestinyProfileServerReady = true;
    window.__cdDestinyProfileServerReadyDetail = payload;
    try {
      window.dispatchEvent(new CustomEvent('cd:destiny-profile-server-ready', { detail: payload }));
    } catch (_) {}
  }

  function _dpSetCurrentOnServer(currentId, baseCurrentId) {
    var nextId = String(currentId || '').trim();
    var baseId = String(baseCurrentId || '').trim();
    if (!_dpHasSessionHint() || !nextId) return;
    /* 🔴 아직 서버에 없는 낙관 생성 카드(syncStatus: 'pending')로는 보내지 않는다. 서버는 그
       카드를 모르므로 404 로 거절하는데, 404 는 "확정 거절" 경로라 아래에서 서버 목록을 다시
       적용해 **방금 만든 카드를 화면에서 지운다**. 콘솔에도 실패로 남는다.
       선택은 영속 pending 으로 남겨 두면, 생성이 성공해 목록이 서버본으로 갈리는 순간
       _dpLoadFromServer 가 1회 재전송한다(_dpResolveServerCurrentId 참고) — 유실되지 않는다. */
    var pendingTarget = _dpFindProfileById(_dpProfiles, nextId);
    if (pendingTarget && String(pendingTarget.syncStatus || '') === 'pending') {
      _dpMarkPendingCurrentProfile(nextId);
      return;
    }
    _dpVerifyLoginSession(false).then(function(ok) {
      if (!ok) return;
      _dpFetchJsonWithFallback('/api/profile/current', {
        method: 'PATCH',
        credentials: 'include',
        cache: 'no-store',
        headers: _dpBuildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ currentId: nextId, baseCurrentId: baseId })
      }, {
        /* 🔴 503 재시도를 켜지 않는다. 이 요청의 503 은 admission 게이트(worker/lib/db.js, 동시 5개)가
           Mongo 를 건드리기도 전에 거절한 것이라, 재시도는 포화의 원인을 3배로 증폭할 뿐이다.
           미전송 전환은 영속 pending 으로 남아 다음 진입의 _dpLoadFromServer 성공 직후 1회만
           재전송된다(= 훨씬 싼 재시도).
           401 만 갱신 후 1회 재시도한다 — 이 PATCH 는 currentId 절대값 대입이고, 1차 시도가 실제로
           써졌는데 응답만 유실됐어도 서버 switchIsSafe 가 stored === requested 로 흡수한다. */
        refreshOn401: true
      }).then(function(res) {
        var data = res && res.data ? res.data : null;
        if (res && res.status === 403 && data && data.code === 'PROFILE_SINGLE_LOCKED') {
          _dpClearPendingCurrentProfile(nextId);
          alert(data.message || '프로필을 다시 확인해 주세요.');
          _dpLoadFromServer(function(loaded) {
            if (!loaded) return;
            renderMasterCard(DPStorage.current());
            renderProfileList();
          });
          return;
        }
        if (!res || !res.ok || (data && data.ok === false)) {
          /* 🔴 재시도까지 소진한 503/504/네트워크 실패는 서버가 전환을 "거절"한 게 아니라
             "대답을 못한" 것이다 — 503 의 정체인 admission 게이트 거절은 Mongo 를 건드리기도 전에
             떨어져 서버 값이 바뀐 적이 없다. 여기서 낙관 보호막을 걷고 서버 GET 을 다시 적용하면
             방금 고른 카드가 이전 카드로 되돌아간다. 확정 거절(403/404/ok:false)만 정정하고,
             일시 장애면 선택을 유지한 채 알린다. 보호막은 재시도에 소모된 시간만큼 갱신한다. */
          if (_dpIsTransientResult(res)) {
            /* 사용자에게 알리지 않는다 — 할 수 있는 행동이 없고, 게이트 거절(503)은 서버 상태를
               바꾼 적이 없어 알릴 사실 자체가 없다. 선택은 영속 pending 으로 남아 다음 진입 때
               자동으로 재전송된다. */
            _dpMarkPendingCurrentProfile(nextId);
            return;
          }
          _dpClearPendingCurrentProfile(nextId);
          _dpLoadFromServer(function(loaded) {
            if (!loaded) return;
            renderMasterCard(DPStorage.current());
            renderProfileList();
          });
          return;
        }
        // 다른 탭이 먼저 전환한 뒤라 서버가 이 전환을 거부(staleSwitchIgnored)했다면,
        // 서버가 돌려준 authoritative currentId로 로컬 상태를 정정한다.
        if (data && data.staleSwitchIgnored && data.currentId) {
          _dpClearPendingCurrentProfile(nextId);
          _dpSetProfileState(_dpGetProfileScope(), _dpProfiles, data.currentId);
          renderMasterCard(DPStorage.current());
          renderProfileList();
          return;
        }
        if (data && data.profileAccess) _dpApplyProfileAccess(data.profileAccess);
        if (String((data && data.currentId) || nextId || '').trim() === nextId) {
          _dpClearPendingCurrentProfile(nextId);
          notifyForestCard('saved');
        }
      }).catch(function() {});
    }).catch(function() {});
  }

  function _dpSetCurrentOnServerDebounced(currentId, baseCurrentId) {
    var nextId = String(currentId || '').trim();
    if (_dpPendingSwitchBaseId === null) {
      _dpPendingSwitchBaseId = String(baseCurrentId || '').trim();
    }
    if (_dpSetCurrentTimer) clearTimeout(_dpSetCurrentTimer);
    _dpSetCurrentTimer = setTimeout(function() {
      _dpSetCurrentTimer = null;
      var baseId = _dpPendingSwitchBaseId || '';
      _dpPendingSwitchBaseId = null;
      _dpSetCurrentOnServer(nextId, baseId);
    }, 240);
  }

  /** 구독 상태를 free(비활성)로 리셋 — 비로그인/세션만료 시 사용 */
  function _dpResetSubscriptionState() {
    _dpSubScope = _dpGetProfileScope();
    _dpSubTier = 'free';
    _dpSubIsActive = false;
    _dpSubProfileLimit = 1;
    _dpUpdateSaveBtn();
  }

  function _dpLoadFromServer(callback) {
    if (!_dpHasSessionHint()) {
      _dpResetSubscriptionState();
      _dpNotifyProfileServerReady({ ok: false, loaded: false, reason: 'no-session-hint' });
      if (callback) callback(false);
      return Promise.resolve(false);
    }
    if (_dpLoadFromServerPending) {
      if (callback) _dpLoadFromServerPending.then(function(loaded) { callback(loaded); }).catch(function() { callback(false); });
      return _dpLoadFromServerPending;
    }

    // 세션 힌트가 있으므로 세션검증(/api/auth/me)과 프로필 조회(/api/profile)를
    // 병렬로 시작한다. /api/profile은 쿠키(requireUserFromRequest)로 독립 인증되므로
    // 세션검증 완료를 기다릴 필요가 없다(콜드 경로 2왕복 → 1왕복). 세션검증의
    // 부수효과(토큰 정리·세션 유저 persist·401 정리)는 그대로 병렬 수행된다.
    _dpLoadFromServerPending = (function() {
      var requestScope = _dpGetProfileScope();
      var verifyPromise = _dpVerifyLoginSession(false);
      var profilePromise = _dpFetchJsonWithFallback('/api/profile', {
        credentials: 'include',
        cache: 'no-store',
        headers: _dpBuildAuthHeaders()
      })
      .then(function(result) {
        if (_dpIsAuthRequiredResult(result)) return null;
        return result.ok ? result.data : null;
      })
      .catch(function() { return null; });

      // 프로필은 '도착 즉시' 적용한다 — 인증검증(/api/auth/me)이 느려도(콜드 Mongo) 렌더가 막히지 않는다.
      // (/api/profile 자체가 독립 인증이므로 data.ok=true가 곧 로그인 신호. 검증은 프로필이 없을 때만 기다려
      //  구독상태 리셋 여부를 판단하고, 있을 때는 백그라운드에서 부수효과만 정리한다.)
      return profilePromise.then(function(data) {
        var hasProfile = data && data.ok && Array.isArray(data.profiles);
        if (!hasProfile) {
          return verifyPromise.then(function(ok) {
            if (!ok) _dpResetSubscriptionState();
            return false;
          }).catch(function() { return false; });
        }
        var scope = _dpGetProfileScope();
        // 세션검증이 게스트→실계정으로 스코프를 채운 경우는 정상 진행하고,
        // 실계정→다른 실계정으로 바뀐 경우(계정 전환 레이스)만 폐기한다.
        if (scope !== requestScope && requestScope !== 'guest') return false;
        var authoritativeCurrentId = String(data.currentId || '').trim();
        var serverCurrentId = _dpResolveServerCurrentId(authoritativeCurrentId, data.profiles);
        if (!_dpSetProfileState(scope, data.profiles, serverCurrentId)) {
          return false;
        }
        /* 지난 세션에서 못 보낸 전환이 남아 있으면 여기서 딱 한 번 재전송한다. baseCurrentId 로
           방금 받은 서버 실제값을 주므로 서버 CAS 가 그대로 판정한다 — 그 사이 다른 기기가 옮겼다면
           staleSwitchIgnored 로 돌아와 기존 분기가 서버값을 채택하고 pending 을 비운다. */
        if (serverCurrentId && authoritativeCurrentId && serverCurrentId !== authoritativeCurrentId) {
          _dpSetCurrentOnServer(serverCurrentId, authoritativeCurrentId);
        }
        _dpApplyProfileAccess(data.profileAccess);
        if (data.profileAccess && data.profileAccess.selectionRequired) {
          _toast('사용할 프로필을 골라 주세요.', 'warn');
        }
        if (data.profilePolicySnapshot && typeof data.profilePolicySnapshot === 'object') {
          _dpApplyProfilePolicySnapshot(data.profilePolicySnapshot, 'profile_get');
        }
        if (data.subscription && typeof data.subscription === 'object') {
          var s = data.subscription;
          var tier = _dpNormalizeTier(s.tier);
          var active = !!s.isActive && tier !== 'free';
          var rawLimit = _dpReadProfileLimitValue(s);
          var resolvedLimit = _dpResolveProfileLimit(tier, rawLimit);
          _dpSubTier = tier;
          _dpSubIsActive = active;
          _dpSubProfileLimit = active ? resolvedLimit : 1;
          _dpSubScope = scope;
          _dpWriteSubCache(tier, active, resolvedLimit, s.expiresAt || null);
          _dpUpdateSaveBtn();
        }
        return true;
      });
    })().catch(function() {
      return false;
    }).then(function(loaded) {
      if (loaded) _dpLastServerSyncAt = Date.now();
      _dpNotifyProfileServerReady({
        ok: !!loaded,
        loaded: !!loaded,
        reason: loaded ? 'server-profile-loaded' : 'server-profile-unavailable'
      });
      return loaded;
    }).finally(function() {
      _dpLoadFromServerPending = null;
    });

    if (callback) _dpLoadFromServerPending.then(function(loaded) { callback(loaded); }).catch(function() { callback(false); });
    return _dpLoadFromServerPending;
  }

  function _isMobileViewport() {
    try {
      return window.matchMedia('(max-width: 900px)').matches;
    } catch (e) {
      return false;
    }
  }

  function _dpMeasureViewportTopOffset() {
    var offset = 0;
    try {
      var nav = document.querySelector('.fsn-navbar');
      if (nav) {
        var style = window.getComputedStyle ? window.getComputedStyle(nav) : null;
        var isPinned = style && (style.position === 'fixed' || style.position === 'sticky');
        if (isPinned) {
          var navRect = nav.getBoundingClientRect();
          if (navRect && navRect.height > 0) offset += navRect.height;
        }
      }
    } catch (_) {}
    // Keep a small breathing room so title text is not glued under the header.
    return Math.max(0, Math.round(offset + 12));
  }

  function _dpScrollProfileIntoViewMobile() {
    if (!_isMobileViewport()) return;
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        var target = document.getElementById('dpMasterCard') || document.querySelector('.input-section');
        if (!target || typeof target.getBoundingClientRect !== 'function') return;

        var topOffset = _dpMeasureViewportTopOffset();
        var rect = target.getBoundingClientRect();
        var currentTop = window.pageYOffset || document.documentElement.scrollTop || 0;
        var targetTop = Math.max(0, Math.round(currentTop + rect.top - topOffset));

        try {
          window.scrollTo({ top: targetTop, behavior: 'smooth' });
        } catch (_) {
          window.scrollTo(0, targetTop);
        }
      });
    });
  }

  /* lockBody 호출 여부 추적 — mobile 에서 unlockBody 불필요 호출 방지 */
  var _bodyLocked = false;

  /* 기존 구매 복원용 키는 보존한다. 현재 무료 여부는 정본 정책으로만 판정한다. */
  var _DP_FEATURE_LOCKS = {
    olympus: { key: 'olympus-fc', cost: 10, name: '올림푸스 신탁' },
    flower:  { key: 'flower-fc',  cost: 100, name: '운명의 꽃 아틀리에 전체', extraUnlockKeys: ['flower-destiny', 'flower-astro', 'flower-ziwei', 'flower-sukuyo'] }
  };
  var _DP_UNLOCK_PRODUCT_BY_FEATURE_KEY = {
    'olympus-fc': 'unlock.olympus_fc',
    'flower-fc': 'unlock.flower_fc'
  };
  var _DP_TILE_LOCKS_KEY_PREFIX = 'cd_tile_locks_v2::';

  function _dpGetTileLockScopeKey() {
    try {
      var raw = localStorage.getItem('fortune_auth_user') || '';
      var user = raw ? JSON.parse(raw) : null;
      var scope = _dpResolveIdScope(user);
      if (!scope) return '';
      return _DP_TILE_LOCKS_KEY_PREFIX + scope;
    } catch (e) {}
    return '';
  }

  function _dpHasAuthToken() {
    if (_dpReadStoredAuthToken()) return true;
    return _dpHasSessionHint();
  }

  try {
    window.hasAuthToken = function() {
      return _dpHasAuthToken();
    };
  } catch (_) {}

  function _dpResolveUnlockAliasKeys(lockKey) {
    var base = String(lockKey || '').trim();
    if (!base) return [];
    var map = Object.create(null);
    map[base] = true;

    if (base === 'olympus' || base === 'olympus-fc' || base === 'olympus-profile-fc' || base === 'olympus_all') {
      ['olympus', 'olympus-fc', 'olympus-profile-fc', 'olympus_all'].forEach(function(k){ map[k]=true; });
    }

    if (base === 'flower' || base === 'flower-fc' || base === 'flower_premium' || base === 'flower_all' || base.indexOf('flower-') === 0) {
      ['flower', 'flower-fc', 'flower_premium', 'flower_all', 'flower-destiny', 'flower-astro', 'flower-ziwei', 'flower-sukuyo'].forEach(function(k){ map[k]=true; });
    }

    return Object.keys(map);
  }

  /* 출생 기반 해금 키(js/core/birth-scope-unlocks.js)는 계정 단위 cd_tile_locks 에 읽고 쓰지 않는다.
     사본 모듈이 없는 페이지에서는 판정 함수가 없어 아무 키도 거르지 않는다(이 파일의 잠금 키는 계정 단위다). */
  function _dpIsBirthScopedUnlockKey(lockKey) {
    var key = String(lockKey || '').trim();
    if (!key) return false;
    if (key === 'health-report') return true;
    try {
      return typeof window.cdIsBirthScopedUnlockKey === 'function' && window.cdIsBirthScopedUnlockKey(key) === true;
    } catch (_) {}
    return false;
  }

  function _dpReadTileLockMap() {
    if (!_dpHasAuthToken()) return Object.create(null);

    var merged = Object.create(null);
    var scopedKey = '';
    var hasScopedData = false;
    try {
      scopedKey = _dpGetTileLockScopeKey();
      if (scopedKey) {
        var scopedRaw = localStorage.getItem(scopedKey);
        if (scopedRaw) {
          var scopedParsed = JSON.parse(scopedRaw);
          if (scopedParsed && typeof scopedParsed === 'object') {
            hasScopedData = true;
            var scopedKeys = Object.keys(scopedParsed);
            for (var si = 0; si < scopedKeys.length; si += 1) {
              if (_dpIsBirthScopedUnlockKey(scopedKeys[si])) continue;
              if (scopedParsed[scopedKeys[si]] === true) merged[scopedKeys[si]] = true;
            }
          }
        }
      }
    } catch (e) {}

    // Legacy fallback: scoped 식별자가 없거나 scoped 데이터가 비어 있는 경우에만
    // 이전 저장 키(cd_tile_locks)의 해금 상태를 읽어 잠금 재발을 방지한다.
    // (scoped 데이터가 있으면 legacy를 병합하지 않아 계정 간 오염을 막는다)
    try {
      if (!scopedKey || !hasScopedData) {
        var legacyRaw = localStorage.getItem('cd_tile_locks');
        if (legacyRaw) {
          var legacyParsed = JSON.parse(legacyRaw);
          if (legacyParsed && typeof legacyParsed === 'object') {
            var legacyKeys = Object.keys(legacyParsed);
            for (var li = 0; li < legacyKeys.length; li += 1) {
              if (_dpIsBirthScopedUnlockKey(legacyKeys[li])) continue;
              if (legacyParsed[legacyKeys[li]] === true) merged[legacyKeys[li]] = true;
            }
          }
        }
      }
    } catch (e2) {}

    var normalized = Object.create(null);
    var keys = Object.keys(merged);
    for (var i = 0; i < keys.length; i += 1) {
      var aliases = _dpResolveUnlockAliasKeys(keys[i]);
      for (var j = 0; j < aliases.length; j += 1) normalized[aliases[j]] = true;
    }
    return normalized;
  }

  function _dpWriteTileLockMap(map) {
    var safe = Object.create(null);
    if (map && typeof map === 'object') {
      var keys = Object.keys(map);
      for (var i = 0; i < keys.length; i += 1) {
        if (_dpIsBirthScopedUnlockKey(keys[i])) continue;
        if (map[keys[i]] === true) safe[keys[i]] = true;
      }
    }

    try {
      var scopedKey = _dpGetTileLockScopeKey();
      if (scopedKey) localStorage.setItem(scopedKey, JSON.stringify(safe));
    } catch (e) {}
    try {
      localStorage.setItem('cd_tile_locks', JSON.stringify(safe));
    } catch (e) {}
  }

  function _dpNotifyTileLocksUpdated() {
    try {
      window.dispatchEvent(new CustomEvent('cd:tile-locks-updated'));
    } catch (e) {
      try {
        var evt = document.createEvent('Event');
        evt.initEvent('cd:tile-locks-updated', true, true);
        window.dispatchEvent(evt);
      } catch (_) {}
    }
  }

  /* 이 파일의 로컬 해금 기록(cd_tile_locks_v2)은 **결제 성공 시에만** 쓰이고 서버에서 채워지는
     경로가 없다. 그래서 새 기기·저장소 삭제 후에는 이미 산 콘텐츠도 잠금으로 보였다.
     access-store 는 GET /api/me/access-state 로 채워지는 계정 전체 해금 스냅샷을 갖고 있고
     판정이 동기(localStorage)라 왕복이 없다 — 로컬 기록이 모를 때 여기에 한 번 더 묻는다. */
  function _dpIsUnlockedByAccessStore(aliasKeys) {
    try {
      var store = window.CodeDestinyAccessStore;
      if (!store || typeof store.isUnlocked !== 'function') return false;
      for (var i = 0; i < aliasKeys.length; i += 1) {
        if (store.isUnlocked(aliasKeys[i]) === true) return true;
      }
    } catch (_accessStoreError) {}
    return false;
  }

  function _dpIsFeatureLocked(lockKey) {
    if (!_dpHasAuthToken()) return true;
    if (typeof window.cdIsFreeFortuneFeatureKey === 'function' && window.cdIsFreeFortuneFeatureKey(lockKey)) return false;

    var map = _dpReadTileLockMap();
    var aliases = _dpResolveUnlockAliasKeys(lockKey);
    var unlocked = false;
    for (var i = 0; i < aliases.length; i += 1) {
      if (map[aliases[i]] === true) {
        unlocked = true;
        break;
      }
    }

    if (!unlocked && _dpIsUnlockedByAccessStore(aliases)) unlocked = true;

    if (!unlocked && String(lockKey || '') === 'flower-fc') {
      var required = (_DP_FEATURE_LOCKS.flower && _DP_FEATURE_LOCKS.flower.extraUnlockKeys) || [];
      if (required.length) {
        unlocked = true;
        for (var ri = 0; ri < required.length; ri += 1) {
          if (map[required[ri]] !== true) {
            unlocked = false;
            break;
          }
        }
      }
    }
    return !unlocked;
  }

  function _dpSaveFeatureUnlock(lockKey) {
    var map = _dpReadTileLockMap();
    var aliases = _dpResolveUnlockAliasKeys(lockKey);
    for (var i = 0; i < aliases.length; i += 1) map[aliases[i]] = true;
    if (String(lockKey || '') === 'flower-fc') {
      var extras = (_DP_FEATURE_LOCKS.flower && _DP_FEATURE_LOCKS.flower.extraUnlockKeys) || [];
      for (var ei = 0; ei < extras.length; ei += 1) map[extras[ei]] = true;
    }
    _dpWriteTileLockMap(map);
    _dpNotifyTileLocksUpdated();
  }

  function _cdShowCoinDeductNotice(cost, balance, reason) {
    try {
      var amount = Number(cost) || 0;
      var detail = reason ? String(reason) : '유료 서비스';
      var root = document.getElementById('cd-coin-notice-root');
      if (!root) {
        root = document.createElement('div');
        root.id = 'cd-coin-notice-root';
        root.style.position = 'fixed';
        root.style.top = '74px';
        root.style.right = '16px';
        root.style.zIndex = '99999';
        root.style.display = 'flex';
        root.style.flexDirection = 'column';
        root.style.gap = '10px';
        root.style.pointerEvents = 'none';
        document.body.appendChild(root);
      }

      var item = document.createElement('div');
      item.style.minWidth = '280px';
      item.style.maxWidth = '390px';
      item.style.borderRadius = '16px';
      item.style.border = '1px solid rgba(251,191,36,0.34)';
      item.style.background = 'linear-gradient(135deg, rgba(51,24,90,0.96), rgba(24,44,92,0.96))';
      item.style.boxShadow = '0 22px 46px rgba(10,10,30,0.45)';
      item.style.color = '#fef3c7';
      item.style.padding = '12px 14px';
      item.style.fontSize = '13px';
      item.style.lineHeight = '1.5';
      item.style.opacity = '0';
      item.style.transform = 'translateY(-8px) scale(0.97)';
      item.style.transition = 'opacity 220ms ease, transform 220ms ease';
      item.style.pointerEvents = 'auto';
      item.innerHTML = '<strong style="display:block;font-size:12px;letter-spacing:.08em;color:#fde68a;">PAYMENT NOTICE</strong>'
        + '<span>' + detail + ' 이용으로 <strong>' + (amount * 100).toLocaleString('ko-KR') + '원</strong> 결제가 확인되었습니다.</span>';

      root.appendChild(item);
      requestAnimationFrame(function() {
        item.style.opacity = '1';
        item.style.transform = 'translateY(0) scale(1)';
      });

      setTimeout(function() {
        item.style.opacity = '0';
        item.style.transform = 'translateY(-6px) scale(0.98)';
        setTimeout(function() {
          if (item.parentNode) item.parentNode.removeChild(item);
        }, 240);
      }, 3400);
    } catch (_) {}
  }

  function _cdShowSubscriptionShieldNotice(meta) {
    try {
      var info = meta && typeof meta === 'object' ? meta : {};
      var tierRaw = String(info.subscriptionTier || info.tier || '').trim().toLowerCase();
      var tierLabel = tierRaw.indexOf('family') >= 0 ? '패밀리 꿀단지' : (tierRaw === 'vvip' ? '큰 꿀단지' : (tierRaw === 'premium' ? '중간 꿀단지' : (tierRaw === 'standard' ? '작은 꿀단지' : '구독')));
      var requiredCoins = Number(info.requiredCoins || 0);
      var freeLimit = Number(info.freeLimit || 0);
      var message = String(info.message || '').trim() || (tierLabel + ' 혜택으로 이번 리딩은 추가 결제 없이 열렸어요. 연이가 별빛 방패로 지켜드렸어요.');

      var root = document.getElementById('cd-subscription-notice-root');
      if (!root) {
        root = document.createElement('div');
        root.id = 'cd-subscription-notice-root';
        root.style.position = 'fixed';
        root.style.top = '74px';
        root.style.right = '16px';
        root.style.zIndex = '100000';
        root.style.display = 'flex';
        root.style.flexDirection = 'column';
        root.style.gap = '10px';
        root.style.pointerEvents = 'none';
        document.body.appendChild(root);
      }

      var card = document.createElement('div');
      card.style.minWidth = '290px';
      card.style.maxWidth = '430px';
      card.style.borderRadius = '18px';
      card.style.border = '1px solid rgba(249, 168, 212, 0.44)';
      card.style.background = 'linear-gradient(135deg, rgba(120,53,15,0.95), rgba(159,18,57,0.93) 52%, rgba(30,58,138,0.93))';
      card.style.boxShadow = '0 24px 48px rgba(15,23,42,0.48)';
      card.style.color = '#fff7ed';
      card.style.padding = '12px 14px';
      card.style.display = 'grid';
      card.style.gridTemplateColumns = '66px 1fr';
      card.style.gap = '12px';
      card.style.alignItems = 'center';
      card.style.pointerEvents = 'auto';
      card.style.opacity = '0';
      card.style.transform = 'translateY(-10px) scale(0.97)';
      card.style.transition = 'opacity 230ms ease, transform 230ms ease';

      var spriteWrap = document.createElement('div');
      spriteWrap.style.width = '66px';
      spriteWrap.style.height = '66px';
      spriteWrap.style.borderRadius = '14px';
      spriteWrap.style.overflow = 'hidden';
      spriteWrap.style.border = '1px solid rgba(255,255,255,0.28)';
      spriteWrap.style.background = 'radial-gradient(circle at 30% 20%, rgba(255,255,255,0.38), rgba(255,255,255,0.06) 52%, rgba(15,23,42,0.22))';

      var sprite = document.createElement('div');
      sprite.style.width = '100%';
      sprite.style.height = '100%';
      sprite.style.backgroundImage = 'url("/fuctionassets/%EC%97%B0%EC%9D%B4%20%EC%BA%90%EB%A6%AD%ED%84%B0%20%EC%8A%A4%ED%94%84%EB%9D%BC%EC%9D%B4%ED%8A%B8%20%EC%8B%9C%ED%8A%B8.webp")';
      sprite.style.backgroundRepeat = 'no-repeat';
      sprite.style.backgroundSize = 'calc(100% * 4) calc(100% * 3)';
      sprite.style.backgroundPosition = '0% 0%';
      sprite.style.imageRendering = 'auto';
      spriteWrap.appendChild(sprite);

      var textWrap = document.createElement('div');
      var heading = document.createElement('strong');
      heading.style.display = 'block';
      heading.style.fontSize = '12px';
      heading.style.letterSpacing = '.06em';
      heading.style.color = '#fbcfe8';
      heading.textContent = 'YEON SUBSCRIPTION SHIELD';

      var body = document.createElement('div');
      body.style.fontSize = '13px';
      body.style.lineHeight = '1.52';
      body.style.marginTop = '2px';
      body.textContent = message;

      var policy = document.createElement('div');
      policy.style.marginTop = '4px';
      policy.style.fontSize = '12px';
      policy.style.color = 'rgba(255,247,237,0.9)';
      var policyLabel = '구독 정책 적용: ' + tierLabel + ' 플랜';
      if (freeLimit > 0) {
        policyLabel += ' · ' + (freeLimit * 100).toLocaleString('ko-KR') + '원 이하 서비스 비차감';
      }
      if (requiredCoins > 0) {
        policyLabel += ' · 이번 서비스 ' + (requiredCoins * 100).toLocaleString('ko-KR') + '원';
      }
      policy.textContent = policyLabel;

      textWrap.appendChild(heading);
      textWrap.appendChild(body);
      textWrap.appendChild(policy);
      card.appendChild(spriteWrap);
      card.appendChild(textWrap);
      root.appendChild(card);

      var frames = [0, 1, 2, 1, 4, 5, 6, 5, 4, 1, 0, 3];
      var cols = 4;
      var rows = 3;
      var randomFrame = Math.floor(Math.random() * (cols * rows));
      var randomPickIdx = frames.indexOf(randomFrame);
      var frameIdx = randomPickIdx >= 0 ? randomPickIdx : Math.floor(Math.random() * frames.length);
      function applySpriteFrame(frame) {
        var safeFrame = Number(frame);
        if (!isFinite(safeFrame)) safeFrame = 0;
        var normalized = ((Math.floor(safeFrame) % (cols * rows)) + (cols * rows)) % (cols * rows);
        var col = normalized % cols;
        var row = Math.floor(normalized / cols);
        var x = cols <= 1 ? 0 : (col * 100 / (cols - 1));
        var y = rows <= 1 ? 0 : (row * 100 / (rows - 1));
        sprite.style.backgroundPosition = x + '% ' + y + '%';
      }
      applySpriteFrame(frames[frameIdx]);
      var frameTimer = setInterval(function() {
        frameIdx = (frameIdx + 1) % frames.length;
        applySpriteFrame(frames[frameIdx]);
      }, 130);

      requestAnimationFrame(function() {
        card.style.opacity = '1';
        card.style.transform = 'translateY(0) scale(1)';
      });

      setTimeout(function() {
        card.style.opacity = '0';
        card.style.transform = 'translateY(-8px) scale(0.98)';
        setTimeout(function() {
          clearInterval(frameTimer);
          if (card.parentNode) card.parentNode.removeChild(card);
        }, 240);
      }, 4700);
    } catch (_) {}
  }

  // 🔴 전체화면 대기/결과 오버레이 허용목록 — 셸 CD_WAIT_UI_ALLOWED_MODE_RE 의 거울(셸이 없을 때만 쓴다).
  // 'card'(단건 결제 준비, 2026-08-10 추가)는 사용자가 실제로 단건을 고른 뒤에만 켜진다.
  var DP_WAIT_UI_ALLOWED_MODE_RE = /^(pass|monthly|card|pass-applied|payment-complete|payment-failed|unlock-saving|refund|refund-pending|refunded|refund-failed)$/;
  function _dpSetPaymentPending(show, message, mode) {
    var text = String(message || '').trim() || '결제가 진행 중입니다.';
    if (show && String(mode || '').trim() === 'card' && /준비|여는 중|열고 있|주문 정보를 확인|보안 결제창|결제를 처리하고 있어요|창을 닫지 말아 주세요|진행 중입니다/.test(text)) {
      text = '단건 결제 준비 중입니다. 주문 정보와 인증 흐름이 조용히 맞춰지고 있어요.';
    }

    // 🔴 대기 화면 금지 구간에는 띄우지 않는다(셸의 __cdPaymentWaitUiBlocked 가 판정 정본):
    // 미커버 확정→결제창 노출 / 결제창이 떠 있는 동안 / 단건 확정→PG창. 종단(결과)은 통과한다.
    // 셸이 없는 독립 페이지에서는 플래그도 없으니 그대로 동작한다.
    // 셸이 없는 독립 페이지에서는 아래 window._cdSetCoinGateOverlay 심이 같은 허용목록으로 거른다.
    try {
      if (show && typeof window.__cdPaymentWaitUiBlocked === 'function'
        && window.__cdPaymentWaitUiBlocked(mode)) return;
    } catch (_dpPreCheckoutProbeError) {}

    try {
      if (typeof window._cdSetCoinGateOverlay === 'function') {
        window._cdSetCoinGateOverlay(!!show, text, mode);
      } else {
        // mode 를 빠뜨리면 _dpResolveStandaloneOverlayCopy 가 default('이용권 확인 중')로 떨어져,
        // 단건 결제 준비 구간에 이용권 문구가 뜬다. 셸 경로와 같은 mode 를 넘긴다.
        _dpSetStandalonePaymentOverlay(!!show, text, mode);
      }
    } catch (_) {}

    try {
      window.dispatchEvent(new CustomEvent('cd:payment-pending', {
        detail: {
          pending: !!show,
          message: text,
          source: 'destiny-profile',
        }
      }));
    } catch (_) {}
  }

  function _dpWaitForPaymentOverlayPaint() {
    // PG 앱 전환 중 rAF가 멈춰도 결제 증빙 전달은 계속한다.
    return new Promise(function(resolve) {
      if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') { resolve(); return; }
      var frame = 0;
      var timer = window.setTimeout(done, 100);
      function done() {
        window.clearTimeout(timer);
        if (frame && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(frame);
        resolve();
      }
      frame = window.requestAnimationFrame(done);
    });
  }

  function _dpEnsureStandalonePaymentOverlayStyle() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('cdStandalonePaymentOverlayStyle')) return;
    var style = document.createElement('style');
    style.id = 'cdStandalonePaymentOverlayStyle';
    if (!document.querySelector('link[href*="/styles/payment-moonlight.css"]')) {
      var moonlight = document.createElement('link');
      moonlight.rel = 'stylesheet'; moonlight.href = '/styles/payment-moonlight.css?v=meditation-v2';
      document.head.appendChild(moonlight);
    }
    style.textContent = [
      '#cdStandalonePaymentOverlay:is([data-mode=pass-applied],[data-mode=payment-complete]) .cd-standalone-payment-card {background:var(--cd-welcome-paper);color:var(--cd-welcome-ink);border-color:var(--cd-welcome-gold);}',
      '@keyframes cdStandalonePaymentSpin {',
      '  from { transform: rotate(0deg); }',
      '  to { transform: rotate(360deg); }',
      '}',
      '#cdStandalonePaymentOverlay {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 2147483000;',
      '  display: none;',
      '  align-items: center;',
      '  justify-content: center;',
      '  background: radial-gradient(circle at 50% 50%, rgba(18, 14, 38, 0.80), rgba(4, 3, 12, 0.94));',
      '  backdrop-filter: blur(8px);',
      '  padding: 16px;',
      '}',
      '#cdStandalonePaymentOverlay .cd-standalone-payment-card {',
      '  width: min(420px, 100%);',
      '  border-radius: 20px;',
      '  border: 1px solid rgba(212, 168, 67, 0.42);',
      '  background: linear-gradient(135deg, rgba(26, 20, 48, 0.94), rgba(12, 9, 24, 0.96));',
      '  box-shadow: 0 24px 54px rgba(4, 3, 12, 0.55);',
      '  padding: 22px 18px;',
      '  color: rgba(242, 228, 192, 0.98);',
      '  text-align: center;',
      '}',
      '#cdStandalonePaymentOverlay .cd-standalone-payment-spinner {',
      '  width: 44px;',
      '  height: 44px;',
      '  margin: 0 auto 12px;',
      '  border-radius: 999px;',
      '  border: 3px solid rgba(212, 168, 67, 0.22);',
      '  border-top-color: rgba(232, 200, 112, 0.96);',
      '  animation: cdStandalonePaymentSpin 0.9s linear infinite;',
      '}',
      '#cdStandalonePaymentOverlay .cd-standalone-payment-yeon {',
      '  display: block;',
      '  width: min(132px, 40vw);',
      '  height: auto;',
      '  margin: -8px auto 8px;',
      '  filter: drop-shadow(0 10px 18px rgba(244, 190, 209, 0.22));',
      '}',
      '#cdStandalonePaymentOverlay .cd-standalone-payment-title {',
      '  margin: 0;',
      '  font-size: 19px;',
      '  font-weight: 800;',
      '  color: rgba(242, 228, 192, 0.98);',
      '}',
      '#cdStandalonePaymentOverlay .cd-standalone-payment-desc {',
      '  margin: 9px 0 0;',
      '  font-size: 14px;',
      '  color: rgba(200, 168, 120, 0.95);',
      '}',
      '#cdStandalonePaymentOverlay .cd-standalone-payment-status {',
      '  margin: 13px 0 0;',
      '  border-radius: 12px;',
      '  border: 1px solid rgba(212, 168, 67, 0.32);',
      '  background: linear-gradient(135deg, rgba(26, 20, 48, 0.5), rgba(38, 28, 8, 0.42));',
      '  padding: 8px 10px;',
      '  color: rgba(242, 228, 192, 0.96);',
      '  font-size: 13px;',
      '  font-weight: 600;',
      '  white-space: pre-line;',
      '}',
      '@media (max-width: 480px) {',
      '  #cdStandalonePaymentOverlay .cd-standalone-payment-card { padding: 20px 16px; border-radius: 18px; }',
      '  #cdStandalonePaymentOverlay .cd-standalone-payment-title { font-size: 17px; }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  #cdStandalonePaymentOverlay .cd-standalone-payment-spinner { animation: none; }',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  function _dpEnsureStandalonePaymentOverlay() {
    if (typeof document === 'undefined') return null;
    var existing = document.getElementById('cdStandalonePaymentOverlay');
    if (existing) return existing;

    _dpEnsureStandalonePaymentOverlayStyle();

    var overlay = document.createElement('div');
    overlay.id = 'cdStandalonePaymentOverlay';
    overlay.innerHTML = [
      '<div class="cd-standalone-payment-card" role="alertdialog" aria-modal="true" aria-live="assertive">',
      '  <img class="cd-standalone-payment-yeon" src="/images/brand/yeongnyangi-meditating-v2.webp" alt="이용권을 확인하는 꽃돼지 연이">',
      '  <div class="cd-standalone-payment-spinner" id="cdStandalonePaymentOverlaySpinner" aria-hidden="true"></div>',
      '  <p class="cd-standalone-payment-title" id="cdStandalonePaymentOverlayTitle">이용권 확인 중</p>',
      '  <p class="cd-standalone-payment-desc" id="cdStandalonePaymentOverlayDesc">보유 이용권으로 바로 열 수 있는지 확인하고 있어요.</p>',
      '  <p class="cd-standalone-payment-status" id="cdStandalonePaymentOverlayStatus">가능하면 결제창 없이 곧바로 이어집니다.</p>',
      '</div>'
    ].join('');
    document.body.appendChild(overlay);
    return overlay;
  }

  // 결제수단별 오버레이 카피(제목/설명/완료여부). 'done'이면 스피너를 숨겨 완료 상태로 보이게 한다.
  function _dpResolveStandaloneOverlayCopy(mode) {
    switch (String(mode || '')) {
      case 'pass-applied':
        return { title: '이용권 적용 완료', desc: '보유한 이용권으로 이번 콘텐츠가 열렸습니다.', done: true, fallback: '추가 결제 없이 바로 이어집니다.' };
      case 'payment-complete':
        // desc 는 "여는 중"을 말하지 않는다 — 리다이렉트 복귀 경로는 아무것도 자동으로 열지 않는다.
        return { title: '결제 완료', desc: '결제가 확인되었습니다.', done: true, fallback: '곧 콘텐츠가 열립니다.' };
      // 셸 paymentOverlayCopySet['unlock-saving'] 의 거울. 리다이렉트 복귀 confirm 대기가 이 mode 를 쓴다.
      case 'unlock-saving':
        return { title: '열람 권한 저장 중', desc: '결제 결과를 확인해 열람 권한으로 저장하고 있어요.', done: false, fallback: '저장이 끝나면 바로 이용할 수 있습니다.' };
      case 'monthly':
        return { title: '월정석 사용 중', desc: '보유한 월정석으로 이용 권한을 확인하고 있어요.', done: false, fallback: '월정석 잔량을 확인하고 있습니다.' };
      // 🔴 mode 'subscription' 은 월정석이 아니라 이용권 결제 승인·활성화 구간이다. 한 case 로
      // 묶여 있어서 이용권 사용자에게 '월정석 잔량' 문구가 렌더됐다.
      case 'subscription':
        return { title: '이용권 적용 중', desc: '이용권 결제 승인과 활성화를 확인하고 있어요.', done: false, fallback: '이용권 등급과 기간을 반영하고 있습니다.' };
      // 🔴 'card' 구간만 수단 이름을 끼운다(셸 _cdResolvePaymentOverlayCopy 와 같은 범위).
      // 'checkout' 은 아직 수단을 고르기 전이라 직전 시도의 잔여 선택이 새어 나올 수 있다.
      case 'card': {
        var dpCardMethodLabel = _dpSelectedDirectPayMethodLabel();
        var dpCardTitle = dpCardMethodLabel
          ? _dpCheckoutText('payment.overlay.clean.cardMethod.title', '{method} 결제창을 여는 중입니다.', { method: dpCardMethodLabel })
          : '결제 진행 중';
        // 🔴 수단마다 사용자가 해야 하는 일이 다르다(카카오페이는 앱으로 이탈, 상품권은 핀번호 입력).
        // 범용 문구만 보이면 "멈췄다"고 판단해 창을 닫고, 그 순간 승인된 결제가 화면에서 사라진다.
        var dpCardWaitText = _dpSelectedDirectPayMethodWaitText();
        return { title: dpCardTitle, desc: dpCardWaitText || '결제를 안전하게 진행하고 있어요.', done: false, fallback: '결제가 진행 중입니다.' };
      }
      case 'checkout':
      case 'confirm':
        return { title: '결제 진행 중', desc: '결제를 안전하게 진행하고 있어요.', done: false, fallback: '결제가 진행 중입니다.' };
      default:
        return { title: '이용권 확인 중', desc: '보유 이용권으로 바로 열 수 있는지 확인하고 있어요.', done: false, fallback: '결제가 진행 중입니다.' };
    }
  }

  function _dpSetStandalonePaymentOverlay(show, message, mode) {
    if (typeof document === 'undefined') return;
    var overlay = _dpEnsureStandalonePaymentOverlay();
    if (!overlay) return;
    var copy = _dpResolveStandaloneOverlayCopy(mode);
    overlay.setAttribute('data-mode', String(mode || 'payment'));
    overlay.classList.toggle('is-payment-notice', copy.done);
    var dialog = overlay.querySelector('.cd-standalone-payment-card');
    if (dialog) { dialog.setAttribute('role', 'status'); dialog.setAttribute('aria-live', 'polite'); dialog.removeAttribute('aria-modal'); }
    var titleEl = document.getElementById('cdStandalonePaymentOverlayTitle');
    var descEl = document.getElementById('cdStandalonePaymentOverlayDesc');
    var spinnerEl = document.getElementById('cdStandalonePaymentOverlaySpinner');
    var statusEl = document.getElementById('cdStandalonePaymentOverlayStatus');
    if (titleEl) titleEl.textContent = copy.title;
    if (descEl) descEl.textContent = copy.desc;
    if (spinnerEl) spinnerEl.style.display = copy.done ? 'none' : '';
    if (statusEl) {
      statusEl.textContent = String(message || '').trim() || copy.fallback;
    }
    overlay.style.display = show ? 'flex' : 'none';
  }

  // 독립(정적) 페이지 폴백: index.html 인라인 canonical(_cdSetCoinGateOverlay)이 없는 환경에서도
  // 이용권 확인/결제 대기 오버레이가 표준 방식으로 뜨도록 자체 완결형 오버레이로 브리지한다.
  // (메인 앱은 canonical이 먼저 등록되므로 이 심이 설치되지 않는다.)
  if (typeof window._cdSetCoinGateOverlay !== 'function') {
    window._cdSetCoinGateOverlay = function (isOpen, message, mode) {
      // 🔴 정책 집행 지점(셸이 없는 환경). 독립 페이지들이 이 함수를 직접 부르므로 여기서 막아야
      // 빠짐이 없다 — _dpSetPaymentPending 안에만 두면 tarot/geomancy/royal-tea 등의 직접 호출이 샌다.
      if (isOpen && !DP_WAIT_UI_ALLOWED_MODE_RE.test(String(mode || '').trim() || 'payment')) return;
      _dpSetStandalonePaymentOverlay(!!isOpen, message, mode);
    };
  }

  // 결제 완료(이용권 적용/월정석 사용/단건 결제) 오버레이를 표시하고 최소 노출(~1.5s) 후 자동으로 닫는다.
  // 콘텐츠 생성(onGranted)은 이 표시와 병렬로 진행되므로, 완료 UI를 보장하면서도 체감 지연을 최소화한다.
  var _dpPaymentDoneHideTimer = 0;
  function _dpShowPaymentDoneOverlay(message, mode) {
    if (typeof window === 'undefined' || typeof window._cdSetCoinGateOverlay !== 'function') return;
    try { window._cdSetCoinGateOverlay(true, message || '', String(mode || 'pass-applied')); } catch (_) {}
    try { if (_dpPaymentDoneHideTimer) clearTimeout(_dpPaymentDoneHideTimer); } catch (_) {}
    _dpPaymentDoneHideTimer = window.setTimeout(function () {
      _dpPaymentDoneHideTimer = 0;
      try { window._cdSetCoinGateOverlay(false); } catch (_) {}
    }, 1500);
  }
  function _dpShowPassAppliedOverlay(message) {
    _dpShowPaymentDoneOverlay(message || _dpText('passAppliedOverlay'), 'pass-applied');
  }
  function _dpShowPaymentCompleteOverlay(message) {
    _dpShowPaymentDoneOverlay(message || _dpText('paymentCompleteOverlay'), 'payment-complete');
  }

  function _cdIsAdminLikeUser() {
    var FLOWER_ADMIN_TOKEN_RE = /^[A-Za-z0-9_-]{20,}\.[0-9a-f]{64}$/;
    try {
      if (String(sessionStorage.getItem('flower_admin_password_ok') || '') !== '1') return false;
    } catch (_) {
      return false;
    }
    try {
      if (typeof window.__cdIsAdminLikeUser === 'function' && window.__cdIsAdminLikeUser()) return true;
    } catch (_) {}
    try {
      var sessionAdminToken = String(sessionStorage.getItem('flower_admin_token') || '').trim();
      if (sessionAdminToken && FLOWER_ADMIN_TOKEN_RE.test(sessionAdminToken)) return true;
    } catch (_) {}
    try {
      var localAdminToken = String(localStorage.getItem('flower_admin_token') || '').trim();
      if (localAdminToken && FLOWER_ADMIN_TOKEN_RE.test(localAdminToken)) return true;
    } catch (_) {}
    return false;
  }

  // ── 구독 스냅샷 소비자 ────────────────────────────────────────────────────────────────
  // 정본은 셸(index.html)의 cd_subscription_snapshot_v2 이다. 새 저장 포맷을 만들지 않고
  // 같은 키·같은 TTL·같은 검증을 그대로 쓴다 — 같은 오리진이라 셸을 방문한 사용자의 스냅샷을
  // 독립 정적 페이지가 그대로 재사용하고, 여기서 갱신한 값은 셸에서도 쓰인다.
  // 셸 안에서 실행될 때는 셸의 리더를 그대로 호출해 판정 로직이 두 벌로 갈라지지 않게 한다.
  // 🔴 상수·읽기·쓰기·판정은 전부 /js/core/pass-verdict.js 가 소유한다(셸·React 와 공유하는 정본).
  // 모듈이 없으면 '스냅샷 없음'으로 취급해 서버 검사로 폴백한다 — 낙관 통과 쪽으로는 폴백하지 않는다.
  function _dpPassVerdict() {
    var api = window.__cdPassVerdict;
    return api && typeof api.readSnapshot === 'function' ? api : null;
  }

  // 🔴 결제창 진입·복귀·계측의 구현 정본은 /js/core/checkout-entry.js 하나다(셸·React 와 공유).
  // 아래는 얇은 위임 래퍼이며, 모듈이 아직 안 붙었어도 결제 흐름이 죽지 않도록 안전한 기본값을 준다.
  function _dpCheckoutEntry() {
    try { return window.__cdCheckoutEntry || null; } catch (_checkoutEntryError) { return null; }
  }
  // 🔴 멱등키 스코프 정본도 checkout-entry 하나다(mintPaymentAttemptScope 머리주석에 이유 전부).
  // 모듈이 아직 안 붙었을 때만 같은 형식의 값을 자체 생성한다 — 결제 흐름을 죽이지 않는다.
  function _dpMintPaymentAttemptScope() {
    var api = _dpCheckoutEntry();
    if (api && typeof api.mintPaymentAttemptScope === 'function') {
      try { return api.mintPaymentAttemptScope(); } catch (_scopeError) { /* 아래 폴백 */ }
    }
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }
  // 🔴 결제창 단일 인스턴스 정본도 checkout-entry 하나다. 이 렌더러는 고정 id(#cdStandalonePaymentChoice)
  // 를 기존 노드 확인 없이 append 하고 있어, 연속 클릭이면 같은 id 오버레이가 2개 깔렸다(셸 쌍둥이엔
  // 있는 가드가 여기만 빠져 있었다). 자체 락을 새로 만들지 않고 공용 것을 쓴다.
  function _dpSweepOrphanChoiceModals(keepNode) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.sweepOrphanChoiceModals !== 'function') return 0;
    try { return api.sweepOrphanChoiceModals(keepNode || null); } catch (_sweepError) { return 0; }
  }
  function _dpAcquireChoiceLock(node) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.acquirePaymentChoiceLock !== 'function') return null;
    try {
      var token = api.acquirePaymentChoiceLock('standalone');
      if (token) api.attachPaymentChoiceNode(token, node || null);
      return token;
    } catch (_acquireError) { return null; }
  }
  function _dpReleaseChoiceLock(token) {
    var api = _dpCheckoutEntry();
    if (!api || !token || typeof api.releasePaymentChoiceLock !== 'function') return false;
    try { return api.releasePaymentChoiceLock(token); } catch (_releaseError) { return false; }
  }
  function _dpOpenChoiceModalNode() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.getPaymentChoiceLockNode !== 'function') return null;
    try { return api.getPaymentChoiceLockNode(); } catch (_lockNodeError) { return null; }
  }
  // ── 단건결제 결제수단(2단계) 위임 ────────────────────────────────────────────────
  // 🔴 수단 표·문구·마크업의 정본은 checkout-entry 하나다(셸·React 와 공유). 사본 금지.
  function _dpDirectPayMethodComingSoonText() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.directPayMethodComingSoonText !== 'function') return '';
    try { return api.directPayMethodComingSoonText(); } catch (_comingSoonError) { return ''; }
  }
  function _dpSetSelectedDirectPayMethod(id) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.setSelectedDirectPayMethod !== 'function') return '';
    try { return api.setSelectedDirectPayMethod(id) || ''; } catch (_selectError) { return ''; }
  }
  function _dpClearSelectedDirectPayMethod() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.clearSelectedDirectPayMethod !== 'function') return;
    try { api.clearSelectedDirectPayMethod(); } catch (_clearError) { /* noop */ }
  }
  // 고른 결제수단의 표시 이름. 대기 오버레이 제목이 끼워 넣는다. 모듈이 없거나 미선택이면 ''.
  function _dpSelectedDirectPayMethodLabel() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.selectedDirectPayMethodLabel !== 'function') return '';
    try { return api.selectedDirectPayMethodLabel() || ''; } catch (_payLabelError) { return ''; }
  }
  // 주문에 남은 수단 코드("kakaopay"·"card_general"·"KAKAOPAY")의 표시 이름. 리다이렉트 복귀처럼
  // 선택 슬롯(TTL 120s)이 이미 만료된 시점에 티켓의 paymentMethod 로 문구를 만들 때 쓴다. 모르면 ''.
  function _dpDirectPayMethodLabelFor(method) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.directPayMethodLabel !== 'function' || typeof api.normalizeDirectPayMethodId !== 'function') return '';
    try { return api.directPayMethodLabel(api.normalizeDirectPayMethodId(method)) || ''; } catch (_payLabelForError) { return ''; }
  }
  // 고른 결제수단에서 지금 해야 할 일 한 줄. 대기 오버레이 본문이 끼워 넣는다. 모르면 ''.
  function _dpSelectedDirectPayMethodWaitText() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.selectedDirectPayMethodWaitText !== 'function') return '';
    try { return api.selectedDirectPayMethodWaitText() || ''; } catch (_payWaitError) { return ''; }
  }
  // PortOne 요청에 병합할 결제수단 필드({ payMethod, giftCertificate? }).
  // 모듈이 없으면 서버 config 값(=CARD)이 그대로 간다.
  // 🔴 payMethod 하나가 아니라 묶음인 이유: 상품권은 PortOne V2 가 giftCertificate.giftCertificateType
  // 을 필수로 요구하고 그 값을 결제창을 열기 전에 정해야 한다(빠지면 그 수단만 창이 안 뜬다).
  function _dpResolveDirectPayFields(configPayMethod) {
    var fallback = { payMethod: configPayMethod || 'CARD' };
    var api = _dpCheckoutEntry();
    if (!api || typeof api.resolveDirectPayFields !== 'function') return fallback;
    try { return api.resolveDirectPayFields(configPayMethod) || fallback; } catch (_payMethodError) { return fallback; }
  }
  // 🔴 단건 환불·청약철회 동의 여부(셸 _cdRefundConsentAgreed 와 같은 계약). 판정 정본은 공유
  // 코어이고 폴백은 false 다 — 서버는 동의 없는 주문을 거절하지 않고 '기록 없음'으로 남기므로,
  // 모듈이 안 붙었을 때 true 를 지어내는 것보다 비우는 쪽이 안전하다.
  function _dpRefundConsentAgreed() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.refundConsentAgreed !== 'function') return false;
    try { return api.refundConsentAgreed() === true; } catch (_refundConsentError) { return false; }
  }
  // 서버 결제 config 의 채널키 유무를 수단 표에 곱한다(정본 setDirectPayMethodAvailability).
  // 🔴 모르면 막지 않는다 — config 가 아직/영영 안 오면 종전대로 전부 열려 있다.
  function _dpApplyDirectPayMethodAvailability(config) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.setDirectPayMethodAvailability !== 'function') return [];
    try { return api.setDirectPayMethodAvailability(config) || []; } catch (_availabilityError) { return []; }
  }
  // 고른 수단 코드(선택을 소비하지 않고 들여다보기만 한다). 미선택·모듈 없음이면 ''.
  function _dpPeekSelectedDirectPayMethod() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.peekSelectedDirectPayMethod !== 'function') return '';
    try { return api.peekSelectedDirectPayMethod() || ''; } catch (_peekError) { return ''; }
  }
  // 그 수단만 못 쓰는 것이 실제 호출에서 드러났을 때의 낙인. 고른 수단이면 선택도 함께 풀린다.
  function _dpMarkDirectPayMethodUnavailable(id) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.markDirectPayMethodUnavailable !== 'function') return false;
    try { return api.markDirectPayMethodUnavailable(id) === true; } catch (_markError) { return false; }
  }
  // 결제창을 연 직후의 가용성 워밍업(셸 _cdWarmDirectPayMethodTiles 와 같은 계약). 모달 오픈을 막지
  // 않고, 신호가 도착하면 그 타일만 기존 '준비 중' 규격으로 내린다. 왕복은 페이지당 1회(코어가 캐시).
  function _dpWarmDirectPayMethodTiles(root) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.ensureDirectPayMethodAvailability !== 'function') return;
    try {
      api.ensureDirectPayMethodAvailability(function() {
        return _dpPaymentFetchJson('/api/payments/config', { method: 'GET' }).then(function(configRes) {
          if (!configRes || !configRes.ok) throw new Error('payment config unavailable');
          return _dpExtractBillingData(configRes.payload);
        });
      }).then(function(closed) {
        if (!closed || !closed.length || typeof api.markDirectPayMethodTilesUnavailable !== 'function') return;
        try { api.markDirectPayMethodTilesUnavailable(root, closed); } catch (_tileError) { /* noop */ }
      }, function() { /* 모르면 막지 않는다 */ });
    } catch (_warmError) { /* noop */ }
  }
  // ── 결제 영수증·재개 서술자 위임 ──────────────────────────────────────────────
  // 🔴 저장소 정본도 checkout-entry 하나다. 모듈이 없으면 조용히 no-op 이다 — 영수증이 없으면
  // 사용자는 종전대로 서버 unlock 매칭에 의존한다(회당 결제는 재결제 위험이 남는다는 뜻이라
  // 이 경로가 죽지 않도록 dp 는 항상 checkout-entry 를 함께 로드한다).
  function _dpSavePaidGrantReceipt(receipt) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.savePaidGrantReceipt !== 'function') return false;
    try { return api.savePaidGrantReceipt(receipt) === true; } catch (_receiptSaveError) { return false; }
  }
  function _dpConsumePaidGrantReceipt(query) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.consumePaidGrantReceipt !== 'function') return null;
    try { return api.consumePaidGrantReceipt(query); } catch (_receiptTakeError) { return null; }
  }
  // proof 는 결제 증빙의 **재료**다(확정 응답 + 식별자). 증빙 조립은 checkout-entry 하나가 한다.
  function _dpRunPaidResume(descriptor, proof) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.runPaidResume !== 'function') return Promise.resolve(false);
    try { return Promise.resolve(api.runPaidResume(descriptor, proof)).catch(function () { return false; }); }
    catch (_resumeRunError) { return Promise.resolve(false); }
  }
  /* 🔴 핸들러 등록은 checkout-entry 가 붙은 뒤에만 된다. 이 파일이 먼저 실행될 수 있으므로 상한을 두고
     다시 시도한다 — runPaidResume 자체도 핸들러를 8초까지 기다리므로 같은 상한을 쓴다. */
  function _dpRegisterPaidResumeHandler(kind, handler) {
    var deadline = Date.now() + 8000;
    (function attempt() {
      var api = _dpCheckoutEntry();
      if (api && typeof api.registerPaidResumeHandler === 'function') {
        try { api.registerPaidResumeHandler(kind, handler); } catch (_registerResumeError) {}
        return;
      }
      if (Date.now() >= deadline) return;
      setTimeout(attempt, 200);
    })();
  }
  // 앱에서는 /points 가 번들에 없다 — 판정이 애매하면 앱 경로(충전 모달)로 폴백한다.
  function _dpShouldUseAppStoreEntry() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.shouldUseAppStoreEntry !== 'function') return false;
    try { return api.shouldUseAppStoreEntry() === true; } catch (_appEntryError) { return false; }
  }
  // 결제창 문구 조회. 셸·React 와 같은 키·같은 사전(public/i18n)을 본다.
  // 폴백도 보간한다. 예전에는 checkout-entry 가 아직/영영 로드되지 않으면 인자를 버린 원문을 그대로
  // 돌려줘서, 결제창에 '{amount}원'·'보유 월정석 {balance}' 같은 자리표시자가 그대로 노출됐다.
  function _dpInterpolateText(text, vars) {
    var value = String(text == null ? '' : text);
    if (!vars || typeof vars !== 'object') return value;
    return value.replace(/\{(\w+)\}/g, function(match, name) {
      return Object.prototype.hasOwnProperty.call(vars, name) && vars[name] != null ? String(vars[name]) : match;
    });
  }
  function _dpCheckoutText(key, fallback, vars) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.text !== 'function') return _dpInterpolateText(fallback, vars);
    try { return api.text(key, fallback, vars); } catch (_checkoutTextError) { return _dpInterpolateText(fallback, vars); }
  }
  // 숫자 자릿수·통화 문구도 문구와 같은 정본을 탄다. 여기에 표를 따로 두면 셸·React 와 갈라진다.
  function _dpCheckoutDisplayLocale() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.displayLocale !== 'function') return 'ko-KR';
    try { return api.displayLocale(); } catch (_displayLocaleError) { return 'ko-KR'; }
  }
  // PG 결제창 UI 언어도 같은 정본을 탄다. 모듈이 안 붙었으면 종전 동작(한국어 결제창)이다.
  function _dpPgWindowLocale() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.pgWindowLocale !== 'function') return 'KO_KR';
    try { return api.pgWindowLocale(); } catch (_pgLocaleError) { return 'KO_KR'; }
  }
  // 이니시스 bypass(해외카드 노출)도 같은 정본을 탄다. 🔴 폴백은 null 이다 — bypass 없음이
  // 곧 종전 동작이므로, 모듈이 안 붙었을 때 손으로 지어낸 값을 보내는 것보다 안전하다.
  function _dpPortoneBypass() {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.portoneBypass !== 'function') return null;
    try { return api.portoneBypass(); } catch (_bypassError) { return null; }
  }
  function _dpCheckoutFormatKrw(value) {
    var api = _dpCheckoutEntry();
    if (api && typeof api.formatKrwAmount === 'function') {
      try { return api.formatKrwAmount(value, '{amount}원'); } catch (_formatKrwError) { /* 폴백으로 흡수 */ }
    }
    return Math.max(0, Math.floor(Number(value) || 0)).toLocaleString('ko-KR') + '원';
  }
  // 추천 선택지 판정 위임. 모듈이 없으면 종전 동작(등급 미상이면 이용권이 첫 카드)으로 물러난다.
  function _dpResolveCheckoutRecommendation(input) {
    var api = _dpCheckoutEntry();
    if (api && typeof api.resolveCheckoutRecommendation === 'function') {
      try { return api.resolveCheckoutRecommendation(input || {}); } catch (_dpRecommendError) { /* 폴백으로 흡수 */ }
    }
    // 🔴 /js/core/checkout-entry.js 가 아직 안 붙었을 때만 도는 최후 폴백이다 — 정본 함수와
    // 다른 답을 내면 기기마다 다른 추천을 보게 되므로, 정본과 동일한 알고리즘을 그대로 따른다.
    var opts = input || {};
    var allowPass = opts.allowPass !== false;
    var allowDirect = opts.allowDirect !== false;
    var allowMonthly = opts.allowMonthly !== false;
    var monthlyBalance = Number(opts.monthlyBalance);
    var requiredMonthlyCredits = Number(opts.requiredMonthlyCredits);
    var monthlyCovers = opts.monthlyBalanceFresh === true
      && Number.isFinite(monthlyBalance)
      && Number.isFinite(requiredMonthlyCredits)
      && requiredMonthlyCredits > 0
      && monthlyBalance >= requiredMonthlyCredits;

    var recommended = "";
    if (allowPass && opts.hasActivePassTier !== true) recommended = "pass";
    else if (allowMonthly && monthlyCovers) recommended = "monthly";
    else if (allowDirect) recommended = "direct";
    else if (allowMonthly) recommended = "monthly";
    else if (allowPass) recommended = "pass";

    var rest = [];
    if (allowDirect && recommended !== "direct") rest.push("direct");
    if (allowMonthly && recommended !== "monthly") rest.push("monthly");
    if (allowPass && recommended !== "pass") rest.push("pass");

    return {
      recommended: recommended,
      order: recommended ? [recommended].concat(rest) : rest,
      monthlyCovers: monthlyCovers,
    };
  }
  function _dpTrackCheckoutEvent(name, payload) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.trackCheckoutEvent !== 'function') return;
    try {
      var detail = payload || {};
      detail.renderer = 'standalone';
      api.trackCheckoutEvent(name, detail);
    } catch (_trackError) { /* 계측은 결제 흐름을 막지 않는다 */ }
  }
  // 빈 문자열을 돌려주면 호출부가 기존 충전 모달 폴백을 그대로 탄다(모듈 미로딩 대비).
  function _dpBuildPassStoreUrl(coinPrice, passCoverage, source) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.buildPassStoreUrl !== 'function') return '';
    try {
      return api.buildPassStoreUrl({
        costCoins: coinPrice,
        currentTier: (passCoverage && (passCoverage.passTier || passCoverage.tier)) || '',
        source: source
      });
    } catch (_passStoreUrlError) { return ''; }
  }
  // 이용권을 사러 떠나기 직전에 남긴다 — /points 가 결제 성공 후 이 지점으로 돌려보낸다.
  function _dpRememberCheckoutReturn(featureKey, options) {
    var api = _dpCheckoutEntry();
    if (!api || typeof api.rememberCheckoutReturn !== 'function') return;
    try {
      api.rememberCheckoutReturn({
        url: String(window.location.pathname || '/') + String(window.location.search || '') + String(window.location.hash || ''),
        featureKey: String(featureKey || ''),
        paidResume: api.buildPaidResumeContext(options || {})
      });
    } catch (_rememberError) { /* 복귀 지점 저장 실패는 결제를 막지 않는다 */ }
  }
  var _dpSnapshotRevalidateInFlight = false;

  // stale 'none' 을 읽었을 때의 백그라운드 갱신. 결제창이 어차피 쓰는 /api/billing/balance 를 재사용하고
  // (같은 응답이 스냅샷을 채운다) 동시 1건만 돌린다 — 이 경로에는 기존 dedup 이 없어 여기서 한 겹만 건다.
  function _dpRevalidateSubscriptionSnapshot() {
    try {
      if (_dpSnapshotRevalidateInFlight) return;
      if (typeof _dpFetchMoonlightStoneBalance !== 'function') return;
      if (!_dpHasSessionHint()) return;
      _dpSnapshotRevalidateInFlight = true;
      _dpFetchMoonlightStoneBalance({}).catch(function() {}).then(function() {
        _dpSnapshotRevalidateInFlight = false;
      });
    } catch (_) {
      _dpSnapshotRevalidateInFlight = false;
    }
  }

  // 건당 상한은 이용권을 산 정책 버전의 표로 읽는다(셸 _cdRecordMembershipPassInBackground 와 같은 규칙).
  function _dpMembershipPassLimitForTier(tier, policyVersion) {
    var api = _dpPassVerdict();
    if (!api) return 0;
    return (typeof api.passLimitForPolicy === 'function' && api.passLimitForPolicy(tier, policyVersion)) || api.passLimitForTier(tier);
  }

  // 셸의 __cdResolveAuthScopeId 와 동일한 규칙(_dpResolveIdScope)이라 키가 정확히 일치한다.
  function _dpSubSnapshotUserId() {
    try { return _dpResolveIdScope(_dpReadAuthUser()); } catch (_) { return ''; }
  }

  function _dpHasVerifiedAuthCacheForUser(user) {
    try {
      if (typeof window.__cdHasVerifiedAuthCache === 'function') {
        return window.__cdHasVerifiedAuthCache(user) === true;
      }
      var raw = localStorage.getItem('fortune_auth_cache_verified_v1') || '';
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      var verifiedAt = Number(parsed && parsed.verifiedAt || 0);
      var verifiedScope = String(parsed && parsed.scope || '').trim().toLowerCase();
      var userScope = _dpResolveIdScope(user);
      return !!userScope
        && verifiedScope === userScope
        && Number.isFinite(verifiedAt)
        && verifiedAt > 0
        && Date.now() - verifiedAt <= 10 * 60 * 1000;
    } catch (_) {
      return false;
    }
  }

  function _dpRemoveSubscriptionSnapshot(userId) {
    var api = _dpPassVerdict();
    if (api) api.removeSnapshot(userId);
  }

  // options.allowStaleNone: TTL 을 넘긴 'none' 도 { stale:true } 로 돌려받는다(삭제하지 않음).
  // 'active' 는 이용권 만료일이 남아 있으면 TTL 을 넘겨도 { stale:true } 로 유지된다(판정은 그대로 유효).
  function _dpReadSubscriptionSnapshotLocal(options) {
    var api = _dpPassVerdict();
    if (!api) return null;
    return api.readSnapshot(_dpSubSnapshotUserId(), options);
  }

  function _dpReadSubscriptionSnapshot(options) {
    try {
      if (typeof window.__cdReadSubscriptionSnapshot === 'function'
        && window.__cdReadSubscriptionSnapshot !== _dpReadSubscriptionSnapshotLocal) {
        // 셸 안에서 돌 때는 셸 리더가 정본 — 옵션도 그대로 넘겨 판정이 두 벌로 갈라지지 않게 한다.
        return window.__cdReadSubscriptionSnapshot(options);
      }
    } catch (_) {}
    return _dpReadSubscriptionSnapshotLocal(options);
  }

  // 서버가 확인해 준 등급만 저장한다(degraded 응답은 호출부에서 이미 걸러진다).
  function _dpWriteSubscriptionSnapshot(membership, source) {
    var api = _dpPassVerdict();
    if (!api) return;
    api.storeStatus(_dpSubSnapshotUserId(), membership, source || 'destiny-profile');
  }

  // 셸이 없는 독립 페이지에서도 같은 리더를 다른 코드가 재사용할 수 있게 노출한다(셸 정본은 덮지 않는다).
  try {
    if (typeof window.__cdReadSubscriptionSnapshot !== 'function') {
      window.__cdReadSubscriptionSnapshot = _dpReadSubscriptionSnapshotLocal;
    }
  } catch (_) {}

  // 서버 왕복 없이 '이용권 미커버'가 확정되는 신호만 판정한다.
  // 🔴 지연·타임아웃은 절대 근거로 쓰지 않는다 — 느린 것과 없는 것을 혼동하면 이용권 보유자가 결제창으로 샌다.
  function _dpResolveCertainPassMiss(coinPrice, featureKey) {
    var cost = Math.max(0, Math.floor(Number(coinPrice || 0)));
    if (!(cost > 0)) return '';
    // (1) 미로그인 — 자격증명이 없으면 서버는 반드시 401이고, 이 집합에 이용권 보유자는 0명이다.
    if (!_dpHasSessionHint()) return 'signed_out';
    // stale 'none' 도 읽어 갱신을 예약하지만 미보유 확정은 신선한 'none' 만이다(pass-verdict 가 판정, 2026-11-18).
    // 확정이 아니어도 여기서 서버를 기다리지 않는다 — 아래 경로는 곧바로 결제창을 연다.
    var snapshot = _dpReadSubscriptionSnapshot({ allowStaleNone: true });
    if (!snapshot) return '';
    if (snapshot.stale === true) _dpRevalidateSubscriptionSnapshot();
    // (2)(3)(4) 서버가 '이용권 없음'이라고 답한 기록 / 건당 한도 초과 / 월 이용 한도 소진 — 판정과 사유
    // 문자열은 pass-verdict 정본 하나가 낸다(subscription_snapshot_none · snapshot_pass_limit_exceeded ·
    // monthly_pass_limit_exceeded). 모듈이 없으면 확정하지 않는다(서버 검사로 폴백).
    var api = _dpPassVerdict();
    if (!api) return '';
    var verdict = api.resolveVerdict(snapshot, cost, featureKey);
    // 키를 모르면 라이트 운세인지 알 수 없다. 소진만으로 미커버를 확정하지 않고 서버에 묻는다.
    if (!featureKey && verdict && verdict.reason === api.REASON_MONTHLY_LIMIT) return '';
    return verdict && verdict.cannotCover ? String(verdict.reason || 'subscription_snapshot_none') : '';
  }

  function _dpReadActiveMembershipCoverage(cost, featureKey) {
    try {
      var api = _dpPassVerdict();
      if (!api) return null;
      var snapshot = _dpReadSubscriptionSnapshot();
      if (!snapshot) {
        var user = _dpReadAuthUser();
        var sub = user && user.profileSubscription;
        if (sub && typeof sub === 'object' && _dpHasVerifiedAuthCacheForUser(user)) {
          snapshot = api.storeStatus(_dpResolveIdScope(user), sub, 'verified-auth-cache');
        }
      }
      if (!snapshot) return null;
      if (snapshot.stale === true) _dpRevalidateSubscriptionSnapshot();
      var verdict = api.resolveVerdict(snapshot, cost, featureKey);
      if (verdict.coversNow) return { tier: verdict.tier, freeLimit: verdict.passLimit };
      return null;
    } catch (_) {
      return null;
    }
  }

  /**
   * 1회 결제 게이트 — 영구 해금 없이 사용할 때마다 cost 기준으로 확인.
   * @param {number} cost   결제 기준 수
   * @param {string} reason 기능명 (알림 문구용)
   * @param {Function} cb   성공 시 호출할 콜백
   */
  function _dpNormalizeBillingFetchResult(result) {
    var payload = {};
    if (result && result.payload && typeof result.payload === 'object') payload = result.payload;
    else if (result && result.data && typeof result.data === 'object') payload = result.data;
    return {
      ok: !!(result && result.ok),
      status: Number((result && result.status) || 0),
      payload: payload,
    };
  }

  function _dpPaymentFetchJson(pathname, init, options) {
    var opts = options || {};
    var requestInit = Object.assign({}, init || {});
    requestInit.headers = _dpBuildAuthHeaders(Object.assign(
      { 'Content-Type': 'application/json' },
      requestInit.headers || {}
    ));
    var requestMethod = String(requestInit.method || 'GET').toUpperCase();
    var retryOptions = Object.assign({}, opts, {
      retryTransient: requestMethod === 'GET' && opts.retryTransient === true,
      maxTransientRetries: opts.maxTransientRetries == null ? 1 : opts.maxTransientRetries,
    });
    if (typeof window.fetchJsonWithAuth === 'function') {
      return _dpRunTransientRetry(function() {
        return window.fetchJsonWithAuth(pathname, requestInit);
      }, retryOptions, _dpNormalizeBillingFetchResult);
    }
    return _dpFetchJsonWithFallback(pathname, requestInit, Object.assign({
      retryOn401: requestMethod === 'GET',
      // 셸이 없는 App Router 페이지에서 쓰이는 폴백 경로다. 셸의 resolveTimeoutMs 는 결제 POST
      // (coin-gate/checkout/confirm)에 25s 를 주는데 여기가 20s 라 어긋나 있었다 — 공유혀 Mongo 에서
      // 클라가 먼저 끊으면 status 0 → "네트워크 오류" 로 PG창이 안 열리고, confirm 이 끊기면
      // 승인은 됐는데 지급이 안 된다. 이 헬퍼의 호출부는 전부 결제 경로이므로 상한을 맞춘다.
      timeoutMs: 25000,
    }, retryOptions)).then(_dpNormalizeBillingFetchResult);
  }

  function _dpExtractBillingData(payload) {
    if (!payload || typeof payload !== 'object') return {};
    return (payload.data && typeof payload.data === 'object') ? payload.data : payload;
  }

  function _dpFindCheckoutOrder(payload) {
    function visit(node, depth, seen) {
      if (!node || typeof node !== "object" || depth > 5) return null;
      if (seen.indexOf(node) >= 0) return null;
      seen.push(node);
      var candidates = [
        node,
        node.order,
        node.payment,
        node.payment && node.payment.order,
        node.checkout,
        node.checkout && node.checkout.order,
        node.result,
        node.result && node.result.order,
        node.data,
        node.data && node.data.order,
        node.payload,
        node.payload && node.payload.order,
      ];
      for (var i = 0; i < candidates.length; i += 1) {
        var candidate = candidates[i];
        if (!candidate || typeof candidate !== "object") continue;
        var merchantUid = String(candidate.merchantUid || candidate.paymentId || candidate.orderId || "").trim();
        var paymentAmount = Number(candidate.paymentAmount || candidate.totalAmount || candidate.amountKRW || candidate.amountKrw || candidate.amount || 0);
        if (merchantUid && Number.isFinite(paymentAmount) && paymentAmount > 0) {
          if (!candidate.merchantUid) candidate.merchantUid = merchantUid;
          if (!candidate.paymentAmount) candidate.paymentAmount = paymentAmount;
          return candidate;
        }
      }
      for (var j = 0; j < candidates.length; j += 1) {
        var nested = candidates[j];
        if (!nested || typeof nested !== "object" || nested === node) continue;
        var found = visit(nested, depth + 1, seen);
        if (found) return found;
      }
      return null;
    }
    return visit(payload, 0, []);
  }

  function _dpIsCheckoutAccessBypass(payload, featureKey) {
    if (!payload || typeof payload !== "object") return false;
    var requestedFeature = String(featureKey || "").trim();
    var responseFeature = String(payload.featureKey || payload.contentId || (payload.accessGrant && payload.accessGrant.featureKey) || "").trim();
    if (requestedFeature && responseFeature && requestedFeature !== responseFeature) return false;
    var accessType = String(payload.accessType || payload.transactionType || (payload.accessGrant && payload.accessGrant.accessType) || "").trim().toLowerCase();
    return Boolean(
      payload.alreadyUnlocked === true ||
      payload.__cdPassGateResolved === true ||
      payload.freeBySubscription === true ||
      payload.freeBySubscription === "true" ||
      accessType === "already_unlocked" ||
      accessType === "membership_pass"
    );
  }

  function _dpReadBillingMessage(payload, fallback) {
    if (payload && typeof payload === 'object') {
      if (payload.message) return String(payload.message);
      if (payload.error && payload.error.message) return String(payload.error.message);
    }
    return String(fallback || '결제 처리에 실패했습니다.');
  }

  /* 🔴 월정석 409(MONTHLY_CREDIT_CONSUME_IN_PROGRESS)는 확정 실패가 아니다.
     서버는 "차감이 아직 확정되지 않았다"는 뜻으로만 이 코드를 쓰고 retryable 로 표시한다
     (worker/payments/errors.js — MOONSTONE_IN_PROGRESS · MOONSTONE_CONTENDED 둘 다 여기로 접힌다).
     세 경우 모두 **아무것도 차감되지 않은 상태**라 재요청이 안전하다.

     🔴 재시도는 반드시 **같은 requestId** 로 한다. 그 값이 원장의 sourceId 이고, 형제 요청이
     이미 차감을 끝냈다면 서버가 그 결과를 그대로(replayed) 돌려주므로 이중차감이 원천 봉쇄된다.
     새 requestId 를 발급하면 원장 행이 따로 생겨 **두 번 차감된다** — 서버가 이 상황에서
     402 가 아니라 409 를 내는 이유가 정확히 그것이다(worker/payments/moonstone.js).
     정적 셸 _cdRunMonthlyCreditGate 와 같은 계약이다(3회 · 250ms 배수 대기). */
  var _DP_MOONSTONE_RETRY_ATTEMPTS = 3;

  function _dpIsMoonstoneRetryable(status, code) {
    return Number(status) === 409
      || String(code || '').trim().toUpperCase() === 'MONTHLY_CREDIT_CONSUME_IN_PROGRESS';
  }

  // runOnce: 요청 1회를 도는 thunk(같은 requestId 를 닫아 두어야 한다)
  // readResult: 응답에서 { ok, status, code } 를 뽑는 함수(호출부마다 응답 shape 이 다르다)
  async function _dpRunMoonstoneWithRetry(runOnce, readResult) {
    var res = null;
    for (var attempt = 0; attempt < _DP_MOONSTONE_RETRY_ATTEMPTS; attempt += 1) {
      if (attempt > 0) {
        await new Promise(function (resolve) { window.setTimeout(resolve, 250 * attempt); });
      }
      res = await runOnce();
      var info = readResult(res) || {};
      if (info.ok) break;
      if (!_dpIsMoonstoneRetryable(info.status, info.code)) break;
    }
    return res;
  }

  function _dpReadBillingCode(payload) {
    if (!payload || typeof payload !== 'object') return '';
    return String(payload.code || payload.errorCode || (payload.error && payload.error.code) || '');
  }

  function _dpToText(value) {
    return String(value === undefined || value === null ? '' : value).trim();
  }

  function _dpPickText(values) {
    for (var i = 0; i < values.length; i += 1) {
      var text = _dpToText(values[i]);
      if (text) return text;
    }
    return '';
  }

  function _dpIsValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(_dpToText(value));
  }

  function _dpDigitsOnly(value) {
    return _dpToText(value).replace(/\D+/g, '');
  }

  // 입력 중인 값을 010-1234-5678 모양으로 만든다. 저장 직전에 _dpNormalizePaymentPhoneNumber 가
  // 하이픈을 다시 벗기므로 표시 전용이다(셸 _cdFormatKoreanPhoneInput 과 같은 규칙).
  function _dpFormatKoreanPhoneInput(value) {
    var digits = String(value == null ? '' : value).replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 3) return digits;
    var middleLength = digits.length > 10 ? 4 : 3;
    if (digits.length <= 3 + middleLength) return digits.slice(0, 3) + '-' + digits.slice(3);
    return digits.slice(0, 3) + '-' + digits.slice(3, 3 + middleLength) + '-' + digits.slice(3 + middleLength);
  }

  function _dpNormalizePaymentPhoneNumber(value) {
    var digits = _dpDigitsOnly(value);
    var normalized = digits.indexOf('82') === 0 && digits.length >= 11 ? ('0' + digits.slice(2)) : digits;
    return /^01\d{8,9}$/.test(normalized) ? normalized : '';
  }

  function _dpReadPaymentPhoneState(payload) {
    var data = _dpExtractBillingData(payload || {});
    var phoneNumber = _dpNormalizePaymentPhoneNumber(data.phoneNumber || data.phone || data.mobile || data.mobileNumber || data.buyerTel || data.buyer_tel);
    return {
      hasPhone: Boolean(phoneNumber || data.hasPhone),
      maskedPhone: String(data.maskedPhone || '').trim(),
      phoneNumber: phoneNumber
    };
  }

  // 🔴 조회 실패를 던지지 않고 checked:false 로 구분한다(셸 _cdGetPaymentPhoneStatus 와 같은 계약).
  // "확인 실패"는 "번호 없음"이 아니다 — 401/503/쿨다운을 미보유로 세탁하면 서버에 번호가 있어도 다시 묻는다.
  // 재시도를 밖에서 감싸지 않는다: _dpPaymentFetchJson 이 이미 타임아웃(_DP_FETCH_TIMEOUT_MS)을 갖고 있다.
  async function _dpGetPaymentPhoneStatus() {
    var result;
    try {
      result = await _dpPaymentFetchJson('/api/me/payment-phone', { method: 'GET' });
    } catch (_lookupError) {
      return { checked: false, hasPhone: false, maskedPhone: '', phoneNumber: '' };
    }
    if (!result || !result.ok) return { checked: false, hasPhone: false, maskedPhone: '', phoneNumber: '' };
    var state = _dpReadPaymentPhoneState(result.payload);
    state.checked = true;
    return state;
  }

  // 🔴 결제용 휴대폰 번호 선택 동의 고지 (개인정보 보호법 제15조 제2항).
  // 렌더러가 3벌이라(React app/_lib/payment-phone-prompt.ts · 셸 index.html · 이 독립 폴백)
  // 아래 문자열은 **글자 그대로 같아야 한다** — verify:payment-phone-consent 가 동일성을 강제한다.
  // 거부 시 불이익은 사실대로 적는다: 이용권도 카드로 사는 상품이라 거부하면 카드 결제가 통째로
  // 막히고, 남는 수단은 이벤트로 지급된 월정석뿐이다.
  var DP_PAYMENT_PHONE_CONSENT_LINES = [
    '수집 항목 · 휴대폰 번호',
    '이용 목적 · 결제 진행 및 구매자 확인 (결제대행사 포트원·KG이니시스에 전달)',
    '보유·이용 기간 · 회원 탈퇴 시까지 (법령상 보존 의무가 있는 거래기록은 그 기간)',
    '거부 권리 · 동의하지 않아도 됩니다. 다만 이용권 구매를 포함한 모든 카드 결제에 번호가 필요해 진행할 수 없고, 보유하신 월정석으로만 이용하실 수 있어요.'
  ];
  var DP_PAYMENT_PHONE_CONSENT_LABEL = '결제 진행 목적의 휴대폰 번호 수집·이용에 동의합니다. (필수)';
  var DP_PAYMENT_PHONE_CONSENT_REQUIRED = '휴대폰 번호 수집·이용에 동의해 주셔야 결제를 진행할 수 있어요.';

  /**
   * 소셜 계정에서 번호를 가져오는 가속 버튼의 문구.
   *
   * 🔴 위 고지와 같은 이유로 렌더러 3벌에 **글자 그대로 같아야 한다** —
   * verify:payment-phone-consent 가 동일성을 강제한다.
   *
   * 이 버튼은 **가속기일 뿐이다.** 눌러도 안 되면(팝업 차단·거부·공급자 오류) 아래 직접 입력이
   * 항상 그대로 남아 있다. 그래서 실패 문구가 전부 "아래에 직접 입력해 주세요" 로 끝난다.
   */
  var DP_PAYMENT_PHONE_SOCIAL_CTA_KAKAO = '카카오에서 번호 가져오기';
  var DP_PAYMENT_PHONE_SOCIAL_CTA_NAVER = '네이버에서 번호 가져오기';
  var DP_PAYMENT_PHONE_SOCIAL_BLOCKED = '팝업이 차단됐어요. 아래에 직접 입력해 주세요.';
  var DP_PAYMENT_PHONE_SOCIAL_FAILED = '번호를 가져오지 못했어요. 아래에 직접 입력해 주세요.';
  /** 공급자에게서 번호를 가져오는 경로일 때 제목 아래 설명. 직접 입력 안내를 대신한다. */
  var DP_PAYMENT_PHONE_SOCIAL_DESC = '소셜 계정에 등록된 번호를 가져옵니다. 동의 창에서 번호 제공에 동의하면 결제가 이어집니다.';
  var DP_SOCIAL_CONSENT_TIMEOUT_MS = 120000;

  function dpPaymentPhoneSocialCtaLabel(provider) {
    if (provider === 'kakao') return DP_PAYMENT_PHONE_SOCIAL_CTA_KAKAO;
    if (provider === 'naver') return DP_PAYMENT_PHONE_SOCIAL_CTA_NAVER;
    return '';
  }

  /**
   * 지금 번호를 가져올 수 있는 소셜 공급자. 판정은 서버가 한다(계정 연결 ∩ 동의항목 승인).
   * 🔴 던지지 않는다 — 가속 버튼을 띄울지의 재료일 뿐이라, 못 물어보면 직접 입력만 남으면 된다.
   */
  async function dpGetSocialPhoneProviders() {
    try {
      var result = await _dpPaymentFetchJson('/api/me/payment-phone', { method: 'GET' });
      if (!result || !result.ok) return [];
      var list = result.payload && result.payload.socialPhoneProviders;
      return Array.isArray(list) ? list : [];
    } catch (_socialProvidersError) {
      return [];
    }
  }


  async function _dpSavePaymentPhoneNumber(phoneNumber, consented) {
    var result = await _dpPaymentFetchJson('/api/me/payment-phone', {
      method: 'POST',
      // phoneConsent 는 모달에서 받은 동의를 서버에 남기기 위한 값이다(제22조 입증책임).
      body: JSON.stringify({ phone: phoneNumber, phoneConsent: consented === true })
    });
    if (!result || !result.ok) throw new Error(_dpDescribePaymentPhoneSaveFailure(result));
    var saved = _dpReadPaymentPhoneState(result.payload);
    if (!saved.phoneNumber) saved.phoneNumber = _dpNormalizePaymentPhoneNumber(phoneNumber);
    try {
      var currentUser = _dpReadAuthUser() || {};
      if (saved.phoneNumber) _dpPersistSessionUser(Object.assign({}, currentUser, { phoneNumber: saved.phoneNumber, phone: currentUser.phone || saved.phoneNumber }));
    } catch (_) {}
    return saved;
  }

  // 서버 원문(예: 교차출처 승격으로 생긴 403 "Invalid auth request origin.")을 그대로 띄우지 않는다.
  function _dpDescribePaymentPhoneSaveFailure(result) {
    var status = Number((result && result.status) || 0);
    var payload = (result && result.payload) || {};
    var code = String(payload.code || '').trim().toLowerCase();
    if (status === 0) return '네트워크가 불안정해 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';
    if (code === 'csrf_origin_mismatch') return '일시적인 문제로 저장하지 못했어요. 다시 시도해 주세요.';
    if (status === 401) return '로그인이 만료됐어요. 다시 로그인한 뒤 시도해 주세요.';
    if (status === 400) return '휴대폰 번호를 정확히 입력해 주세요.';
    if (status >= 500) return '서버가 잠시 불안정해요. 잠시 후 다시 시도해 주세요.';
    return '휴대폰 번호 저장에 실패했어요. 잠시 후 다시 시도해 주세요.';
  }

  // window.prompt 는 카카오·인스타·네이버 등 인앱 웹뷰에서 억제되어 즉시 null 을 반환한다. 그러면
  // 번호를 넣을 방법이 없는 채로 throw 되어 결제창이 아예 열리지 않았다 — 인페이지 모달로 교체한다.
  function _dpPromptPaymentPhoneNumber() {
    if (typeof document === 'undefined') return Promise.resolve(null);
    return new Promise(function(resolve) {
      var settled = false;
      var overlay = document.createElement('div');
      var card = document.createElement('form');
      var rule = document.createElement('div');
      var title = document.createElement('h2');
      var desc = document.createElement('p');
      var fieldLabel = document.createElement('label');
      var input = document.createElement('input');
      var error = document.createElement('p');
      var socialButton = document.createElement('button');
      var notice = document.createElement('p');
      var disclosure = document.createElement('ul');
      var consentLabel = document.createElement('label');
      var consentInput = document.createElement('input');
      var consentText = document.createElement('span');
      var policy = document.createElement('p');
      var policyLink = document.createElement('a');
      var actions = document.createElement('div');
      var cancelButton = document.createElement('button');
      var submitButton = document.createElement('button');

      function onOverlayKeydown(event) {
        if (event.key === 'Escape' || event.keyCode === 27) {
          if (input.disabled) return;
          event.preventDefault();
          close(null);
        }
      }

      function close(value) {
        if (settled) return;
        settled = true;
        try { document.removeEventListener('keydown', onOverlayKeydown, true); } catch (_) {}
        try { input.value = ''; } catch (_) {}
        try { overlay.remove(); } catch (_) {}
        resolve(value || null);
      }

      // 🔴 공급자가 번호를 줄 수 있으면 **직접 입력을 보여주지 않는다**(2026-08-25). 카카오·네이버는
      // 전화번호가 선택 동의라 거부한 채로 가입이 끝날 수 있고, 그 사용자는 결제할 때 자기 소셜에서
      // 동의해야 한다. 구글은 애초에 번호를 주지 않으므로 이 묶음이 그대로 보인다.
      // 🔴 이 함수를 지우고 항상 보이게 되돌리면, 소셜 동의 경로가 "둘 중 아무거나" 로 돌아간다.
      function setManualEntryVisible(visible) {
        var nodes = [fieldLabel, input, notice, consentLabel, submitButton];
        for (var mi = 0; mi < nodes.length; mi += 1) {
          if (nodes[mi]) nodes[mi].style.display = visible ? '' : 'none';
        }
      }

      function setBusy(isBusy) {
        input.disabled = !!isBusy;
        consentInput.disabled = !!isBusy;
        cancelButton.disabled = !!isBusy;
        submitButton.disabled = !!isBusy;
        socialButton.disabled = !!isBusy;
        submitButton.style.opacity = isBusy ? '.62' : '1';
        submitButton.textContent = isBusy ? '저장 중...' : '저장하고 결제 계속하기';
      }

      // 동의 여부에 따라 카드 테두리를 바꿔 '무엇을 더 해야 하는지'를 색으로도 알린다.
      function syncConsentAffordance() {
        consentLabel.style.borderColor = consentInput.checked ? 'rgba(232,213,163,.55)' : 'rgba(196,181,253,.22)';
        consentLabel.style.background = consentInput.checked ? 'rgba(38,29,74,.62)' : 'rgba(16,12,38,.55)';
      }

      // 🔴 스타일·구조는 셸 정본(index.html _cdPromptDirectCheckoutPhoneNumber)과 같은 규격이다.
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-labelledby', 'dp-payment-phone-title');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(130% 100% at 50% 0%,rgba(36,26,74,.78),rgba(6,4,16,.92));backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);';
      card.style.cssText = 'width:min(420px,100%);max-height:calc(100vh - 36px);overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;border:1px solid rgba(232,213,163,.20);border-radius:22px;background:linear-gradient(168deg,#181334,#100c26 55%,#0b0819);box-shadow:0 30px 88px rgba(3,2,12,.66);padding:24px 22px 20px;color:#f6f3ff;font-family:inherit;';
      rule.style.cssText = 'width:34px;height:2px;margin:0 0 14px;border-radius:2px;background:linear-gradient(90deg,#e8d5a3,rgba(196,181,253,.35));';
      title.style.cssText = 'margin:0 0 8px;font-size:19px;font-weight:800;line-height:1.4;letter-spacing:-.01em;color:#f8f6ff;';
      desc.style.cssText = 'margin:0 0 18px;color:rgba(211,205,236,.8);font-size:13.5px;line-height:1.68;';
      fieldLabel.style.cssText = 'display:block;margin:0 0 8px;color:rgba(232,213,163,.9);font-size:12px;font-weight:700;';
      input.style.cssText = 'width:100%;height:52px;box-sizing:border-box;border-radius:14px;border:1px solid rgba(196,181,253,.30);background:rgba(8,6,20,.7);color:#f8f6ff;font-size:16px;font-weight:600;letter-spacing:.02em;padding:0 15px;outline:none;transition:border-color .16s ease,box-shadow .16s ease;';
      error.style.cssText = 'min-height:18px;margin:9px 0 0;color:#f7b7c4;font-size:12.5px;line-height:1.5;';
      notice.style.cssText = 'margin:9px 0 0;color:rgba(198,190,228,.72);font-size:11.5px;line-height:1.55;';
      disclosure.style.cssText = 'margin:12px 0 0;padding:12px 14px;list-style:none;border:1px solid rgba(196,181,253,.20);border-radius:14px;background:rgba(6,4,16,.5);color:rgba(210,203,238,.85);font-size:11.5px;line-height:1.6;';
      consentLabel.style.cssText = 'display:flex;align-items:flex-start;gap:11px;margin-top:12px;padding:11px 12px;box-sizing:border-box;min-height:44px;border:1px solid rgba(196,181,253,.22);border-radius:14px;background:rgba(16,12,38,.55);cursor:pointer;color:#eee9ff;font-size:12.5px;line-height:1.6;transition:border-color .16s ease,background-color .16s ease;';
      consentInput.style.cssText = 'flex:0 0 auto;width:19px;height:19px;margin:1px 0 0;accent-color:#c4b5fd;cursor:pointer;';
      policy.style.cssText = 'margin:9px 0 0;font-size:11.5px;line-height:1.5;';
      policyLink.style.cssText = 'color:rgba(232,213,163,.9);text-decoration:underline;text-underline-offset:3px;';
      actions.style.cssText = 'display:flex;gap:10px;margin-top:18px;';
      cancelButton.style.cssText = 'flex:0 0 auto;min-height:48px;border-radius:14px;border:1px solid rgba(196,181,253,.24);background:rgba(255,255,255,.04);color:#cfc7ea;padding:0 18px;font-size:14px;font-weight:700;cursor:pointer;';
      submitButton.style.cssText = 'flex:1;min-height:48px;border-radius:14px;border:0;background:linear-gradient(135deg,#f0dcab,#d9bd7c);color:#231a3a;padding:0 16px;font-size:14.5px;font-weight:800;letter-spacing:-.01em;cursor:pointer;box-shadow:0 10px 26px rgba(217,189,124,.24);';

      title.id = 'dp-payment-phone-title';
      title.textContent = '단건결제를 위해 휴대폰 번호가 필요해요';
      var manualDesc = 'KG이니시스 결제 진행에 필요한 정보입니다. 최초 1회만 입력하면 다음 결제부터는 바로 결제창이 열립니다.';
      desc.textContent = manualDesc;
      input.id = 'dp-payment-phone-input';
      input.type = 'tel';
      input.inputMode = 'tel';
      input.autocomplete = 'tel';
      input.placeholder = '010-1234-5678';
      input.setAttribute('aria-describedby', 'dp-payment-phone-notice');
      fieldLabel.htmlFor = input.id;
      fieldLabel.textContent = '휴대폰 번호';
      notice.id = 'dp-payment-phone-notice';
      notice.textContent = '입력한 번호는 결제 진행 목적으로만 사용되며 서버에 암호화해 저장됩니다.';
      DP_PAYMENT_PHONE_CONSENT_LINES.forEach(function(line, lineIndex) {
        var item = document.createElement('li');
        item.textContent = line;
        if (lineIndex > 0) item.style.cssText = 'margin-top:6px;padding-top:6px;border-top:1px solid rgba(196,181,253,.12);';
        disclosure.appendChild(item);
      });
      consentInput.type = 'checkbox';
      consentInput.id = 'dp-payment-phone-consent';
      consentText.textContent = DP_PAYMENT_PHONE_CONSENT_LABEL;
      consentLabel.htmlFor = consentInput.id;
      consentLabel.appendChild(consentInput);
      consentLabel.appendChild(consentText);
      consentInput.addEventListener('change', function() {
        syncConsentAffordance();
        if (consentInput.checked && error.textContent === DP_PAYMENT_PHONE_CONSENT_REQUIRED) error.textContent = '';
      });
      policyLink.href = '/privacy';
      policyLink.target = '_blank';
      policyLink.rel = 'noopener';
      policyLink.textContent = '개인정보처리방침 전문';
      policy.appendChild(policyLink);
      cancelButton.type = 'button';
      cancelButton.textContent = '취소';
      submitButton.type = 'submit';
      submitButton.textContent = '저장하고 결제 계속하기';

      // 인라인 스타일이라 :focus 를 쓸 수 없다 — 포커스 링을 이벤트로 켠다(키보드 사용자에게 필요).
      input.addEventListener('focus', function() {
        input.style.borderColor = 'rgba(232,213,163,.7)';
        input.style.boxShadow = '0 0 0 3px rgba(196,181,253,.18)';
      });
      input.addEventListener('blur', function() {
        input.style.borderColor = 'rgba(196,181,253,.30)';
        input.style.boxShadow = 'none';
      });
      // 입력 즉시 010-1234-5678 로 정돈한다. 저장 직전 정규화가 하이픈을 다시 벗긴다.
      input.addEventListener('input', function() {
        var formatted = _dpFormatKoreanPhoneInput(input.value);
        if (formatted !== input.value) input.value = formatted;
      });
      socialButton.type = 'button';
      // 보조 수단이라 제출 버튼보다 낮은 위계로 둔다(테두리만, 채우지 않음).
      socialButton.style.cssText = 'display:none;width:100%;min-height:46px;margin:2px 0 0;box-sizing:border-box;'
        + 'border-radius:14px;border:1px solid rgba(232,213,163,.42);background:rgba(232,213,163,.08);color:#f0dcab;'
        + 'padding:0 14px;font-size:13.5px;font-weight:700;letter-spacing:-.01em;cursor:pointer;';

      // ── 소셜 추가 동의 (가속기) ───────────────────────────────────────────────────
      // 🔴 전체 페이지 리다이렉트 폴백을 만들지 않는다. 이 모달이 뜬 시점에는 주문이 이미
      // 생성돼 있어(POST /api/billing/checkout) 페이지를 떠나면 미결제 주문이 남는다.
      // 팝업이 막히면 그냥 버튼을 감춘다 — 직접 입력이 항상 살아 있으므로 막다른 길이 아니다.
      //
      // 🔴 팝업 URL 은 **상대 경로**다. 프로덕션은 워커가 사이트와 API 를 같은 오리진에서 서빙한다
      // (worker/wrangler.toml: SITE_BASE_URL = AUTH_API_BASE_URL = https://code-destiny.com).
      var socialProvider = '';
      var socialPopup = null;
      var socialPoll = 0;
      var socialTimeout = 0;
      var onSocialMessage = null;

      function stopWatchingSocialPopup() {
        if (socialPoll) { try { clearInterval(socialPoll); } catch (_) {} }
        if (socialTimeout) { try { clearTimeout(socialTimeout); } catch (_) {} }
        socialPoll = 0;
        socialTimeout = 0;
        if (onSocialMessage) { try { window.removeEventListener('message', onSocialMessage); } catch (_) {} }
        onSocialMessage = null;
        socialPopup = null;
      }

      function resetSocialButton() {
        socialButton.disabled = false;
        socialButton.textContent = dpPaymentPhoneSocialCtaLabel(socialProvider);
      }

      function releaseSocialButton() {
        stopWatchingSocialPopup();
        if (settled) return;
        resetSocialButton();
      }

      socialButton.addEventListener('click', function() {
        if (!socialProvider) return;
        var startUrl = '/api/auth/oauth/' + socialProvider + '/start?mode=phone-consent';
        try {
          socialPopup = window.open(startUrl, 'cdPhoneConsent', 'width=480,height=720');
        } catch (_openError) {
          socialPopup = null;
        }
        if (!socialPopup) {
          // 🔴 여기가 유일한 안전 밸브다. 팝업이 막힌 사용자는 소셜 동의 창을 열 방법이 없으므로,
          // 그때만 직접 입력을 되살린다 — 동의 우회가 아니라 브라우저 조건에 대한 대비이고,
          // 어차피 같은 번호를 같은 고지·동의와 함께 받는다. 이걸 지우면 그 사용자는 결제를 못 한다.
          socialButton.style.display = 'none';
          setManualEntryVisible(true);
          desc.textContent = manualDesc;
          error.textContent = DP_PAYMENT_PHONE_SOCIAL_BLOCKED;
          try { input.focus(); } catch (_) {}
          return;
        }
        socialButton.disabled = true;
        socialButton.textContent = '동의 창을 여는 중...';
        error.textContent = '';

        var expectedOrigin = window.location.origin;
        onSocialMessage = function(event) {
          if (event.origin !== expectedOrigin) return;
          if (socialPopup && event.source !== socialPopup) return;
          var data = event.data;
          if (!data || data.type !== 'cd-phone-consent') return;
          stopWatchingSocialPopup();
          if (data.ok !== true) {
            resetSocialButton();
            error.textContent = DP_PAYMENT_PHONE_SOCIAL_FAILED;
            try { input.focus(); } catch (_) {}
            return;
          }
          socialButton.textContent = '번호를 가져오는 중...';
          _dpGetPaymentPhoneStatus().then(function(state) {
            if (state && state.hasPhone && state.phoneNumber) {
              close(state);
              return;
            }
            resetSocialButton();
            error.textContent = DP_PAYMENT_PHONE_SOCIAL_FAILED;
          }).catch(function() {
            resetSocialButton();
            error.textContent = DP_PAYMENT_PHONE_SOCIAL_FAILED;
          });
        };
        window.addEventListener('message', onSocialMessage);
        // 사용자가 팝업을 그냥 닫았을 때도 버튼이 잠긴 채로 남지 않게 한다.
        socialPoll = setInterval(function() {
          if (socialPopup && socialPopup.closed) releaseSocialButton();
        }, 600);
        socialTimeout = setTimeout(releaseSocialButton, DP_SOCIAL_CONSENT_TIMEOUT_MS);
      });

      cancelButton.addEventListener('click', function() { close(null); });
      card.addEventListener('submit', function(event) {
        event.preventDefault();
        var normalized = _dpNormalizePaymentPhoneNumber(input.value);
        if (!normalized) {
          error.textContent = '휴대폰 번호를 정확히 입력해 주세요.';
          input.focus();
          return;
        }
        // 🔴 동의 없이는 저장하지 않는다. 이 검사가 사라지면 고지만 있고 동의는 없는 상태가 된다.
        if (!consentInput.checked) {
          error.textContent = DP_PAYMENT_PHONE_CONSENT_REQUIRED;
          try { consentInput.focus(); } catch (_) {}
          return;
        }
        setBusy(true);
        error.textContent = '';
        _dpSavePaymentPhoneNumber(normalized, true).then(function(saved) {
          close(saved || { phoneNumber: normalized, hasPhone: true });
        }).catch(function(saveError) {
          setBusy(false);
          error.textContent = String((saveError && saveError.message) || '휴대폰 번호 저장에 실패했어요. 잠시 후 다시 시도해 주세요.');
          input.focus();
        });
      });

      card.appendChild(title);
      card.appendChild(desc);
      card.appendChild(input);
      card.appendChild(error);
      card.appendChild(socialButton);
      card.appendChild(notice);
      card.appendChild(disclosure);
      card.appendChild(consentLabel);
      card.appendChild(policy);
      actions.appendChild(cancelButton);
      actions.appendChild(submitButton);
      card.appendChild(actions);
      overlay.appendChild(card);
      syncConsentAffordance();
      document.body.appendChild(overlay);
      document.addEventListener('keydown', onOverlayKeydown, true);
      // 🔴 조회는 모달이 **뜬 뒤**에 한다. 앞으로 옮기면 2026-08-15 에 의도적으로 제거한
      // 결제 임계경로의 왕복이 되살아난다 — 모달은 즉시 뜨고, 버튼만 나중에 드러난다.
      dpGetSocialPhoneProviders().then(function(providers) {
        if (settled) return;
        var provider = '';
        for (var i = 0; i < (providers || []).length; i += 1) {
          if (dpPaymentPhoneSocialCtaLabel(providers[i])) { provider = providers[i]; break; }
        }
        if (!provider) return;
        socialProvider = provider;
        socialButton.textContent = dpPaymentPhoneSocialCtaLabel(provider);
        socialButton.style.display = 'block';
        // 주 경로이므로 입력칸 자리로 올린다(원래는 입력칸 아래의 보조 버튼이었다).
        try { card.insertBefore(socialButton, fieldLabel); } catch (_) {}
        setManualEntryVisible(false);
        desc.textContent = DP_PAYMENT_PHONE_SOCIAL_DESC;
      }).catch(function() {});
      // 진입 모션은 Web Animations 로만 준다(인라인 스타일이라 @keyframes 를 쓸 수 없다).
      try {
        var _dpPromptReduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (!_dpPromptReduceMotion && typeof card.animate === 'function') {
          overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
          card.animate(
            [{ opacity: 0, transform: 'translateY(12px) scale(.985)' }, { opacity: 1, transform: 'none' }],
            { duration: 240, easing: 'cubic-bezier(.2,.8,.25,1)' }
          );
        }
      } catch (_promptMotionError) {}
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(function() { try { input.focus(); } catch (_) {} });
      } else {
        try { input.focus(); } catch (_) {}
      }
    });
  }

  // 로컬에 이미 아는 번호가 있으면 서버에 묻지 않는다(결제창 진입 왕복 1회 절감). 셸이 있으면
  // 셸의 정본 리더를 그대로 쓰고, 셸이 없는 독립 페이지에서는 같은 캐시를 직접 읽는다.
  function _dpReadLocalPaymentPhoneNumber() {
    try {
      if (typeof window._cdReadLocalPaymentPhoneNumber === 'function') {
        var shellPhone = _dpNormalizePaymentPhoneNumber(window._cdReadLocalPaymentPhoneNumber());
        if (shellPhone) return shellPhone;
      }
    } catch (_) {}
    try {
      var cached = _dpReadAuthUser() || {};
      return _dpNormalizePaymentPhoneNumber(cached.phoneNumber || cached.phone || '');
    } catch (_) {
      return '';
    }
  }

  // 번호 입력창을 띄우기 직전에 대기 오버레이·게이트 패널을 내린다. 예전에는 '이용권 확인'/'결제 상품
  // 보기' 창이 입력창 위에 남아 입력 자체가 보이지 않아 결제를 끝낼 수 없었다.
  function _dpCloseBlockingLayersBeforePhonePrompt() {
    try { if (typeof window._cdSetCoinGateOverlay === 'function') window._cdSetCoinGateOverlay(false); } catch (_) {}
    try {
      var bridge = window.__cdPaidFeatureGate;
      if (bridge && typeof bridge.close === 'function') bridge.close();
    } catch (_) {}
  }

  async function _dpEnsurePaymentPhoneNumber(options) {
    var ensureOpts = options || {};
    // 🔴 셸(_cdEnsureDirectCheckoutPaymentPhoneNumber)과 같은 단축이다(2026-08-15).
    // 주문 응답의 customer.email 이 채워져 왔다면 서버가 User 문서를 실제로 읽었다는 뜻이고,
    // 그때 비어 있던 phoneNumber 는 이 GET 이 읽을 값과 같은 필드·같은 복호화의 결과다.
    // 다시 물어도 같은 "" 이므로 첫 결제에서 인증 왕복 1회를 그냥 버린다.
    var current = ensureOpts.serverConfirmedNoPhone === true
      ? { phoneNumber: '', checked: true }
      : await _dpGetPaymentPhoneStatus();
    if (current && current.phoneNumber) return current.phoneNumber;
    // 조회 실패(503 등)를 '번호 없음'으로 단정하지 않는다. 확정 미보유가 아닐 때만 두 번째 소스를 본다 —
    // /api/auth/me 는 같은 번호를 함께 실어 보내고(ME_USER_PROJECTION.phoneNumber), 성공하면
    // _dpPersistSessionUser 가 로컬 캐시에 채워 준다. TTL memo + in-flight dedupe 가 이미 걸려 있다.
    if (current && current.checked !== true) {
      var fallbackPhone = _dpReadLocalPaymentPhoneNumber();
      if (fallbackPhone) return fallbackPhone;
      try {
        if (typeof _dpVerifyLoginSession === 'function') await _dpVerifyLoginSession(false);
      } catch (_sessionRecoveryError) {}
      var recoveredPhone = _dpReadLocalPaymentPhoneNumber();
      if (recoveredPhone) return recoveredPhone;
    }
    _dpCloseBlockingLayersBeforePhonePrompt();
    // 정적 셸이 로드된 화면에서는 셸의 정본 모달을 재사용해 같은 UI가 두 벌 생기지 않게 한다.
    var saved = null;
    if (typeof window._cdPromptDirectCheckoutPhoneNumber === 'function') {
      saved = await window._cdPromptDirectCheckoutPhoneNumber();
    } else {
      saved = await _dpPromptPaymentPhoneNumber();
    }
    var resolved = _dpNormalizePaymentPhoneNumber((saved && (saved.phoneNumber || saved.phone)) || '');
    if (!resolved) throw new Error('단건 결제를 진행하려면 구매자 휴대폰 번호가 필요합니다.');
    return resolved;
  }

  // 이 로더 한 번의 대기 상한. 인자로 줄이면 그만큼만 기다린다(재시도가 상한을 두 번 쓰지 않게 하는 용도).
  var DP_PORTONE_SDK_BUDGET_MS = 8000;
  function _dpLoadPortOneV2Sdk(budgetMs) {
    var _dpSdkBudget = Math.max(0, Math.floor(Number(budgetMs)) || DP_PORTONE_SDK_BUDGET_MS);
    if (window.PortOne && typeof window.PortOne.requestPayment === 'function') return Promise.resolve();
    return new Promise(function(resolve, reject) {
      var settled = false;
      function finish(ok) {
        if (settled) return;
        settled = true;
        if (ok && window.PortOne && typeof window.PortOne.requestPayment === 'function') {
          resolve();
          return;
        }
        // 죽은 태그를 남기면 다음 시도가 그 태그를 물려받아 새 요청 없이 상한까지 기다린다.
        try {
          var dead = document.getElementById('portone-v2-sdk');
          if (dead && dead.parentNode) dead.parentNode.removeChild(dead);
        } catch (_removeError) {}
        reject(new Error('포트원 V2 결제 SDK가 초기화되지 않았습니다.'));
      }

      var existing = document.getElementById('portone-v2-sdk');
      if (!existing) {
        // React 라우트에는 정적 셸 <head> 의 preconnect 가 없다. 스크립트를 붙이기 직전에 연결을
        // 예열해 DNS+TLS 왕복이 스크립트 다운로드와 직렬로 붙지 않게 한다(중복 삽입 방지).
        try {
          if (!document.getElementById('portone-v2-preconnect')) {
            var preconnect = document.createElement('link');
            preconnect.id = 'portone-v2-preconnect';
            preconnect.rel = 'preconnect';
            preconnect.href = 'https://cdn.portone.io';
            // 🔴 crossOrigin 을 붙이지 않는다 — 바로 아래 SDK <script> 가 crossOrigin 없이
            // (no-cors 로) 나가므로, anonymous-CORS 소켓을 열면 커넥션 풀 키가 달라 예열이 무효다.
            document.head.appendChild(preconnect);
          }
        } catch (_preconnectError) {}
        existing = document.createElement('script');
        existing.id = 'portone-v2-sdk';
        existing.src = 'https://cdn.portone.io/v2/browser-sdk.js';
        existing.async = true;
        document.head.appendChild(existing);
      }

      existing.addEventListener('load', function() { finish(true); }, { once: true });
      existing.addEventListener('error', function() { finish(false); }, { once: true });

      /* 🔴 `load` 이벤트에만 기대면 안 된다. **이미 로드를 끝낸 <script> 에 리스너를 달면 그 이벤트는
         영영 울리지 않는다.** 그러면 유일한 탈출구가 아래 상한이고, 그때까지 클릭이 멈춰 있는다.
         바로 아래 주석이 그 결과를 이미 적어 놨다 — 지연이 길어지면 user-gesture 가 소멸해
         결제창이 아예 안 열린다. "단건결제를 눌러도 결제창이 간헐적으로 안 뜬다"가 이것이었다.
         (태그가 이미 있었는지·이미 로드됐는지에 따라 갈리므로 간헐적으로 보인다.
          모달 열 때의 SDK 예열이 태그를 미리 만들어 두므로 오히려 이 경로를 자주 밟는다.)
         그래서 준비 여부를 직접 폴링해 이미 로드된 태그도 즉시 해소되게 한다. */
      var readyPoll = setInterval(function() {
        if (window.PortOne && typeof window.PortOne.requestPayment === 'function') finish(true);
      }, 50);
      var clearPoll = function() { try { clearInterval(readyPoll); } catch (_pollError) {} };
      existing.addEventListener('load', clearPoll, { once: true });
      existing.addEventListener('error', clearPoll, { once: true });

      /* 🔴 2026-08-11 에 8000ms→1500ms 로 줄였다가(user-gesture 소멸 우려) 원복했다(2026-08-12). 위 폴링이
         "이미 로드 끝난 태그를 물려받는" 원래 버그를 이미 완전히 해결했으므로, 예열(모달 오픈 시점에
         시작)이 끝나 있는 정상 경로는 폴링이 즉시 resolve 한다 — 이 상한은 SDK가 실제로 느리거나
         실패한 드문 경우의 안전망일 뿐이다. 1500ms 는 그 안전망을 CDN 왕복이 1.5초를 넘는 네트워크
         (모바일 등)에서 매번 발동시켜 결제창을 원천 차단했다(만료 시 미완료 태그를 제거하고 새로
         시작하므로 재시도도 같은 상한에 다시 걸린다). 8000ms 는 오래 실사용된 값이다(#243).
         🔴 상한은 인자로 줄일 수 있다. 결제 임계경로의 재시도가 이 8초를 **두 번** 쓰면 최악 16초가
         클릭→결제창 구간에 통째로 얹힌다 — 재시도는 남은 예산만 쓴다(셸 index.html 과 같은 계약). */
      setTimeout(function() {
        clearPoll();
        finish(!!(window.PortOne && typeof window.PortOne.requestPayment === 'function'));
      }, _dpSdkBudget);
    });
  }

  // 결제수단 모달을 띄우는 시점에 SDK 다운로드를 시작해 임계경로에서 뺀다. 예전에는 checkout 응답을
  // 받은 뒤에야 <script> 를 붙여, CDN 왕복이 클릭~결제창 사이에 그대로 얹혔다(모바일에서 그 지연으로
  // user-gesture 가 소멸해 결제창이 아예 안 열리는 원인).
  // 정적 셸과 같은 전역 promise·같은 script#portone-v2-sdk 를 공유하므로 이중 로드가 되지 않는다.
  function _dpPortOneV2SdkPromise(budgetMs) {
    var shared = window.__cdPortOneV2PreloadPromise;
    if (shared && typeof shared.then === 'function') return shared;
    var created = _dpLoadPortOneV2Sdk(budgetMs);
    window.__cdPortOneV2PreloadPromise = created;
    // 실패한 promise 를 캐시에 남기면 재시도가 영구히 같은 실패를 재사용한다.
    created.catch(function() {
      if (window.__cdPortOneV2PreloadPromise === created) window.__cdPortOneV2PreloadPromise = null;
    });
    return created;
  }

  function _dpPreloadPortOneV2Sdk() {
    try { _dpPortOneV2SdkPromise(); } catch (_) {}
  }
  // React 결제수단 선택 모달은 이 파일의 _cdOpenPaidServiceGate 를 거치지 않고 _cdRunDirectKrwCheckout 을
  // 직접 부르므로, 그 오케스트레이터 안의 예열 호출(아래 _cdOpenPaidServiceGate 정의부)이 실행되지 않는다.
  // dp·React 도 같은 통로를 쓰도록 노출한다(구현을 세 벌 두지 않는다 — __cdShowPassCheckWaitOverlay 와 동일 관례).
  window.__cdPreloadPortOneV2Sdk = window.__cdPreloadPortOneV2Sdk || _dpPreloadPortOneV2Sdk;

  // 단건 checkout 본문 정본. 명시적인 단건 선택 뒤 한 번만 주문을 발급한다.
  function _dpBuildDirectCheckoutPayload(options) {
    var opts = options || {};
    var coinPrice = Math.max(0, Math.floor(Number(opts.coinPrice || opts.cost || 0)));
    var amountKrw = Math.max(0, Math.floor(Number(opts.amountKrw || (coinPrice * 100))));
    var directFeatureKey = _dpResolvePaidGateFeatureKey(opts, String(opts.title || opts.reason || ''));
    var checkoutPayload = Object.assign({
      paymentType: 'digital_content',
      paymentMode: 'DIRECT_KRW',
      provider: 'PORTONE_V2',
      pg: 'KG_INICIS',
      featureKey: directFeatureKey,
      reason: String(opts.reason || opts.title || '유료 서비스').trim(),
      paymentAmount: amountKrw,
      amountKrw: amountKrw,
      coinPriceBasis: coinPrice,
      // 🔴 셸(index.html)과 같은 규칙. 고른 카드가 자기 주문 기록 코드를 선언했으면 그것을 쓴다.
      paymentMethod: _dpResolveDirectPayFields('').orderMethod || 'card_general',
      // 🔴 결제 전 환불·청약철회 고지 동의 증빙(전자상거래법 17·22조). 서버가 주문에 기록한다
      // (worker/payments/orders.js refundConsent, source "direct_modal").
      refundConsent: _dpRefundConsentAgreed(),
      requestId: String(opts.requestId || '').trim(),
    }, opts.checkoutPayload || {});

    // 🔴 결제 시도별 키(opts.idempotencyKey)를 requestId 보다 먼저 본다(셸 index.html 과 같은 순서).
    // requestId 는 게이트 재제안 루프 전체에서 고정이라 그것을 키로 쓰면 서버가 같은 주문(=같은
    // paymentId)을 멱등 반환하고, PortOne 이 paymentId 중복을 결제창 렌더 전에 거절한다(=결제창이
    // 안 뜬다). 여기서 opts.idempotencyKey 를 빠뜨리고 있어서, 게이트가 만든 시도별 키(`req:a0`)도
    // 409·중복 재시도가 발급한 새 키도 이 경로에서는 통째로 버려졌다 — 셸이 고친 것이 App Router
    // 유료 기능 전체가 타는 이 코어에는 도달하지 않았다.
    // 🔴 requestId 폴백에는 **시도 스코프를 곱한다.** 앞의 두 갈래(호출부가 준 시도별 키)는 그대로
    // 존중한다 — 그 계약은 verify-pg-window-no-conflict ①-b 가 고정한다. requestId 는 결정적이어야
    // 하는 값이라(연타 디듀프·서버 증빙 조회) 그것을 그대로 멱등키로 쓰면 서버 merchantUid 가 영원히
    // 같아지고, 종료 주문이 세대만큼 쌓인 뒤부터 매 결제가 409 로 시작한다(정본 설명은
    // js/core/checkout-entry.js mintPaymentAttemptScope 머리주석).
    checkoutPayload.idempotencyKey = String(
      checkoutPayload.idempotencyKey
      || opts.idempotencyKey
      || (checkoutPayload.requestId ? (checkoutPayload.requestId + ':g' + _dpMintPaymentAttemptScope()) : '')
      || ''
    ).trim();
    if (opts.categoryKey) checkoutPayload.categoryKey = opts.categoryKey;
    if (opts.subFeatureKey) checkoutPayload.subFeatureKey = opts.subFeatureKey;
    if (opts.productId) checkoutPayload.productId = opts.productId;
    if (opts.reportId) checkoutPayload.reportId = opts.reportId;
    if (opts.sessionId) checkoutPayload.sessionId = opts.sessionId;
    if (opts.reportSessionId || opts.sessionId) checkoutPayload.reportSessionId = opts.reportSessionId || opts.sessionId;
    if (opts.purchaseId) checkoutPayload.purchaseId = opts.purchaseId;
    if (opts.orderId) checkoutPayload.orderId = opts.orderId;
    if (opts.actionType) checkoutPayload.actionType = opts.actionType;
    if (opts.profileAction) checkoutPayload.profileAction = opts.profileAction;
    if (opts.action) checkoutPayload.action = opts.action;
    if (opts.profileId) checkoutPayload.profileId = opts.profileId;
    if (opts.selectedProfileId || opts.profileId) checkoutPayload.selectedProfileId = opts.selectedProfileId || opts.profileId;
    if (opts.profileCardId || opts.profileId) checkoutPayload.profileCardId = opts.profileCardId || opts.profileId;
    if (opts.contentKey) checkoutPayload.contentKey = opts.contentKey;
    if (opts.contentId || opts.contentKey) checkoutPayload.contentId = opts.contentId || opts.contentKey;
    if (opts.targetYear !== undefined && opts.targetYear !== null) checkoutPayload.targetYear = opts.targetYear;
    if (opts.serviceKey) checkoutPayload.serviceKey = opts.serviceKey;
    if (opts.serviceId || opts.serviceKey) checkoutPayload.serviceId = opts.serviceId || opts.serviceKey;
    if (opts.resume) checkoutPayload.paidResume = {
      originPath: window.location.pathname + window.location.search + window.location.hash,
      resume: opts.resume
    };
    return { checkoutPayload: checkoutPayload, coinPrice: coinPrice, amountKrw: amountKrw, featureKey: directFeatureKey };
  }

  // 결제 POST는 사전발급하거나 자동 재시도하지 않는다. 클릭 한 번과 주문 한 번을 대응시킨다.
  // 401 리프레시 복구만 예외로 옵트인한다(_dpShouldTryRefresh 의 승인 목록 참고) — 같은 키
  // 재전송이라 주문은 한 번만 발급되고, 셸 경로(fetchJsonWithAuth)와 같은 복구 계약을 갖는다.
  function _dpTakeDirectCheckoutResponse(checkoutPayload) {
    var key = String((checkoutPayload && checkoutPayload.idempotencyKey) || '').trim();
    return _dpPaymentFetchJson('/api/billing/checkout', {
      method: 'POST',
      headers: key ? { 'Idempotency-Key': key } : undefined,
      body: JSON.stringify(checkoutPayload),
    }, { retryOn401: true, refreshOn401: true });
  }

  // 서버 trimUtf8Bytes(worker/routes/payments.js)와 같은 규칙. 이니시스 orderName 제한은
  // 바이트 기준이라 글자수 slice 로는 안 된다(한글 1자 = 3바이트).
  function _dpTrimUtf8Bytes(value, maxBytes) {
    var text = String(value == null ? '' : value);
    if (typeof TextEncoder === 'undefined') return text.slice(0, Math.max(0, Math.floor(maxBytes / 3))).trim();
    var encoder = new TextEncoder();
    var output = '';
    var chars = Array.from(text);
    for (var i = 0; i < chars.length; i += 1) {
      var next = output + chars[i];
      if (encoder.encode(next).length > maxBytes) break;
      output = next;
    }
    return output.trim();
  }

  function _dpResolvePortOneOrderName(order, checkoutPayload) {
    var serverOrderName = _dpTrimUtf8Bytes((order && order.orderName) || '', 40);
    if (serverOrderName) return serverOrderName;
    var fallback = _dpTrimUtf8Bytes((checkoutPayload && checkoutPayload.reason) || '', 40);
    return fallback || 'Code Destiny';
  }

  // checkout 응답에 실려 온 PG 설정을 결제 요청용 config 로 투영한다(셸의 _cdProjectInlineCheckoutConfig 짝).
  // 🔴 이 함수가 키를 떨어뜨리면 그 수단은 환경과 무관하게 100% 채널키 누락으로 죽는다 — 호출부는
  // storeId/channelKey 만 채워지면 /api/payments/config 폴백을 건너뛰기 때문이다(2026-08-31 카카오페이 사고:
  // 5개 키 화이트리스트가 kakaopayChannelKey 를 버렸다).
  // 🔴 그래서 수단 전용 채널키는 이름을 고정하지 않고 접미사로 전수 통과시킨다. DIRECT_PAY_METHODS 에
  // 채널키가 하나 늘 때마다 여기를 같이 고쳐야 하는 구조 자체가 사고의 원인이었다.
  function _dpProjectInlineCheckoutConfig(order, checkoutData) {
    var config = {
      storeId: String((order && order.storeId) || (checkoutData && checkoutData.storeId) || '').trim(),
      channelKey: String((order && order.channelKey) || (checkoutData && checkoutData.channelKey) || '').trim(),
      currency: (order && order.currency) || (checkoutData && checkoutData.currency),
      payMethod: (order && order.payMethod) || (checkoutData && checkoutData.payMethod),
      noticeUrl: (order && order.noticeUrl) || (checkoutData && checkoutData.noticeUrl),
    };
    [order, checkoutData].forEach(function (source) {
      if (!source || typeof source !== 'object') return;
      Object.keys(source).forEach(function (key) {
        if (key === 'channelKey' || !/ChannelKey$/.test(key) || config[key]) return;
        var value = String(source[key] || '').trim();
        if (value) config[key] = value;
      });
    });
    return config;
  }

  // PortOne V2 는 실패를 reject 하지 않고 {code, message} 로 resolve 한다. 사용자 취소만 취소로 분류한다.
  // 🔴 2026-12-19: SDK 는 창 닫기·취소에 고정 코드를 주지 않는다 — 코드는 서버값이고 취소는 문구
  //    ("사용자가 결제를 취소하였습니다.", "[01] 사용자가 결제를 취소 하였습니다", "[CANCEL] 사용자가
  //    프로세스를 중단하였습니다.")로만 드러난다. 코드만 보면 취소가 "이용권 확인 실패"로 떨어졌다.
  //    셸 _cdIsPortOneUserCancelCode · app/_lib/payment-failure-stage.ts 와 같은 판정이다.
  function _dpIsPortOneUserCancelCode(code, message) {
    var normalized = String(code || '').trim().toUpperCase();
    if (normalized && (normalized.indexOf('CANCEL') === 0 || normalized.indexOf('USER_CANCEL') === 0
      || normalized === 'PAYMENT_CANCELLED' || normalized === 'PG_PAYMENT_CANCELLED')) return true;
    return /사용자가?\s*(?:결제를?\s*)?(?:취소|중단)|프로세스를?\s*중단|user[\s_-]*cancel|cancel(?:l)?ed by (?:the )?user/i
      .test(String(message || ''));
  }

  // PortOne 실패 응답을 단계 코드가 붙은 오류로 바꾼다. 코드 없는 Error 는 React 게이트에서
  // PAYMENT_RUNTIME_ERROR 로 접혀 "이용권 확인 실패"가 됐다(2026-12-19 실사고).
  function _dpPortOneFailureError(rsp) {
    var code = String((rsp && rsp.code) || '').trim();
    var message = String((rsp && rsp.message) || '').trim();
    var error;
    if (code && _dpIsPortOneUserCancelCode(code, message)) {
      error = new Error('결제를 취소했어요. 돈은 빠져나가지 않았어요.');
      error.code = 'PAYMENT_CANCELLED';
      error.status = 402;
      error.__cdPaymentAborted = true;
    } else if (code) {
      // PG 원문은 "[F113] 한도초과" 꼴이다 — 대괄호 코드는 떼고, 한국어 사유일 때만 덧붙인다.
      var reason = message.replace(/^\s*\[[^\]]*\]\s*/, '').trim();
      error = new Error('결제가 승인되지 않았어요. 돈은 빠져나가지 않았어요.'
        + (reason && /[가-힣]/.test(reason) ? ' (' + reason.slice(0, 80) + ')' : ''));
      error.code = 'PG_DECLINED';
      error.status = 422;
    } else {
      error = new Error('결제 결과를 확인하지 못했어요. 다시 결제하기 전에 보관함을 먼저 확인해 주세요.');
      error.code = 'PAYMENT_RESULT_UNKNOWN';
      error.status = 409;
    }
    error.__cdPortOneCode = code;
    error.__cdPortOneMessage = message;
    return error;
  }

  // 셸의 _cdIsPortOneDuplicatePaymentCode 와 같은 판정이다 — PG 가 "그 paymentId 는 이미 쓰였다"고
  // 거절한 경우. 이때 그 주문은 결제됐을 수 있으므로 실패로 닫으면 안 된다(아래 확정 우선 분기).
  function _dpIsPortOneDuplicatePaymentCode(code, message) {
    var haystack = (String(code || '') + ' ' + String(message || '')).trim().toUpperCase();
    if (!haystack) return false;
    return haystack.indexOf('ALREADY_PAID') >= 0
      || haystack.indexOf('ALREADY_EXISTS') >= 0
      || haystack.indexOf('ALREADY_PROCESSED') >= 0
      || haystack.indexOf('DUPLICATE') >= 0
      || haystack.indexOf('PAYMENT_ID') >= 0 && haystack.indexOf('EXIST') >= 0
      || haystack.indexOf('이미') >= 0 && (haystack.indexOf('결제') >= 0 || haystack.indexOf('주문') >= 0);
  }

  // ── 모바일 리다이렉트 복귀 처리 ──────────────────────────────────────────────
  // PortOne V2 는 모바일에서 결제를 상위 프레임 리다이렉트로 처리할 수 있다. 그러면 await 중이던
  // requestPayment 프로미스가 페이지와 함께 죽어 /api/billing/confirm 이 호출되지 않는다 —
  // 결제는 승인됐는데 권한이 안 붙고, 사용자에겐 "결제창이 안 뜨고 화면만 깜빡"으로 보였다.
  // redirectUrl 에 심는 portone_redirect=1 의 소비자가 /points 하나뿐이어서 유료 기능은 방치됐다.
  // 이 파일은 정적 셸(defer)과 React 유료 화면 양쪽에 로드되는 공통 런타임이라 복귀 처리를 여기 한 곳에 둔다.
  var _DP_DIRECT_RESUME_KEY = 'cd_direct_payment_resume';
  // A fresh app-return tab may reject both storage APIs. Keep only this document's owned contexts.
  var _dpDirectResumeMemory = Object.create(null);
  var _dpDirectResumeMemoryId = '';
  function _dpRememberDirectResume(ticket) {
    if (!ticket || !ticket.merchantUid) return;
    var id = String(ticket.merchantUid);
    _dpDirectResumeMemory[id] = { ticket: ticket, at: Date.now() };
    _dpDirectResumeMemoryId = id;
  }
  function _dpIsConfirmationPending(result) {
    var entry = _dpCheckoutEntry();
    if (entry && typeof entry.isPaymentConfirmationPending === 'function') return entry.isPaymentConfirmationPending(result);
    // Older cached runtime: never turn a pending response into completion.
    var payload = (result && result.payload) || {};
    return Number(result && result.status) === 202 || payload.recoveryRequired === true
      || /^(GRANT_PENDING|PENDING_CONFIRMATION)$/.test(String(payload.code || '').toUpperCase());
  }
  var _DP_DIRECT_RESUME_TTL_MS = 30 * 60 * 1000;
  // PointsClient.tsx의 PENDING_SUBSCRIPTION_BOOT_RETRY_MIN_AGE_MS와 같은 값·같은 이유 —
  // 결제창이 아직 열려 있을 수 있는 직후에는 조용한 폴백이 미결제 주문을 섣불리 확정하지 않는다.
  var _DP_DIRECT_RESUME_SILENT_MIN_AGE_MS = 60 * 1000;

  // 🔴 티켓 저장소 정본도 checkout-entry 다(saveDirectPaymentResumeTicket 머리주석에 localStorage 인 이유).
  // 모듈이 아직 안 붙었을 때만 종전 sessionStorage 경로로 떨어진다 — 결제 흐름을 죽이지 않는다.
  function _dpWriteDirectResumeTicket(ticket) {
    _dpRememberDirectResume(ticket);
    var api = _dpCheckoutEntry();
    if (api && typeof api.saveDirectPaymentResumeTicket === 'function') {
      api.saveDirectPaymentResumeTicket(ticket);
      return;
    }
    try {
      sessionStorage.setItem(_DP_DIRECT_RESUME_KEY, JSON.stringify(ticket));
    } catch (_) {}
  }

  function _dpClearDirectResumeTicket(paymentId) {
    var id = String(paymentId || _dpDirectResumeMemoryId || '');
    delete _dpDirectResumeMemory[id];
    if (_dpDirectResumeMemoryId === id) _dpDirectResumeMemoryId = '';
    var api = _dpCheckoutEntry();
    if (api && typeof api.clearDirectPaymentResumeTicket === 'function') {
      api.clearDirectPaymentResumeTicket(paymentId);
      return;
    }
    try { sessionStorage.removeItem(_DP_DIRECT_RESUME_KEY); } catch (_) {}
  }

  function _dpReadDirectResumeTicket(paymentId) {
    var stored = _dpReadStoredDirectResumeTicket(paymentId);
    if (stored) return stored;
    var cached = _dpDirectResumeMemory[String(paymentId || _dpDirectResumeMemoryId || '')];
    return cached && Date.now() - cached.at <= _DP_DIRECT_RESUME_TTL_MS ? cached.ticket : null;
  }

  function _dpReadStoredDirectResumeTicket(paymentId) {
    var api = _dpCheckoutEntry();
    if (api && typeof api.readDirectPaymentResumeTicket === 'function') return api.readDirectPaymentResumeTicket(paymentId);
    var raw = '';
    try { raw = String(sessionStorage.getItem(_DP_DIRECT_RESUME_KEY) || ''); } catch (_) { return null; }
    if (!raw) return null;
    var parsed = null;
    try { parsed = JSON.parse(raw); } catch (_) { parsed = null; }
    if (!parsed || typeof parsed !== 'object') {
      _dpClearDirectResumeTicket();
      return null;
    }
    // 오래된 티켓이 훗날 무관한 리다이렉트에서 되살아나 엉뚱한 주문을 확정하지 않도록 만료시킨다.
    if (!parsed.at || (Date.now() - Number(parsed.at)) > _DP_DIRECT_RESUME_TTL_MS) {
      _dpClearDirectResumeTicket();
      return null;
    }
    return parsed;
  }

  // /points 는 코인·이용권 복귀를 PointsClient 가 통째로 맡는다(구독 마커가 없는 코인 복귀 포함).
  // dp 는 App Router 전역에 프리로드되므로 여기서 걸러 두지 않으면 같은 복귀를 둘이 확정하려 든다.
  // 🔴 trailingSlash 라 '/points/' 로도 온다 — 정확 일치로 재면 조용히 어긋난다.
  function _dpIsPointsShopPath() {
    try { return /\/points\/?$/.test(String(window.location.pathname || '')); } catch (_) { return false; }
  }

  // 복귀 URL 에서 PG 결과 파라미터만 걷어낸다 — 남겨 두면 새로고침마다 confirm 이 재실행되고(성공)
  // 같은 실패 알림이 다시 뜬다(실패). 나머지 쿼리·해시는 보존한다. PENDING·오류 갈래는 부르지 않는다
  // (거기서는 새로고침이 곧 멱등 재시도라 파라미터가 살아 있어야 한다).
  var _DP_DIRECT_RESUME_QUERY_KEYS = [
    'portone_redirect', 'paid_pass_resume', 'paymentId', 'payment_id', 'imp_uid', 'imp_success', 'merchant_uid',
    'code', 'message', 'error_code', 'error_msg', 'transactionType', 'txId',
  ];
  function _dpStripDirectResumeQuery() {
    try {
      var url = new URL(window.location.href);
      var touched = false;
      _DP_DIRECT_RESUME_QUERY_KEYS.forEach(function (key) {
        if (url.searchParams.has(key)) { url.searchParams.delete(key); touched = true; }
      });
      if (!touched || !window.history || typeof window.history.replaceState !== 'function') return;
      window.history.replaceState(window.history.state, '', url.pathname + (url.search || '') + (url.hash || ''));
    } catch (_stripError) {}
  }

  /* ═══ PG 리다이렉트에 의존하지 않는 복귀 폴링 안전망 ══════════════════════════════════════
     🔴 실측(2026-09-11 주석 · 2026-09-13 사용자 신고): PG 카드창 안의 간편결제(카카오페이 등)는
     상위 프레임을 redirectUrl 로 돌려보내지 못하고 끝나는 경우가 있다. 그러면 requestPayment 의
     await 는 영원히 안 깨지고 쿼리 신호도 없어서, **결제는 승인됐는데 결제창을 연 그 화면이
     아무 것도 하지 않는다.** 지금까지의 유일한 안전망은 재진입 + 60초 뒤 조용한 티켓 폴백이었고,
     그 자리에서 기다리는 사용자에게는 재조정 크론(최대 20분)이 유일한 구제였다.

     그래서 결제창을 **연 문서에서만**, 살아있는 티켓이 있는 동안 주문 상태를 직접 조회한다.
     서버가 paid 라고 답하면 리다이렉트가 오지 않아도 그 자리에서 기존 확정·재개 경로를 탄다.

     🔴 기존 경로를 지우지 않는다. 리다이렉트 복귀와 조용한 폴백은 그대로 있고 이것은 **추가**다.
        셋 다 runPaidResume 의 __cdPaidResumeRuns 락으로 합류하므로 이중 실행되지 않는다.
     🔴 무관한 페이지에서는 절대 돌지 않는다 — 시작점이 requestPayment 호출부 하나뿐이다. */
  var _DP_ORDER_POLL_INTERVAL_MS = 3000;
  // 티켓 TTL(30분)까지 끌지 않는다. 승인이 났다면 웹훅은 수 초~수십 초 안에 들어오고, 그 뒤로는
  // 재진입 폴백과 재조정 크론이 맡는다. 열어 둔 탭에서 무한히 도는 타이머를 남기지 않기 위함이다.
  var _DP_ORDER_POLL_MAX_MS = 5 * 60 * 1000;
  var _dpOrderPollTimer = 0;
  var _dpOrderPollStartedAt = Object.create(null);

  function _dpStopDirectOrderPoll() {
    if (!_dpOrderPollTimer) return;
    try { clearTimeout(_dpOrderPollTimer); } catch (_) {}
    _dpOrderPollTimer = 0;
  }

  /** 주문 상세의 종착 상태 판정. V2 는 status:"paid" / orderState:"PAID_VERIFIED" 로 끝난다. */
  function _dpOrderLooksPaid(order) {
    if (!order) return false;
    var status = String(order.status || '').trim().toLowerCase();
    var state = String(order.orderState || '').trim().toUpperCase();
    return status === 'paid' || status === 'success' || status === 'fulfilled'
      || state === 'PAID_VERIFIED' || state === 'PAID';
  }

  /* 🔴 결제 복귀 반복 방지("10분째 새로고침", 2026-11-05).
     - 정리된 주문: 확정은 끝났고 더 물어봐도 달라질 것이 없는 주문. 이 문서에서는 폴링하지 않는다.
       카드나 프로필 선택이 이미 떠 있고, 다음 행동은 사용자 몫이다.
     - 확정 시도한 주문: 재시도는 조용히 한다. 3초마다 전체 화면 안내·경고창을 띄우지 않는다.
     - 자동 재개 횟수: 재개가 문서를 끊어도 남도록 탭 저장소에, 실행 전에 기록한다. 재개를 끊는 버그가
       또 생겨도 상한에서 멈추고 "지금 열기" 카드로 떨어져 루프가 되지 않는다. */
  var _DP_DIRECT_RESUME_MAX_AUTO_ATTEMPTS = 2;
  var _DP_DIRECT_RESUME_ATTEMPTS_PREFIX = 'cd_direct_resume_attempts:';
  var _dpDirectResumeSettled = Object.create(null);
  var _dpDirectConfirmAttempted = Object.create(null);

  /** 자동 재개를 한 번 더 해도 되면 횟수를 올리고 true. 저장소를 못 쓰면 막지 않는다. */
  function _dpBeginDirectResumeAttempt(paymentId) {
    try {
      var key = _DP_DIRECT_RESUME_ATTEMPTS_PREFIX + paymentId;
      var attempts = Number(window.sessionStorage.getItem(key)) || 0;
      if (attempts >= _DP_DIRECT_RESUME_MAX_AUTO_ATTEMPTS) return false;
      window.sessionStorage.setItem(key, String(attempts + 1));
    } catch (_) {}
    return true;
  }

  function _dpClearDirectResumeAttempts(paymentId) {
    try { window.sessionStorage.removeItem(_DP_DIRECT_RESUME_ATTEMPTS_PREFIX + paymentId); } catch (_) {}
  }

  function _dpShowDirectRecoveryCard(paymentId, message) {
    _dpShowDirectResumeCard('', function () {
      delete _dpDirectResumeSettled[paymentId];
      delete _dpOrderPollStartedAt[paymentId];
      _dpResumeDirectPaymentAfterRedirect({ pollingPaymentId: paymentId, userInitiated: true });
    }, message || _dpText('directResumeError'), true);
  }

  function _dpStartDirectOrderPoll(paymentId) {
    var orderId = String(paymentId || '').trim();
    if (!orderId || typeof window === 'undefined') return;
    // 앱(Capacitor)은 PortOne 을 쓰지 않는다 — 이 경로 자체가 성립하지 않는다.
    if (_dpShouldUseAppStoreEntry()) return;
    if (_dpDirectResumeSettled[orderId]) return;
    _dpStopDirectOrderPoll();
    var startedAt = _dpOrderPollStartedAt[orderId] || Date.now();
    _dpOrderPollStartedAt[orderId] = startedAt;

    function tick() {
      _dpOrderPollTimer = 0;
      if (_dpDirectResumeSettled[orderId]) return;
      if (Date.now() - startedAt > _DP_ORDER_POLL_MAX_MS) {
        _dpDirectResumeSettled[orderId] = true;
        _dpSetPaymentPending(false);
        _dpShowDirectRecoveryCard(orderId);
        return;
      }
      if (document.hidden || (typeof navigator !== 'undefined' && navigator.onLine === false)) return schedule();
      // 티켓이 사라졌다는 것은 다른 경로가 이미 이 주문을 확정했다는 뜻이다.
      var ticket = _dpReadDirectResumeTicket(orderId);
      if (!ticket || String(ticket.merchantUid || '') !== orderId) return;

      _dpPaymentFetchJson('/api/payments/orders/' + encodeURIComponent(orderId), { method: 'GET' }, { retryOn401: true, refreshOn401: true })
        .then(function (res) {
          if (!res || !res.ok) {
            if (res && [401, 403, 404].indexOf(Number(res.status)) >= 0) {
              _dpDirectResumeSettled[orderId] = true;
              _dpSetPaymentPending(false);
              _dpShowDirectRecoveryCard(orderId, _dpText('directResumeError'));
              return;
            }
            return schedule();
          }
          var payload = res.payload || {};
          var order = payload.order || payload;
          if (/^(cancelled|refunded|failed)$/i.test(String(order.status || ''))) {
            _dpDirectResumeSettled[orderId] = true;
            _dpClearDirectResumeTicket(orderId);
            _dpSetPaymentPending(false);
            _dpDismissDirectResumeCard();
            return;
          }
          if (!_dpOrderLooksPaid(order)) return schedule();
          // 승인이 확인됐다 — 리다이렉트 복귀와 **같은** 확정·재개 본문을 탄다.
          return _dpResumeDirectPaymentAfterRedirect({ pollingPaymentId: orderId });
        })
        .then(function () { schedule(); })
        .catch(function () { schedule(); });
    }

    function schedule() {
      if (_dpOrderPollTimer || _dpDirectResumeSettled[orderId]) return;
      _dpOrderPollTimer = window.setTimeout(tick, _DP_ORDER_POLL_INTERVAL_MS);
    }

    schedule();
  }

  // 복귀 결과 안내를 mode 별 스킨으로 holdMs 동안 띄운다. _dpSetPaymentPending 을 거치므로 셸
  // (_cdSetCoinGateOverlay)·독립 페이지(_dpSetStandalonePaymentOverlay) 어느 쪽이든 같은 경로다.
  var _dpDirectResumeNoticeTimer = 0;
  function _dpShowDirectResumeNotice(message, mode, holdMs) {
    _dpSetPaymentPending(true, message, mode);
    try { if (_dpDirectResumeNoticeTimer) clearTimeout(_dpDirectResumeNoticeTimer); } catch (_) {}
    _dpDirectResumeNoticeTimer = window.setTimeout(function () {
      _dpDirectResumeNoticeTimer = 0;
      _dpSetPaymentPending(false);
    }, holdMs);
  }

  // 수단 이름이 있으면 '{method} …' 판, 없으면(티켓 없는 새 탭 복귀 등) 'Generic' 판을 고른다.
  // 라벨은 문구를 만드는 시점에 구한다. 복귀 직후에는 언어 사전이 아직 없어 라벨이 한글 폴백으로 오기 때문이다.
  // 그 폴백이 다른 언어 문구에 섞이지 않도록, 한글이 아닌 언어에서는 한글 라벨 대신 Generic 판을 쓴다.
  function _dpDirectResumeText(key, method) {
    var methodLabel = _dpDirectPayMethodLabelFor(method);
    if (methodLabel && (_dpTextLang() === 'ko' || !/[가-힣]/.test(methodLabel))) {
      return _dpInterpolateText(_dpText(key), { method: methodLabel });
    }
    return _dpText(key + 'Generic');
  }

  /* ── 결제 완료 지속 카드 ──────────────────────────────────────────────────────
     🔴 사라지는 안내로 대체하지 말 것. 복귀 직후 사용자는 PG 앱에서 브라우저로 막 돌아온
     참이라 화면을 보고 있지 않은 경우가 많고, 4초 오버레이는 그 사용자에게 없는 것과 같았다
     ("결제했는데 메인 화면만 보인다"의 절반이 이것이다). 누르기 전까지 남는다.
     오버레이(_dpSetStandalonePaymentOverlay)를 재사용하지 않는 이유: 그쪽은 aria-modal 전면
     차단이라 닫기 수단 없이 남기면 화면이 잠긴다. 여기는 하단 고정 카드다. */
  function _dpEnsureDirectResumeCardStyle() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('cdDirectResumeCardStyle')) return;
    var style = document.createElement('style');
    style.id = 'cdDirectResumeCardStyle';
    style.textContent = [
      '#cdDirectResumeCard {',
      '  position: fixed;',
      '  left: 50%;',
      '  transform: translateX(-50%);',
      '  bottom: calc(16px + env(safe-area-inset-bottom, 0px));',
      '  z-index: 2147483001;',
      '  width: min(420px, calc(100vw - 24px));',
      '  border-radius: 18px;',
      '  border: 1px solid rgba(212, 168, 67, 0.42);',
      '  background: linear-gradient(135deg, rgba(26, 20, 48, 0.97), rgba(12, 9, 24, 0.98));',
      '  box-shadow: 0 18px 44px rgba(4, 3, 12, 0.55);',
      '  padding: 16px 16px 14px;',
      '  color: rgba(242, 228, 192, 0.98);',
      '}',
      '#cdDirectResumeCard .cd-direct-resume-title {',
      '  margin: 0;',
      '  font-size: 16px;',
      '  font-weight: 800;',
      '}',
      '#cdDirectResumeCard .cd-direct-resume-desc {',
      '  margin: 6px 0 0;',
      '  font-size: 13px;',
      '  color: rgba(200, 168, 120, 0.95);',
      '}',
      '#cdDirectResumeCard .cd-direct-resume-actions {',
      '  display: flex;',
      '  gap: 8px;',
      '  margin-top: 13px;',
      '}',
      '#cdDirectResumeCard.cd-direct-cancelled { box-sizing: border-box; text-align: center; }',
      '#cdDirectResumeCard.cd-direct-cancelled img { display: block; width: 104px; height: 104px; margin: 0 auto 10px; object-fit: contain; }',
      '#cdDirectResumeCard.cd-direct-cancelled .cd-direct-resume-desc {',
      '  font-size: 15px; line-height: 1.6; color: #eadac1; word-break: keep-all; text-wrap: balance;',
      '}',
      '#cdDirectResumeCard.cd-direct-cancelled .cd-direct-resume-dismiss { width: 100%; min-height: 46px; background:#f7dda7; color:#382332; }',
      '#cdDirectResumeCard button, #cdDirectResumeCard .cd-direct-status-library {',
      '  font: inherit;',
      '  border-radius: 12px;',
      '  padding: 11px 12px;',
      '  cursor: pointer;',
      '  font-weight: 700;',
      '}',
      '#cdDirectResumeCard .cd-direct-resume-open, #cdDirectResumeCard .cd-direct-status-library {',
      '  flex: 1 1 auto;',
      '  border: 1px solid rgba(232, 200, 112, 0.9);',
      '  background: linear-gradient(135deg, rgba(232, 200, 112, 0.96), rgba(198, 156, 62, 0.96));',
      '  color: #1a1430;',
      '}',
      '#cdDirectResumeCard .cd-direct-resume-dismiss {',
      '  flex: 0 0 auto;',
      '  border: 1px solid rgba(212, 168, 67, 0.36);',
      '  background: transparent;',
      '  color: rgba(200, 168, 120, 0.95);',
      '}',
      '#cdDirectResumeCard .cd-direct-status-library {',
      '  text-align: center;',
      '  text-decoration: none;',
      '  min-height: 48px;',
      '  box-sizing: border-box;',
      '}',
      '#cdDirectResumeCard .cd-direct-status-code {',
      '  margin: 6px 0 0;',
      '  font-size: 12px;',
      '  overflow-wrap: anywhere;',
      '}',
      '#cdDirectResumeCard button:focus-visible, #cdDirectResumeCard a:focus-visible {',
      '  outline: 2px solid rgba(232, 200, 112, 0.96);',
      '  outline-offset: 2px;',
      '}'
    ].join('\n');
    document.head.appendChild(style);
  }

  var _dpDirectStatusCleanup = null;
  function _dpDismissDirectResumeCard() {
    if (_dpDirectStatusCleanup) { _dpDirectStatusCleanup(); _dpDirectStatusCleanup = null; }
    if (typeof document === 'undefined') return;
    var existing = document.getElementById('cdDirectResumeCard');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
  }

  function _dpShowDirectStatusCard(titleText, descText, supportCode, userCancelled) {
    if (typeof document === 'undefined' || !document.body) return;
    _dpDismissDirectResumeCard();
    _dpEnsureDirectResumeCardStyle();
    var card = document.createElement('div');
    card.id = 'cdDirectResumeCard';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');
    var isYeongnyangi = window.location.pathname.indexOf('/yeongnyangi/') === 0, mascot, library;
    if (userCancelled) {
      card.className = 'cd-direct-cancelled';
      mascot = document.createElement('img');
      mascot.src = isYeongnyangi ? '/assets/yeongnyangi/consult-motion-v1/comfort.webp' : '/assets/yeongnyangi/companion/yeoni.webp';
      mascot.alt = '';
      mascot.width = mascot.height = 72;
      card.appendChild(mascot);
      if (isYeongnyangi && _dpTextLang() === 'ko') descText = _dpText('directStatusCancelledYeongnyangiDesc');
    }
    var title = document.createElement('p');
    title.className = 'cd-direct-resume-title';
    title.textContent = titleText;
    var desc = document.createElement('p');
    desc.className = 'cd-direct-resume-desc';
    desc.textContent = descText;
    card.appendChild(title);
    card.appendChild(desc);
    if (supportCode) {
      var code = document.createElement('p');
      code.className = 'cd-direct-status-code';
      code.textContent = _dpInterpolateText(_dpText('directStatusSupportCode'), { code: supportCode });
      card.appendChild(code);
    }
    var actions = document.createElement('div');
    actions.className = 'cd-direct-resume-actions';
    if (!userCancelled) {
      library = document.createElement('a');
      library.className = 'cd-direct-status-library';
      library.href = isYeongnyangi ? '/yeongnyangi/library/' : '/records/';
      library.textContent = _dpText('directStatusLibrary');
      actions.appendChild(library);
    }
    var dismiss = document.createElement('button');
    dismiss.type = 'button';
    dismiss.className = 'cd-direct-resume-dismiss';
    dismiss.textContent = _dpText('directResumeCardDismiss');
    dismiss.addEventListener('click', _dpDismissDirectResumeCard);
    actions.appendChild(dismiss);
    card.appendChild(actions);
    document.body.appendChild(card);
    try { (library || dismiss).focus({ preventScroll: true }); } catch (_focusError) {}
  }

  // 카드가 살아 있는 동안만 같은 구매 요청의 후속 상태를 받는다. 닫기/교체는 구독도 끝낸다.
  function _dpShowPaidResumeStatusCard(status, kind, requestId) {
    var labels = { retrying: 'Retrying', failed: 'Failed', refunding: 'Refunding', refunded: 'Refunded' };
    var key = labels[status] || 'Failed';
    _dpShowDirectStatusCard(_dpText('directStatus' + key + 'Title'), _dpText('directStatus' + key + 'Desc'));
    var card = document.getElementById('cdDirectResumeCard');
    if (!card || !requestId) return;
    var onOutcome = function (event) {
      var detail = event && event.detail;
      if (!detail || detail.kind !== kind || detail.requestId !== requestId) return;
      if (detail.status === 'completed') { _dpDismissDirectResumeCard(); return; }
      if (!Object.prototype.hasOwnProperty.call(labels, detail.status)) return;
      var nextKey = labels[detail.status];
      card.querySelector('.cd-direct-resume-title').textContent = _dpText('directStatus' + nextKey + 'Title');
      card.querySelector('.cd-direct-resume-desc').textContent = _dpText('directStatus' + nextKey + 'Desc');
    };
    window.addEventListener('cd:paid-resume-outcome', onOutcome);
    _dpDirectStatusCleanup = function () { window.removeEventListener('cd:paid-resume-outcome', onOutcome); };
  }

  /* 기능 모달 딥링크. 🔴 새 라우팅을 만들지 않는다 — 셸이 이미 [data-action] 과 ?action= 둘 다
     해석한다(js/core/index-inline-runtime.js __cdGetRouteActionParam·__cdFindRouteActionElement).
     이 문서에 버튼이 있으면 새로고침 없이 그것을 누르고, 없으면 같은 경로에 ?action= 을 붙여 보낸다. */
  function _dpOpenRouteAction(action) {
    var name = String(action || '').trim();
    if (!name) return;
    try {
      var node = document.querySelector('[data-action="' + name.replace(/"/g, '\\"') + '"]');
      if (node && typeof node.click === 'function') { node.click(); return; }
    } catch (_actionNodeError) {}
    try {
      var url = new URL(window.location.href);
      url.searchParams.set('action', name);
      window.location.assign(url.toString());
    } catch (_actionNavError) {}
  }

  // featureLabel 이 있으면 '「{기능명}」 지금 열기', 없으면 '지금 열기'. onOpen 이 없으면 열기 버튼을
  // 그리지 않는다(영수증만으로 재클릭이 무료가 되는 경우 — 안내와 닫기만 남는다).
  function _dpShowDirectResumeCard(featureLabel, onOpen, descText, pending, consultationUnconfirmed) {
    if (typeof document === 'undefined' || !document.body) return;
    _dpDismissDirectResumeCard();
    _dpEnsureDirectResumeCardStyle();
    var card = document.createElement('div');
    card.id = 'cdDirectResumeCard';
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');
    var title = document.createElement('p');
    title.className = 'cd-direct-resume-title';
    title.textContent = _dpText(consultationUnconfirmed ? 'directResumeConsultationUnconfirmedTitle' : pending ? 'directResumeRecoveryTitle' : 'directResumeCardTitle');
    var desc = document.createElement('p');
    desc.className = 'cd-direct-resume-desc';
    desc.textContent = String(descText || '').trim() || _dpText('directResumeCardDesc');
    desc.style.whiteSpace = 'pre-line';
    var actions = document.createElement('div');
    actions.className = 'cd-direct-resume-actions';
    var openBtn = null;
    if (typeof onOpen === 'function') {
      openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'cd-direct-resume-open';
      // 🔴 textContent 로만 넣는다 — 기능명은 주문 reason 에서 오므로 innerHTML 로 넣지 않는다.
      openBtn.textContent = pending || consultationUnconfirmed ? _dpText('directResumeRecoveryOpen') : featureLabel
        ? _dpInterpolateText(_dpText('directResumeCardOpen'), { feature: featureLabel })
        : _dpText('directResumeCardOpenGeneric');
      openBtn.addEventListener('click', function () {
        _dpDismissDirectResumeCard();
        try { onOpen(); } catch (_openError) {}
      });
      actions.appendChild(openBtn);
    }
    var dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'cd-direct-resume-dismiss';
    dismissBtn.textContent = _dpText('directResumeCardDismiss');
    dismissBtn.addEventListener('click', _dpDismissDirectResumeCard);
    actions.appendChild(dismissBtn);
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(actions);
    document.body.appendChild(card);
    try { (openBtn || dismissBtn).focus({ preventScroll: true }); } catch (_focusError) {}
  }

  /* 프로필 선택 지급 — 출생 기반 해금 전환 전 주문은 스냅샷에 생년월일이 없어, 그 프로필이 지워졌으면
     서버가 지급을 보류한다(worker/payments/birth-profile-claim.js). 환불하지 않고 사용자가 저장 프로필을
     고르면 그 출생 정보로 열람 권한을 준다. 🔴 활성 프로필(dpSelectProfile)은 바꾸지 않는다 — 지급
     대상만 고른다. 조회는 GET 이라 결제 게이트의 profileId 요구(verify:paid-gate-profile-scope)와 무관하다. */
  var _dpBirthProfilePendingProbe = null;
  function _dpProbeBirthProfilePending(force) {
    if (_dpBirthProfilePendingProbe && !force) return _dpBirthProfilePendingProbe;
    if (!_dpHasAuthToken() || _dpIsPointsShopPath()) return Promise.resolve([]);
    _dpBirthProfilePendingProbe = _dpPaymentFetchJson('/api/payments/birth-profile-pending', { method: 'GET' }, { retryOn401: true })
      .then(function (res) {
        var orders = (res && res.ok && res.payload && Array.isArray(res.payload.orders)) ? res.payload.orders : [];
        // 복귀 카드가 떠 있으면 덮지 않는다(그 주문의 안내가 우선). 강제 조회는 그 복귀가 부른 것이다.
        if (orders.length && (force || !document.getElementById('cdDirectResumeCard'))) {
          _dpWhenProfilesReady(function (profiles) { _dpShowBirthProfileClaimCard(orders[0], profiles); });
        }
        return orders;
      })
      .catch(function () { return []; });
    return _dpBirthProfilePendingProbe;
  }

  // 로그인 사용자의 프로필은 서버 동기화 뒤에 채워진다 — 비어 있으면 공개 신호를 한 번(최대 8초) 기다린다.
  function _dpWhenProfilesReady(fn) {
    var read = function () {
      try {
        var list = typeof window.__cdListDestinyProfiles === 'function' ? window.__cdListDestinyProfiles() : [];
        return (list || []).filter(function (profile) { return _dpGetProfileId(profile); });
      } catch (_) { return []; }
    };
    var ready = read();
    if (ready.length) { fn(ready); return; }
    var done = false;
    var finish = function () {
      if (done) return;
      done = true;
      document.removeEventListener('cd:profile-card-published', finish);
      fn(read());
    };
    document.addEventListener('cd:profile-card-published', finish);
    window.setTimeout(finish, 8000);
  }

  function _dpShowBirthProfileClaimCard(order, profiles) {
    if (typeof document === 'undefined' || !document.body || !order || !order.orderId) return;
    _dpDismissDirectResumeCard();
    _dpEnsureDirectResumeCardStyle();
    var card = document.createElement('div');
    card.id = 'cdDirectResumeCard';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-live', 'polite');
    var title = document.createElement('p');
    title.className = 'cd-direct-resume-title';
    title.textContent = _dpText('birthClaimTitle');
    var desc = document.createElement('p');
    desc.className = 'cd-direct-resume-desc';
    desc.style.whiteSpace = 'pre-line';
    // 🔴 textContent 로만 넣는다 — 상품명·프로필 이름은 사용자·주문 데이터다.
    var lead = String(order.productName || '').trim();
    var setDesc = function (text) { desc.textContent = (lead ? lead + '\n' : '') + text; };
    setDesc(profiles.length ? _dpText('birthClaimDesc') : _dpText('birthClaimNoProfile'));
    var actions = document.createElement('div');
    actions.className = 'cd-direct-resume-actions';
    actions.style.flexWrap = 'wrap';
    var buttons = [];
    var first = null; // 궁합처럼 상대 프로필이 필요한 주문의 첫 선택
    var reset = function (text) {
      first = null;
      setDesc(text);
      buttons.forEach(function (btn) { btn.disabled = false; });
    };
    var claim = async function (profile, partner) {
      var label = String(profile.name || '') + (partner ? ' · ' + String(partner.name || '') : '');
      if (!window.confirm(_dpInterpolateText(_dpText('birthClaimConfirm'), { name: label }))) {
        reset(_dpText('birthClaimDesc'));
        return;
      }
      buttons.forEach(function (btn) { btn.disabled = true; });
      var res = null;
      try {
        res = await _dpPaymentFetchJson('/api/payments/birth-profile-pending/' + encodeURIComponent(order.orderId) + '/claim', {
          method: 'POST',
          body: JSON.stringify({ profileId: _dpGetProfileId(profile), partnerProfileId: partner ? _dpGetProfileId(partner) : '' }),
        }, { retryOn401: true, refreshOn401: true });
      } catch (_) { res = null; }
      if (!res || !res.ok) {
        reset(_dpReadBillingMessage(res && res.payload, _dpText('birthClaimFailed')));
        return;
      }
      _dpDismissDirectResumeCard();
      try {
        var accessCache = window.CodeDestinyUserAccessCache;
        if (accessCache && typeof accessCache.refreshUserAccessAfterPayment === 'function') {
          Promise.resolve(accessCache.refreshUserAccessAfterPayment()).catch(function () {});
        }
      } catch (_accessRefreshError) {}
      _dpShowDirectResumeNotice(_dpText('birthClaimDone'), 'unlock-saving', 4000);
      // 대기 주문이 더 있으면 안내가 걷힌 뒤 다음 것을 이어서 띄운다.
      window.setTimeout(function () { void _dpProbeBirthProfilePending(true); }, 4200);
    };
    profiles.forEach(function (profile) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cd-direct-resume-open';
      btn.textContent = String(profile.name || '').trim() || _dpGetProfileId(profile);
      btn.addEventListener('click', function () {
        if (!order.requiresPartner) { void claim(profile, null); return; }
        if (!first) {
          first = profile;
          btn.disabled = true;
          setDesc(_dpText('birthClaimPickPartner'));
          return;
        }
        void claim(first, profile);
      });
      buttons.push(btn);
      actions.appendChild(btn);
    });
    var dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'cd-direct-resume-dismiss';
    dismissBtn.textContent = _dpText('directResumeCardDismiss');
    dismissBtn.addEventListener('click', _dpDismissDirectResumeCard);
    actions.appendChild(dismissBtn);
    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(actions);
    document.body.appendChild(card);
    try { (buttons[0] || dismissBtn).focus({ preventScroll: true }); } catch (_focusError) {}
  }

  /**
   * @param {{pollingPaymentId?: string, userInitiated?: boolean}} [options]
   *   pollingPaymentId 가 있으면 **폴링 안전망**(_dpStartDirectOrderPoll)이 서버로부터 승인을
   *   확인하고 부른 것이다. 쿼리 신호를 기다리지 않고 그 주문을 그대로 확정한다 — 조용한 폴백과
   *   달리 추측이 아니라 서버가 paid 라고 답한 상태라, 확인 오버레이·안내를 그대로 쓴다.
   *   userInitiated 는 사용자가 "지금 열기"를 누른 것이다. 자동 재개 상한과 재시도 침묵을 적용하지 않는다.
   */
  function _dpResumeDirectPaymentAfterRedirect(options) {
    var query = new URLSearchParams(window.location.search || '');
    var ticket = _dpReadDirectResumeTicket();
    var operation = String((options && options.pollingPaymentId) || query.get('paymentId')
      || query.get('payment_id') || query.get('imp_uid') || (ticket && ticket.merchantUid) || 'return');
    var runs = window.__cdDirectPaymentResumeInFlight || (window.__cdDirectPaymentResumeInFlight = Object.create(null));
    if (runs[operation]) return runs[operation];
    runs[operation] = Promise.resolve().then(function () {
      return _dpResumeDirectPaymentAfterRedirectCore(options);
    }).finally(function () { delete runs[operation]; });
    return runs[operation];
  }

  async function _dpResumeDirectPaymentAfterRedirectCore(options) {
    if (typeof window === 'undefined') return;
    var pollingPaymentId = String((options && options.pollingPaymentId) || '').trim();
    if (pollingPaymentId) _dpStopDirectOrderPoll();
    var query;
    try { query = new URLSearchParams(window.location.search || ''); } catch (_) { return; }
    var isPassReturn = query.get('paid_pass_resume') === '1';
    /* 🔴 조용한 티켓 폴백(실측 2026-09-11). PG 카드창 안의 "간편결제(카카오페이 등)" 하위 흐름은
       상위 프레임을 이 redirectUrl 로 돌려보내지 못하고 끝나는 경우가 있다 — 결제는 승인됐는데
       쿼리 신호(portone_redirect=1)가 전혀 없어, 기존 게이트가 여기서 조용히 리턴하면 사용자가
       기능을 재진입해도 안내가 하나도 뜨지 않는다(재조정 크론 20분도 화면엔 안 보인다).
       살아있는(TTL 이내) 티켓이 있으면 그 주문 하나만 이 경로로 태운다 — confirm 은 PortOne
       원본과 대조하는 멱등 호출이라 실제로 결제되지 않은(체크아웃만 열고 이탈한) 티켓엔 무해하다.
       단, 이 폴백은 실패해도 사용자에게 알리지 않는다 — 대부분은 결제 안 하고 나간 정상 이탈이라
       알림·오버레이를 그대로 쓰면 무관한 페이지에서 가짜 결제 실패 경고가 뜬다. */
    var isSilentTicketFallback = false;
    if (!pollingPaymentId && query.get('portone_redirect') !== '1' && !isPassReturn) {
      var _dpStaleTicket = _dpReadDirectResumeTicket();
      if (!_dpStaleTicket || !_dpStaleTicket.merchantUid || !_dpStaleTicket.confirmBody) return;
      // 결제창이 아직 열려 있을 수 있는 직후는 건드리지 않는다 — 다음 로드에서 다시 시도한다
      // (티켓은 TTL 로만 만료되므로 여기서 리턴해도 사라지지 않는다).
      if (Date.now() - (Number(_dpStaleTicket.at) || 0) < _DP_DIRECT_RESUME_SILENT_MIN_AGE_MS) return;
      isSilentTicketFallback = true;
    }
    // 이용권·월정석·코인 복귀는 /points 의 몫이다.
    if (query.get('portone_subscription_redirect') || _dpIsPointsShopPath()) return;

    var queryPaymentId = pollingPaymentId || String(
      query.get('paymentId') || query.get('payment_id') || query.get('imp_uid') || '',
    ).trim();
    var ticket = _dpReadDirectResumeTicket(queryPaymentId);
    // 다른 탭에서 시작한 주문의 입력을 현재 PG 승인에 붙이지 않는다.
    if (ticket && queryPaymentId && String(ticket.merchantUid || '') !== queryPaymentId) ticket = null;
    /* 🔴 티켓이 없다고 포기하지 않는다.
       카카오페이처럼 외부 앱을 거쳐 오는 수단은 브라우저가 **새 탭으로 복귀**시키는 일이 흔하고,
       그러면 세션 저장소가 통째로 비어 티켓이 사라진다 — 돈은 나갔는데 화면은 아무 것도 안 하는
       상태가 정확히 이것이었다(재조정 크론이 최대 20분 뒤에야 정산한다). 단건 확정은 주문번호
       하나로 성립하므로(서버가 금액·승인 사실을 PortOne 원본과 대조한다) 쿼리의 paymentId 만
       있으면 확정을 시도한다. 우리가 requestPayment 에 넘긴 paymentId 가 곧 merchantUid 다. */
    if ((!ticket || !ticket.confirmBody) && !queryPaymentId) return;

    var paymentId = String(queryPaymentId || (ticket && ticket.merchantUid) || '').trim();
    if (paymentId && (isPassReturn || !ticket || !ticket.resume)) {
      try {
        var restored = await _dpPaymentFetchJson('/api/payments/orders/' + encodeURIComponent(paymentId) + '/resume', { method: 'GET' }, { retryOn401: true, refreshOn401: true });
        if (restored.ok && restored.payload && restored.payload.context) {
          ticket = restored.payload.context;
          _dpRememberDirectResume(ticket);
        }
      } catch (_resumeContextError) { /* 주문 확정은 계속하고, 입력 없는 실행은 하지 않는다. */ }
    }
    // 폴링 진입은 서버가 paid 라고 답한 상태다 — 이 문서에 남아 있던 옛 PG 쿼리로 실패 처리하지 않는다.
    var duplicateReturn = _dpIsPortOneDuplicatePaymentCode(query.get('code'), query.get('message'))
      && !_dpIsPortOneUserCancelCode(query.get('code'));
    var failed = !pollingPaymentId && !duplicateReturn
      && (String(query.get('code') || '').trim() !== ''
        || String(query.get('imp_success') || '').toLowerCase() === 'false');
    // 수단은 **티켓**에서 읽는다 — 선택 슬롯(setSelectedDirectPayMethod, TTL 120s)은 카카오톡을 다녀오는
    // 사이 만료되기 쉽다. 티켓이 없으면(새 탭 복귀) ''이라 Generic 문구로 떨어진다.
    var resumeMethod = String(
      (ticket && (ticket.paymentMethod || (ticket.confirmBody && ticket.confirmBody.paymentMethod))) || '',
    ).trim();

    if (!paymentId || failed) {
      // 승인이 나지 않은 복귀다 — 티켓을 회수한다.
      _dpClearDirectResumeTicket(paymentId);
      /* 🔴 실패 이유를 버리지 않는다.
         PG 는 리다이렉트 URL 에 code(예: FAILURE_TYPE_PG_PROVIDER)와 message 를 실어 보내는데,
         예전에는 message 만 읽고 code 는 통째로 버렸다. message 가 비어 오는 코드가 많아서
         사용자에게는 "결제가 완료되지 않았습니다"만 뜨고, 서버에도 콘솔에도 아무 기록이 남지
         않았다. 그래서 "결제가 안 된다"는 신고가 들어와도 **왜인지 알 방법이 없었다** —
         서버 500/503 이 하나도 없는데 결제만 실패하는 상태가 정확히 이것이다. */
      var failCode = String(query.get('code') || query.get('error_code') || '').trim();
      var failMessage = String(query.get('message') || query.get('error_msg') || '').trim();
      var failOrderId = String((ticket && ticket.merchantUid) || query.get('paymentId') || query.get('imp_uid') || '').trim();
      try {
        console.error('[direct-payment-failed]', JSON.stringify({
          code: failCode, message: failMessage.slice(0, 200), orderId: failOrderId,
        }));
      } catch (_) {}
      // 서버에도 남긴다(PaymentFailureLog). 실패해도 사용자 안내를 막지 않는다 — 보고는 부수 작업이다.
      try {
        if (failCode || failMessage) {
          _dpPaymentFetchJson('/api/payments/report-failure', {
            method: 'POST',
            body: JSON.stringify({
              stage: 'pg_redirect_return',
              code: failCode || 'PG_REDIRECT_FAILED',
              message: failMessage,
              orderId: failOrderId,
              merchantUid: failOrderId,
            }),
          }).catch(function () {});
        }
      } catch (_) {}
      // PG 결과 파라미터를 걷어낸다 — 안 하면 새로고침마다 같은 실패 알림이 다시 뜬다.
      _dpStripDirectResumeQuery();
      // 취소 코드는 숨기고, 실패 코드는 문의 단서로만 남긴다. PG 원문은 보고·콘솔에서 보존한다.
      // 🔴 오버레이 'payment-failed' 로 바꾸지 않는다 — 셸 meta 가 "청구됐다면 자동 환불"이라 PG 거절엔 맞지 않는다.
      var userCancelled = _dpIsPortOneUserCancelCode(failCode, failMessage);
      _dpShowDirectStatusCard(
        _dpText(userCancelled ? 'directStatusCancelledTitle' : 'directStatusPaymentFailedTitle'),
        userCancelled ? _dpText('directStatusCancelledDesc') : _dpDirectResumeText('directResumeFailed', resumeMethod),
        userCancelled ? '' : failCode,
        userCancelled,
      );
      return;
    }

    var isUserInitiated = !!(options && options.userInitiated);
    // 이 문서에서 이미 확정을 시도한 주문의 자동 재시도는 화면을 가리거나 경고창을 띄우지 않는다.
    var isQuietRetry = !isUserInitiated && !!_dpDirectConfirmAttempted[paymentId];
    _dpDirectConfirmAttempted[paymentId] = true;
    try {
      /* 🔴 mode 는 'unlock-saving' 이어야 한다. 예전 'confirm' 은 3렌더러 허용목록(dp
         DP_WAIT_UI_ALLOWED_MODE_RE · 셸 CD_WAIT_UI_ALLOWED_MODE_RE · React REACT_WAIT_UI_ALLOWED_MODE_RE)
         어디에도 없어 **조용히 안 떴다** — 복귀 뒤 confirm 1~3초가 빈 화면이었다.
         문구는 이미 돌아온 사용자에게 하는 말이라 수단별 대기 문구("…자동으로 돌아옵니다")를 쓰지 않는다. */
      // 조용한 티켓 폴백은 대부분 결제 안 하고 이탈한 정상 케이스라, 무관한 화면에 확인 중
      // 오버레이를 띄우지 않는다 — 실제로 지급될 때만 아래 성공 경로가 스스로 안내한다.
      if (!isSilentTicketFallback && !isQuietRetry) {
        _dpSetPaymentPending(true, _dpDirectResumeText('directResumeConfirming', resumeMethod), 'unlock-saving');
      }
      // 🔴 티켓은 confirm 성공 뒤에 지운다. 먼저 지우면 5xx 한 번에 승인된 결제의 복구 수단이 사라진다.
      // 티켓은 30분 TTL(_DP_DIRECT_RESUME_TTL_MS)로 스스로 만료되므로 남겨 둬도 되살아나지 않는다.
      /* 🔴 티켓이 없어도(새 탭 복귀) 확정은 성립한다 — 단건 confirm 의 필수 입력은 주문번호 하나이고
         금액·승인 사실은 서버가 PortOne 원본과 대조한다. 여기서 ticket.confirmBody 를 그대로 읽으면
         티켓 없는 복귀가 TypeError 로 catch 에 떨어져, 정작 살리려던 경로가 오류 알림이 된다. */
      var dpResumeBody = JSON.stringify(Object.assign({ merchantUid: paymentId }, (ticket && ticket.confirmBody) || null, {
        impUid: paymentId,
        paymentId: paymentId,
      }));
      var confirmRes = await _dpPaymentFetchJson(isPassReturn ? '/api/payments/subscription/confirm' : '/api/billing/confirm', { method: 'POST', body: dpResumeBody }, { retryOn401: true, refreshOn401: true });
      var resumePayload = (confirmRes && confirmRes.payload && typeof confirmRes.payload === 'object') ? confirmRes.payload : {};
      if (confirmRes.ok && typeof window.cdTrackConfirmedPurchase === 'function') window.cdTrackConfirmedPurchase(resumePayload);
      /* 🔴 PENDING 은 실패가 아니다(셸 index.html 의 confirm 판정 순서와 같다). 서버는 지급 지연을
         200 + code:'GRANT_PENDING' + recoveryRequired:true 로 준다(worker/payments/compat.js) —
         이걸 "결제 완료"로 표시하면 열람 권한이 없는데 완료 안내가 뜨고, 실패로 닫으면 사용자가
         다시 결제한다. 티켓·URL 을 그대로 두어 새로고침이 멱등 재시도가 되게 하고, access-state
         갱신도 하지 않는다(아직 열람 권한이 없어 무효화할 것이 없다). */
      var resumePending = _dpIsConfirmationPending(confirmRes);
      if (resumePending) {
        // 생년월일을 몰라 지급이 보류된 주문 — 새로고침으로는 풀리지 않는다. 프로필 선택 카드를 바로 연다.
        if (resumePayload.profileSelectionRequired === true) {
          _dpDirectResumeSettled[paymentId] = true;
          _dpSetPaymentPending(false);
          void _dpProbeBirthProfilePending(true);
          return;
        }
        _dpStartDirectOrderPoll(paymentId);
        if (!isQuietRetry) {
          var resumePendingMessage = resumePayload.message ? String(resumePayload.message) : _dpText('directResumePending');
          _dpShowDirectResumeNotice(resumePendingMessage, 'unlock-saving', 4000);
          _dpShowDirectRecoveryCard(paymentId, resumePendingMessage);
        }
        return;
      }
      _dpSetPaymentPending(false);
      if (!confirmRes.ok) {
        if (Number(confirmRes.status) >= 500 || Number(confirmRes.status) === 429) {
          _dpStartDirectOrderPoll(paymentId);
          if (!isQuietRetry) _dpShowDirectRecoveryCard(paymentId);
          return;
        }
        // 조용한 폴백에서의 실패는 대부분 "결제 안 하고 이탈"이다 — 알림 없이 티켓만 남겨
        // TTL 안에서 다음 진입 때 다시 시도하게 둔다(진짜 실패라도 재조정 크론이 정산한다).
        if (!isSilentTicketFallback && !isQuietRetry) {
          window.alert(_dpReadBillingMessage(resumePayload, '결제 검증에 실패했습니다. 고객센터로 문의해 주세요.'));
        }
        return;
      }
      if (isPassReturn) {
        // 이용권 구매 승인은 원래 상담의 소비 완료가 아니다. 원래 requestId로
        // 서버 이용권 검사/멱등 차감을 수행한 증빙만 핸들러에 전달한다.
        if (!ticket || !ticket.resume || !ticket.gate || !ticket.gate.requestId) {
          _dpShowDirectResumeNotice('이용권은 적용되었습니다. 이전 상담의 입력을 복구하지 못했습니다. 결제 내역에서 주문을 확인해 주세요.', 'unlock-saving', 8000);
          return;
        }
        var passGateBody = Object.assign({}, ticket.gate, { paymentMode: 'MEMBERSHIP_PASS' });
        var passGateRes = await _dpPaymentFetchJson('/api/billing/coin-gate', { method: 'POST', body: JSON.stringify(passGateBody) }, { retryOn401: true, refreshOn401: true });
        var passGateData = passGateRes.payload && (passGateRes.payload.data || passGateRes.payload);
        if (!passGateRes.ok || !passGateData || !passGateData.consume || passGateData.consume.ok !== true) {
          _dpShowDirectResumeNotice(_dpReadBillingMessage(passGateRes.payload, '이용권은 적용되었지만 이 상담의 이용 조건을 확인하지 못했습니다. 추가 결제 없이 같은 주문으로 다시 확인해 주세요.'), 'unlock-saving', 8000);
          return;
        }
        ticket.confirmBody = passGateBody;
        confirmRes = passGateRes;
        resumePayload = passGateRes.payload;
      }
      // 서버 confirm 은 멱등이다(existingUnlock 감지 → alreadyUnlocked). 중복 확정 위험은 없다.
      // 승인과 기능 실행은 별개다. 입력을 가진 티켓은 재개가 성공할 때까지 보존한다.
      // ② 🔴 데스크톱 confirm 경로와 같은 자리·같은 조건 — 서버가 확정을 검증한 뒤에만
      //    /api/me/access-state 의 60초 스냅샷을 강제 무효화한다. 안 하면 방금 산 기능이 최대 60초간
      //    잠긴 채로 보인다(리다이렉트 복귀는 이 호출이 빠져 있었다). 결과는 기다리지 않는다.
      try {
        var _dpResumeAccessCache = window.CodeDestinyUserAccessCache;
        if (_dpResumeAccessCache && typeof _dpResumeAccessCache.refreshUserAccessAfterPayment === 'function') {
          Promise.resolve(_dpResumeAccessCache.refreshUserAccessAfterPayment()).catch(function () {});
        }
      } catch (_dpResumeAccessRefreshError) {}
      var resumeConfirmBody = (ticket && ticket.confirmBody && typeof ticket.confirmBody === 'object') ? ticket.confirmBody : {};
      var resumeFeatureKey = String(
        resumeConfirmBody.featureKey
        || resumePayload.featureKey
        || (resumePayload.accessGrant && resumePayload.accessGrant.featureKey)
        || '',
      ).trim();
      var resumeRequestId = String(resumeConfirmBody.requestId || '').trim();
      /* ③ 🔴 결제 영수증. 이것이 없으면 **회당 결제 기능은 재클릭이 또 결제다** —
         worker/lib/access-state.js 가 회당 키를 보유 목록에서 제외하므로 서버 unlock 매칭은
         영구 해금 기능에만 있다(숙요점 기본 궁합이 정확히 회당 결제다). 아래 자동 재개가
         실패하더라도 이 한 줄이 재과금을 막는다. 1회 소비·24h TTL 은 checkout-entry 가 강제한다. */
      if (resumeFeatureKey) {
        _dpSavePaidGrantReceipt({
          featureKey: resumeFeatureKey,
          contentKey: resumeConfirmBody.contentKey || resumeConfirmBody.contentId || '',
          profileId: resumeConfirmBody.profileId || resumeConfirmBody.selectedProfileId || '',
          requestId: resumeRequestId,
          merchantUid: paymentId,
        });
      }
      /* ④ 인페이지 성공 경로(deliverGateGrant)와 같은 스냅샷 반영. 빠져 있던 것은 로직이 아니라
         호출이었다 — 새 갱신 함수를 만들지 않는다. 중복 반영은 payment-service 가 operationId|
         requestId 로 막는다(reducePaymentSuccess 의 appliedSuccessEvents). */
      try {
        _dpEmitPaymentSuccess(paymentId, confirmRes.payload, {
          productId: resumeConfirmBody.productId,
          profileId: resumeConfirmBody.profileId,
          selectedProfileId: resumeConfirmBody.selectedProfileId,
        }, resumeFeatureKey, resumeRequestId);
      } catch (_dpResumeEmitError) {}
      try {
        if (typeof window.__cdClearPaidPrecheckCache === 'function') window.__cdClearPaidPrecheckCache('direct-payment-resume');
      } catch (_dpResumePrecheckError) {}
      // URL도 실행 완료 전에는 유지한다. 새로고침은 같은 주문의 멱등 confirm과
      // 같은 requestId의 결과 복구를 다시 시작해야 한다.
      // ⑥ 결제한 카드로 시선을 옮긴다. 카드가 없는 표면(독립 정적 페이지 등)이면 조용히 건너뛴다.
      var resumeTile = null;
      if (resumeFeatureKey && typeof CSS !== 'undefined' && CSS && typeof CSS.escape === 'function') {
        try { resumeTile = document.querySelector('[data-feature-key="' + CSS.escape(resumeFeatureKey) + '"]'); } catch (_) {}
      }
      if (resumeTile) {
        try { resumeTile.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
        try { if (typeof resumeTile.focus === 'function') resumeTile.focus({ preventScroll: true }); } catch (_) {}
      }
      /* ⑦ 🔴 여기가 "결제했는데 메인 화면만 보인다"의 수리 지점이다. 결제 전에 남긴 재개 서술자로
         기능을 직접 다시 연다. 서술자가 없거나(배선 안 된 기능) 핸들러가 실패하면(모달 DOM 이
         이 표면에 없음) 지속 카드로 떨어뜨린다 — 사라지는 안내로 되돌리지 말 것. */
      var resumeDescriptor = (ticket && ticket.resume && typeof ticket.resume === 'object') ? ticket.resume : null;
      /* 🔴 확정 응답을 증빙 재료로 함께 넘긴다. 핸들러 중에는 열기만 하는 것이 아니라 **그 증빙을 다시
         서버에 실어 보내는** 것이 있다(AI 상담 프롬프트·인연 레이더 아카이브 쓰기). 안 넘기면 그쪽은
         화면만 열리고 서버 기록이 없어, 다음에 같은 것을 또 결제하게 된다. */
      var canResume = resumeDescriptor && (isUserInitiated || _dpBeginDirectResumeAttempt(paymentId));
      if (canResume) {
        _dpDismissDirectResumeCard();
        _dpShowPaymentCompleteOverlay(_dpText('paymentCompleteOverlay'));
      }
      var resumeOutcome = '';
      var recordResumeOutcome = function (event) {
        var detail = event && event.detail;
        if (detail && resumeDescriptor && detail.kind === resumeDescriptor.kind
          && (!detail.requestId || detail.requestId === resumeRequestId)
          && ['retrying', 'failed', 'refunding', 'refunded'].indexOf(detail.status) >= 0) resumeOutcome = detail.status;
      };
      var resumeOpened;
      if (canResume) window.addEventListener('cd:paid-resume-outcome', recordResumeOutcome);
      try {
        resumeOpened = canResume
          ? await _dpRunPaidResume(resumeDescriptor, {
            featureKey: resumeFeatureKey,
            contentKey: resumeConfirmBody.contentKey || resumeConfirmBody.contentId || '',
            profileId: resumeConfirmBody.profileId || resumeConfirmBody.selectedProfileId || '',
            requestId: resumeRequestId,
            merchantUid: paymentId,
            payload: confirmRes.payload,
          })
          : false;
      } finally {
        if (canResume) window.removeEventListener('cd:paid-resume-outcome', recordResumeOutcome);
      }
      if (resumeOpened) {
        delete _dpDirectResumeSettled[paymentId];
        _dpClearDirectResumeAttempts(paymentId);
        _dpClearDirectResumeTicket(paymentId);
        _dpStripDirectResumeQuery();
        /* 🔴 자동 재개가 성공했으면 영수증을 여기서 쓴다. 안 그러면 회당 결제 한 번에 "자동 개방 +
           다음 클릭 무료"로 두 번 열린다(③이 남겨 둔 것은 재개가 실패했을 때의 구제용이다). */
        if (resumeFeatureKey) {
          _dpConsumePaidGrantReceipt({
            featureKey: resumeFeatureKey,
            contentKey: resumeConfirmBody.contentKey || resumeConfirmBody.contentId || '',
            profileId: resumeConfirmBody.profileId || resumeConfirmBody.selectedProfileId || '',
          });
        }
        // 생성/결과 화면이 이미 열렸다. 완료 안내를 다시 덮어 띄우지 않는다.
      } else {
        _dpDirectResumeSettled[paymentId] = true;
        if (resumeOutcome) {
          _dpShowPaidResumeStatusCard(resumeOutcome, resumeDescriptor.kind, resumeRequestId);
        } else {
          // Without an outcome, keep the same-order retry without promising a ready result.
          var consultationUnconfirmed = Boolean(canResume && ['new-year-ai-consultation', 'fusion-fortune-consultation', 'love-secret-ai-consultation', 'life-book-ai'].indexOf(resumeDescriptor.kind) >= 0);
          var resumeFeatureLabel = String(resumeConfirmBody.reason || resumeConfirmBody.title || '').trim();
          var resumeAction = String((resumeDescriptor && resumeDescriptor.action) || '').trim();
          _dpShowDirectResumeCard(
            resumeFeatureLabel,
            resumeDescriptor ? function () {
              // 게이트를 다시 열면 회당 결제가 반복될 수 있다. 원래 입력/증빙으로 재개한다.
              // 주문을 직접 지정한다 — 쿼리 없고 60초 미만인 티켓에서 버튼이 무동작이 되지 않게.
              _dpResumeDirectPaymentAfterRedirect({ pollingPaymentId: paymentId, userInitiated: true });
            } : (resumeAction ? function () { _dpOpenRouteAction(resumeAction); } : null),
            // 열기 버튼이 없으면 "다시 누르면 무료"가 사용자가 할 수 있는 유일한 행동이다.
            consultationUnconfirmed ? _dpText('directResumeConsultationUnconfirmedDesc') : resumeAction ? '' : _dpDirectResumeText('directResumeComplete', resumeMethod),
            false,
            consultationUnconfirmed,
          );
        }
      }
      // ⑧ 후속 훅이 붙을 자리(계측·외부 위젯). 재개 자체는 위에서 끝났다.
      try {
        window.dispatchEvent(new CustomEvent('cd:direct-payment-resumed', {
          detail: {
            featureKey: resumeFeatureKey,
            paymentId: paymentId,
            paymentMethod: resumeMethod,
            alreadyUnlocked: resumePayload.alreadyUnlocked === true,
            resumed: resumeOpened === true,
            tile: resumeTile,
          },
        }));
      } catch (_) {}
    } catch (error) {
      // 네트워크 오류도 같은 주문·입력으로 제한된 폴링을 이어 간다.
      _dpSetPaymentPending(false);
      console.error('[direct-payment-resume]', error);
      _dpStartDirectOrderPoll(paymentId);
      if (!isQuietRetry) _dpShowDirectRecoveryCard(paymentId);
    }
  }


  var __dpPaidPassGateCache = window.__cdPassAccessResultCache || (window.__cdPassAccessResultCache = {});

  function _dpPaidPassCacheKey(opts, title, coinPrice) {
    opts = opts || {};
    var featureKey = String(opts.featureKey || opts.subFeatureKey || opts.serviceKey || opts.productId || '').trim();
    var reason = String(opts.reason || title || opts.title || '').trim();
    var cost = Math.max(0, Math.floor(Number(coinPrice || opts.coinPrice || opts.cost || 0)));
    return [featureKey, reason, cost].join('|');
  }

  function _dpBuildPaidServiceSingleFlightKey(options, title, coinPrice, amountKrw) {
    var opts = options || {};
    var feature = String(opts.featureKey || opts.subFeatureKey || opts.categoryKey || opts.contentKey || opts.productId || opts.serviceKey || opts.reportType || opts.actionType || opts.action || title || opts.reason || 'paid-service').trim().toLowerCase();
    var label = String(title || opts.reason || opts.title || '').replace(/\s+/g, ' ').trim().toLowerCase();
    var cost = Math.max(0, Math.floor(Number(coinPrice || opts.coinPrice || opts.cost || 0)));
    var amount = Math.max(0, Math.floor(Number(amountKrw || opts.amountKrw || opts.amountKRW || opts.paymentAmount || opts.amount || (cost * 100) || 0)));
    var profile = String(opts.profileId || opts.selectedProfileId || '').trim().toLowerCase();
    return [feature || 'paid-service', label, cost, amount, profile].join('|');
  }

  function _dpJoinPaidServiceSingleFlight(slotName, key, ttlMs, producer, opts) {
    var now = Date.now();
    var active = window[slotName];
    // 🔴 내부 재시도(idempotency 충돌/중복 paymentId/전화번호 재확보)는 자기 자신이 아직 진행 중인
    // 슬롯과 합류시키면 안 된다 — 그 재시도 자체가 원본 호출의 완료를 기다리는 중이므로, 여기서
    // 원본의 promise를 그대로 돌려주면 "재시도가 원본을 기다리고 원본은 재시도를 기다리는" 순환
    // 대기가 성립해 둘 다 영원히 settle되지 않는다(결제창이 아예 안 뜨는 채로 무한 대기, 2026-08-12
    // 재현: 체크아웃 409 IDEMPOTENCY_CONFLICT 직후 100% 재현). dedup 키가 idempotencyKey를 반영하지
    // 않아 재시도도 원본과 같은 키를 갖기 때문 — 내부 재시도만 이 합류를 건너뛰고 새로 실행한다.
    var isInternalRetry = !!(opts && (opts.__cdIdempotencyConflictRetry === true || opts.__cdDuplicatePaymentRetry === true || opts.__cdPaymentPhoneResume === true));
    // 이미 '거절된' 시도에는 합류시키지 않는다 — clear가 1800ms 지연이라, 그 사이 재시도가 서버 왕복 없이
    // 옛 실패를 그대로 돌려받아 재제안 시도만 소진했다. 해소된(resolved) 시도 합류는 그대로 유지해야
    // 더블클릭 이중결제 방어가 살아있다.
    if (!isInternalRetry && active && active.promise && active.key === key && active.rejected !== true && now - Number(active.startedAt || 0) < ttlMs) {
      return active.promise;
    }
    var promise = Promise.resolve().then(producer);
    var slot = { key: key, startedAt: now, promise: promise, rejected: false };
    window[slotName] = slot;
    var clear = function() {
      window.setTimeout(function() {
        var current = window[slotName];
        if (current && current.promise === promise) window[slotName] = null;
      }, 1800);
    };
    promise.then(clear, function(error) {
      slot.rejected = true;
      clear();
      return error;
    });
    return promise;
  }

  function _dpHasActivePaidServiceSingleFlight(slotName, key, ttlMs) {
    var active = window[slotName];
    if (!active || !active.promise) return false;
    if (active.key === key) return false;
    return Date.now() - Number(active.startedAt || 0) < ttlMs;
  }

  function _dpIsGenericPaidGateFeatureKey(value) {
    var key = String(value || '').trim().toLowerCase();
    return !key || key === 'coin-gate-per-use' || key === 'paid-service' || key === 'paid_service' || key === 'default' || key === 'service';
  }

  function _dpNormalizePaidReason(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  var _DP_PAID_REASON_FEATURE_KEYS = {
    '십이지신 천운 타로': 'tarot-year-fortune',
    '우리는 무슨 사이? 타로 리딩': 'tarot-love-relationship',
    '재회운 타로 리딩': 'tarot-reunion-reading',
    '주역 거북점 리딩': 'openJuyukModal',
    '이집트 신탁 리딩': 'openKemetModal',
    '애니멀 토템 리딩': 'animal-totem-basic',
    '애니멀 토템 심화 리딩': 'animal-totem-deep',
    '점성술 셜럭 시나스트리 궁합': 'compat-astro-synastry',
    '점성술 직접 입력 시나스트리 궁합': 'compat-astro-direct-synastry',
    '자미두수 궁합 분석': 'compat-ziwei-compatibility',
    '사주 궁합 분석': 'compat-saju-compatibility',
    '숙요점 유명인 궁합': 'compat-sukuyo-compatibility',
    '숙요점 궁합 분석': 'compat-sukuyo-compatibility',
    '프로필 카드 추가': 'profile-card-manage',
    '프로필 카드 삭제': 'profile-card-manage'
  };

  function _dpResolvePaidGateReasonFeatureKey(opts, title) {
    opts = opts || {};
    var reason = _dpNormalizePaidReason(opts.reason || title || opts.title || '');
    if (_DP_PAID_REASON_FEATURE_KEYS[reason]) return _DP_PAID_REASON_FEATURE_KEYS[reason];
    var compact = reason.replace(/\s+/g, '');
    if (!compact) return '';
    if (compact.indexOf('십이지신') >= 0 && compact.indexOf('천운') >= 0 && compact.indexOf('타로') >= 0) return 'tarot-year-fortune';
    if (compact.indexOf('우리는무슨사이') >= 0 && compact.indexOf('타로') >= 0) return 'tarot-love-relationship';
    if (compact.indexOf('재회운') >= 0 && compact.indexOf('타로') >= 0) return 'tarot-reunion-reading';
    if (compact.indexOf('주역') >= 0 && compact.indexOf('거북점') >= 0) return 'openJuyukModal';
    if (compact.indexOf('이집트') >= 0 && compact.indexOf('신탁') >= 0) return 'openKemetModal';
    if (compact.indexOf('애니멀토템심화') >= 0) return 'animal-totem-deep';
    if (compact.indexOf('애니멀토템') >= 0) return 'animal-totem-basic';
    if (compact.indexOf('점성술셜럭') >= 0 && compact.indexOf('시나스트리궁합') >= 0) return 'compat-astro-synastry';
    if (compact.indexOf('점성술직접입력') >= 0 && compact.indexOf('시나스트리궁합') >= 0) return 'compat-astro-direct-synastry';
    if (compact.indexOf('자미두수') >= 0 && compact.indexOf('궁합') >= 0) return 'compat-ziwei-compatibility';
    if (compact.indexOf('사주') >= 0 && compact.indexOf('궁합분석') >= 0) return 'compat-saju-compatibility';
    if (compact.indexOf('숙요점') >= 0 && compact.indexOf('궁합') >= 0) return 'compat-sukuyo-compatibility';
    if (compact.indexOf('프로필카드') >= 0) return 'profile-card-manage';
    return '';
  }

  function _dpResolvePaidGateFeatureKey(opts, title) {
    opts = opts || {};
    var explicit = String(opts.featureKey || '').trim();
    if (!_dpIsGenericPaidGateFeatureKey(explicit)) return explicit;
    var fallback = String(opts.subFeatureKey || opts.serviceKey || opts.productId || opts.actionType || opts.profileAction || opts.action || '').trim();
    if (!_dpIsGenericPaidGateFeatureKey(fallback)) return fallback;
    return _dpResolvePaidGateReasonFeatureKey(opts, title);
  }

  // 미커버(payment_required) 판정도 캐시한다 — 예전엔 grant 만 15초 캐시하고 그마저 파괴적으로 읽어,
  // 이용권 없는 사용자가 클릭할 때마다 같은 답을 서버에서 다시 받아왔다. 셸 정본과 같은 30초 TTL.
  var _DP_PASS_GATE_CACHE_TTL_MS = 30000;

  function _dpStorePaidPassGateResult(key, result) {
    if (!key || !result) return;
    var status = String(result.status || '');
    if (status !== 'pass_applied' && status !== 'already_unlocked' && status !== 'payment_required') return;
    __dpPaidPassGateCache[key] = { access: result, expiresAt: Date.now() + _DP_PASS_GATE_CACHE_TTL_MS };
  }

  // 비파괴 읽기 — 만료 전에는 반복 클릭이 모두 캐시를 맞는다(파괴적 읽기는 두 번째 클릭부터 다시 왕복했다).
  function _dpTakePaidPassGateResult(key) {
    if (!key) return null;
    var entry = __dpPaidPassGateCache[key];
    if (!entry) return null;
    if (entry.expiresAt && entry.expiresAt < Date.now()) {
      delete __dpPaidPassGateCache[key];
      return null;
    }
    return entry.access || null;
  }

  // 이용권 구매·결제 성공·로그인 상태 변화처럼 판정 근거가 바뀌면 캐시를 통째로 비운다.
  function _dpClearPaidPassGateCache(reason) {
    try {
      Object.keys(__dpPaidPassGateCache).forEach(function(key) { delete __dpPaidPassGateCache[key]; });
    } catch (_) {}
    try {
      if (reason === 'auth-changed' || reason === 'logout') _dpRemoveSubscriptionSnapshot(_dpSubSnapshotUserId());
    } catch (_) {}
  }
  try { window._dpClearPaidPassGateCache = _dpClearPaidPassGateCache; } catch (_) {}

  function _dpIsMembershipPassGrantedPayload(payload) {
    var data = _dpExtractBillingData(payload || {});
    var consume = data && data.consume && typeof data.consume === 'object' ? data.consume : {};
    var accessGrant = data && data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : {};
    var accessDecision = data && data.accessDecision && typeof data.accessDecision === 'object' ? data.accessDecision : {};
    var accessReason = String(accessDecision.reason || accessDecision.status || data.reason || '').trim().toLowerCase();
    if (accessDecision.accessGranted === true && /^(pass_covered|pass_applied|pass_free|family_all_access|license_coin_limit)$/.test(accessReason)) return true;
    var values = [data.freeBySubscription === true ? 'membership_pass' : '', data.alreadyUnlocked === true ? 'already_unlocked' : '', data.status, data.accessType, data.transactionType, data.accessMethod, data.paymentMethod, data.paymentMode, consume.status, consume.accessType, consume.transactionType, consume.accessMethod, consume.paymentMethod, consume.paymentMode, accessGrant.status, accessGrant.accessType, accessGrant.transactionType, accessGrant.accessMethod, accessGrant.paymentMethod, accessGrant.paymentMode, accessDecision.status, accessDecision.accessType, accessDecision.transactionType, accessDecision.accessMethod, accessDecision.paymentMethod, accessDecision.paymentMode];
    for (var i = 0; i < values.length; i += 1) {
      var value = String(values[i] || '').toLowerCase();
      if (value === 'membership_pass'
        || value === 'license_pass'
        || value === 'subscription_pass'
        || value === 'pass'
        || value === 'family'
        || value === 'family_pass'
        || value === 'already_unlocked'
        || value === 'pass_applied') return true;
    }
    return false;
  }

  function _dpPaidPassPayloadTransactionId(payload, fallbackId) {
    var data = _dpExtractBillingData(payload || {});
    var consume = data && data.consume && typeof data.consume === 'object' ? data.consume : {};
    var accessGrant = data && data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : {};
    return String(data.transactionId || data.paymentId || data.purchaseId || data.requestId || consume.transactionId || consume.requestId || accessGrant.evidenceId || accessGrant.purchaseId || accessGrant.requestId || fallbackId || '');
  }

  function _dpBuildPaidGatePayload(opts, title, coinPrice, requestId, paymentMode) {
    opts = opts || {};
    var actionType = opts.actionType || opts.profileAction || opts.action || undefined;
    return {
      cost: coinPrice,
      coinPrice: coinPrice,
      reason: String(opts.reason || title),
      featureKey: _dpResolvePaidGateFeatureKey(opts, title) || undefined,
      paymentMode: paymentMode,
      requestId: requestId,
      categoryKey: opts.categoryKey || undefined,
      subFeatureKey: opts.subFeatureKey || undefined,
      productId: opts.productId || undefined,
      reportType: opts.reportType || undefined,
      serviceKey: opts.serviceKey || undefined,
      actionType: actionType,
      profileAction: actionType,
      action: actionType,
      profileId: opts.profileId || undefined,
      selectedProfileId: opts.selectedProfileId || opts.profileId || undefined
    };
  }

  async function _dpApplyMembershipPassBeforePayment(options) {
    var opts = options || {};
    var coinPrice = Math.max(0, Math.floor(Number(opts.coinPrice || opts.cost || 0)));
    if (!coinPrice) return { status: 'payment_required' };
    var title = String(opts.title || opts.reason || '\uC720\uB8CC \uC11C\uBE44\uC2A4').trim();
    var featureKey = _dpResolvePaidGateFeatureKey(opts, title);
    var requestId = String(opts.requestId || '').trim() || ('pass-gate-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10));
    var cacheKey = _dpPaidPassCacheKey(opts, title, coinPrice);
    var cached = _dpTakePaidPassGateResult(cacheKey);
    if (cached && (cached.status === 'pass_applied' || cached.status === 'already_unlocked')) return cached;
    // 명시적 이용권 선택은 매번 현재 서버 상태로 판정한다. 직전 미커버 캐시를 재사용하면
    // 이용권 구매·세션 갱신 뒤에도 사용자를 다시 상점으로 보내는 stale-miss가 된다.
    // 최종 MEMBERSHIP_PASS 판정 전에 현재 세션을 먼저 확정한다. 이 GET은 인증 복구를 위한
    // single-flight 준비 단계이며, coin-gate 결제 명령을 자동 재시도하지 않는다.
    var authPreparation = await _dpPrepareMembershipPassAuth();
    if (!authPreparation || authPreparation.ready !== true) {
      return {
        status: 'error',
        code: (authPreparation && authPreparation.code) || 'AUTH_SESSION_CHECK_UNAVAILABLE',
        message: (authPreparation && authPreparation.message) || '\uB85C\uADF8\uC778 \uC815\uBCF4\uB97C \uD655\uC778\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694. \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.',
        requestId: requestId
      };
    }
    // 🔴 이 확인은 과금이 아니다(MEMBERSHIP_PASS, 이용권 커버는 무료). 그런데 워커-DB 일시 장애(degraded-503)로
    // 확인이 실패하면 결제창은 '이용권 상태를 확인하지 못했습니다. 잠시 후 다시 눌러 주세요.'로 끝나 사용자가
    // 직접 다시 눌러야 했다 — 이용권 보유자가 결제창 앞에서 막히던 지점이다. degraded 일 때만 **동일 requestId 로
    // 1회** 재요청한다. 같은 requestId 라서 서버 멱등 마커(recentConsumeRequestIds)가 중복 소비를 막고,
    // 성공·402·확정 401/403·429/4xx 는 확정 응답이라 재시도하지 않는다.
    // 결제 확정 POST(checkout/confirm/forceDeduct coin-gate)에는 적용하지 않는다 — 그쪽 자동 재시도는
    // verify:paid-gate-ui 와 verify:coin-gate-degraded-preview 가 금지한다.
    var passCheckMaxAttempts = 2;
    var passCheckRetryDelayMs = 450;
    var res = null;
    var payload = null;
    var statusCode = 0;
    var code = '';
    for (var passAttempt = 0; passAttempt < passCheckMaxAttempts; passAttempt += 1) {
      if (passAttempt > 0) {
        await new Promise(function (resolve) { setTimeout(resolve, passCheckRetryDelayMs); });
      }
      var passCheckThrown = null;
      res = null;
      try {
        res = await _dpPaymentFetchJson('/api/billing/coin-gate', { method: 'POST', body: JSON.stringify(_dpBuildPaidGatePayload(opts, title, coinPrice, requestId, 'MEMBERSHIP_PASS')) });
      } catch (passCheckError) {
        passCheckThrown = passCheckError;
      }
      if (passCheckThrown) {
        // 네트워크/타임아웃 등으로 이용권 확인 자체가 실패 — '이용권 없음'으로 오인해 결제창으로 강등하지 않고 일시 오류로 표면화.
        if (passAttempt + 1 < passCheckMaxAttempts) continue;
        return { status: 'error', code: 'PASS_CHECK_UNAVAILABLE', error: passCheckThrown, requestId: requestId };
      }
      payload = res && res.payload ? res.payload : res;
      statusCode = Number((res && res.status) || (payload && payload.status) || 0);
      code = String((payload && (payload.code || payload.errorCode)) || '').toUpperCase();
      if (res && res.ok && _dpIsMembershipPassGrantedPayload(payload)) {
        var result = { status: _dpExtractBillingData(payload).alreadyUnlocked === true ? 'already_unlocked' : 'pass_applied', payload: payload, requestId: requestId };
        _dpStorePaidPassGateResult(cacheKey, result);
        try {
          if (result.status === 'pass_applied' || result.status === 'already_unlocked') {
            if (typeof window._cdShowMembershipFreeNotice === 'function') window._cdShowMembershipFreeNotice({ title: title, coinPrice: coinPrice, payload: payload });
            else if (typeof window._cdSetCoinGateOverlay === 'function') _dpShowPassAppliedOverlay(_dpText('passAppliedOverlay'));
            else if (typeof window._cdShowSubscriptionShieldNotice === 'function') window._cdShowSubscriptionShieldNotice({ message: _dpText('subscriptionIncluded'), requiredCoins: coinPrice });
          }
        } catch (_) {}
        return result;
      }
      if (statusCode === 402 || code === 'MEMBERSHIP_PASS_NOT_COVERED' || code === 'PAYMENT_REQUIRED') {
        var notCovered = { status: 'payment_required', payload: payload, requestId: requestId };
        return notCovered;
      }
      // 진짜 미보유(402/미커버)만 결제창으로 유도한다. 5xx·degraded·인증 일시장애·비2xx 응답을 '이용권 없음'으로
      // 오인해 결제창으로 강등하면 이용권 보유자가 결제창으로 세탁된다 — 정상 게이트(index.html PASS_APPLY_FAILED)와
      // 동일하게 일시 오류로 구분해 결제창 대신 재시도로 유도한다.
      var passCheckDegraded = !!(payload && (payload.degraded === true || (payload.data && payload.data.degraded === true)));
      // 확정 인증 실패(401/403)는 '일시 오류'가 아니다 — 로그인하지 않았다면 이용권도 있을 수 없다.
      // 예전엔 아래 res.ok === false 가 이걸 삼켜 재시도 3회 + 백오프 700ms 를 버렸다. 단, 서버가 일시 장애를
      // 401 로 표면화하는 코드(AUTH_STATUS_TEMPORARILY_UNAVAILABLE / AUTH_DB_UNAVAILABLE)와 degraded 응답은
      // 계속 '일시 오류'로 남겨 이용권 보유자의 무료 통과 기회를 지킨다.
      var passCheckAuthDefinite = (statusCode === 401 || statusCode === 403)
        && !passCheckDegraded
        && code !== 'AUTH_STATUS_TEMPORARILY_UNAVAILABLE'
        && code !== 'AUTH_DB_UNAVAILABLE'
        && code !== 'AUTH_REFRESH_TEMPORARY_FAILURE';
      if (passCheckAuthDefinite) {
        // 401/403은 이용권 미커버가 아니다. 인증 복구 중일 수 있는 사용자를 상점으로 보내지 않고
        // 결제창을 유지한다. 세션 흔적이 전혀 없을 때만 로그인 안내를 반환한다.
        if (_dpHasSessionHint()) {
          return { status: 'error', code: 'AUTH_SESSION_CHECK_UNAVAILABLE', message: '\uB85C\uADF8\uC778 \uC815\uBCF4\uB97C \uD655\uC778\uD558\uC9C0 \uBABB\uD588\uC5B4\uC694. \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.', payload: payload, requestId: requestId };
        }
        return { status: 'error', code: code || 'AUTH_REQUIRED', message: '\uB85C\uADF8\uC778\uC774 \uD544\uC694\uD569\uB2C8\uB2E4.', payload: payload, requestId: requestId };
      }
      if (statusCode >= 500 || passCheckDegraded || code === 'PASS_STATUS_TEMPORARILY_UNAVAILABLE' || code === 'AUTH_STATUS_TEMPORARILY_UNAVAILABLE' || code === 'BALANCE_SNAPSHOT_UNAVAILABLE' || (res && res.ok === false)) {
        // 재시도 대상은 '서버가 아직 답하지 못한' 신호로만 좁힌다. 429(레이트리밋)·404·400 은 다시 물어도
        // 같은 답이고 429 는 오히려 상한을 더 태우므로, 위 분류는 그대로 두되 재시도에서만 제외한다.
        var passCheckRetryable = statusCode === 0
          || statusCode >= 500
          || passCheckDegraded
          || code === 'PASS_STATUS_TEMPORARILY_UNAVAILABLE'
          || code === 'AUTH_STATUS_TEMPORARILY_UNAVAILABLE'
          || code === 'BALANCE_SNAPSHOT_UNAVAILABLE'
          || code === 'PAID_ACCESS_VERIFY_RETRYABLE';
        if (passCheckRetryable && passAttempt + 1 < passCheckMaxAttempts) continue;
        return { status: 'error', code: code || 'PASS_CHECK_UNAVAILABLE', payload: payload, requestId: requestId };
      }
      return { status: 'payment_required', payload: payload, requestId: requestId };
    }
    // 루프는 위에서 항상 반환한다. 여기 도달했다면 시도 자체가 없었다는 뜻이라 확정 판정을 만들지 않는다.
    return { status: 'error', code: 'PASS_CHECK_UNAVAILABLE', requestId: requestId };
  }

  async function _dpRunMonthlyCreditFromMainGate(options) {
    var opts = options || {};
    var coinPrice = Math.max(0, Math.floor(Number(opts.coinPrice || opts.cost || 0)));
    var title = String(opts.title || opts.reason || '\uC720\uB8CC \uC11C\uBE44\uC2A4').trim();
    var featureKey = _dpResolvePaidGateFeatureKey(opts, title);
    var requestId = String(opts.requestId || '').trim() || ('monthly-gate-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10));
    var res = await _dpRunMoonstoneWithRetry(
      function () {
        return _dpPaymentFetchJson('/api/billing/coin-gate', { method: 'POST', body: JSON.stringify(_dpBuildPaidGatePayload(opts, title, coinPrice, requestId, 'MOONLIGHT_STONE')) });
      },
      function (r) {
        return { ok: !!(r && r.ok), status: r && r.status, code: _dpReadBillingCode(r && r.payload) };
      },
    );
    if (!res || !res.ok) throw new Error(_dpReadBillingMessage(res && res.payload, '\uC6D4\uC815\uC11D \uACB0\uC81C\uB97C \uC644\uB8CC\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.'));
    return res.payload || res;
  }

  function _dpBuildPaidGateGrantedResult(access, requestId, onGranted) {
    var granted = access && typeof access === 'object' ? access : {};
    var payload = granted.payload || granted.rawPayload || {};
    var txId = _dpPaidPassPayloadTransactionId(payload, requestId);
    if (typeof onGranted === 'function') onGranted(txId, payload || {}, granted);
    return { status: 'granted', transactionId: txId, payload: payload || {}, access: granted };
  }

  // 낙관적 pass 즉시 허용의 정확성 안전장치: 백그라운드 기록이 실제로는 미커버(만료 등)로 밝혀지면
  // 잠시 낙관적 허용을 끄고(세션 갱신 전까지) 서버 판정으로 폴백시킨다.
  var _dpOptimisticPassDisabledUntil = 0;
  function _dpDisableOptimisticPassBriefly() { _dpOptimisticPassDisabledUntil = Date.now() + 60000; }
  function _dpOptimisticPassDisabled() { return Date.now() < _dpOptimisticPassDisabledUntil; }

  // 낙관적 즉시 허용 후 서버에 pass 사용을 기록(fire-and-forget). pass는 무료라 기록 실패해도 금전영향 0.
  // 서버가 미커버(402)로 응답하면 로컬 스냅샷이 낡은 것이므로 세션을 갱신하고 낙관적 허용을 잠시 비활성화한다.
  // 백그라운드 이용권 기록의 일시장애 재시도 간격(셸 _CD_PASS_RECORD_RETRY_DELAYS_MS 와 같다).
  var _DP_PASS_RECORD_RETRY_DELAYS_MS = [4000, 12000, 30000];

  function _dpRecordMembershipPassInBackground(opts, title, coinPrice, requestId, retryAttempt) {
    try {
      var bgRequestId = String(requestId || '').trim() || ('opt-pass-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8));
      var attempt = Math.max(0, Math.floor(Number(retryAttempt || 0)));
      // 5xx·타임아웃·네트워크 오류는 같은 requestId 로 최대 3번 다시 보낸다. 서버 소비 마커가 이중 차감을 막는다.
      var scheduleRetry = function() {
        if (attempt >= _DP_PASS_RECORD_RETRY_DELAYS_MS.length) return;
        setTimeout(function() { _dpRecordMembershipPassInBackground(opts, title, coinPrice, bgRequestId, attempt + 1); }, _DP_PASS_RECORD_RETRY_DELAYS_MS[attempt]);
      };
      _dpPaymentFetchJson('/api/billing/coin-gate', { method: 'POST', body: JSON.stringify(_dpBuildPaidGatePayload(opts, title, coinPrice, bgRequestId, 'MEMBERSHIP_PASS')) })
        .then(function(res) {
          var payload = res && res.payload ? res.payload : res;
          // 🔴 월 한도 되쓰기는 성공 조기 반환보다 **앞**이다 — 성공 200 이 소비 **후** 잔여를 싣고 오고,
          // 402 는 잔여 0 을 싣는다. 활성 스냅샷에만 반영된다.
          var bgVerdictApi = _dpPassVerdict();
          try { if (bgVerdictApi) bgVerdictApi.storeMonthlyQuotaFromPayload(_dpSubSnapshotUserId(), payload); } catch (_) {}
          // 🔴 종료 반영은 잔여 되쓰기 **뒤**다 — 미보유로 내린 뒤에는 잔여 되쓰기가 no-op 이 된다.
          try { if (bgVerdictApi) bgVerdictApi.markPassEndedFromPayload(_dpSubSnapshotUserId(), payload); } catch (_) {}
          if (res && res.ok && _dpIsMembershipPassGrantedPayload(payload)) return; // 서버도 pass 확인 — 정합.
          var statusCode = Number((res && res.status) || (payload && payload.status) || 0);
          var code = String((payload && (payload.code || payload.errorCode)) || '').toUpperCase();
          if (statusCode === 402 || code === 'MEMBERSHIP_PASS_NOT_COVERED' || code === 'PAYMENT_REQUIRED') {
            // 월 한도 소진: 스냅샷 잔여를 방금 0 으로 되썼으므로 전역 60초 잠금 없이 다음 판정이 스스로 거절한다.
            // 🔴 대신 이미 낙관으로 열어 둔 이 기능만 회수한다 — 서버는 열어 주지 않았고, 낙관 해금을
            // 남겨 두면 다음 화면이 확정 해금으로 오인해 그대로 연다(셸 _cdRevokeOptimisticPassUnlock 과 동일).
            if (bgVerdictApi && bgVerdictApi.isMonthlyLimitPayload(payload)) {
              try {
                var revokeKey = _dpResolvePaidGateFeatureKey(opts, title);
                var revokeStore = window.CodeDestinyAccessStore;
                if (revokeKey && revokeStore && typeof revokeStore.forgetOptimisticUnlock === 'function') {
                  revokeStore.forgetOptimisticUnlock(revokeKey);
                }
              } catch (_) {}
              return;
            }
            // 🔴 낙관 잠금은 전역 60초다. '이 가격이 이 등급 한도를 넘는다'는 미커버는 스냅샷이 이미 아는
            // 사실이라 자기수정할 것이 없는데, 여기서 잠그면 한도 이내 기능들의 낙관 통과까지 함께 죽는다.
            // 스냅샷과 서버 답이 실제로 어긋난 경우만 잠근다(셸 _cdRecordMembershipPassInBackground 와 동일 규칙).
            var deniedSnapshot = _dpReadSubscriptionSnapshot({ allowStaleNone: true });
            if (deniedSnapshot
              && deniedSnapshot.state === 'active'
              && deniedSnapshot.tier !== 'family'
              && Math.max(0, Math.floor(Number(coinPrice || 0))) > _dpMembershipPassLimitForTier(deniedSnapshot.tier, deniedSnapshot.passPolicyVersion)) return;
            _dpDisableOptimisticPassBriefly();
            try { _dpRefreshAuthSessionSilently({}); } catch (_) {}
            return;
          }
          // 5xx/degraded·네트워크(status 0)는 일시장애 — 다시 보낸다. 다른 4xx 는 다시 보내도 같다.
          if (statusCode === 0 || statusCode >= 500) scheduleRetry();
        })
        .catch(function() { scheduleRetry(); });
    } catch (_) {}
  }

  window.__cdApplyMembershipPassBeforePayment = window.__cdApplyMembershipPassBeforePayment || _dpApplyMembershipPassBeforePayment;

  if (typeof window._cdOpenPaidServiceGate !== 'function') {
    window._cdOpenPaidServiceGate = async function(options) {
      var opts = options || {};
      var title = String(opts.title || opts.reason || '\uC720\uB8CC \uC11C\uBE44\uC2A4').trim();
      var coinPrice = Math.max(0, Math.floor(Number(opts.coinPrice || opts.cost || 0)));
      var requestId = String(opts.requestId || '').trim() || ('paid-gate-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10));
      if (typeof window._cdChooseServicePaymentMode !== 'function') {
        // \uACB0\uC81C \uC120\uD0DD\uCC3D \uD568\uC218 \uBBF8\uC124\uCE58(\uADF9\uB2E8\uC801 \uB85C\uB4DC\uC21C\uC11C)\uB77C\uB3C4 throw\uB85C dead-end\uD558\uC9C0 \uC54A\uACE0, \uC774 \uD30C\uC77C\uC774 \uC81C\uACF5\uD558\uB294
        // \uC815\uCC45\uC900\uC218 \uACB0\uC81C \uC120\uD0DD \uBAA8\uB2EC(_dpCanonicalPaymentChoice\u2192\uB3C5\uB9BD \uBAA8\uB2EC \uD3F4\uBC31)\uB85C \uC989\uC2DC \uC790\uAE30\uC218\uBCF5\uD574
        // \uACB0\uC81C\uCC3D(\uB2E8\uAC74+\uC6D4\uC815\uC11D)\uC774 \uBC18\uB4DC\uC2DC \uC5F4\uB9AC\uB3C4\uB85D \uD55C\uB2E4.
        if (typeof _dpCanonicalPaymentChoice === 'function') window._cdChooseServicePaymentMode = _dpCanonicalPaymentChoice;
      }
      /* 🔴 리다이렉트 복귀로 이미 결제가 끝난 기능이면 결제창을 열지 않는다(셸 _cdOpenPaidServiceGate
         와 같은 자리·같은 조건). 회당 결제는 서버 보유 목록에 남지 않으므로(worker/lib/access-state.js)
         이 영수증이 없으면 "결제하고 못 본" 사용자가 재클릭에서 **또 결제된다**.
         🔴 로컬 스냅샷 판정이라 서버 왕복이 0이다 — 여기에 서버 이용권 재검사를 넣지 말 것
         (게이팅 절대 순서 3, verify 가드 4곳이 막는다). 영수증은 1회만 소비된다. */
      var _dpReceiptFeatureKey = _dpResolvePaidGateFeatureKey(opts, title);
      if (coinPrice > 0 && _dpReceiptFeatureKey && opts.internalMainGate !== true) {
        var _dpGrantReceipt = _dpConsumePaidGrantReceipt({
          featureKey: _dpReceiptFeatureKey,
          contentKey: opts.contentKey || opts.contentId,
          profileId: opts.profileId || opts.selectedProfileId,
        });
        if (_dpGrantReceipt) {
          return _dpBuildPaidGateGrantedResult({
            status: 'direct_paid',
            payload: {
              transactionId: _dpGrantReceipt.merchantUid || requestId,
              requestId: _dpGrantReceipt.requestId || requestId,
              featureKey: _dpReceiptFeatureKey,
              __cdPaidGrantReceipt: true,
            },
          }, requestId, opts.onGranted);
        }
      }
      // 확정 미커버(미로그인 / 서버가 쓴 none 스냅샷 / 산술적 한도 초과)면 서버 pass-check 왕복을 건너뛰고
      // 곧바로 결제창을 연다. 셸(index.html allowSnapshotFastPath)과 같은 근거만 쓰며, 지연을 근거로 쓰지 않는다.
      // requireServerPassCheck 로 서버 재검증을 명시 요청한 호출부는 이 지름길을 타지 않는다.
      var _dpCertainPassMiss = (opts.disablePassFirst === true || opts.requireServerPassCheck === true)
        ? ''
        : _dpResolveCertainPassMiss(coinPrice, _dpReceiptFeatureKey);
      if (typeof window.__cdApplyMembershipPassBeforePayment === 'function' && opts.disablePassFirst !== true && !_dpCertainPassMiss) {
        // 낙관적 즉시 허용: 로컬 구독 스냅샷이 pass 커버를 확인하면 서버 왕복을 백그라운드로 돌려 속도를 유지한다
        // (정확성은 백그라운드 미커버 응답 시 세션 갱신으로 자기수정). 단 "확인 중 → 적용 완료" 2단계 UX는
        // 그대로 유지하고, 완료 오버레이 표시 중 onGranted(콘텐츠 생성)를 병렬 진행한다.
        var _dpOptimisticCoverage = _dpOptimisticPassDisabled() ? null : _dpReadActiveMembershipCoverage(coinPrice, _dpReceiptFeatureKey);
        if (_dpOptimisticCoverage) {
          _dpRecordMembershipPassInBackground(opts, title, coinPrice, requestId);
          _dpSetPaymentPending(true, '이용권을 확인하고 있어요…', 'pass');
          await _dpWaitForPaymentOverlayPaint();
          // '확인 중 → 적용 완료' 두 프레임을 보여주되 대기는 최소로. 기존 450ms 는 이용권 보유자 전원이
          // 매 진입마다 버리는 인위적 지연이었다(왕복이 없는 낙관 경로라 기다릴 이유가 없다).
          await new Promise(function (resolve) { setTimeout(resolve, 150); });
          _dpShowPassAppliedOverlay(_dpText('passAppliedOverlay'));
          /* 🔴 낙관 통과 payload 는 셸 index.html 의 _cdBuildOptimisticPassAccess 와 **같은 필드 집합**이어야 한다.
             예전에는 `{ __cdOptimisticPass: true }` 한 칸뿐이라, 이 게이트만 로드하는 독립 정적 페이지·React 에서
             이용권 통과가 **결제수단 표식 없는 증빙**으로 흘렀다. 서버의 AI 프롬프트 6개 라우트는
             requireExistingPaidAccess 로 isAIPromptPassAccessPayload(accessType/accessMethod/paymentMode)를
             보는데(worker/routes/fortune.js), 표식이 비어 있으면 이용권 보유자가 그대로 402 로 떨어졌다
             (베다 프라슈나 프롬프트 신고 지점). 서버는 이 표식을 신뢰하지 않고 자기 정본으로 이용권을 다시
             판정·차감하므로(findAIPromptPaidAccessEvidence → consumePassForFeature) 무료 통과 구멍이 아니다.
             차감 중복은 (featureKey, requestId) 마커가 막는다 — 백그라운드 coin-gate 기록과 같은 requestId 다.
             🔴 evidenceId/accessGrant/purchaseId 는 넣지 않는다(셸 주석과 같은 이유 — 아직 서버 확인 전인
             낙관 판정이 '서버가 검증한 결제'로 굳는다). */
          var _dpOptimisticPassPayload = {
            ok: true,
            bypassed: true,
            freeBySubscription: true,
            __cdPassGateResolved: true,
            __cdOptimisticPass: true,
            accessMethod: 'PASS',
            accessType: 'membership_pass',
            transactionType: 'membership_pass',
            paymentMode: 'MEMBERSHIP_PASS',
            featureKey: _dpReceiptFeatureKey || String(opts.featureKey || '').trim(),
            categoryKey: String(opts.categoryKey || '').trim(),
            subFeatureKey: String(opts.subFeatureKey || '').trim(),
            serviceKey: String(opts.serviceKey || '').trim(),
            requestId: requestId,
            membershipPass: {
              tier: _dpOptimisticCoverage.tier || '',
              freeLimit: _dpOptimisticCoverage.freeLimit,
              coinCost: coinPrice
            }
          };
          return _dpBuildPaidGateGrantedResult({
            status: 'pass_applied',
            payload: _dpOptimisticPassPayload,
            rawPayload: _dpOptimisticPassPayload,
            membershipCoverage: _dpOptimisticPassPayload.membershipPass,
            requestId: requestId
          }, requestId, opts.onGranted);
        }
        // 🔴 여기서 서버에 이용권을 묻지 않는다(2026-08 정책 전환, 셸 index.html · React 와 동일).
        // 스냅샷이 커버를 확답하면 위에서 이미 무료로 통과했고, 확답하지 못하면 기다리지 않고 곧바로
        // 결제창을 연다. 예전에는 여기서 __cdApplyMembershipPassBeforePayment 를 6초 예산 + 재시도 2회로
        // 두드렸고, 그 대기가 곧 사용자가 결제창을 만나기까지의 지연이었다.
        // 이용권 확인은 결제창의 '이용권으로 구매' 카드가 그 자리에서 수행한다.
        // 단건 결제 선택은 이용권으로 자동 전환하지 않는다.
      }
      // 결제창이 열리는 동안(사용자가 단건/월정석을 읽는 시간) SDK를 내려받아 임계경로에서 뺀다.
      _dpPreloadPortOneV2Sdk();
      /* 🔴 채널키가 없는 수단(스테이징 카카오페이 등)을 골랐을 때 막다른 오류로 끝내지 않고 결제수단
         선택으로 되돌린다 — 셸의 _cdShouldReofferPaymentChoice 재제안 루프와 같은 목적·같은 code 다.
         되돌아온 결제창에서 그 타일은 이미 낙인(markDirectPayMethodUnavailable)이 찍혀 '준비 중'으로
         비활성이다. 상한 1회 — 두 번째도 같은 오류면 그대로 알린다(무한 왕복 금지). */
      var choice = '';
      var payload = null;
      for (var payMethodAttempt = 0; ; payMethodAttempt += 1) {
        choice = await window._cdChooseServicePaymentMode(Object.assign({}, opts, { title: title, coinPrice: coinPrice, cost: coinPrice, requestId: requestId, internalMainGate: true, skipPassProbe: true }));
        if (!choice || choice === 'cancel') {
          if (typeof opts.onCancel === 'function') opts.onCancel();
          return { status: 'cancelled' };
        }
        if (choice === 'pass') choice = 'pass_applied';
        if (choice === 'pass_applied') {
          var passCacheKey = _dpPaidPassCacheKey(Object.assign({}, opts, { title: title, coinPrice: coinPrice, cost: coinPrice, requestId: requestId }), title, coinPrice);
          var passResult = _dpTakePaidPassGateResult(passCacheKey);
          if ((!passResult || (passResult.status !== 'pass_applied' && passResult.status !== 'already_unlocked')) && typeof window.__cdApplyMembershipPassBeforePayment === 'function') {
            passResult = await window.__cdApplyMembershipPassBeforePayment(Object.assign({}, opts, {
              title: title,
              coinPrice: coinPrice,
              cost: coinPrice,
              requestId: requestId
            }));
          }
          if (passResult && (passResult.status === 'pass_applied' || passResult.status === 'already_unlocked')) {
            return _dpBuildPaidGateGrantedResult(passResult, requestId, opts.onGranted);
          }
          return { status: 'payment_required', reason: 'membership_pass_not_covered', payload: passResult && passResult.payload ? passResult.payload : null };
        }
        if (choice === 'monthly') _dpSetPaymentPending(true, '월정석 잔량으로 콘텐츠 이용 권한을 확인하고 있습니다.', 'monthly');
        // [regression-guard] Moonlight settles server-side immediately so a wait overlay is correct there;
        // single payment shows NO wait UI until the PG window is open.
        if (choice === 'monthly') {
          payload = await _dpRunMonthlyCreditFromMainGate(Object.assign({}, opts, { title: title, coinPrice: coinPrice, cost: coinPrice, requestId: requestId }));
          break;
        }
        var _dpReofferPayMethod = false;
        try {
          payload = await window._cdRunDirectKrwCheckout(Object.assign({}, opts, { title: title, coinPrice: coinPrice, cost: coinPrice, requestId: requestId, forceDirectPayment: true, internalMainGate: true, __cdDirectPaymentChoiceConfirmed: true }));
        } catch (_dpDirectError) {
          if (String((_dpDirectError && _dpDirectError.code) || '') !== 'PAY_METHOD_UNAVAILABLE' || payMethodAttempt >= 1) throw _dpDirectError;
          // 준비 오버레이를 내리고 결제창을 다시 연다. 단건 단일비행 슬롯은 거절된 시도에 합류하지
          // 않으므로(_dpJoinPaidServiceSingleFlight 의 rejected 검사) 셸처럼 손으로 비울 필요가 없다.
          // 멱등키(requestId)는 그대로 두어 같은 주문을 다시 쓴다 — 결제수단은 주문이 아니라 PG 호출에서 정해진다.
          _dpSetPaymentPending(false);
          _dpReofferPayMethod = true;
        }
        if (!_dpReofferPayMethod) break;
      }
      // 월정석 완료 프레임 표시(단건은 _cdRunDirectKrwCheckout 내부에서 이미 표시). 완료 오버레이 표시 중 onGranted(생성)는 병렬 진행.
      if (choice === 'monthly') _dpShowPaymentCompleteOverlay(_dpText('monthlyAppliedOverlay'));
      var txId = _dpPaidPassPayloadTransactionId(payload, requestId);
      if (typeof opts.onGranted === 'function') opts.onGranted(txId, payload || {}, { status: choice === 'monthly' ? 'monthly_paid' : 'direct_paid' });
      return { status: 'granted', transactionId: txId, payload: payload || {} };
    };
  }  if (typeof window._cdRunDirectKrwCheckout !== 'function') {
    window._cdRunDirectKrwCheckout = async function(options) {
      var opts = options || {};
      /* 🔴 셸(index.html _cdRunDirectKrwCheckout)과 같은 자리·같은 가드다. 결제 정책 4번 —
         "단건 결제는 사용자가 결제창에서 '단건'을 고른 뒤에만 실행" — 을 셸만 물리적으로 강제하고
         이 코어에는 없어서, 이 함수를 직접 부르면 결제창 없이 주문이 나갈 수 있었다. App Router 유료
         기능 전체가 타는 코어라 그 구멍이 더 넓다. React 는 자체 결제창에서 단건을 고른 뒤에만
         이 플래그를 켠다(app/_lib/billing-client.ts: requestedMode === "DIRECT_KRW"). */
      if (opts.__cdDirectPaymentChoiceConfirmed !== true) {
        throw new Error('단건결제는 결제 방식 선택창에서 단건결제를 선택한 뒤에만 열 수 있습니다.');
      }
      var _dpDirectBuilt = _dpBuildDirectCheckoutPayload(opts);
      var checkoutPayload = _dpDirectBuilt.checkoutPayload;
      var coinPrice = _dpDirectBuilt.coinPrice;
      var amountKrw = _dpDirectBuilt.amountKrw;
      var directFeatureKey = _dpDirectBuilt.featureKey;
      // 🔴 주문 요청을 **먼저 발사**하고 그 다음에 대기 오버레이를 켠다. 오버레이 점등은 리플로우와
      // 스크롤락을 동반해(React 경로에서는 리렌더까지) 메인스레드를 붙잡으므로, 앞에 두면 그만큼
      // checkout 요청 시작이 밀린다 — 대기 UI 때문에 PG창이 늦어지지 않게 하는 것이 이 순서의 목적이다.
      // 명시적인 단건 선택 뒤 주문을 한 번만 발급한다.
      var checkoutPending = _dpTakeDirectCheckoutResponse(checkoutPayload);
      // 🔴 PortOne SDK 를 checkout 과 **동시에** 받는다(셸 index.html 과 같은 순서). 예전에는 checkout
      // 응답을 기다린 뒤에야 SDK 를 로드해, 모달 열림 시점의 예열이 실패했거나 늦으면 CDN 다운로드
      // 시간이 통째로 임계경로에 얹혔다(상한 8초). 둘은 서로를 필요로 하지 않는다 — SDK 는
      // cdn.portone.io, checkout 은 우리 API 라 대역폭·커넥션을 다투지도 않는다. 실패는 여기서 삼키고
      // 아래 await 지점의 기존 재시도가 그대로 처리한다(여기서 던지면 주문만 만들어지고 창이 안 뜬다).
      var _dpSdkPending = null;
      try {
        _dpSdkPending = _dpPortOneV2SdkPromise();
        if (_dpSdkPending && typeof _dpSdkPending.catch === 'function') _dpSdkPending.catch(function () {});
      } catch (_dpSdkPrefetchError) {
        _dpSdkPending = null;
      }
      // 클릭~PG창 구간을 꽃돼지 '단건 결제창 준비 중'(mode 'card') 오버레이로 채운다. 빈 화면은
      // 이탈로 이어진다. 결제수단 선택 모달이 이미 닫힌 뒤라 겹치지 않고, PG창 렌더 직전의
      // _dpSetPaymentPending(false) 가 내린다. 문구는 mode 'card' 정본 카피에 맡긴다.
      _dpSetPaymentPending(true, '', 'card');
      // 단계별 소요 계측(셸의 _cdMarkPgStep 과 동일 목적) — "결제창이 느리다" 신고가 오면 script-load
      // (이 파일 자체)/checkout(서버)/sdk(CDN)/config 중 어디가 범인인지 추측 없이 확인한다.
      var _dpPgStepAt = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      var _dpPgStepBase = _dpPgStepAt;
      var _dpPgSteps = [];
      function _dpMarkPgStep(name) {
        var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        _dpPgSteps.push(name + '=' + Math.round(now - _dpPgStepAt) + 'ms');
        _dpPgStepAt = now;
      }
      var checkoutRes = await checkoutPending;
      _dpMarkPgStep('checkout');
      if (!checkoutRes.ok) {
        var checkoutErrCode = String((checkoutRes.payload && (checkoutRes.payload.code || (checkoutRes.payload.error && checkoutRes.payload.error.code))) || '').trim();
        // 🔴 requestId 를 세션/기간 단위로 캐시해 재사용하는 호출부가 있으면, 이전 시도에서 가격
        // 판정이 달랐던 pending 주문과 같은 idempotency-key로 충돌해 체크아웃 POST 가 409 로 거절된다.
        // 새 키로 1회 재시도하지 않으면 사용자는 몇 번을 다시 눌러도 결제창이 안 뜨는 상태에 영구히
        // 갇힌다(실제 증상). PG 창이 열리기 전이라 이중결제 위험은 없다.
        if (checkoutErrCode === 'IDEMPOTENCY_CONFLICT' && opts.__cdIdempotencyConflictRetry !== true) {
          var _dpConflictRetryKey = String(checkoutPayload.idempotencyKey || checkoutPayload.requestId || '') + ':c' + Date.now().toString(36);
          return await window._cdRunDirectKrwCheckout(Object.assign({}, opts, {
            idempotencyKey: _dpConflictRetryKey,
            checkoutPayload: Object.assign({}, opts.checkoutPayload || {}, { idempotencyKey: _dpConflictRetryKey }),
            __cdIdempotencyConflictRetry: true
          }));
        }
        var dpCheckoutError = new Error(_dpReadBillingMessage(checkoutRes.payload, '결제 준비에 실패했습니다.'));
        dpCheckoutError.code = checkoutErrCode;
        dpCheckoutError.status = Number(checkoutRes.status || 0);
        // 판매 종료된 사주 상품(409 PRODUCT_SALE_ENDED + bundleFeatureKey)은 결제창 대신 묶음 안내를 연다.
        // 프로필이 없는 400 MISSING_PROFILE_ID 는 막다른 길이 아니라 프로필 저장 안내로 보낸다(requiresProfile).
        try {
          if (window.CdSajuBundleOffer && typeof window.CdSajuBundleOffer.handleBillingError === 'function'
            && window.CdSajuBundleOffer.handleBillingError(dpCheckoutError.status, checkoutRes.payload, { featureKey: String((checkoutPayload && checkoutPayload.featureKey) || (opts && opts.featureKey) || '') })) dpCheckoutError.saleEnded = true;
        } catch (_dpSaleEndedErr) {}
        if (checkoutErrCode === 'MISSING_PROFILE_ID' || (checkoutRes.payload && checkoutRes.payload.requiresProfile === true)) dpCheckoutError.requiresProfile = true;
        throw dpCheckoutError;
      }

      var checkoutData = _dpExtractBillingData(checkoutRes.payload);
      var order = _dpFindCheckoutOrder(checkoutData);
      if (!order) {
        var accessGrant = checkoutData && checkoutData.accessGrant && typeof checkoutData.accessGrant === 'object' ? checkoutData.accessGrant : null;
        var consume = checkoutData && checkoutData.consume && typeof checkoutData.consume === 'object' ? checkoutData.consume : null;
        var freeTxHint = String(
          (accessGrant && (accessGrant.evidenceId || accessGrant.purchaseId || accessGrant.transactionId || accessGrant.requestId)) ||
          (consume && (consume.transactionId || consume.requestId)) ||
          checkoutPayload.requestId ||
          '',
        ).trim();
        // 서버가 alreadyUnlocked(묶음·개별 보유)로 답하면 주문이 없으니 결제창 없이 해금된 것으로 돌려준다.
        var allowDirectCheckoutAccessBypass = opts.allowServerAccessBypass === true && opts.forceDirectPayment !== true;
        if (checkoutData && checkoutData.alreadyUnlocked === true) allowDirectCheckoutAccessBypass = true;
        if (allowDirectCheckoutAccessBypass && (accessGrant || consume || _dpIsCheckoutAccessBypass(checkoutData, checkoutPayload.featureKey || opts.featureKey || ''))) {
          var freePaymentPayload = Object.assign({}, checkoutData, {
            transactionId: freeTxHint,
            paymentId: freeTxHint || checkoutPayload.requestId || undefined,
          });
          if (typeof cb === 'function') cb(freeTxHint || checkoutPayload.requestId || '', freePaymentPayload);
          return freePaymentPayload;
        }
        throw new Error(_dpReadBillingMessage(checkoutData, '결제 주문 정보를 확인할 수 없습니다.'));
      }
      var merchantUid = String(order.merchantUid || order.paymentId || order.orderId || '').trim();
      var orderAmount = Number(order.paymentAmount || order.amountKRW || order.amount || 0);
      if (!merchantUid) {
        throw new Error('\uacb0\uc81c \uc8fc\ubb38 \uc815\ubcf4\uc5d0 \uc8fc\ubb38 ID\uac00 \uc5c6\uc2b5\ub2c8\ub2e4.');
      }
      if (!Number.isFinite(orderAmount) || orderAmount <= 0) {
        throw new Error('\uacb0\uc81c \uc8fc\ubb38 \uc815\ubcf4\uc5d0 \uacb0\uc81c \uae08\uc561\uc774 \uc5c6\uc2b5\ub2c8\ub2e4.');
      }
      var checkoutUser = _dpReadAuthUser() || {};
      if ((!checkoutUser.email && !checkoutUser.userEmail) && typeof _dpVerifyLoginSession === 'function') {
        try { await _dpVerifyLoginSession(true); } catch (_) {}
        checkoutUser = _dpReadAuthUser() || checkoutUser;
      }

      var payloadCustomer = checkoutPayload.customer && typeof checkoutPayload.customer === 'object' ? checkoutPayload.customer : {};
      // 🔴 서버 주문 응답의 customer(worker/routes/payments.js buildSinglePaymentCustomer)도 소스로 쓴다.
      // 예전에는 checkoutPayload.customer 만 봤기 때문에, 서버가 저장된 번호를 실어 보내도 이 경로(독립
      // 정적 페이지 전부)는 매번 GET /api/me/payment-phone 을 다시 타야 했다 — 셸(index.html)과 순서를 맞춘다.
      var orderCustomer = order && typeof order.customer === 'object' && order.customer ? order.customer : {};
      var customerName = _dpPickText([
        payloadCustomer.fullName,
        payloadCustomer.name,
        checkoutPayload.fullName,
        checkoutPayload.customerName,
        checkoutPayload.name,
        checkoutPayload.userName,
        checkoutUser.name,
        checkoutUser.fullName,
        checkoutUser.username,
        checkoutUser.displayName,
      ]) || '구매자';
      var customerId = _dpPickText([
        payloadCustomer.customerId,
        payloadCustomer.userId,
        checkoutPayload.customerId,
        checkoutPayload.userId,
        checkoutPayload.uid,
        checkoutUser.id,
        checkoutUser.userId,
        checkoutUser.uid,
      ]) || merchantUid;
      var customerEmail = _dpPickText([
        payloadCustomer.email,
        payloadCustomer.customerEmail,
        payloadCustomer.userEmail,
        checkoutPayload.email,
        checkoutPayload.customerEmail,
        checkoutPayload.userEmail,
        checkoutUser.email,
        checkoutUser.userEmail,
      ]);
      var customerPhone = _dpNormalizePaymentPhoneNumber(_dpPickText([
        orderCustomer.phoneNumber,
        orderCustomer.phone,
        payloadCustomer.phoneNumber,
        payloadCustomer.phone,
        checkoutPayload.phoneNumber,
        checkoutPayload.phone,
        checkoutUser.phoneNumber,
        checkoutUser.phone,
      ]));

      if (!customerName) {
        throw new Error('결제 요청에 사용할 구매자 이름을 확인할 수 없습니다. 로그인 정보 또는 입력 폼의 이름을 확인해 주세요.');
      }
      if (!customerEmail) {
        throw new Error('이니시스 V2 일반 결제에는 구매자 이메일이 필요합니다. 로그인 정보 또는 입력 폼의 이메일을 확인해 주세요.');
      }
      if (!_dpIsValidEmail(customerEmail)) {
        throw new Error('구매자 이메일 형식이 올바르지 않습니다.');
      }

      if (!customerPhone && !order.paypalCharge) {
        // customer.email 이 있으면 서버가 User 문서를 읽고 customer 를 만든 것이므로,
        // 위에서 비어 있던 phoneNumber 는 확정 미보유다 — 재조회 없이 바로 입력창으로 간다.
        customerPhone = await _dpEnsurePaymentPhoneNumber({
          serverConfirmedNoPhone: Boolean(orderCustomer && orderCustomer.email)
        });
      }
      if (!customerPhone && !order.paypalCharge) {
        throw new Error('\uC774\uB2C8\uC2DC\uC2A4 \uACB0\uC81C\uB97C \uC9C4\uD589\uD558\uB824\uBA74 \uAD6C\uB9E4\uC790 \uD734\uB300\uD3F0 \uBC88\uD638\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4.');
      }

      // \uD83D\uDD34 SDK\u00B7config \uB300\uAE30\uB294 \uAD6C\uB9E4\uC790 \uD655\uC815(=\uBC88\uD638 \uC785\uB825\uCC3D)\uBCF4\uB2E4 **\uB4A4**\uC5D0 \uC628\uB2E4(2026-08-17, \uC178\uACFC \uAC19\uC740 \uC21C\uC11C).
      // \uB458 \uB2E4 checkout \uACFC \uB3D9\uC2DC\uC5D0 \uC774\uBBF8 \uBC1C\uC0AC\uB3FC \uC788\uC5B4 \uC5EC\uAE30\uC11C \uAE30\uB2E4\uB9AC\uB294 \uAC83\uC740 \uB0A8\uC740 \uC2DC\uAC04\uBFD0\uC778\uB370, \uC55E\uC5D0 \uB450\uBA74
      // \uBC88\uD638\uAC00 \uC5C6\uB294 \uCCAB \uACB0\uC81C \uC0AC\uC6A9\uC790\uAC00 SDK \uB2E4\uC6B4\uB85C\uB4DC(\uC608\uC0B0 8\uCD08)\uB97C \uB2E4 \uAE30\uB2E4\uB9B0 \uB4A4\uC5D0\uC57C \uC785\uB825\uCC3D\uC744 \uBD24\uB2E4.
      // \uC704\uC5D0\uC11C checkout \uACFC \uB3D9\uC2DC\uC5D0 \uBC1C\uC0AC\uD55C \uB85C\uB4DC\uB97C \uC5EC\uAE30\uC11C \uD68C\uC218\uD55C\uB2E4 \u2014 \uC815\uC0C1 \uACBD\uB85C\uC5D0\uC11C\uB294 \uC774\uBBF8 resolve \uC0C1\uD0DC\uB2E4.
      // \uC2E4\uD328\uD588\uC73C\uBA74 \uCE90\uC2DC\uB294 \uC774\uBBF8 \uBE44\uC6CC\uC838 \uC788\uB2E4(_dpPortOneV2SdkPromise \uC758 catch). \uADF8\uB798\uC11C \uC7AC\uD638\uCD9C\uC774
      // \uACE7 \uC0C8 \uC694\uCCAD\uC774\uB2E4 \u2014 \uC178\uC758 _cdRunDirectKrwCheckout(index.html)\uACFC \uAC19\uC740 \uC790\uB9AC\uC5D0\uC11C 1\uD68C \uC7AC\uC2DC\uB3C4\uD55C\uB2E4.
      // \uD83D\uDD34 \uB450 \uC2DC\uB3C4\uAC00 **\uD558\uB098\uC758 \uC608\uC0B0(8\uCD08)\uC744 \uB098\uB220 \uC4F4\uB2E4.** \uC608\uC804\uC5D0\uB294 \uAC01\uC790 8\uCD08 \uC0C1\uD55C\uC744 \uB530\uB85C \uAC78\uC5B4, CDN \uC774 \uC8FD\uC740
      // \uB124\uD2B8\uC6CC\uD06C\uC5D0\uC11C \uCD5C\uC545 16\uCD08\uAC00 \uD074\uB9AD\u2192\uACB0\uC81C\uCC3D \uAD6C\uAC04\uC5D0 \uD1B5\uC9F8\uB85C \uC5B9\uD614\uB2E4. \uC7AC\uC2DC\uB3C4\uC758 \uAC00\uCE58\uB294 "\uC8FD\uC740 \uD0DC\uADF8\uB97C \uAC77\uC5B4\uB0B4\uACE0
      // \uC0C8\uB85C \uBC1B\uB294 \uAC83"\uC774\uC9C0 "\uB450 \uBC30\uB85C \uAE30\uB2E4\uB9AC\uB294 \uAC83"\uC774 \uC544\uB2C8\uB2E4(\uC178 index.html \uACFC \uAC19\uC740 \uACC4\uC57D).
      var _dpSdkDeadline = Date.now() + DP_PORTONE_SDK_BUDGET_MS;
      try {
        await (_dpSdkPending || _dpPortOneV2SdkPromise());
      } catch (_dpSdkFirstError) {
        await _dpPortOneV2SdkPromise(Math.max(250, _dpSdkDeadline - Date.now()));
      }
      _dpMarkPgStep('sdk');
      // storeId/channelKey \uB294 checkout \uC751\uB2F5\uC5D0 \uC774\uBBF8 \uC2E4\uB824 \uC628\uB2E4(worker/routes/payments.js). \uADF8\uAC78 \uC4F0\uBA74
      // /api/payments/config \uC655\uBCF5\uC774 \uD1B5\uC9F8\uB85C \uC0AC\uB77C\uC9C4\uB2E4. \uC815\uC801 \uC178\uC758 _cdResolveDirectCheckoutConfig \uC640 \uAC19\uC740 \uBC29\uC2DD.
      // currency/payMethod/noticeUrl \uB3C4 \uD568\uAED8 \uBC1B\uB294\uB2E4 \u2014 storeId/channelKey \uB9CC \uC77D\uC73C\uBA74 /api/payments/config
      // \uD3F4\uBC31\uC774 \uC0AC\uB77C\uC9C4 \uC21C\uAC04 noticeUrls(\uC6F9\uD6C5 \uD1B5\uC9C0 URL)\uAC00 \uC870\uC6A9\uD788 \uBE60\uC9C4\uB2E4. \uC178\uC758 _cdResolveDirectCheckoutConfig
      // \uC640 \uAC19\uC740 \uD544\uB4DC \uC9D1\uD569\uC73C\uB85C \uB9DE\uCD98\uB2E4.
      var config = _dpProjectInlineCheckoutConfig(order, checkoutData);
      if (!config.storeId || !config.channelKey) {
        var configRes = await _dpPaymentFetchJson('/api/payments/config', { method: 'GET' });
        if (!configRes.ok) throw new Error(_dpReadBillingMessage(configRes.payload, '\uACB0\uC81C \uD658\uACBD \uC124\uC815\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.'));
        config = _dpExtractBillingData(configRes.payload);
      }
      if (!config.storeId || !config.channelKey) {
        throw new Error('\uD3EC\uD2B8\uC6D0 V2 \uACB0\uC81C \uC124\uC815\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.');
      }
      // \uD83D\uDD34 \uC11C\uBC84\uAC00 \uC900 \uCC44\uB110\uD0A4 \uC720\uBB34\uB97C \uC218\uB2E8 \uD45C\uC5D0 \uBC18\uC601\uD55C\uB2E4(\uC178 _cdResolveDirectCheckoutConfig \uC640 \uAC19\uC740 \uC790\uB9AC).
      // \uC774 \uD55C \uC904\uC774 \uC5C6\uC73C\uBA74 kakaopayConfigured \uB97C \uC544\uBB34\uB3C4 \uC18C\uBE44\uD558\uC9C0 \uC54A\uC544, \uCC44\uB110\uD0A4\uAC00 \uC5C6\uB294 \uD658\uACBD\uC5D0\uC11C\uB3C4 \uD0C0\uC77C\uC774
      // \uC815\uC0C1\uC73C\uB85C \uBCF4\uC774\uACE0 \uC8FC\uBB38\uC744 \uB9CC\uB4E0 \uB4A4\uC5D0\uC57C \uB9C9\uB2E4\uB978 \uC624\uB958\uB85C \uC8FD\uC5C8\uB2E4(2026-09-06 \uC2A4\uD14C\uC774\uC9D5 \uC2E0\uACE0).
      _dpApplyDirectPayMethodAvailability(config);
      _dpMarkPgStep('config');

      // [regression-guard] redirectUrl is built from the current page URL. PR #104 changed this to
      // prefer the server-built order.redirectUrl and the PG window stopped opening. Mobile return is
      // handled by the cd_direct_payment_resume ticket, so the server URL is unnecessary.
      var redirectUrl = new URL(window.location.href);
      redirectUrl.searchParams.set('portone_redirect', '1');
      var customer = {
        customerId: customerId,
        fullName: customerName,
        email: customerEmail,
        phoneNumber: customerPhone
      };
      var directPayFields = _dpResolveDirectPayFields(config.payMethod);
      // 🔴 결제수단 2단계에서 고른 카드가 이니시스와 **다른 채널**을 쓸 수 있다(카카오페이). PortOne V2 는
      // 호출당 채널키를 하나만 받으므로 채널키는 "고른 수단의 함수"다. fail-closed — 전용 채널키가 비면
      // config.channelKey(이니시스)로 조용히 폴백하지 않는다. 폴백하면 "카카오페이를 눌렀는데 이니시스
      // 카드창"이 뜬다.
      var channelKey = directPayFields.channelKeyName
        ? String(config[directPayFields.channelKeyName] || '').trim()
        : config.channelKey;
      if (!channelKey) {
        // 🔴 전용 채널키만 빈 경우는 결제 배관이 아니라 "그 수단만" 못 쓰는 상태다 — 막다른 오류로
        // 끝내지 말고 그 수단을 비가용으로 낙인찍고 결제수단 선택으로 되돌린다(게이트가 code 를 보고
        // 재제안한다). 위 _dpApplyDirectPayMethodAvailability 가 이미 걸렀어야 하는 자리라 여기는
        // 안전망이다 — config 가 그 키를 아예 싣지 않는 구 워커 응답에서만 도달한다.
        if (directPayFields.channelKeyName) {
          _dpMarkDirectPayMethodUnavailable(_dpPeekSelectedDirectPayMethod());
          var _dpUnavailableMethodError = new Error('선택한 결제수단은 현재 이용할 수 없습니다. 다른 결제수단으로 다시 시도해 주세요.');
          _dpUnavailableMethodError.code = 'PAY_METHOD_UNAVAILABLE';
          throw _dpUnavailableMethodError;
        }
        throw new Error('선택한 결제수단의 포트원 채널 설정이 없습니다.');
      }
      var requestData = {
        storeId: config.storeId,
        channelKey: channelKey,
        paymentId: merchantUid,
        // 🔴 order.productName 은 서버 응답에 없는 필드다(구독 응답 전용). 항상 undefined 가 되어
        // reason 으로 흘렀고, 서버가 이니시스 제약에 맞춰 40 UTF-8 바이트로 다듬은 orderName 이 버려졌다.
        // .slice(0,80) 은 글자 기준이라 한글이면 최대 240바이트 — 초과 시 PG 가 결제창을 그리기 전에 거절한다.
        orderName: _dpResolvePortOneOrderName(order, checkoutPayload),
        totalAmount: orderAmount,
        currency: config.currency || 'CURRENCY_KRW',
        // 🔴 사용자가 결제창 2단계에서 고른 수단이 있으면 그것이 이긴다. 없으면 서버 config(=CARD).
        payMethod: directPayFields.payMethod || 'CARD',
        // 🔴 안 보내면 PG 가 한국어 결제창을 연다. 값의 범위는 PG 가 정한다(pgWindowLocale 머리주석).
        locale: _dpPgWindowLocale(),
        // [regression-guard] Do NOT send windowType. PR #104 added { pc:'IFRAME', mobile:'REDIRECTION' }
        // and the PG window stopped opening; no other working payment path in this repo sends it
        // (see lib/payment/portone.ts). Do not re-add without confirming PortOne per-PG support.
        customer: customer,
        redirectUrl: redirectUrl.toString(),
        customData: {
          paymentType: 'digital_content',
          featureKey: String(order.featureKey || checkoutPayload.featureKey || ''),
          requestId: String(checkoutPayload.requestId || ''),
          profileId: String(checkoutPayload.profileId || checkoutPayload.selectedProfileId || ''),
          contentKey: String(checkoutPayload.contentKey || checkoutPayload.contentId || ''),
          targetYear: String(checkoutPayload.targetYear || ''),
        },
      };
      // 🔴 상품권일 때만 붙인다. 카드/계좌이체 요청에 빈 giftCertificate 를 얹지 않는다.
      if (directPayFields.giftCertificate) requestData.giftCertificate = directPayFields.giftCertificate;
      if (config.noticeUrl) requestData.noticeUrls = [config.noticeUrl];
      // 🔴 이니시스 채널일 때만 bypass 를 얹는다. channelKeyName 이 있으면 사용자가 결제창
      // 2단계에서 다른 PG(카카오페이 등)를 고른 것이고, 그 채널에 inicis_v2 키를 실었을 때의
      // 동작은 미문서다 — 거절이라면 결제창이 아예 안 뜬다(PR #104 급 최악).
      var _dpBypass = directPayFields.channelKeyName ? null : _dpPortoneBypass();
      if (_dpBypass) requestData.bypass = _dpBypass;

      // 확정 본문을 한 번만 만들어 정상 완료와 리다이렉트 복귀가 완전히 같은 값을 쓰게 한다.
      var _dpDirectConfirmBody = Object.assign({}, checkoutPayload, {
        merchantUid: merchantUid,
        amount: orderAmount,
        paymentAmount: orderAmount,
        coinPrice: Number(order.coinPrice || coinPrice),
        paymentType: 'digital_content',
        paymentMode: 'DIRECT_KRW',
        provider: 'PORTONE_V2',
        pg: 'KG_INICIS',
        // 준비 때 기록한 값을 그대로 확정에 싣는다(리다이렉트 복귀 티켓도 이 본문을 쓴다).
        paymentMethod: checkoutPayload.paymentMethod || 'card_general',
      });

      // [regression-guard] No wait overlay before the PG window opens. This used to raise an
      // "opening the payment window" overlay and close it one line later, so users saw only
      // the waiting screen. Wait UI belongs after requestPayment returns.
      // \uC911\uAC04 \uBA54\uC2DC\uC9C0("\uC5F4\uB9B0 \uACB0\uC81C\uCC3D\uC5D0\uC11C \uCE74\uB4DC \uC778\uC99D\uC744\u2026")\uB294 \uBC14\uB85C \uC544\uB798\uC5D0\uC11C \uC624\uBC84\uB808\uC774\uB97C \uB2EB\uC544 \uC2E4\uC81C\uB85C \uBCF4\uC774\uC9C0 \uC54A\uB294\uB370
      // \uD504\uB808\uC784\uB9CC \uD55C \uBC88 \uB354 \uBA39\uC5C8\uB2E4 \u2014 \uC81C\uAC70\uD588\uB2E4. \uC624\uBC84\uB808\uC774 \uD574\uC81C\uC640 requestPayment \uC0AC\uC774\uC5D0\uB294 \uC544\uBB34\uAC83\uB3C4 \uB450\uC9C0 \uC54A\uB294\uB2E4
      // (\uD55C \uD504\uB808\uC784\uC774\uB77C\uB3C4 \uB07C\uC6B0\uBA74 user-gesture \uC18C\uBA78\uC5D0 \uB354 \uAC00\uAE4C\uC6CC\uC9C4\uB2E4. verify:paid-gate-ui \uAC00 \uC774 \uC21C\uC11C\uB97C \uACE0\uC815\uD55C\uB2E4).
      // PG가 상위 프레임을 리다이렉트하면 아래 await 는 페이지와 함께 죽는다. 그 경우에도 결제를 확정할
      // 수 있도록 복귀 티켓을 미리 남긴다(_dpResumeDirectPaymentAfterRedirect 가 소비).
      _dpWriteDirectResumeTicket({
        at: Date.now(),
        merchantUid: merchantUid,
        // 🔴 셸 티켓과 같은 필드를 싣는다. 여기만 빠져 있어서 App Router·독립 정적 경로는 복귀 문구가
        //    Generic 으로 떨어지고(수단 이름 없음) 결제 전 화면 상태를 통째로 잃었다.
        paymentMethod: _dpDirectConfirmBody.paymentMethod,
        confirmBody: _dpDirectConfirmBody,
        resume: opts.resume || null,
      });
      /* 🔴 티켓만으로는 부족하다. 카카오페이처럼 PG 창 안의 간편결제는 상위 프레임을 redirectUrl 로
         돌려보내지 못하고 끝나는 경우가 있어, 아래 await 가 영영 안 깨지고 쿼리 신호도 안 온다.
         그 경우의 유일한 구제가 재조정 크론(최대 20분)이었다 — 결제창을 연 이 문서에서 주문 상태를
         직접 확인해 그 자리에서 확정까지 잇는다. 리다이렉트가 정상 동작하면 이 폴러는 페이지와 함께
         사라지고, await 가 정상 반환하면 바로 아래에서 멈춘다. */
      _dpStartDirectOrderPoll(merchantUid);
      _dpMarkPgStep('customer');
      // 🔴 한 줄 문자열로 남긴다 — 객체로 남기면 콘솔에서 'Object' 로 접혀 펼쳐 보지 않으면 못 읽는다
      // (셸의 [direct-checkout] 계측과 동일 포맷 — React·독립 정적 신고를 같은 방식으로 진단하기 위함).
      try {
        var _dpPgTotalMs = Math.round(
          ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - _dpPgStepBase
        );
        console.info('[dp-direct-checkout] click→PG steps ' + _dpPgSteps.join(' ') + ' total=' + _dpPgTotalMs + 'ms');
        // 셸과 같은 이유로 퍼널 채널에도 보낸다 — 콘솔에만 있으면 프로덕션에서 볼 방법이 없다.
        _dpTrackCheckoutEvent('checkout_pg_opened', {
          featureKey: String((order && order.featureKey) || checkoutPayload.featureKey || ''),
          coinPrice: Number((order && order.coinPrice) || 0),
          dwellMs: _dpPgTotalMs,
          steps: _dpPgSteps.join(' ')
        });
      } catch (_dpStepLogError) {}

      // PG의 상위 프레임 리다이렉트는 의도된 이동이다 — PaymentProcessingContext 의 beforeunload
      // 차단이 그걸 막지 않도록 이 구간만 예외로 표시한다.
      window.__cdSuppressPaymentUnloadBlock = true;
      _dpSetPaymentPending(false);
      var rsp = directPayFields.orderMethod === 'paypal'
        ? await _dpCheckoutEntry().requestPaypalPayment(requestData, order.paypalCharge)
        : await window.PortOne.requestPayment(requestData);
      // 결제창이 이 문서로 정상 반환했다 — 아래 인라인 확정이 주체다. 폴러는 여기서 물러난다.
      _dpStopDirectOrderPoll();
      window.__cdSuppressPaymentUnloadBlock = false;
      var paymentId = String((rsp && rsp.paymentId) || merchantUid || '').trim();
      // 아래 confirm 실패 분기(422 새-키 재시도)가 이 값을 읽는다 — var 호이스팅에 기대지 않고 여기서 연다.
      var dpDuplicateConfirm = false;
      if (!rsp || rsp.code || !paymentId) {
        var dpRspCode = String((rsp && rsp.code) || '').trim();
        // 🔴 중복 결제 코드(ALREADY_PAID 등)는 승인이 "나지 않은" 것이 아니다 — 그 주문은 PG 에
        // 이미 있고 돈이 들어갔을 수 있다. 여기서 티켓을 지우고 실패로 닫으면 복구 수단이 사라진
        // 채 "결제가 완료되지 않았습니다"가 떠서 사용자가 다시 결제한다(이중결제). 기존 주문으로
        // 확정을 먼저 태워 서버가 멱등 200 으로 마무리하게 한다.
        dpDuplicateConfirm = !_dpIsPortOneUserCancelCode(dpRspCode)
          && !!String(merchantUid || '').trim()
          && _dpIsPortOneDuplicatePaymentCode(dpRspCode, rsp && rsp.message);
        if (!dpDuplicateConfirm) {
          // 승인 자체가 나지 않았으니 복귀 티켓은 의미가 없다 — 여기서만 회수한다.
          _dpClearDirectResumeTicket();
        }
        if (!_dpIsPortOneUserCancelCode(dpRspCode, rsp && rsp.message)) {
          try {
            console.error('[dp-direct-checkout] PortOne requestPayment failed', {
              code: dpRspCode,
              message: String((rsp && rsp.message) || ''),
              paymentId: merchantUid,
              orderName: requestData.orderName,
              orderNameBytes: (typeof TextEncoder !== 'undefined') ? new TextEncoder().encode(String(requestData.orderName || '')).length : -1,
              totalAmount: requestData.totalAmount
            });
          } catch (_dpLogErr) {}
        }
        if (!dpDuplicateConfirm) {
          throw _dpPortOneFailureError(rsp);
        }
        // 서버 검증 조건이 paymentId === orderId 라(worker/payments/pg.js) 주문 id 를 그대로 넘긴다.
        // 결제창은 다시 열지 않고 아래 confirm 으로 흘려보낸다.
        paymentId = String(merchantUid || '').trim();
      }

      // 중복 결제 코드로 넘어온 확정은 결제 여부가 아직 확실하지 않다 — "결제됐어요"라고 단정하지 않는다.
      _dpSetPaymentPending(true, dpDuplicateConfirm
        ? '\uACB0\uC81C\uB97C \uD655\uC778\uD558\uACE0 \uC788\uC5B4\uC694. \uCC3D\uC744 \uB2EB\uC9C0 \uB9D0\uC544 \uC8FC\uC138\uC694.'
        : '\uACB0\uC81C\uB410\uC5B4\uC694. \uC774\uC6A9 \uAD8C\uD55C\uC744 \uD655\uC778\uD558\uACE0 \uC788\uC5B4\uC694. \uCC3D\uC744 \uB2EB\uC9C0 \uB9D0\uC544 \uC8FC\uC138\uC694.', 'confirm');

      // 🔴 복귀 티켓은 confirm 이 성공한 뒤에 지운다. 예전에는 requestPayment 반환 직후 지워서,
      // 카드 승인은 났는데 confirm 이 5xx 로 죽으면 복구 수단이 통째로 사라졌다(돈은 나가고 지급은 안 됨).
      // confirm 5xx/네트워크 장애는 자동 POST 재시도하지 않는다. 복귀 티켓을 유지해
      // 동일 주문의 명시적 복구만 허용하고 새 결제를 유도하지 않는다.
      var dpConfirmBody = JSON.stringify(Object.assign({}, _dpDirectConfirmBody, {
        impUid: paymentId,
        paymentId: paymentId,
      }));
      var confirmRes = await _dpPaymentFetchJson('/api/billing/confirm', { method: 'POST', body: dpConfirmBody }, { retryOn401: true, refreshOn401: true });
      if (!confirmRes.ok) {
        // 서버가 확인한 PG 실패·취소만 새 키로 1회 재시도한다.
        // 미확정·조회 장애·금액 불일치는 새 결제를 열지 않는다.
        var dpConfirmCode = String((confirmRes.payload && (confirmRes.payload.code || (confirmRes.payload.error && confirmRes.payload.error.code))) || '').toUpperCase();
        if (dpDuplicateConfirm && Number(confirmRes.status) === 422 && ['PG_PAYMENT_FAILED', 'PG_PAYMENT_CANCELLED'].indexOf(dpConfirmCode) >= 0 && opts.__cdDuplicatePaymentRetry !== true) {
          try { if (window.console) console.warn('[dp-direct-checkout] 기존 주문은 미결제로 확정됨 — 새 키로 1회 재시도합니다'); } catch (_dpRetryLogError) {}
          var _dpDuplicateRetryKey = String(checkoutPayload.idempotencyKey || checkoutPayload.requestId || '') + ':r' + Date.now().toString(36);
          return await window._cdRunDirectKrwCheckout(Object.assign({}, opts, {
            idempotencyKey: _dpDuplicateRetryKey,
            checkoutPayload: Object.assign({}, opts.checkoutPayload || {}, { idempotencyKey: _dpDuplicateRetryKey }),
            __cdDuplicatePaymentRetry: true
          }));
        }
        var dpConfirmError = new Error(_dpReadBillingMessage(confirmRes.payload, '결제 검증에 실패했습니다.'));
        dpConfirmError.code = dpConfirmCode;
        dpConfirmError.status = Number(confirmRes.status || 0);
        throw dpConfirmError;
      }
      if (_dpIsConfirmationPending(confirmRes)) {
        _dpStartDirectOrderPoll(merchantUid);
        var pendingError = new Error(_dpReadBillingMessage(confirmRes.payload, _dpText('directResumePending')));
        pendingError.code = 'PENDING_CONFIRMATION';
        pendingError.status = Number(confirmRes.status || 202);
        throw pendingError;
      }
      // 확정됐으니 이제 복귀 티켓을 회수한다.
      _dpClearDirectResumeTicket(merchantUid);
      // 🔴 셸(index.html _cdRefreshAccessStateAfterPayment)과 같은 자리·같은 조건이다 — 서버가 확정을
      //    검증한 뒤에만 /api/me/access-state 의 60초 스냅샷을 강제 무효화한다. 안 하면 방금 산
      //    기능이 최대 60초간 잠긴 채로 보인다. 실패·PENDING 갈래는 위에서 이미 throw 로 빠졌다.
      //    독립 정적 페이지에 셸의 세션캐시 블록이 없으면 조용히 no-op 이다(그 표면은 구멍이 남는다).
      try {
        var _dpAccessCache = window.CodeDestinyUserAccessCache;
        if (_dpAccessCache && typeof _dpAccessCache.refreshUserAccessAfterPayment === 'function') {
          // 결과를 기다리지 않는다 — 결제 완료 오버레이 뒤 콘텐츠 생성이 곧바로 이어져야 한다.
          Promise.resolve(_dpAccessCache.refreshUserAccessAfterPayment()).catch(function () {});
        }
      } catch (_dpAccessRefreshError) {}
      // \uB2E8\uAC74 \uACB0\uC81C \uC644\uB8CC \uD504\uB808\uC784(\uC81C\uBAA9 "\uACB0\uC81C \uC644\uB8CC"\u00B7\uC2A4\uD53C\uB108 off) \uD45C\uC2DC \uD6C4 ~1.2s \uC790\uB3D9 \uB2EB\uD798. \uC774\uD6C4 \uCF58\uD150\uCE20 \uC0DD\uC131\uC740 \uBCD1\uB82C \uC9C4\uD589.
      _dpShowPaymentCompleteOverlay(_dpText('paymentCompleteOverlay'));
      await _dpWaitForPaymentOverlayPaint();
      if (typeof window.cdTrackConfirmedPurchase === 'function') window.cdTrackConfirmedPurchase(confirmRes.payload);
      return confirmRes.payload;
    };
  }

  if (typeof window._cdRunDirectKrwCheckout === 'function' && window._cdRunDirectKrwCheckout.__cdSinglePaymentGuard !== true) {
    var _dpRunDirectKrwCheckoutCore = window._cdRunDirectKrwCheckout;
    var _dpRunDirectKrwCheckoutGuarded = function(options) {
      var opts = options || {};
      var coinPrice = Math.max(0, Math.floor(Number(opts.coinPrice || opts.cost || 0)));
      var amountKrw = Math.max(0, Math.floor(Number(opts.amountKrw || opts.amountKRW || opts.paymentAmount || opts.amount || (coinPrice * 100))));
      var title = String(opts.title || opts.reason || '').trim();
      var key = _dpBuildPaidServiceSingleFlightKey(opts, title, coinPrice, amountKrw);
      return _dpJoinPaidServiceSingleFlight('__cdDirectKrwCheckoutInFlight', key, 60000, function() {
        // 실패로 끝나도 '단건 결제창 준비 중' 오버레이가 남지 않게 여기 한 곳에서 정리한다.
        // core 본문에는 outer try/finally 가 없어(결제 준비 실패·PortOne 설정 누락·이메일/번호 누락 등)
        // 준비 구간에서 던지면 스피너가 그대로 멈춘 채 PG창도 안 뜬 화면이 된다. 셸의
        // _cdRunDirectKrwCheckout 래퍼(index.html)와 같은 자리·같은 방식으로 맞춘다.
        // 정상 경로는 PG창 직전에 이미 내려가 있으므로 무해하다.
        return Promise.resolve(_dpRunDirectKrwCheckoutCore(opts)).catch(function(_dpDirectCheckoutError) {
          _dpSetPaymentPending(false);
          // 🔴 억제 플래그도 여기서 되돌린다. core 는 requestPayment 직전에 이 값을 true 로 세우고
          // **반환 직후 한 줄로** 되돌리는데(그 두 줄 사이에 아무것도 두지 않는 것을 verify:paid-gate-ui
          // 가 고정한다), requestPayment 가 던지면 그 줄에 도달하지 못해 페이지 수명 내내 true 로 남는다.
          // 그 상태에서는 PaymentProcessingContext 의 beforeunload 차단이 죽어, 결제 진행 중 이탈이
          // 경고 없이 일어난다. 실패 정리를 이미 맡고 있는 이 자리가 그 복원의 제자리다.
          try { window.__cdSuppressPaymentUnloadBlock = false; } catch (_dpUnloadFlagError) {}
          throw _dpDirectCheckoutError;
        });
      }, opts);
    };
    _dpRunDirectKrwCheckoutGuarded.__cdSinglePaymentGuard = true;
    window._cdRunDirectKrwCheckout = _dpRunDirectKrwCheckoutGuarded;
  }

  /* 현재 카드를 얻는 정본. 셸이 있으면 셸 리졸버를, 없으면 이 파일의 저장소를 쓴다.
     새 리졸버를 만들지 않고 이미 있는 둘을 순서대로 본다. */
  function _dpResolvePaidGateProfileId() {
    try {
      if (typeof window._cdResolveCurrentProfileIdForAccess === 'function') {
        var shellId = String(window._cdResolveCurrentProfileIdForAccess() || '').trim();
        if (shellId) return shellId;
      }
    } catch (_shellResolveError) {}
    try {
      var current = DPStorage.current();
      return String((current && (current.profileId || current.id)) || '').trim();
    } catch (_storageResolveError) {
      return '';
    }
  }

  if (typeof window._cdOpenPaidServiceGate === 'function' && window._cdOpenPaidServiceGate.__cdSinglePaymentGuard !== true) {
    var _dpOpenPaidServiceGateCore = window._cdOpenPaidServiceGate;
    var _dpOpenPaidServiceGateGuarded = function(options) {
      var opts = options || {};
      /* 🔴 명시 profileId 가 없으면 서버가 User.destinyProfilesCurrentId 로 폴백한다
         (worker/routes/billing.js resolveBillingProfileId). 그 포인터는 전환 PATCH 가 실패했을 때
         옛 카드를 가리키므로, 결제·이용권·해제가 사용자가 보고 있는 카드가 아니라 옛 카드 스코프로
         처리된다(= "이용권 있는데 결제창", "결제했는데 다른 카드에 해제", "2만원 내고 다른 사람 명식").
         포인터가 최신일 때 이 값은 서버 폴백과 동일하므로 정책 변화가 없고, 어긋났을 때만 교정한다.
         명시로 넘어온 값은 절대 덮어쓰지 않는다. */
      // 2026-11-12 무료 목록은 결제창·이용권 확인 없이 바로 허용한다(셸·독립 게이트 공통 경계).
      var publicFeatureKey = _dpResolvePaidGateFeatureKey(opts, String(opts.title || opts.reason || ''));
      if (publicFeatureKey && typeof window.cdIsFreeFortuneFeatureKey === 'function' && window.cdIsFreeFortuneFeatureKey(publicFeatureKey)) {
        var publicRequestId = String(opts.requestId || '').trim() || ('public-' + Date.now().toString(36));
        return Promise.resolve(_dpBuildPaidGateGrantedResult({
          status: 'public',
          accessType: 'public',
          payload: { requestId: publicRequestId, transactionId: publicRequestId, featureKey: publicFeatureKey, accessSource: 'public', chargedCoins: 0 },
        }, publicRequestId, opts.onGranted));
      }
      var gateProfileId = String(opts.profileId || opts.selectedProfileId || '').trim() || _dpResolvePaidGateProfileId();
      if (gateProfileId && (opts.profileId !== gateProfileId || opts.selectedProfileId !== gateProfileId)) {
        opts = Object.assign({}, opts, { profileId: gateProfileId, selectedProfileId: gateProfileId });
      }
      var title = String(opts.title || opts.reason || '').trim();
      var coinPrice = Math.max(0, Math.floor(Number(opts.coinPrice || opts.cost || 0)));
      var amountKrw = Math.max(0, Math.floor(Number(opts.amountKrw || opts.amountKRW || opts.paymentAmount || opts.amount || (coinPrice * 100))));
      var key = _dpBuildPaidServiceSingleFlightKey(opts, title, coinPrice, amountKrw);
      // 🔴 호출자가 이미 결제 서비스 경계 안이면(React 공용 게이트 runBillingCoinGate) 여기서 또 열지 않는다.
      //    양쪽 commandKey 가 완전히 같아 executePayment 가 바깥 프로미스를 자기 자신에게 되돌려주고,
      //    바깥은 이 호출이 끝나기를 기다려 영구 교착된다(결제창이 안 뜨고 "결제 진행 중"에서 멈춤).
      //    React 쪽은 billingCoinGateInFlight + commandInFlight 두 겹으로 이미 중복을 막으므로
      //    여기서 _dpJoinPaidServiceSingleFlight 까지 얹지 않는다(단일비행 3중 = 중첩 금지 규칙 위반).
      //    플래그가 없는 호출(정적 셸·독립 정적 페이지)은 종전 그대로 경계를 연다.
      if (opts.__cdPaymentCommandActive === true) {
        return Promise.resolve(_dpOpenPaidServiceGateCore(opts));
      }
      var service = window.CodeDestinyPaymentService;
      if (service && typeof service.executePayment === 'function') {
        return service.executePayment({
          method: String(opts.paymentMode || 'PAYMENT_GATE'),
          requestId: String(opts.requestId || key),
          productId: String(opts.productId || ''),
          featureKey: String(opts.featureKey || opts.subFeatureKey || opts.categoryKey || ''),
          profileId: String(opts.profileId || opts.selectedProfileId || '')
        }, function() {
          return _dpOpenPaidServiceGateCore(opts);
        });
      }
      return _dpJoinPaidServiceSingleFlight('__cdPaidServiceGateInFlight', key, 45000, function() {
        return _dpOpenPaidServiceGateCore(opts);
      });
    };
    _dpOpenPaidServiceGateGuarded.__cdSinglePaymentGuard = true;
    _dpOpenPaidServiceGateGuarded.__cdPaymentServiceBoundary = true;
    window._cdOpenPaidServiceGate = _dpOpenPaidServiceGateGuarded;
  }

  function _dpEmitPaymentSuccess(transactionId, payload, options, featureKey, requestId) {
    var service = window.CodeDestinyPaymentService;
    if (!service || typeof service.reducePaymentSuccess !== 'function') return;
    var data = payload && payload.data && typeof payload.data === 'object' ? payload.data : (payload || {});
    var accessGrant = data.accessGrant && typeof data.accessGrant === 'object' ? data.accessGrant : {};
    var consume = data.consume && typeof data.consume === 'object' ? data.consume : {};
    var operationId = String(accessGrant.operationId || accessGrant.evidenceId || transactionId || consume.transactionId || data.transactionId || data.paymentId || '').trim();
    var normalizedRequestId = String(accessGrant.requestId || consume.requestId || data.requestId || requestId || operationId).trim();
    if (!operationId || !normalizedRequestId) return;
    var normalizedFeatureKey = String(featureKey || accessGrant.featureKey || data.featureKey || '').trim();
    // 🔴 서버가 선언하지 않은 해금을 여기서 만들지 않는다. 예전에는 응답에 unlockMap 이 없으면
    // 결제한 featureKey 를 넣어 줬는데, 회당 결제 응답은 원래 unlockMap 을 안 싣는다(그게 정상이다).
    // 그래서 회당 결제가 낙관 해금(10분)으로 기록됐고, 다음 진입이 결제창 없이 already_unlocked 로
    // 통과했다 — 이집트 신탁 "한 번 결제하면 새로고침 전까지 계속 무료" 의 실제 원인.
    // React 원장(app/_lib/optimistic-unlock-ledger.ts)이 이미 지키는 계약과 같은 규칙이다.
    var unlockMap = data.unlockMap && typeof data.unlockMap === 'object' ? data.unlockMap : {};
    service.reducePaymentSuccess({
      operationId: operationId,
      requestId: normalizedRequestId,
      productId: String(options && options.productId || data.productId || ''),
      featureKey: normalizedFeatureKey,
      profileId: String(options && (options.profileId || options.selectedProfileId) || accessGrant.profileId || data.profileId || ''),
      method: String(accessGrant.accessMethod || consume.accessMethod || data.paymentMode || data.paymentMethod || ''),
      accessGrant: accessGrant,
      unlockMap: unlockMap,
      monthlyBalance: data.monthlyStoneBalance != null ? data.monthlyStoneBalance : data.membershipCreditBalance,
      snapshotPatch: data.snapshotPatch && typeof data.snapshotPatch === 'object' ? data.snapshotPatch : {},
      completedAt: String(data.completedAt || data.paidAt || '')
    });
  }

  function _dpGetAuthToken() {
    return _dpReadStoredAuthToken();
  }

  function _dpGetUserBalance() {
    try {
      var raw = localStorage.getItem('fortune_auth_user');
      if (!raw) return 0;
      var u = JSON.parse(raw);
      return Number(u && u.points) || 0;
    } catch (e) { return 0; }
  }

  function _dpSaveUserBalance(newBalance) {
    try {
      var raw = localStorage.getItem('fortune_auth_user');
      var u = (raw && JSON.parse(raw)) || {};
      u.points = Number(newBalance);
      _dpWriteAuthUser(u);
    } catch (e) {}
  }
  function _dpGetUserPlan() {
    try {
      var raw = localStorage.getItem('fortune_auth_user');
      var u = raw && JSON.parse(raw);
      return (u && u.plan) ? String(u.plan) : '';
    } catch (e) { return ''; }
  }

  function _dpNormalizeTier(tierRaw) {
    var tier = String(tierRaw || '').trim().toLowerCase();
    if (tier === 'vip') tier = 'vvip';
    if (tier === 'unlimited') tier = 'vvip';
    if (tier === 'pro') tier = 'premium';
    if (tier === 'basic') tier = 'standard';
    if (tier.indexOf('family') >= 0) tier = 'family';
    if (tier !== 'standard' && tier !== 'premium' && tier !== 'vvip' && tier !== 'family') tier = 'free';
    return tier;
  }

  function _dpReadProfileLimitValue(source) {
    if (!source || typeof source !== 'object') return NaN;
    var keys = ['profileLimit', 'maxProfileLimit', 'profileCardLimit', 'maxProfiles'];
    for (var i = 0; i < keys.length; i += 1) {
      if (!Object.prototype.hasOwnProperty.call(source, keys[i])) continue;
      var n = Number(source[keys[i]]);
      if (isFinite(n) && n >= 0) return Math.floor(n);
    }
    return NaN;
  }

  /* 2026-10-11: 프로필 카드 개수 상한이 없다 — 이용권 등급·서버 값과 무관하게 0(무제한)이다. */
  function _dpResolveProfileLimit() {
    return 0;
  }

  function _dpIsUnlimitedProfileLimit(maxProfiles) {
    var n = Number(maxProfiles);
    return isFinite(n) && n <= 0;
  }

  function _dpGetPositiveProfileLimit(maxProfiles) {
    var n = Number(maxProfiles);
    return (isFinite(n) && n > 0) ? Math.max(1, Math.floor(n)) : 1;
  }

  /**
   * 프로필 카드 모달 유료 잠금 게이트
   * 이미 해금됐거나 관리자/프리미엄이면 cb() 즉시 호출,
   * 아닌 경우 결제 확인 → 권한 저장 → cb()
   */
  function _dpGateLockFeature(type, cb) {
    var info = _DP_FEATURE_LOCKS[type];
    if (!info) { cb(); return; }
    if (typeof window.cdIsFreeFortuneFeatureKey === 'function' && window.cdIsFreeFortuneFeatureKey(info.key)) {
      if (!_dpHasAuthToken()) {
        if (typeof window.__cdOpenLoginRequiredModal === 'function') {
          window.__cdOpenLoginRequiredModal({ reason: '로그인 후 이용할 수 있는 기능입니다.', redirectTo: window.location.pathname + window.location.search + window.location.hash });
        } else {
          window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
        }
        return;
      }
      var profile = DPStorage.current();
      if (!profile || !profile.birth) {
        _toast('생년월일이 있는 프로필을 먼저 선택해 주세요.', 'warn');
        if (typeof window.dpScrollToForm === 'function') window.dpScrollToForm();
        return;
      }
      cb();
      return;
    }
    if (!_dpIsFeatureLocked(info.key)) { cb(); return; }

    if (_cdIsAdminLikeUser()) { cb(); return; }

    var token = _dpGetAuthToken();
    var unlockProductId = _DP_UNLOCK_PRODUCT_BY_FEATURE_KEY[info.key] || '';
    var unlockRequestId = 'unlock-' + (unlockProductId || info.key) + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    if (typeof window._cdChooseServicePaymentMode === 'function') {
      window._cdChooseServicePaymentMode({
        title: info.name + ' 영구 해금',
        reason: info.name + ' 영구 해금',
        coinPrice: info.cost,
        cost: info.cost,
        featureKey: info.key,
        productId: unlockProductId,
        requestId: unlockRequestId,
      }).then(function(choice) {
        if (choice === 'pass' || choice === 'pass_applied') {
          _dpSaveFeatureUnlock(info.key);
          if (info.extraUnlockKeys) { for (var _ekPassI = 0; _ekPassI < info.extraUnlockKeys.length; _ekPassI++) _dpSaveFeatureUnlock(info.extraUnlockKeys[_ekPassI]); }
          cb(unlockRequestId);
          return;
        }
        if (choice === 'monthly') {
          runFeatureUnlock();
          return;
        }
        if (choice === 'direct' && typeof window._cdRunDirectKrwCheckout === 'function') {
          // 바로 아래에서 PG창을 여는 구간이므로 'card'(= "PG사 결제창을 로드하는 중입니다.")를 쓴다.
          _dpSetPaymentPending(true, info.name + ' 단건 결제를 준비하는 중입니다...', 'card');
          window._cdRunDirectKrwCheckout({
            coinPrice: info.cost,
            cost: info.cost,
            title: info.name + ' 영구 해금',
            reason: info.name + ' 영구 해금',
            featureKey: info.key,
            productId: unlockProductId,
            requestId: unlockRequestId,
            forceDirectPayment: true,
            internalMainGate: true,
            __cdPaymentGateAuthorized: true,
            __cdDirectPaymentChoiceConfirmed: true,
            checkoutPayload: {
              productId: unlockProductId,
              paymentMode: 'DIRECT_KRW'
            }
          }).then(function(payload) {
            _dpSetPaymentPending(false);
            _dpSaveFeatureUnlock(info.key);
            if (info.extraUnlockKeys) { for (var _ekI = 0; _ekI < info.extraUnlockKeys.length; _ekI++) _dpSaveFeatureUnlock(info.extraUnlockKeys[_ekI]); }
            cb(payload && (payload.transactionId || payload.paymentId || payload.purchaseId || unlockRequestId));
          }).catch(function(error) {
            _dpSetPaymentPending(false);
            console.error('[dp-direct-unlock]', error);
            window.alert(String(error && error.message || '단건 결제를 완료하지 못했습니다. 결제 수단을 확인한 뒤 다시 시도해 주세요.'));
          });
        }
      });
      return;
    }

    _dpSetPaymentPending(false);
    window.alert('\uACB0\uC81C \uAC8C\uC774\uD2B8\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uC0C8\uB85C\uACE0\uCE68 \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.');
    return;

    function runFeatureUnlock() {
      var inFlight = false;
      if (inFlight) return;
      _dpSetPaymentPending(true, info.name + ' 결제 권한을 확인하는 중입니다...', 'monthly');
      _dpRunMonthlyCreditFromMainGate({
        title: info.name + ' 영구 해금',
        reason: info.name + ' 영구 해금',
        coinPrice: info.cost,
        cost: info.cost,
        featureKey: info.key,
        requestId: unlockRequestId,
      }).then(function (payload) {
        _dpSetPaymentPending(false);
        _dpSaveFeatureUnlock(info.key);
        if (info.extraUnlockKeys) { for (var _ekMonthlyI = 0; _ekMonthlyI < info.extraUnlockKeys.length; _ekMonthlyI++) _dpSaveFeatureUnlock(info.extraUnlockKeys[_ekMonthlyI]); }
        cb(payload && (payload.transactionId || payload.paymentId || payload.purchaseId || unlockRequestId));
      }).catch(function (error) {
        _dpSetPaymentPending(false);
        console.error('[dp-monthly-unlock]', error);
        window.alert(String(error && error.message || '월정석 결제를 완료하지 못했습니다. 잠시 후 다시 시도해 주세요.'));
      });
      return;
      inFlight = true;
      var productId = _DP_UNLOCK_PRODUCT_BY_FEATURE_KEY[info.key] || '';
      var requestId = 'unlock-' + (productId || info.key) + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
      var endpoint = '/api/billing/coin-gate';
      var payload = productId
        ? { productId: productId, requestId: requestId }
        : {
          cost: info.cost,
          featureKey: info.key,
          reason: info.name + ' 영구 해금',
          requestId: requestId
        };
      var unlockHeaders = {
        'Content-Type': 'application/json'
      };
      if (token) unlockHeaders.Authorization = 'Bearer ' + token;
      // forceDeduct 해금 요청 = 실제 차감 + 열람 권한 저장 단계.
      _dpSetPaymentPending(true, info.name + ' 결제를 처리하는 중입니다...', 'unlock-saving');
      _dpWaitForPaymentOverlayPaint().then(function () {
        return _dpFetchJsonWithFallback(endpoint, {
          method: 'POST',
          headers: unlockHeaders,
          credentials: 'include',
          cache: 'no-store',
          body: JSON.stringify(payload)
        }, {
          retryOn401: true,
          timeoutMs: _DP_FETCH_TIMEOUT_MS,
        });
      })
      .then(function (res) {
        inFlight = false;
        _dpSetPaymentPending(false);
        if (_dpIsAuthRequiredResult(res)) {
          if (typeof window.__cdOpenLoginRequiredModal === 'function') {
            window.__cdOpenLoginRequiredModal({
              reason: '로그인 후 이용할 수 있는 기능입니다.',
              redirectTo: window.location.pathname + window.location.search + window.location.hash,
            });
          }
          return;
        }
        if (res.status === 402) {
          if (typeof window.__cdOpenChargeModal === 'function') {
            window.alert('단건 결제가 필요합니다. 결제 상점을 열겠습니다.');
            window.__cdOpenChargeModal();
          } else {
            window.location.href = '/points';
          }
          return;
        }
        if (!res.ok) {
          window.alert((res.data && res.data.message) || '원화 결제 확인에 실패했습니다. 다시 시도해 주세요.');
          return;
        }
        var newBalance = (res.data && res.data.user && typeof res.data.user.points === 'number')
          ? res.data.user.points
          : (hasBalanceSnapshot ? Math.max(0, balance - info.cost) : _dpGetUserBalance());
        _dpSaveUserBalance(newBalance);
        if (typeof window.__cdSetGoldenBalance === 'function') window.__cdSetGoldenBalance(newBalance);
        var chargedCoins = Number((res.data && res.data.chargedCoins) || info.cost);
        if (res.data && res.data.freeBySubscription === true) {
          _cdShowSubscriptionShieldNotice({
            message: res.data.message,
            subscriptionTier: res.data.subscriptionTier,
            freeLimit: res.data.freeLimit,
            requiredCoins: info.cost,
          });
        } else if (chargedCoins > 0) {
          _cdShowCoinDeductNotice(chargedCoins, newBalance, info.name + ' 영구 해금');
        }
        _dpSaveFeatureUnlock(info.key);
        if (info.extraUnlockKeys) { for (var _ekI = 0; _ekI < info.extraUnlockKeys.length; _ekI++) _dpSaveFeatureUnlock(info.extraUnlockKeys[_ekI]); }
        window.alert('🎉 ' + info.name + '이(가) 해금되었습니다!');
        cb();
      })
      .catch(function (e) {
        inFlight = false;
        _dpSetPaymentPending(false);
        console.error('[dp-coin-gate]', e);
        window.alert('오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
      });
    }
  }

  /* ── 프로필 구독 상태 (로드 후 갱신) ── */
  var _DP_SUB_CACHE_LEGACY_KEY = 'fortune_profile_subscription';
  var _DP_SUB_CACHE_OWNER_KEY = 'fortune_profile_subscription_owner';
  var _DP_SUB_CACHE_PREFIX = 'fortune_profile_subscription::';

  var _dpSubTier         = 'free';   // 'free' | 'standard' | 'premium' | 'vvip'
  var _dpSubIsActive     = false;
  var _dpSubProfileLimit = 1;        // 1 | 3 | 7 | 15
  var _dpSubScope        = '';
  var _dpProfileAccess   = { mode: 'subscription', selectionRequired: false, locked: false, lockedProfileId: '', profileLimit: 1 };

  function _dpGetSubCacheKey() {
    return _DP_SUB_CACHE_PREFIX + _dpGetProfileScope();
  }

  function _dpWriteSubCache(tier, isActive, profileLimit, expiresAt) {
    try {
      var scope = _dpGetProfileScope();
      var payload = {
        tier: _dpNormalizeTier(tier),
        isActive: !!isActive,
        profileLimit: profileLimit,
        expiresAt: expiresAt || null
      };
      var raw = JSON.stringify(payload);
      localStorage.setItem(_dpGetSubCacheKey(), raw);
      localStorage.setItem(_DP_SUB_CACHE_LEGACY_KEY, raw);
      localStorage.setItem(_DP_SUB_CACHE_OWNER_KEY, scope);
    } catch (e) {}
  }

  function _dpReadAuthSubscriptionSnapshot() {
    var scope = _dpGetProfileScope();
    var policySnapshot = _dpReadProfilePolicySnapshot(scope);
    if (policySnapshot && !policySnapshot.stale) {
      return {
        tier: policySnapshot.tier,
        isActive: policySnapshot.isActive,
        profileLimit: policySnapshot.maxProfileCount,
        expiresAt: policySnapshot.expiresAt || null
      };
    }
    var user = _dpReadAuthUser();
    if (user && user.profilePolicySnapshot && typeof user.profilePolicySnapshot === 'object') {
      var authPolicy = _dpNormalizeProfilePolicySnapshot(user.profilePolicySnapshot, 'auth_user');
      if (authPolicy) {
        _dpWriteProfilePolicySnapshot(scope, authPolicy);
        return {
          tier: authPolicy.tier,
          isActive: authPolicy.isActive,
          profileLimit: authPolicy.maxProfileCount,
          expiresAt: authPolicy.expiresAt || null
        };
      }
    }
    var sub = user && user.profileSubscription && typeof user.profileSubscription === 'object' ? user.profileSubscription : null;
    if (!sub) return null;
    var tier = _dpNormalizeTier(sub.tier || sub.passTier || sub.plan || sub.planId || sub.productId || user.plan);
    var active = tier !== 'free' && !!(
      sub.isActive
      || sub.isSubscribed
      || sub.active
      || sub.enabled
      || sub.valid
      || sub.registered
      || _dpIsActiveMembershipStatusValue(sub.status)
      || _dpIsActiveMembershipStatusValue(sub.subscriptionStatus)
      || _dpIsActiveMembershipStatusValue(sub.membershipStatus)
      || _dpHasFutureMembershipExpiry(sub.expiresAt)
    );
    var rawLimit = _dpReadProfileLimitValue(sub);
    var resolvedLimit = _dpResolveProfileLimit(tier, rawLimit);
    return {
      tier: tier,
      isActive: active,
      profileLimit: active ? resolvedLimit : 1,
      expiresAt: sub.expiresAt || null
    };
  }

  /** localStorage 캐시에서 구독 상태를 읽어 변수 초기화 */
  function _dpLoadSubCache() {
    var scope = _dpGetProfileScope();
    _dpSubScope = scope;
    _dpSubTier = 'free';
    _dpSubIsActive = false;
    _dpSubProfileLimit = 1;
    try {
      var authSnapshot = _dpReadAuthSubscriptionSnapshot();
      var raw = localStorage.getItem(_dpGetSubCacheKey()) || '';
      if (!raw) {
        var legacyRaw = localStorage.getItem(_DP_SUB_CACHE_LEGACY_KEY) || '';
        var legacyOwner = String(localStorage.getItem(_DP_SUB_CACHE_OWNER_KEY) || '').trim().toLowerCase();
        if (legacyRaw && (!legacyOwner || legacyOwner === scope || scope === 'guest')) {
          raw = legacyRaw;
          localStorage.setItem(_dpGetSubCacheKey(), legacyRaw);
        }
      }
      if (!raw) {
        if (authSnapshot && authSnapshot.isActive) {
          _dpSubTier = authSnapshot.tier;
          _dpSubIsActive = true;
          _dpSubProfileLimit = authSnapshot.profileLimit;
          _dpWriteSubCache(authSnapshot.tier, true, authSnapshot.profileLimit, authSnapshot.expiresAt);
        }
        return;
      }

      var c = JSON.parse(raw);
      var tier = _dpNormalizeTier(c && c.tier);
      var active = !!(c && c.isActive) && tier !== 'free';
      var rawLimit = _dpReadProfileLimitValue(c);
      var resolvedLimit = _dpResolveProfileLimit(tier, rawLimit);
      if (authSnapshot && authSnapshot.isActive) {
        tier = authSnapshot.tier;
        active = true;
        resolvedLimit = authSnapshot.profileLimit;
        _dpWriteSubCache(authSnapshot.tier, true, authSnapshot.profileLimit, authSnapshot.expiresAt);
      }

      _dpSubTier         = tier;
      _dpSubIsActive     = active;
      _dpSubProfileLimit = active ? resolvedLimit : 1;
    } catch(e) {}
  }

  /** 서버에서 구독 상태 조회 후 캐시·변수 갱신 */
  function _fetchSubscription() {
    if (!_dpHasSessionHint()) {
      _dpSubScope = _dpGetProfileScope();
      _dpSubTier = 'free';
      _dpSubIsActive = false;
      _dpSubProfileLimit = 1;
      _dpUpdateSaveBtn();
      return;
    }
    _dpVerifyLoginSession(false).then(function(ok) {
      if (!ok) {
        _dpSubScope = _dpGetProfileScope();
        _dpSubTier = 'free';
        _dpSubIsActive = false;
        _dpSubProfileLimit = 1;
        _dpUpdateSaveBtn();
        return;
      }

      _dpFetchJsonWithFallback('/api/fortune/pig-coin/profile-subscription/status', {
        credentials: 'include',
        cache: 'no-store',
        headers: _dpBuildAuthHeaders()
      })
      .then(function(res) {
        if (_dpIsAuthRequiredResult(res)) return null;
        return res.ok ? res.data : null;
      })
      .then(function(d) {
        if (!d) return;
        // DB 일시오류 시 서버는 degraded 스냅샷(tier:"free")을 준다. 이걸 그대로 믿으면
        // 이용권 보유자가 무료로 확정 저장돼 프로필 추가에 결제창이 뜬다 — 이전 값을 유지한다.
        if (d.degraded === true) return;
        var tier = _dpNormalizeTier(d.tier);
        var active = !!d.isActive && tier !== 'free';
        var rawLimit = _dpReadProfileLimitValue(d);
        var resolvedLimit = _dpResolveProfileLimit(tier, rawLimit);

        _dpSubTier         = tier;
        _dpSubIsActive     = active;
        _dpSubProfileLimit = active ? resolvedLimit : 1;
        _dpSubScope        = _dpGetProfileScope();

        _dpWriteSubCache(tier, active, resolvedLimit, d.expiresAt || null);
        _dpUpdateSaveBtn();
        renderProfileList();
      })
      .catch(function() {});
    }).catch(function() {
      _dpSubScope = _dpGetProfileScope();
      _dpSubTier = 'free';
      _dpSubIsActive = false;
      _dpSubProfileLimit = 1;
      _dpUpdateSaveBtn();
    });
  }

  /** 최대 프로필 수. 2026-10-11부터 이용권과 무관하게 무제한(0)이다. */
  function _dpGetMaxProfiles() {
    return 0;
  }

  function _dpApplyProfileAccess(access) {
    if (!access || typeof access !== 'object') return;
    var profileLimit = _dpReadProfileLimitValue(access);
    if (!Number.isFinite(profileLimit)) profileLimit = 1;
    _dpProfileAccess = {
      mode: String(access.mode || 'subscription'),
      selectionRequired: !!access.selectionRequired,
      locked: !!access.locked,
      lockedProfileId: String(access.lockedProfileId || '').trim(),
      profileLimit: profileLimit
    };
  }

  function _dpCommitSingleProfileSelection(profileId, callback) {
    var nextId = String(profileId || '').trim();
    if (!_dpHasSessionHint() || !nextId) {
      if (callback) callback(false);
      return;
    }
    _dpVerifyLoginSession(false).then(function(ok) {
      if (!ok) { if (callback) callback(false); return; }
      _dpFetchJsonWithFallback('/api/profile/current', {
        method: 'PATCH',
        credentials: 'include',
        cache: 'no-store',
        headers: _dpBuildAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ currentId: nextId })
      }).then(function(res) {
        var data = res && res.data ? res.data : null;
        if (!res || !res.ok || !data || data.ok === false) {
          alert((data && data.message) || '프로필 선택을 확정할 수 없습니다. 다시 시도해 주세요.');
          if (callback) callback(false);
          return;
        }
        _dpApplyProfileAccess(data.profileAccess);
        if (callback) callback(true);
      }).catch(function() {
        alert('프로필 선택 확정 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
        if (callback) callback(false);
      });
    }).catch(function() { if (callback) callback(false); });
  }

  /** 저장 버튼 상태를 구독 플랜에 맞게 업데이트 */
  function _dpUpdateProfileQuotaText() {
    var quotaText = document.getElementById('dpProfileQuotaText');
    if (!quotaText) return;
    /* 편집 모드에서는 남은 슬롯이 아니라 "지금 수정 중"이라는 사실이 유일하게 중요한 정보다.
       저장 버튼 라벨 말고는 추가/수정을 구분할 표시가 없으므로 여기서 알린다. */
    if (_dpProfileEditTargetId) {
      /* 카드 수정은 무료지만, 출생정보를 바꾸면 출생 기반 해금(생년월일 단위)이 잠긴다 — 저장 전에 알린다. */
      quotaText.textContent = _dpText('profileEditingNotice');
      quotaText.appendChild(document.createElement('br'));
      quotaText.appendChild(document.createTextNode(_dpText('profileEditBirthLockNotice')));
      quotaText.hidden = false;
      return;
    }
    /* 개수 상한·추가 요금이 없으므로(2026-10-11) 슬롯 안내는 띄우지 않는다. */
    quotaText.textContent = '';
    quotaText.hidden = true;
  }

  /* 입력폼에는 #dpProfileQuotaText 마크업이 없다 — 셸 6벌을 건드리지 않으려고 여기서 만든다.
     이게 없으면 _dpUpdateProfileQuotaText 가 조용히 early-return 해서 슬롯·편집 안내가 화면에
     한 번도 뜨지 않는다(그게 이 함수를 만든 이유다).
     저장 버튼 앞에 한 번만 붙이고 이후 호출에서는 같은 노드를 재사용한다. */
  function _dpEnsureProfileFormControls(saveBtn) {
    if (!saveBtn || !saveBtn.parentNode) return;
    var parent = saveBtn.parentNode;

    if (!document.getElementById('dpProfileQuotaText')) {
      var quota = document.createElement('p');
      quota.id = 'dpProfileQuotaText';
      quota.className = 'dp-form-quota';
      parent.insertBefore(quota, saveBtn);
    }

    // 입력폼 안에는 "＋ 새 프로필 카드" 버튼을 두지 않는다. 목록 상단의 .dp-list-add 가 같은
    // dpStartProfileCreate() 를 부르는 정본 진입점이고 편집 모드 취소까지 겸하므로, 폼에 하나 더
    // 붙이면 같은 화면에 동일 동작 버튼이 둘이 된다(저장 버튼 바로 위라 오히려 저장과 헷갈렸다).
    // 편집 중 안내 문구가 가리키는 [＋ 새 프로필 카드]도 그 목록 버튼이다.
  }

  function _dpUpdateSaveBtn() {
    var btn = document.getElementById('dpSaveBtn');
    _dpEnsureProfileFormControls(btn);
    var hasProfiles = DPStorage.list().length > 0;
    _dpUpdateProfileQuotaText();
    if (!btn) return;

    function setSaveButtonContent(label, badge) {
      btn.innerHTML = '<span class="moon-submit-btn__star lotus-icon" aria-hidden="true">✦</span><span class="moon-submit-btn__text main-txt"></span><span class="moon-submit-btn__coin coin-pill"></span>';
      var textNode = btn.querySelector('.moon-submit-btn__text');
      var coinNode = btn.querySelector('.moon-submit-btn__coin');
      if (textNode) textNode.textContent = label;
      if (coinNode) {
        coinNode.textContent = badge;
        coinNode.hidden = !badge;
        coinNode.style.display = badge ? 'inline-flex' : 'none';
      }
      btn.setAttribute('aria-label', badge ? (label + ', ' + badge) : label);
    }

    btn.disabled = false;
    /* 2026-10-11: 추가·수정 모두 무료이고 개수 상한이 없어 가격·슬롯 배지를 달지 않는다. */
    btn.removeAttribute('title');
    if (_dpProfileEditTargetId) {
      setSaveButtonContent(_dpText('profileSaveEdit'), '');
      return;
    }
    setSaveButtonContent(_dpText(hasProfiles ? 'profileSaveCreate' : 'profileSaveFirst'), '');
    btn.style.opacity = '';
    btn.style.cursor = '';
  }

  function _resolveEventElement(target) {
    if (!target) return null;
    if (target.nodeType === 1) return target;
    return target.parentElement || null;
  }

  var _DP_TOUCH_STABILITY = {
    moveX: 12,
    moveY: 16,
    maxDurationMs: 520,
    recentScrollBlockMs: 220
  };

  var _dpLastTouchScrollAt = 0;
  var _dpTouchScrollMarkBound = false;

  function _dpResetTouchTapState(state) {
    if (!state) return;
    state.active = false;
    state.x = 0;
    state.y = 0;
    state.startedAt = 0;
  }

  function _dpReadTouchPoint(event, useChangedTouches) {
    if (!event) return null;
    var touches = useChangedTouches ? event.changedTouches : event.touches;
    if (touches && touches.length) return touches[0];
    return event;
  }

  function _dpRecordTouchTapStart(state, event) {
    var point = _dpReadTouchPoint(event, false);
    if (!point || typeof point.clientX !== 'number' || typeof point.clientY !== 'number') {
      _dpResetTouchTapState(state);
      return;
    }
    state.active = true;
    state.x = point.clientX;
    state.y = point.clientY;
    state.startedAt = Date.now();
  }

  function _dpIsStableTouchTap(state, event, opts) {
    if (!state || !state.active) {
      _dpResetTouchTapState(state);
      return false;
    }

    var point = _dpReadTouchPoint(event, true);
    var now = Date.now();
    var options = opts || {};
    var moveX = (typeof options.moveX === 'number') ? options.moveX : _DP_TOUCH_STABILITY.moveX;
    var moveY = (typeof options.moveY === 'number') ? options.moveY : _DP_TOUCH_STABILITY.moveY;
    var maxDurationMs = (typeof options.maxDurationMs === 'number') ? options.maxDurationMs : _DP_TOUCH_STABILITY.maxDurationMs;
    var recentScrollBlockMs = (typeof options.recentScrollBlockMs === 'number') ? options.recentScrollBlockMs : _DP_TOUCH_STABILITY.recentScrollBlockMs;

    var stable = false;
    if (point && typeof point.clientX === 'number' && typeof point.clientY === 'number') {
      var dx = Math.abs(point.clientX - state.x);
      var dy = Math.abs(point.clientY - state.y);
      var duration = state.startedAt ? (now - state.startedAt) : Number.MAX_SAFE_INTEGER;
      stable = dx < moveX
        && dy < moveY
        && duration <= maxDurationMs
        && (now - _dpLastTouchScrollAt) >= recentScrollBlockMs;
    }

    _dpResetTouchTapState(state);
    return stable;
  }

  function _dpBindTouchScrollMark() {
    if (_dpTouchScrollMarkBound) return;
    _dpTouchScrollMarkBound = true;

    var markScroll = function() {
      _dpLastTouchScrollAt = Date.now();
    };

    window.addEventListener('scroll', markScroll, { passive: true, capture: true });
    document.addEventListener('scroll', markScroll, { passive: true, capture: true });
  }

  /* ──────────────────────────────────────────
     2. 진태양시(True Solar Time) 보정
        KST 기준: 표준 자오선 135도
        보정량(분) = (135 - lng) × 4
  ────────────────────────────────────────── */
  function calcTrueSolarOffset(lng, tzOffsetHours) {
    /* 표준 자오선 = UTC오프셋 × 15도 */
    var stdMeridian = (tzOffsetHours !== undefined ? tzOffsetHours : 9) * 15;
    var offsetMin = Math.round((stdMeridian - lng) * 4);
    return offsetMin;   /* 양수: 뒤로 당김, 음수: 앞으로 당김 */
  }

  function _parseTimeZoneNameOffset(tzName) {
    if (!tzName) return null;
    var m = String(tzName).match(/(?:GMT|UTC)([+-])(\d{1,2})(?::?(\d{2}))?/i);
    if (!m) return null;
    var sign = m[1] === '-' ? -1 : 1;
    var hh = parseInt(m[2], 10) || 0;
    var mm = parseInt(m[3] || '0', 10) || 0;
    return sign * (hh + mm / 60);
  }

  function getTimeZoneOffsetHoursForDate(year, month, day, hour, minute, tz, fallbackOffsetHours) {
    var fallback = (typeof fallbackOffsetHours === 'number' && !isNaN(fallbackOffsetHours)) ? fallbackOffsetHours : 9;
    if (!tz || typeof Intl === 'undefined' || typeof Intl.DateTimeFormat !== 'function') return fallback;
    try {
      var probeUtc = new Date(Date.UTC(year, (month || 1) - 1, day || 1, hour == null ? 12 : hour, minute == null ? 0 : minute, 0));
      var fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour12: false,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        timeZoneName: 'shortOffset'
      });
      var parts = fmt.formatToParts(probeUtc);
      var tzPart = '';
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'timeZoneName') {
          tzPart = parts[i].value || '';
          break;
        }
      }
      var parsed = _parseTimeZoneNameOffset(tzPart);
      return parsed == null ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function resolveTimezoneOffset(birth, location) {
    birth = birth || {};
    location = location || {};
    var base = (typeof location.baseTzOffset === 'number' && !isNaN(location.baseTzOffset))
      ? location.baseTzOffset
      : ((typeof location.tzOffset === 'number' && !isNaN(location.tzOffset)) ? location.tzOffset : 9);
    var tz = location.tz || 'Asia/Seoul';
    var y = birth.year || 2000;
    var m = birth.month || 1;
    var d = birth.day || 1;
    var h = (birth.hour != null) ? birth.hour : 12;
    var mm = (birth.minute != null) ? birth.minute : 0;
    var eff = getTimeZoneOffsetHoursForDate(y, m, d, h, mm, tz, base);
    var dstMinutes = Math.round((eff - base) * 60);
    return {
      tzOffsetHours: eff,
      baseOffsetHours: base,
      dstMinutes: dstMinutes,
      isDstApplied: dstMinutes !== 0
    };
  }

  function applyTrueSolarOffset(hour, minute, offsetMin) {
    var total = hour * 60 + minute - offsetMin;
    /* 자정 이전/이후 처리 */
    total = ((total % 1440) + 1440) % 1440;
    return { h: Math.floor(total / 60), m: total % 60 };
  }

  function formatTrueSolarTime(hour, minute, lng, tzOffset) {
    var offsetMin = calcTrueSolarOffset(lng, tzOffset);
    var t = applyTrueSolarOffset(hour, minute, offsetMin);
    var hh = String(t.h).padStart(2,'0');
    var mm = String(t.m).padStart(2,'0');
    var dir = offsetMin > 0 ? '-' : '+';
    var abs = Math.abs(offsetMin);
    return hh + ':' + mm + ' (' + dir + abs + '분 보정)';
  }

  /* ──────────────────────────────────────────
     3. CustomEvent 브로드캐스트
        → 사주 엔진, 자미두수, 숙요점 자동 연동
  ────────────────────────────────────────── */
  /* 출생 정보 서명(서버 normalizeProfileBirth 와 같은 필드). 사본 모듈이 없으면 "" — 그때는 수정 신호를 보내지 않는다. */
  function _dpBirthScopeSignature(profile) {
    try {
      return typeof window.cdProfileBirthSignature === 'function' ? String(window.cdProfileBirthSignature(profile) || '') : '';
    } catch (_) {}
    return '';
  }

  /* 저장된 카드의 출생 정보가 바뀌었다: 출생 기반 해금은 새 출생 정보로 다시 받아야 한다.
     js/core/access-store.js(force 재조회)와 index.html 셸(해금 상태·latch·그린 본문 비우기)이 듣는다. */
  function _dpBroadcastBirthEdited(profileId, profile) {
    try {
      window.dispatchEvent(new CustomEvent('cd:profile-changed', {
        detail: { profileId: String(profileId || ''), profile: profile || null, birthChanged: true, source: 'profile-birth-edit' }
      }));
    } catch (_) {}
  }

  function broadcastProfileChange(profile) {
    try {
      document.dispatchEvent(new CustomEvent('destinyProfileChanged', {
        detail: { profile: profile },
        bubbles: true
      }));
    } catch(e) {}
  }

  /* ──────────────────────────────────────────
     4. 입력 폼 → 프로필 오브젝트 변환
  ────────────────────────────────────────── */
  function readFormData(options) {
    var allowAnonymous = !!(options && options.allowAnonymous);
    var name    = (document.getElementById('nameInput') || {}).value || '';
    var bdEl    = document.getElementById('birthDate');
    var bd      = bdEl ? _dpNormalizeBirthDateInputValue(bdEl.value) : '';
    var hourRaw = parseInt((document.getElementById('birthHour') || {}).value, 10);
    var minuteRaw = parseInt((document.getElementById('birthMinute') || {}).value, 10);
    var timeUnknown = window.__cdBirthTimeUnknown === true;
    if (!timeUnknown && (!Number.isFinite(hourRaw) || hourRaw < 0 || hourRaw > 23 || !Number.isFinite(minuteRaw) || minuteRaw < 0 || minuteRaw > 59)) return null;
    var hour = (Number.isFinite(hourRaw) && hourRaw >= 0 && hourRaw <= 23) ? hourRaw : 12;
    var minute = (Number.isFinite(minuteRaw) && minuteRaw >= 0 && minuteRaw <= 59) ? minuteRaw : 0;
    /* 성별: 활성 버튼 우선, 폴백 window._gender, 기본값 'F' */
    var gender  = 'F';
    var btnM = document.getElementById('btnM');
    var btnF = document.getElementById('btnF');
    if (btnM && btnM.classList.contains('on')) {
      gender = 'M';
    } else if (btnF && btnF.classList.contains('on')) {
      gender = 'F';
    } else if (window._gender && (window._gender === 'M' || window._gender === 'F')) {
      gender = window._gender;
    } else if (typeof window.GENDER !== 'undefined' && window.GENDER) {
      gender = window.GENDER;
    }

    /* calType */
    var calType = 'solar';
    var calBtns = document.querySelectorAll('input[name="calType"]');
    for (var i = 0; i < calBtns.length; i++) {
      if (calBtns[i].checked) { calType = calBtns[i].value; break; }
    }

    /* 장소 */
    var countrySel = document.getElementById('birthCountry');
    var opt        = countrySel ? countrySel.options[countrySel.selectedIndex] : null;
    var tz   = opt ? countrySel.value   : 'Asia/Seoul';
    var lng  = opt ? parseFloat(opt.getAttribute('data-long') || '127') : 127.0;
    var lat  = opt ? parseFloat(opt.getAttribute('data-lat')  || '37.6'): 37.6;
    var tzOff= opt ? parseFloat(opt.getAttribute('data-tz')   || '9')   : 9;
    var baseTzOff = opt ? parseFloat(opt.getAttribute('data-base-tz') || String(tzOff)) : tzOff;
    var locationLabel = opt ? opt.text : '대한민국 (서울)';

    if ((!name && !allowAnonymous) || !bd) return null;
    if (bdEl && bd !== bdEl.value) bdEl.value = bd;

    var parts = String(bd || '').split('-');
    if (parts.length < 3) return null;
    var year = parseInt(parts[0], 10);
    var month = parseInt(parts[1], 10);
    var day = parseInt(parts[2], 10);
    if (!_dpHasValidProfileDate(year, month, day)) return null;

    var resolvedTz = resolveTimezoneOffset(
      { year: year, month: month, day: day, hour: hour, minute: minute },
      { tz: tz, tzOffset: tzOff, baseTzOffset: baseTzOff }
    );

    return {
      name: name || '사용자',
      gender: gender,
      birth: { year: year, month: month, day: day, hour: timeUnknown ? null : hour, minute: timeUnknown ? null : minute, timeUnknown: timeUnknown, calType: calType },
      location: {
        label: locationLabel,
        tz: tz,
        lng: lng,
        lat: lat,
        tzOffset: resolvedTz.tzOffsetHours,
        baseTzOffset: resolvedTz.baseOffsetHours,
        dstMinutes: resolvedTz.dstMinutes
      }
    };
  }

  function _dpEscapeJsString(value) {
    return String(value == null ? '' : value).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  }

  function _dpProfileMutationTicket(action, profileId, update) {
    var key = 'cd_profile_mutation:' + _dpGetProfileScope() + ':' + action + ':' + profileId;
    try {
      if (update === null) { window.sessionStorage.removeItem(key); return null; }
      if (update) window.sessionStorage.setItem(key, JSON.stringify(update));
      return JSON.parse(window.sessionStorage.getItem(key) || 'null');
    } catch (_) { return null; }
  }
  function _dpBuildProfileManageRequestId(action, profileId) {
    var saved = _dpProfileMutationTicket(action, profileId);
    if (saved && saved.requestId) return saved.requestId;
    var requestId = ('profile-card:' + action + ':' + String(profileId || 'new') + ':' + Date.now().toString(36) + ':' + Math.random().toString(36).slice(2, 8)).slice(0, 120);
    _dpProfileMutationTicket(action, profileId, { requestId: requestId });
    return requestId;
  }

  function _dpReadProfileDeleteLock() {
    var raw = window.__dpProfileDeleteInFlight;
    if (raw && typeof raw === 'object') {
      return {
        profileId: String(raw.profileId || '').trim(),
        startedAt: Number(raw.startedAt || 0)
      };
    }
    return {
      profileId: String(raw || '').trim(),
      startedAt: Number(window.__dpProfileDeleteInFlightAt || 0)
    };
  }

  function _dpSetProfileDeleteLock(profileId) {
    var startedAt = Date.now();
    window.__dpProfileDeleteInFlight = { profileId: String(profileId || '').trim(), startedAt: startedAt };
    window.__dpProfileDeleteInFlightAt = startedAt;
  }

  function _dpClearProfileDeleteLock(profileId) {
    var lock = _dpReadProfileDeleteLock();
    if (profileId && lock.profileId && lock.profileId !== String(profileId || '').trim()) return;
    window.__dpProfileDeleteInFlight = '';
    window.__dpProfileDeleteInFlightAt = 0;
  }

  function _dpBuildProfileCreateId(seed) {
    var suffix = String(seed || 'new').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'new';
    return ('dp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8) + '_' + suffix).slice(0, 80);
  }

  function _dpEnsureProfileActionMenuStyles() {
    if (document.getElementById('dpProfileActionMenuStyles')) return;
    var style = document.createElement('style');
    style.id = 'dpProfileActionMenuStyles';
    style.textContent = ''
      + '.dp-master-card.dp-master-card--active,.dp-master-card.dp-master-card--active .dp-mc-inner,.dp-master-card.dp-master-card--active .dp-mc-header{overflow:visible!important;}'
      + '.dp-mc-action-wrap{position:relative;z-index:180;display:flex;align-items:flex-start;overflow:visible;pointer-events:auto;}'
      + '.dp-mc-menu-btn{min-width:46px!important;min-height:46px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;position:relative;z-index:82;pointer-events:auto!important;-webkit-tap-highlight-color:transparent;}'
      + '.dp-mc-action-menu{position:absolute;right:0;top:calc(100% + 10px);width:min(272px,calc(100vw - 28px));display:none;gap:8px;padding:10px;border-radius:8px;background:linear-gradient(145deg,rgba(8,13,32,.98),rgba(37,29,78,.96));border:1px solid rgba(255,215,0,.32);box-shadow:0 18px 46px rgba(0,0,0,.45),0 0 24px rgba(255,215,0,.12);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);pointer-events:auto;isolation:isolate;z-index:9999;overflow-y:auto;}'
      + '.dp-mc-action-wrap.is-open .dp-mc-action-menu{display:grid;}'
      + '.dp-mc-action-menu__item{width:100%;min-height:48px;border:1px solid rgba(255,255,255,.12);border-radius:8px;background:rgba(255,255,255,.06);color:#f8fafc;padding:12px 13px;text-align:left;font-size:.82rem;font-weight:900;line-height:1.25;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}'
      + '.dp-mc-action-menu__item span{font-size:.68rem;font-weight:800;color:rgba(226,232,240,.72);white-space:nowrap;}'
      + '.dp-mc-action-menu__item:active{transform:translateY(1px);}'
      + '.dp-mc-action-menu__item--danger{border-color:rgba(251,113,133,.42);background:rgba(127,29,29,.24);color:#fecdd3;}'
      + '.dp-mc-action-menu__item--danger span{color:#fbbf24;}'
      + '@media(max-width:768px){.dp-mc-action-wrap{z-index:220}.dp-mc-action-menu{top:calc(100% + 8px);width:min(284px,calc(100vw - 24px));padding:10px}.dp-mc-action-menu__item{min-height:54px;font-size:.88rem;}.dp-master-card,.dp-mc-inner,.dp-mc-header{overflow:visible!important;}}';
    document.head.appendChild(style);
  }

  function _dpCloseProfileMenu() {
    var wrap = document.querySelector('#dpMasterCard .dp-mc-action-wrap.is-open');
    if (!wrap) return;
    wrap.classList.remove('is-open');
    var btn = wrap.querySelector('.dp-mc-menu-btn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function _dpWasProfileMenuPointerRecentlyHandled(node) {
    var handledAt = 0;
    try {
      handledAt = node && node.getAttribute ? Number(node.getAttribute('data-dp-pointer-handled-at') || 0) : 0;
    } catch (_) {}
    return handledAt > 0 && Date.now() - handledAt < 700;
  }

  function _dpMarkProfileMenuPointerHandled(node) {
    var now = Date.now();
    _dpProfileMenuPointerHandledAt = now;
    try {
      if (node && node.setAttribute) node.setAttribute('data-dp-pointer-handled-at', String(now));
    } catch (_) {}
  }

  function _dpPositionProfileMenu(btn, wrap) {
    if (!btn || !wrap || !btn.getBoundingClientRect) return;
    var menu = wrap.querySelector('.dp-mc-action-menu');
    if (!menu) return;
    var rect = btn.getBoundingClientRect();
    var wrapRect = wrap.getBoundingClientRect ? wrap.getBoundingClientRect() : rect;
    var card = document.getElementById('dpMasterCard');
    var cardRect = card && card.getBoundingClientRect ? card.getBoundingClientRect() : null;
    var vw = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
    var width = Math.min(_isMobileViewport() ? 284 : 272, Math.max(220, vw - 24));
    var minLeft = Math.max(12, cardRect ? cardRect.left + 8 : 12);
    var maxRight = Math.min(vw - 12, cardRect ? cardRect.right - 8 : vw - 12);
    var desiredRight = Math.min(maxRight, Math.max(minLeft + width, wrapRect.right));
    var right = Math.round(wrapRect.right - desiredRight);
    menu.style.width = width + 'px';
    menu.style.right = right + 'px';
    menu.style.top = '';
    menu.style.left = '';
    menu.style.maxHeight = 'min(72vh, 360px)';
  }

  function _dpToggleProfileMenuFromButton(btn, event, source) {
    if (event && event.preventDefault) event.preventDefault();
    if (event && event.stopPropagation) event.stopPropagation();
    if (!_dpProfileMenuSyntheticEvent && event && event.type === 'click' && (Date.now() - _dpProfileMenuLastTouchAt < 700 || _dpWasProfileMenuPointerRecentlyHandled(btn))) return;
    if (!_dpProfileMenuSyntheticEvent && event && event.type === 'touchend' && _dpWasProfileMenuPointerRecentlyHandled(btn)) return;
    if (source === 'touch') _dpProfileMenuLastTouchAt = Date.now();
    var openSheet = btn && btn.closest('#dpListSheet.dp-sheet--open');
    if (openSheet) {
      var list = openSheet.querySelector('#dpListInner');
      if (list) {
        list.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        var choice = list.querySelector('button, [tabindex="0"]');
        if (choice) choice.focus({ preventScroll: true });
      }
      return;
    }
    _dpCloseProfileMenu();
    if (btn && btn.setAttribute) btn.setAttribute('aria-expanded', 'false');
    if (typeof window.dpOpenList === 'function') window.dpOpenList();
  }

  function _dpRunProfileMenuActionNode(node, event) {
    if (event && event.preventDefault) event.preventDefault();
    if (event && event.stopPropagation) event.stopPropagation();
    var item = node && node.closest ? node.closest('.dp-mc-action-menu__item') : null;
    if (!item) return;
    if (!_dpProfileMenuSyntheticEvent && event && (event.type === 'click' || event.type === 'touchend') && _dpWasProfileMenuPointerRecentlyHandled(item)) return;
    var action = String(item.getAttribute('data-dp-menu-action') || '').trim();
    var profileId = String(item.getAttribute('data-profile-id') || '').trim();
    _dpCloseProfileMenu();
    if (action === 'view' || action === 'list') {
      window.dpOpenList();
      return;
    }
    if (action === 'delete' && profileId) {
      window.dpDeleteProfile(profileId);
    }
  }

  function _dpBindMasterCardMenuEvents(root) {
    if (!root || !root.querySelector) return;
    var btn = root.querySelector('.dp-mc-menu-btn');
    if (btn && btn.getAttribute('data-dp-bound') !== '1') {
      btn.setAttribute('data-dp-bound', '1');
      btn.addEventListener('click', function(event) {
        _dpToggleProfileMenuFromButton(btn, event, 'click');
      });
      btn.addEventListener('touchend', function(event) {
        _dpToggleProfileMenuFromButton(btn, event, 'touch');
      }, { passive: false });
    }
    root.querySelectorAll('.dp-mc-action-menu__item').forEach(function(item) {
      if (item.getAttribute('data-dp-bound') === '1') return;
      item.setAttribute('data-dp-bound', '1');
      item.addEventListener('click', function(event) {
        _dpRunProfileMenuActionNode(item, event);
      });
      item.addEventListener('touchend', function(event) {
        _dpRunProfileMenuActionNode(item, event);
      }, { passive: false });
    });
    var loadBtn = root.querySelector('.dp-mc-load-btn');
    if (loadBtn && loadBtn.getAttribute('data-dp-bound') !== '1') {
      loadBtn.setAttribute('data-dp-bound', '1');
      loadBtn.addEventListener('click', function(event) {
        if (event && event.preventDefault) event.preventDefault();
        if (event && event.stopPropagation) event.stopPropagation();
        if (typeof window.dpLoadProfile === 'function') window.dpLoadProfile();
      });
    }
  }

  function _dpEnsureProfileDeleteGateStyles() {
    if (document.getElementById('dpProfileDeleteGateStyles')) return;
    var style = document.createElement('style');
    style.id = 'dpProfileDeleteGateStyles';
    style.textContent = ''
      + '.dp-delete-gate{position:fixed;inset:0;z-index:2147483200;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(5,8,18,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);}'
      + '.dp-delete-gate__panel{width:min(520px,calc(100vw - 28px));border-radius:8px;border:1px solid rgba(255,215,0,.42);background:linear-gradient(145deg,rgba(10,15,32,.98),rgba(37,29,78,.97) 52%,rgba(20,26,45,.98));box-shadow:0 28px 80px rgba(0,0,0,.58),0 0 28px rgba(255,215,0,.14);color:#fff7d6;overflow:hidden;}'
      + '.dp-delete-gate__head{display:grid;grid-template-columns:52px 1fr;gap:14px;align-items:center;padding:20px 18px 14px;border-bottom:1px solid rgba(255,215,0,.18);}'
      + '.dp-delete-gate__icon{width:48px;height:48px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:1px solid rgba(255,150,120,.58);background:rgba(180,65,50,.18);color:#ffd6c8;font-size:24px;font-weight:900;line-height:1;}'
      + '.dp-delete-gate__eyebrow{margin:0 0 5px;font-size:11px;font-weight:800;letter-spacing:0;color:#ffd700;}'
      + '.dp-delete-gate__title{margin:0;font-size:20px;line-height:1.26;font-weight:900;letter-spacing:0;color:#fff8dc;}'
      + '.dp-delete-gate__name{margin:6px 0 0;font-size:13px;line-height:1.45;color:rgba(255,248,220,.78);word-break:break-word;}'
      + '.dp-delete-gate__body{padding:14px 18px 18px;}'
      + '.dp-delete-gate__copy{margin:0 0 12px;font-size:13px;line-height:1.58;color:rgba(255,248,220,.86);}'
      + '.dp-delete-gate__warning{display:flex;gap:8px;align-items:flex-start;margin:0 0 14px;padding:10px 11px;border-left:3px solid rgba(255,150,120,.72);background:rgba(180,65,50,.12);color:#ffd9cf;font-size:12px;line-height:1.5;}'
      + '.dp-delete-gate__options{display:grid;grid-template-columns:1fr;gap:10px;margin:14px 0 10px;}'
      + '.dp-delete-gate__option{min-height:68px;border-radius:8px;border:1px solid rgba(255,215,0,.24);background:rgba(255,255,255,.07);color:#fff8dc;text-align:left;padding:11px 12px;cursor:pointer;transition:transform .16s ease,border-color .16s ease,background .16s ease;}'
      + '.dp-delete-gate__option:hover{transform:translateY(-1px);border-color:rgba(255,215,0,.58);background:rgba(255,215,0,.10);}'
      + '.dp-delete-gate__option:disabled{opacity:.55;cursor:wait;transform:none;}'
      + '.dp-delete-gate__option strong{display:block;font-size:14px;line-height:1.25;letter-spacing:0;}'
      + '.dp-delete-gate__option span{display:block;margin-top:5px;font-size:12px;line-height:1.35;color:rgba(255,248,220,.72);}'
      + '.dp-delete-gate__foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;}'
      + '.dp-delete-gate__status{min-height:20px;font-size:12px;line-height:1.35;color:rgba(255,248,220,.72);}'
      + '.dp-delete-gate__cancel{min-height:38px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#e5e7eb;padding:0 14px;cursor:pointer;}'
      + '.dp-delete-gate__cancel:hover{border-color:rgba(255,255,255,.35);background:rgba(255,255,255,.10);}'
      + '@media(max-width:520px){.dp-delete-gate{align-items:flex-end;padding:12px}.dp-delete-gate__panel{width:100%;}.dp-delete-gate__head{grid-template-columns:44px 1fr;padding:18px 14px 13px}.dp-delete-gate__icon{width:42px;height:42px;font-size:21px}.dp-delete-gate__title{font-size:18px}.dp-delete-gate__body{padding:13px 14px 16px}.dp-delete-gate__options{grid-template-columns:1fr}.dp-delete-gate__foot{align-items:stretch;flex-direction:column}.dp-delete-gate__cancel{width:100%;}}';
    document.head.appendChild(style);
  }

  function _dpOpenProfileDeleteGate(profile, profileId, requestId) {
    return new Promise(function(resolve) {
      _dpEnsureProfileDeleteGateStyles();
      var previous = document.getElementById('dpProfileDeleteGate');
      if (previous && typeof previous.__dpClose === 'function') previous.__dpClose(null);
      var overlay = document.createElement('div');
      overlay.id = 'dpProfileDeleteGate';
      overlay.className = 'dp-delete-gate';
      overlay.setAttribute('data-marker', DP_PROFILE_DELETE_GATE_MARKER);
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-labelledby', 'dpProfileDeleteGateTitle');

      var panel = document.createElement('div');
      panel.className = 'dp-delete-gate__panel';
      var head = document.createElement('div');
      head.className = 'dp-delete-gate__head';
      var icon = document.createElement('div');
      icon.className = 'dp-delete-gate__icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = '!';
      var titleWrap = document.createElement('div');
      var eyebrow = document.createElement('p');
      eyebrow.className = 'dp-delete-gate__eyebrow';
      eyebrow.textContent = 'PROFILE DELETE';
      var title = document.createElement('h2');
      title.id = 'dpProfileDeleteGateTitle';
      title.className = 'dp-delete-gate__title';
      title.textContent = '\uD504\uB85C\uD544 \uCE74\uB4DC \uC0AD\uC81C';
      var name = document.createElement('p');
      name.className = 'dp-delete-gate__name';
      name.textContent = String((profile && profile.name) || '\uC120\uD0DD\uD55C \uD504\uB85C\uD544') + ' \u00B7 ' + String(profileId || requestId || '');
      titleWrap.appendChild(eyebrow);
      titleWrap.appendChild(title);
      titleWrap.appendChild(name);
      head.appendChild(icon);
      head.appendChild(titleWrap);

      var body = document.createElement('div');
      body.className = 'dp-delete-gate__body';
      var copy = document.createElement('p');
      copy.className = 'dp-delete-gate__copy';
      copy.textContent = '이 카드로 결제한 결과는 보관함에 그대로 남습니다.';
      var warning = document.createElement('div');
      warning.className = 'dp-delete-gate__warning';
      warning.textContent = '\uC0AD\uC81C \uD6C4\uC5D0\uB294 \uBCF5\uAD6C\uD560 \uC218 \uC5C6\uC5B4\uC694. \uC0AD\uC81C\uD560 \uD504\uB85C\uD544\uC774 \uB9DE\uB294\uC9C0 \uD655\uC778\uD574 \uC8FC\uC138\uC694.';
      var options = document.createElement('div');
      options.className = 'dp-delete-gate__options';

      function buildOption(mode, label, detail) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dp-delete-gate__option dp-delete-gate__option--' + mode;
        btn.setAttribute('data-mode', mode);
        var strong = document.createElement('strong');
        strong.textContent = label;
        var span = document.createElement('span');
        span.textContent = detail;
        btn.appendChild(strong);
        btn.appendChild(span);
        return btn;
      }

      /* 2026-10-11: 삭제는 무료다. 결제 방식 선택 없이 확인 버튼 하나만 둔다. */
      var confirmBtn = buildOption('confirm', '프로필 삭제', '추가 결제 없이 삭제합니다');
      options.appendChild(confirmBtn);

      var foot = document.createElement('div');
      foot.className = 'dp-delete-gate__foot';
      var status = document.createElement('div');
      status.className = 'dp-delete-gate__status';
      status.textContent = '';
      var cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'dp-delete-gate__cancel';
      cancel.textContent = '\uCDE8\uC18C';
      foot.appendChild(status);
      foot.appendChild(cancel);
      body.appendChild(copy);
      body.appendChild(warning);
      body.appendChild(options);
      body.appendChild(foot);
      panel.appendChild(head);
      panel.appendChild(body);
      overlay.appendChild(panel);

      var settled = false;
      function done(value) {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKey);
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        resolve(value || null);
      }
      function onKey(event) {
        if (event && event.key === 'Escape') done(null);
      }
      function pick(mode) {
        confirmBtn.disabled = true;
        cancel.disabled = true;
        done(mode);
      }
      overlay.__dpClose = done;
      overlay.addEventListener('click', function(event) {
        if (event && event.target === overlay) done(null);
      });
      confirmBtn.addEventListener('click', function() { pick('confirm'); });
      cancel.addEventListener('click', function() { done(null); });
      document.addEventListener('keydown', onKey);
      document.body.appendChild(overlay);
      cancel.focus({ preventScroll: true });
    });
  }

  /* 2026-10-11: 삭제는 무료다. 확인만 받고 빈 증빙({})으로 진행한다. 정책 변경 전에 결제해 둔
     삭제 티켓이 남아 있으면 그 증빙을 그대로 실어 보낸다(서버는 무시하고 삭제만 수행한다). */
  async function _dpRunProfileDeleteGate(profile, profileId, requestId) {
    var pending = _dpProfileMutationTicket('delete', profileId);
    if (pending && pending.paymentContext) return pending.paymentContext;
    var choice = await _dpOpenProfileDeleteGate(profile, profileId, requestId);
    if (!choice) return null;
    return {};
  }

  /* 프로필 카드 추가·수정·삭제의 서버 요청 정본이다. 결제 직후 경로(dpSaveProfile·삭제 흐름)와
     리다이렉트 복귀 재개 핸들러가 **같은 요청**을 쓰도록 여기 한 곳에 둔다(원칙 6 — 같은 요청 조립을
     둘로 가르지 않는다). paymentContext 는 게이트가 준 결제 증빙이 그대로 실린다. */
  function _dpSendProfileMutation(mutationAction, profileId, requestId, profileData, paymentContext) {
    var pending = _dpProfileMutationTicket(mutationAction, profileId);
    if (!paymentContext && pending) paymentContext = pending.paymentContext;
    if (paymentContext) _dpProfileMutationTicket(mutationAction, profileId, { requestId: requestId, paymentContext: paymentContext });
    var isDelete = mutationAction === 'delete';
    var isUpdate = mutationAction === 'update';
    var url = (isDelete || isUpdate) ? '/api/profile/' + encodeURIComponent(profileId) : '/api/profile';
    var body = Object.assign({
      requestId: requestId,
      featureKey: PROFILE_CARD_MANAGE_FEATURE_KEY,
      actionType: isDelete ? 'delete' : (isUpdate ? 'profile_card_update' : 'create'),
      profileAction: mutationAction,
      action: mutationAction,
      profileId: profileId,
      selectedProfileId: profileId
    }, isDelete ? {} : { profile: profileData }, paymentContext || {});
    return _dpFetchJsonWithFallback(url, {
      method: isDelete ? 'DELETE' : (isUpdate ? 'PATCH' : 'POST'),
      credentials: 'include',
      cache: 'no-store',
      headers: _dpBuildAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body)
    }, {
      retryOn401: true,
      retryTransient: true,
      maxTransientRetries: 2,
      timeoutMs: _DP_FETCH_TIMEOUT_MS
    }).then(function(result) {
      if (result && result.ok) {
        _dpProfileMutationTicket(mutationAction, profileId, null);
        if (mutationAction === 'create') { try { sessionStorage.removeItem('cd_profile_create:' + _dpGetProfileScope()); } catch (_) {} }
      }
      return result;
    });
  }

  /* ── 결제 후 자동 재개(모바일 리다이렉트 복귀) ────────────────────────────
     프로필 카드는 서버 변경(POST/PATCH/DELETE)이 결제 뒤에 따라오는 유형이라, 리다이렉트로
     콜백이 죽으면 **돈만 나가고 카드는 그대로**다. 그래서 다른 기능처럼 화면만 다시 여는 것으로는
     부족하고, 결제 증빙을 실어 그 변경 요청을 다시 보내야 한다.
     🔴 서술자에는 원시값만 살아남는다(sanitizePaidResumeDescriptor) — 프로필 객체는 JSON 문자열로 싣는다.
     🔴 action 은 비운다. 이 파일은 셸에 항상 로드되고 복귀 처리기도 여기 있어 열 표면이 따로 없다. */
  var _DP_PROFILE_MANAGE_RESUME_KIND = 'profile-card-manage';

  function _dpBuildProfileManageResumeDescriptor(mutationAction, profileId, requestId, profileData) {
    var profileJson = '';
    if (mutationAction !== 'delete') {
      try { profileJson = JSON.stringify(profileData || {}); } catch (_profileJsonError) { profileJson = ''; }
    }
    return {
      kind: _DP_PROFILE_MANAGE_RESUME_KIND,
      action: '',
      args: {
        action: mutationAction,
        profileId: String(profileId || ''),
        requestId: String(requestId || ''),
        profileJson: profileJson
      }
    };
  }

  /* 정책 변경(2026-10-11) 전에 결제하고 모바일 복귀를 기다리던 요청만 이 경로로 들어온다.
     서버는 이제 결제를 요구하지 않으므로 증빙은 기록용으로만 실린다. */
  function _dpBuildProfileResumePaymentContext(grant, mutationAction, profileId, requestId) {
    var granted = (grant && typeof grant === 'object') ? grant : null;
    if (!granted) return null;
    var payload = (granted.payload && typeof granted.payload === 'object') ? granted.payload : {};
    var paymentId = String(granted.merchantUid || granted.requestId || requestId || '').trim();
    if (!paymentId) return null;
    var serviceKey = mutationAction === 'delete'
      ? 'profile_card_delete'
      : (mutationAction === 'update' ? 'profile_card_update' : 'profile_card_create');
    return {
      requestId: String(granted.requestId || requestId || ''),
      transactionId: paymentId,
      paymentId: paymentId,
      purchaseId: paymentId,
      paymentSettled: true,
      payment: payload,
      accessGrant: (payload.accessGrant && typeof payload.accessGrant === 'object') ? payload.accessGrant : {},
      consume: (payload.consume && typeof payload.consume === 'object') ? payload.consume : {},
      featureKey: PROFILE_CARD_MANAGE_FEATURE_KEY,
      profileId: profileId || '',
      actionType: serviceKey,
      profileAction: mutationAction
    };
  }

  function _dpRunProfileManageResume(descriptor, grant) {
    var args = (descriptor && descriptor.args && typeof descriptor.args === 'object') ? descriptor.args : {};
    /* 🔴 유효성 판정을 전역 상태 대입보다 **앞에** 둔다 — 되살릴 수 없는 서술자로 목록을 흔들지 않는다. */
    var rawAction = String(args.action || '').trim();
    var mutationAction = rawAction === 'delete' ? 'delete' : (rawAction === 'update' ? 'update' : 'create');
    var profileId = String(args.profileId || '').trim();
    var requestId = String(args.requestId || '').trim();
    if (!requestId) return false;
    if (mutationAction !== 'create' && !profileId) return false;
    var profileData = null;
    if (mutationAction !== 'delete') {
      try { profileData = JSON.parse(String(args.profileJson || '')); } catch (_profileParseError) { profileData = null; }
      if (!profileData || typeof profileData !== 'object') return false;
    }
    var paymentContext = _dpBuildProfileResumePaymentContext(grant, mutationAction, profileId, requestId);
    if (!paymentContext) return false;

    return _dpSendProfileMutation(mutationAction, profileId, requestId, profileData, paymentContext)
      .then(function(result) {
        var ok = !!(result && result.ok && !(result.data && result.data.ok === false));
        if (!ok) return false;
        var payload = (result.data && typeof result.data === 'object') ? result.data : {};
        if (payload.profilePolicySnapshot) _dpApplyProfilePolicySnapshot(payload.profilePolicySnapshot, 'profile_resume');
        if (mutationAction === 'delete') _dpClearPendingCurrentProfile(profileId);
        /* 낙관적 갱신을 재구성하지 않는다 — 복귀 문서는 결제 전 화면 상태를 잃었으므로
           서버 정본을 다시 받아 그리는 쪽이 어긋날 여지가 없다. */
        _dpLoadFromServer(function(loaded) {
          if (!loaded) return;
          var current = DPStorage.current();
          renderMasterCard(current);
          renderProfileList();
          broadcastProfileChange(current || null);
          _dpUpdateSaveBtn();
        });
        return true;
      })
      .catch(function(_profileResumeError) { return false; });
  }

  _dpRegisterPaidResumeHandler(_DP_PROFILE_MANAGE_RESUME_KIND, _dpRunProfileManageResume);

  /* ──────────────────────────────────────────
     5. UI — Master Destiny Card (상단 카드)
  ────────────────────────────────────────── */
  /* ═══════════════════════════════════════════════════════════════
     CDLevel · 프로필 카드 데일리 레벨 시스템
     - 로컬(localStorage)이 렌더 소스, 서버 /api/rpg/*는 동기화 레이어다.
       서버가 404/503이어도 카드의 레벨 스트립은 절대 사라지지 않는다.
     - 레벨 곡선은 worker/routes/rpg.js의 getExpToNextLevel()과 같은 식을 쓴다.
     - 진행도는 계정 단위다(프로필 카드별 아님). 카드를 추가·삭제해도 레벨은 유지된다.
     - 퀘스트는 사주에 의존하지 않는다. 프로필 카드가 없어도 동작한다.
  ═══════════════════════════════════════════════════════════════ */
  var CD_LEVEL_KEY = 'cd_level_v1';
  var CD_LEVEL_LEGACY_PREFIX = 'cd_rpg_local_progress_v20260617';
  /* 레벨 곡선은 서버(worker/routes/rpg.js)와 같은 식을 써야 로그인 전후로 레벨이 튀지 않는다.
     expToNext(n) = min(200 + 100 × (n-1), 1500) — 초반은 가파르고, 후반은 상한으로 만렙(99)을 열어둔다. */
  var CD_LEVEL_BASE_EXP = 200;
  var CD_LEVEL_GROWTH = 100;
  var CD_LEVEL_STEP_CAP = 1500;
  var CD_LEVEL_MAX = 99;
  // 곡선을 바꿀 때마다 올린다. 이전 곡선(레벨당 100 + 25×(n-1))으로 얻은 레벨을 보존하는 데 쓴다.
  var CD_LEVEL_CURVE_VERSION = 2;
  var CD_LEVEL_PREV_BASE_EXP = 100;
  var CD_LEVEL_PREV_GROWTH = 25;
  var CD_LEVEL_DAY_RETENTION = 14;
  var CD_LEVEL_SYNC_COOLDOWN_MS = 60000;
  /* 쿨다운을 무시할 만한 `cd:auth-changed` source. 부분 일치로 본다(로그인 경로마다 접두·접미가 다르다).
     여기 없는 source 도 동기화는 하되 쿨다운을 지킨다 — 목록을 좁게 두는 것이 안전한 이유다. */
  var CD_LEVEL_IDENTITY_SOURCES = ['login', 'logout', 'signup', 'signout', 'withdraw', 'oauth', 'session-restored'];
  var CD_LEVEL_ADOPT_CAP = 5000;
  var _cdLevelStore = null;
  var _cdLevelServer = null;
  var _cdLevelSyncAt = 0;
  var _cdLevelSyncPromise = null;
  var _cdLevelWriteFailed = false;
  /* 지급 종류별 EXP와 하루 한도. 서버 worker/routes/rpg.js의 화이트리스트와 같은 값을 쓴다.
     서버가 정본이고 여기 값은 낙관적 표시용이라, 어긋나면 서버 응답이 덮어쓴다. */
  var CD_LEVEL_AWARD = {
    checkin: { exp: 20, dailyLimit: 1 },
    quest:   { exp: 15, dailyLimit: 3 },
    paid:    { exp: 30, dailyLimit: 3 }
  };
  /* 레벨 마일스톤 월정석 보상표. 서버 worker/routes/rpg.js의 LEVEL_MONTHLY_CREDIT_REWARDS와
     같은 값이어야 하며, 값 일치는 scripts/verify-profile-card-level.mjs가 행 단위로 강제한다.
     서버에 물어보지 않아도(비로그인·오프라인·503) "다음 보상"을 그릴 수 있어야 해서 사본을 둔다 —
     레벨 곡선 상수를 이중으로 두는 것과 같은 이유다. 실제 지급 판단은 언제나 서버가 한다.
     payments/krw = 그 단계를 받는 데 필요한 누적 현금 결제 횟수·금액(단계가 올라갈수록 함께 오른다). */
  var CD_LEVEL_REWARD_TABLE = [
    { level: 5,  credits: 500,  payments: 1,  krw: 3000 },
    { level: 10, credits: 500,  payments: 2,  krw: 8000 },
    { level: 20, credits: 700,  payments: 4,  krw: 20000 },
    { level: 30, credits: 800,  payments: 6,  krw: 35000 },
    { level: 50, credits: 1000, payments: 10, krw: 60000 },
    { level: 70, credits: 1500, payments: 15, krw: 100000 },
    { level: 99, credits: 5000, payments: 30, krw: 200000 }
  ];
  // 월정석 1개 = 10원 (KRW_PER_COIN 100 ÷ MEMBERSHIP_CREDIT_PER_COIN 10)
  var CD_LEVEL_REWARD_KRW_PER_CREDIT = 10;
  // 지급된 월정석의 수명. worker/lib/monthly-credit-lots.js의 MONTHLY_CREDIT_TTL_MS와 같다.
  var CD_LEVEL_REWARD_EXPIRE_DAYS = 30;

  /* 날짜 시드로 매일 3개를 고른다. 사주 무관한 생활 행동이라 프로필이 없어도 성립한다. */
  var CD_LEVEL_QUEST_POOL = [
    { id: 'water',    icon: '💧', text: '물 한 잔으로 하루 시작하기' },
    { id: 'walk',     icon: '🚶', text: '10분 이상 걷거나 스트레칭하기' },
    { id: 'tidy',     icon: '🧹', text: '책상 위 한 곳만 5분 정리하기' },
    { id: 'gratitude',icon: '📝', text: '오늘 감사한 일 하나 적어두기' },
    { id: 'contact',  icon: '💬', text: '가까운 사람에게 먼저 안부 보내기' },
    { id: 'frog',     icon: '🐸', text: '가장 미루던 일 하나를 먼저 끝내기' },
    { id: 'breath',   icon: '🫁', text: '숨 고르기 5분 — 천천히 들이쉬고 내쉬기' },
    { id: 'learn',    icon: '📖', text: '새로 알게 된 것 하나를 기록하기' },
    { id: 'budget',   icon: '📊', text: '오늘 지출 한 번 훑어보기' },
    { id: 'green',    icon: '🥗', text: '채소 한 가지를 오늘 식사에 넣기' },
    { id: 'declutter',icon: '🗑️', text: '안 쓰는 파일이나 물건 하나 비우기' },
    { id: 'sleep',    icon: '😴', text: '잘 시간 30분 전에 화면 내려놓기' }
  ];

  function _cdLevelExpToNext(level) {
    var safe = Math.max(1, Number(level) || 1);
    return Math.min(CD_LEVEL_BASE_EXP + (safe - 1) * CD_LEVEL_GROWTH, CD_LEVEL_STEP_CAP);
  }

  /* 누적 EXP → 레벨 상태. 서버 calculateLevelState()와 결과가 일치해야 한다. */
  function _cdLevelState(totalExp) {
    var remaining = Math.max(0, Number(totalExp) || 0);
    var level = 1;
    while (level < CD_LEVEL_MAX && remaining >= _cdLevelExpToNext(level)) {
      remaining -= _cdLevelExpToNext(level);
      level += 1;
    }
    // 만렙에서는 바를 가득 찬 상태로 둔다(다음 레벨이 없다).
    if (level >= CD_LEVEL_MAX) {
      level = CD_LEVEL_MAX;
      remaining = Math.min(remaining, _cdLevelExpToNext(CD_LEVEL_MAX));
    }
    return {
      currentLevel: level,
      totalExp: Math.max(0, Number(totalExp) || 0),
      currentLevelExp: remaining,
      nextLevelExp: _cdLevelExpToNext(level)
    };
  }

  /* 해당 레벨에 막 도달하는 최소 누적 EXP. 로컬(레벨당 100 고정) 진행분을
     서버 곡선으로 옮길 때 레벨이 내려가 보이지 않도록 환산하는 데 쓴다. */
  function _cdLevelMinExpForLevel(level) {
    var target = Math.max(1, Number(level) || 1);
    var sum = 0;
    for (var i = 1; i < target; i += 1) sum += _cdLevelExpToNext(i);
    return sum;
  }

  function _cdLevelKstDate(offsetDays) {
    var shift = (Number(offsetDays) || 0) * 24 * 60 * 60 * 1000;
    var d = new Date(Date.now() + 9 * 60 * 60 * 1000 + shift);
    return d.getUTCFullYear() + '.'
      + String(d.getUTCMonth() + 1).padStart(2, '0') + '.'
      + String(d.getUTCDate()).padStart(2, '0');
  }

  function _cdLevelEmptyStore() {
    return {
      v: 1,
      totalExp: 0,
      streakDays: 0,
      longestStreakDays: 0,
      lastCheckinDate: '',
      lastSyncedDate: '',
      days: {},
      /* 오늘의 퀘스트 세트. 홈 카드와 사주 RPG 시트가 같은 하루 3칸 버킷을 나눠 쓰므로
         목록 자체도 한 곳에 고정해야 한다. 예전에는 인메모리 변수라 새로고침하면 사라졌고,
         두 화면이 서로 다른 questId 를 들고 같은 버킷을 쳐서 완료가 조용히 무시됐다. */
      questSet: null,
      adopted: false,
      legacyMerged: false,
      curveVersion: CD_LEVEL_CURVE_VERSION
    };
  }

  /* 저장된 퀘스트 세트는 그날 하루만 유효하다. 날짜가 넘어갔으면 버려서 새로 뽑게 한다. */
  function _cdLevelNormalizeQuestSet(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (String(raw.dateKey || '') !== _cdLevelKstDate(0)) return null;
    var quests = (Array.isArray(raw.quests) ? raw.quests : []).map(function(quest) {
      return {
        id: String((quest && quest.id) || ''),
        icon: String((quest && quest.icon) || '✦'),
        text: String((quest && quest.text) || '')
      };
    }).filter(function(quest) { return quest.id && quest.text; });
    if (!quests.length) return null;
    return {
      dateKey: String(raw.dateKey),
      source: raw.source === 'saju' ? 'saju' : 'generic',
      quests: quests
    };
  }

  function _cdLevelNormalizeStore(raw) {
    var store = _cdLevelEmptyStore();
    if (!raw || typeof raw !== 'object') return store;
    store.totalExp = Math.max(0, Number(raw.totalExp) || 0);
    store.streakDays = Math.max(0, Number(raw.streakDays) || 0);
    store.longestStreakDays = Math.max(store.streakDays, Number(raw.longestStreakDays) || 0);
    store.lastCheckinDate = String(raw.lastCheckinDate || '');
    store.lastSyncedDate = String(raw.lastSyncedDate || '');
    store.adopted = !!raw.adopted;
    store.legacyMerged = !!raw.legacyMerged;
    store.curveVersion = Math.max(0, Number(raw.curveVersion) || 0);
    /* 곡선이 바뀌면 같은 누적 EXP 가 더 낮은 레벨로 읽힌다. 눈앞에서 레벨이 내려가는 건
       사용자 입장에서 손해이므로, 이전 곡선으로 계산한 레벨을 유지하는 최소 EXP 로 한 번만 올린다.
       (EXP 를 깎는 방향으로는 절대 움직이지 않는다.) */
    if (store.curveVersion < CD_LEVEL_CURVE_VERSION && store.totalExp > 0) {
      var priorLevel = 1;
      var left = store.totalExp;
      while (priorLevel < CD_LEVEL_MAX) {
        var step = CD_LEVEL_PREV_BASE_EXP + (priorLevel - 1) * CD_LEVEL_PREV_GROWTH;
        if (left < step) break;
        left -= step;
        priorLevel += 1;
      }
      store.totalExp = Math.max(store.totalExp, _cdLevelMinExpForLevel(priorLevel));
    }
    store.curveVersion = CD_LEVEL_CURVE_VERSION;
    if (raw.days && typeof raw.days === 'object') {
      /* 날짜 항목이 무한히 쌓이면 localStorage 쿼터를 밀어내므로 최근분만 남긴다. */
      var keys = Object.keys(raw.days).sort().slice(-CD_LEVEL_DAY_RETENTION);
      for (var i = 0; i < keys.length; i += 1) {
        var day = raw.days[keys[i]];
        if (!day || typeof day !== 'object') continue;
        store.days[keys[i]] = {
          checkin: !!day.checkin,
          quests: Array.isArray(day.quests) ? day.quests.map(String) : [],
          paid: Array.isArray(day.paid) ? day.paid.map(String) : []
        };
      }
    }
    store.questSet = _cdLevelNormalizeQuestSet(raw.questSet);
    return store;
  }

  /* 예전 사주 RPG가 프로필별로 남긴 진행분을 계정 단위로 한 번만 흡수한다.
     여러 프로필에 흩어져 있으면 합산이 아니라 최댓값을 쓴다(과다 지급 방지). */
  function _cdLevelMergeLegacy(store) {
    if (store.legacyMerged) return store;
    store.legacyMerged = true;
    try {
      if (!window.localStorage) return store;
      var bestExp = 0;
      var bestStreak = 0;
      for (var i = 0; i < localStorage.length; i += 1) {
        var key = localStorage.key(i) || '';
        if (key.indexOf(CD_LEVEL_LEGACY_PREFIX) !== 0) continue;
        var legacy = JSON.parse(localStorage.getItem(key) || 'null');
        if (!legacy || typeof legacy !== 'object') continue;
        bestExp = Math.max(bestExp, Number(legacy.totalExp) || 0);
        bestStreak = Math.max(bestStreak, Number(legacy.longestStreakDays) || 0);
      }
      if (bestExp > 0) {
        /* 예전 곡선은 레벨당 100 고정이었다. 같은 레벨을 유지하는 최소 EXP로 환산한다. */
        var legacyLevel = Math.floor(bestExp / 100) + 1;
        store.totalExp = Math.max(store.totalExp, _cdLevelMinExpForLevel(legacyLevel));
      }
      store.longestStreakDays = Math.max(store.longestStreakDays, bestStreak);
    } catch (e) {}
    return store;
  }

  function _cdLevelRead() {
    if (_cdLevelStore) return _cdLevelStore;
    var parsed = null;
    try {
      parsed = window.localStorage ? JSON.parse(localStorage.getItem(CD_LEVEL_KEY) || 'null') : null;
    } catch (e) {
      parsed = null;
    }
    var fresh = !parsed;
    _cdLevelStore = _cdLevelNormalizeStore(parsed);
    if (fresh) {
      _cdLevelMergeLegacy(_cdLevelStore);
      _cdLevelWrite(_cdLevelStore);
    }
    return _cdLevelStore;
  }

  /* 쓰기 실패(사파리 프라이빗 모드·쿼터 초과)를 조용히 삼키지 않는다.
     호출부가 성공 여부를 보고 사용자에게 알릴 수 있어야 한다. */
  function _cdLevelWrite(store) {
    _cdLevelStore = store;
    try {
      if (!window.localStorage) return false;
      localStorage.setItem(CD_LEVEL_KEY, JSON.stringify(store));
      _cdLevelWriteFailed = false;
      return true;
    } catch (e) {
      _cdLevelWriteFailed = true;
      return false;
    }
  }

  function _cdLevelDay(store, dateKey) {
    if (!store.days[dateKey]) store.days[dateKey] = { checkin: false, quests: [], paid: [] };
    return store.days[dateKey];
  }

  function _cdLevelHash(text) {
    var h = 0;
    var str = String(text || '');
    for (var i = 0; i < str.length; i += 1) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return Math.abs(h);
  }

  /* 사주 RPG 시트는 오행 기반으로 개인화된 퀘스트를 만든다. 그쪽이 열려 있으면 그 목록을
     카드에도 그대로 쓴다 — 두 화면이 다른 퀘스트를 보여주면 같은 하루치 EXP 예산을 두고
     서로 어긋나기 때문이다.
     🔴 저장은 반드시 localStorage 여야 한다. 예전에는 인메모리 변수 하나였고, 새로고침하면
     시트가 만든 목록이 사라져 홈 카드는 일반 퀘스트(water/walk/…)로 되돌아갔다. 그 상태에서
     홈에서 3개를 채우면 시트의 questId(daily-날짜-wq1 …)는 버킷 어디에도 없는데 칸은 꽉 차서,
     [완료] 를 눌러도 changed:false 로 조용히 무시됐다(EXP도 에러도 없음). */
  function _cdLevelPublishQuests(list) {
    if (!Array.isArray(list) || !list.length) return;
    var normalized = list.slice(0, CD_LEVEL_AWARD.quest.dailyLimit).map(function(quest) {
      return {
        id: String(quest.questId || quest.id || ''),
        icon: String(quest.icon || '✦'),
        text: String(quest.text || '')
      };
    }).filter(function(quest) { return quest.id && quest.text; });
    if (!normalized.length) return;

    var store = _cdLevelRead();
    var dateKey = _cdLevelKstDate(0);
    var current = _cdLevelActiveQuestSet(store);
    /* 같은 날 사주 세트가 이미 자리를 잡았으면 그대로 둔다. 프로필 카드를 바꿔 시트가 다른
       목록을 만들어도 저장된 세트가 이긴다 — 하루 중 ID 가 두 번 갈리면 완료 기록이 어느
       쪽에도 붙지 못한다. */
    if (current && current.source === 'saju') return;

    if (current) {
      /* 홈 카드가 먼저 그린 일반 세트를 사주 세트로 승격한다. 이미 완료한 항목은 자리(index)
         기준으로 새 ID 에 옮겨 붙여, 개인화를 살리면서도 오늘 쌓은 진행을 잃지 않게 한다. */
      var day = _cdLevelDay(store, dateKey);
      var oldIds = current.quests.map(function(quest) { return quest.id; });
      var remapped = [];
      for (var i = 0; i < day.quests.length; i += 1) {
        var slot = oldIds.indexOf(String(day.quests[i]));
        var moved = slot >= 0 ? normalized[slot] : null;
        var nextId = moved ? moved.id : String(day.quests[i]);
        if (remapped.indexOf(nextId) < 0) remapped.push(nextId);
      }
      day.quests = remapped;
    }
    store.questSet = { dateKey: dateKey, source: 'saju', quests: normalized };
    _cdLevelWrite(store);
  }

  /* 오늘 것이 아닌 세트는 없는 것으로 친다. 날짜 검사를 파싱 시점에만 하면, 탭을 열어 둔 채
     KST 자정을 넘겼을 때 메모리에 남은 어제 목록이 계속 나온다(완료 버킷만 초기화돼 어긋난다). */
  function _cdLevelActiveQuestSet(store) {
    var set = store.questSet;
    if (!set || !set.quests.length) return null;
    if (set.dateKey !== _cdLevelKstDate(0)) return null;
    return set;
  }

  function _cdLevelTodayQuests() {
    var store = _cdLevelRead();
    var active = _cdLevelActiveQuestSet(store);
    if (active) return active.quests;
    var dateKey = _cdLevelKstDate(0);
    var picked = [];
    var used = {};
    var cursor = _cdLevelHash(dateKey);
    while (picked.length < CD_LEVEL_AWARD.quest.dailyLimit && picked.length < CD_LEVEL_QUEST_POOL.length) {
      var idx = cursor % CD_LEVEL_QUEST_POOL.length;
      if (!used[idx]) {
        used[idx] = true;
        picked.push(CD_LEVEL_QUEST_POOL[idx]);
      }
      cursor += 7;
    }
    /* 처음 그리는 화면이 그날의 세트를 확정한다. 시트가 나중에 열리면 위 publishQuests 가
       사주 세트로 승격하면서 완료 기록을 함께 옮긴다. */
    store.questSet = {
      dateKey: dateKey,
      source: 'generic',
      quests: picked.map(function(quest) {
        return { id: String(quest.id), icon: String(quest.icon), text: String(quest.text) };
      })
    };
    _cdLevelWrite(store);
    return store.questSet.quests;
  }

  /* 서버가 알려준 수령 상태(있으면). 없으면 레벨만 보고 낙관적으로 그린다 —
     이 값은 안내용이고 실제 지급 판정은 서버가 한다. */
  var _cdLevelRewardStatus = null;

  function _cdLevelGrantedRewardSet() {
    var set = {};
    var list = (_cdLevelRewardStatus && _cdLevelRewardStatus.grantedLevels) || [];
    for (var i = 0; i < list.length; i += 1) set[Number(list[i])] = true;
    return set;
  }

  /* 아직 못 받은 첫 마일스톤. 전부 받았거나 표를 다 지났으면 null. */
  function _cdLevelNextReward(level) {
    var granted = _cdLevelGrantedRewardSet();
    for (var i = 0; i < CD_LEVEL_REWARD_TABLE.length; i += 1) {
      var row = CD_LEVEL_REWARD_TABLE[i];
      if (!granted[row.level] && row.level > level) return row;
    }
    return null;
  }

  /* 카드 렌더에 필요한 값 전부. 네트워크를 타지 않으므로 항상 즉시 반환된다. */
  function _cdLevelSnapshot() {
    var store = _cdLevelRead();
    var dateKey = _cdLevelKstDate(0);
    var day = store.days[dateKey] || { checkin: false, quests: [], paid: [] };
    var state = _cdLevelState(store.totalExp);
    return {
      currentLevel: state.currentLevel,
      totalExp: state.totalExp,
      currentLevelExp: state.currentLevelExp,
      nextLevelExp: state.nextLevelExp,
      streakDays: store.streakDays,
      longestStreakDays: store.longestStreakDays,
      checkedInToday: !!day.checkin,
      completedQuestIds: (day.quests || []).slice(),
      quests: _cdLevelTodayQuests(),
      synced: !!_cdLevelServer,
      loggedIn: _dpIsLoggedInScope(),
      writeFailed: _cdLevelWriteFailed,
      nextReward: _cdLevelNextReward(state.currentLevel)
    };
  }

  /* 로컬에 먼저 반영하고(=낙관적) 서버에는 뒤따라 알린다.
     서버가 실패해도 사용자 진행은 로컬에 남고, 다음 sync에서 서버값이 정본이 된다. */
  function _cdLevelAward(kind, key, opts) {
    var rule = CD_LEVEL_AWARD[kind];
    /* 왜 안 올랐는지를 호출부가 알아야 사용자에게 설명할 수 있다. 예전에는 이유 없이
       changed:false 만 돌려줘서, 하루 한도를 다 쓴 경우와 중복 클릭이 구분되지 않았고
       화면은 아무 반응 없이 그대로 다시 그려졌다. 기존 필드는 그대로 두고 reason 만 더한다. */
    if (!rule) return { changed: false, reason: 'unknown-kind' };
    var store = _cdLevelRead();
    var dateKey = _cdLevelKstDate(0);
    var day = _cdLevelDay(store, dateKey);
    var beforeLevel = _cdLevelState(store.totalExp).currentLevel;
    var safeKey = String(key || '');
    var changed = false;
    var reason = '';

    if (kind === 'checkin') {
      if (day.checkin) {
        reason = 'duplicate';
      } else {
        day.checkin = true;
        var yesterday = _cdLevelKstDate(-1);
        store.streakDays = store.lastCheckinDate === yesterday ? store.streakDays + 1 : 1;
        store.longestStreakDays = Math.max(store.longestStreakDays, store.streakDays);
        store.lastCheckinDate = dateKey;
        store.totalExp += rule.exp;
        changed = true;
      }
    } else {
      var bucket = kind === 'paid' ? day.paid : day.quests;
      if (bucket.indexOf(safeKey) >= 0) {
        reason = 'duplicate';
      } else if (bucket.length >= rule.dailyLimit) {
        reason = 'daily-cap';
      } else {
        bucket.push(safeKey);
        store.totalExp += rule.exp;
        changed = true;
      }
    }

    if (!changed) return { changed: false, reason: reason };

    var written = _cdLevelWrite(store);
    var afterLevel = _cdLevelState(store.totalExp).currentLevel;
    /* opts.deferPost 는 부팅 경로만 쓴다. 부팅 폭풍(auth·profile·access-state·subscription)이
       Mongo admission 을 가장 심하게 먹는 그 순간에 쓰기를 하나 더 얹지 않기 위해서다. 게다가
       레벨업이 걸리면 이 POST 는 서버에서 Payment.find 와 월정석 정산까지 끌고 가는데, 그 순간이
       사용자가 결제창을 여는 순간과 겹친다.
       인자를 안 주는 기존 호출부(quest·paid, React 브리지 포함)는 종전대로 즉시 발송한다. */
    var postKey = safeKey || dateKey;
    var post = function() { return _cdLevelPostAward(kind, postKey); };
    if (!opts || !opts.deferPost) post();
    return {
      changed: true,
      written: written,
      leveledUp: afterLevel > beforeLevel,
      level: afterLevel,
      gainedExp: rule.exp,
      post: (opts && opts.deferPost) ? post : null
    };
  }

  function _cdLevelPostAward(kind, key) {
    if (!_dpIsLoggedInScope()) return Promise.resolve(null);
    return _dpFetchJsonWithFallback('/api/rpg/award', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: kind, key: key })
    }, { timeoutMs: 8000 }).then(function(res) {
      var data = (res && res.ok && res.data) ? res.data : null;
      if (data && data.progress) _cdLevelApplyServer(data.progress);
      /* 서버는 예전부터 leveledUp·monthlyCreditGrants 를 실어 보냈는데 여기서 통째로 버려서,
         월정석이 실제로 지급돼도 화면에는 아무 일도 일어나지 않았다. */
      if (data) {
        var grants = Array.isArray(data.monthlyCreditGrants) ? data.monthlyCreditGrants : [];
        if (grants.length) _cdLevelRewardStatus = null; // 다음 시트 열람에서 서버 상태를 다시 받는다
        if (grants.length || data.leveledUp === true) {
          _dpCelebrateLevelUp({
            level: (data.progress && Number(data.progress.currentLevel)) || _cdLevelSnapshot().currentLevel,
            grants: grants
          });
        }
        _dpRefreshLevelStrip();
      }
      return res;
    }).catch(function() { return null; });
  }

  /* 서버가 정본이다. 다만 로컬이 앞서 있으면(오프라인 중 적립) 큰 쪽을 남긴다. */
  function _cdLevelApplyServer(progress) {
    if (!progress || typeof progress !== 'object') return;
    _cdLevelServer = progress;
    var store = _cdLevelRead();
    store.totalExp = Math.max(store.totalExp, Math.max(0, Number(progress.totalExp) || 0));
    store.streakDays = Math.max(store.streakDays, Math.max(0, Number(progress.streakDays) || 0));
    store.longestStreakDays = Math.max(store.longestStreakDays, Math.max(0, Number(progress.longestStreakDays) || 0));
    _cdLevelWrite(store);
  }

  /* 로그인 계정에 로컬 진행분을 한 번만 넘긴다. 서버가 rewardLog로 1회성을 보장하므로
     여기 플래그는 불필요한 왕복을 줄이는 용도일 뿐이다. */
  function _cdLevelAdopt() {
    var store = _cdLevelRead();
    if (store.adopted || !_dpIsLoggedInScope() || store.totalExp <= 0) return Promise.resolve(null);
    return _dpFetchJsonWithFallback('/api/rpg/adopt', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        localTotalExp: Math.min(store.totalExp, CD_LEVEL_ADOPT_CAP),
        localStreakDays: store.streakDays,
        localLongestStreakDays: store.longestStreakDays
      })
    }, { timeoutMs: 8000 }).then(function(res) {
      // 🔴 res.ok 는 **HTTP 상태**다(_dpFetchJsonWithFallback: `ok: response.ok && !looksHtml`).
      // 서버는 DB 일시 장애를 503 이 아니라 200 + {ok:false, degraded:true} 로 돌려주므로
      // (worker/routes/rpg.js — /progress 와 같은 형태), HTTP 200 만 보고 adopted 를 찍으면
      // 실제로는 이관되지 않은 로컬 EXP 를 **영영 못 넘긴다**. 본문 ok 까지 함께 본다.
      if (res && res.ok && res.data && res.data.ok !== false) {
        store.adopted = true;
        _cdLevelWrite(store);
        if (res.data.progress) _cdLevelApplyServer(res.data.progress);
      }
      return res;
    }).catch(function() { return null; });
  }

  /* 메인 홈은 트래픽이 가장 높은 화면이라 여기서 서버를 자주 부르면 그 자체가 부하가 된다.
     그래서 세 겹으로 막는다 — in-flight 병합, 60초 쿨다운, 그리고 같은 날 이미 맞췄으면 스킵.
     renderMasterCard()가 프로필 저장·전환·삭제마다 다시 불리는 것도 이 가드가 흡수한다.
     읽는 값은 누적 EXP·스트릭 셋뿐이라 /status가 아니라 경량 /progress를 쓴다.

     🔴 adopt 는 opts.adopt === true 일 때만 붙인다 — 홈 진입(idle)에서는 부르지 않는다.
     /progress 는 서버 캐시 5초 + 실패 시 degraded 200 이라 싼 호출이지만, POST /api/rpg/adopt 는
     캐시가 없고 인덱스 init 을 포함해 Mongo 4~5 왕복을 한다. 홈은 트래픽이 가장 높은 화면이라
     그 무게가 콜드 아이솔레이트에서 공유 admission 레인을 포화시키는 팬아웃의 일부였다.
     로컬 EXP 는 _cdLevelRead() 에 그대로 남고 store.adopted 플래그와 서버 rewardLog 가 1회성을
     보장하므로, 레벨 UI 를 실제로 여는 시점까지 미뤄도 손실이 없다. */
  function _cdLevelSync(options) {
    var opts = options || {};
    if (!_dpIsLoggedInScope()) return Promise.resolve(null);
    if (_cdLevelSyncPromise) return _cdLevelSyncPromise;
    if (!opts.force) {
      if (Date.now() - _cdLevelSyncAt < CD_LEVEL_SYNC_COOLDOWN_MS) return Promise.resolve(null);
      if (_cdLevelRead().lastSyncedDate === _cdLevelKstDate(0)) return Promise.resolve(null);
    }
    _cdLevelSyncAt = Date.now();
    var adoptStep = opts.adopt === true ? _cdLevelAdopt() : Promise.resolve(null);
    _cdLevelSyncPromise = adoptStep.then(function() {
      return _dpFetchJsonWithFallback('/api/rpg/progress', { method: 'GET' }, { timeoutMs: 8000 });
    }).then(function(res) {
      if (res && res.ok && res.data && res.data.progress) {
        _cdLevelApplyServer(res.data.progress);
        var store = _cdLevelRead();
        store.lastSyncedDate = _cdLevelKstDate(0);
        _cdLevelWrite(store);
      }
      return res;
    }).catch(function() {
      return null;
    }).then(function(res) {
      _cdLevelSyncPromise = null;
      return res;
    });
    return _cdLevelSyncPromise;
  }

  /* 첫 페인트를 밀어내지 않도록 한가할 때로 미룬다(runVersionProbe와 같은 방식). */
  function _cdLevelSyncWhenIdle(pendingPost) {
    /* 🔴 pendingPost 가 있으면 sync **앞에 직렬로** 돌린다. 동시에 쏘면 부팅 직후 admission
       슬롯을 두 개 잡고, 순서도 award → progress 가 맞다(적립 전 상태를 먼저 읽어 오면 화면이
       한 박자 옛 값을 보여 준다). 실패해도 sync 는 그대로 진행한다 — 로컬 적립은 이미 끝났고
       서버 병합이 Math.max 라 다음 부팅에서 따라잡는다.
       🔴 새 지연 장치를 만들지 않는다. 이미 있는 idle 콜백 안으로 들어갈 뿐이다. */
    var run = function() {
      var first = typeof pendingPost === 'function'
        ? Promise.resolve().then(pendingPost).catch(function() { return null; })
        : Promise.resolve(null);
      first.then(function() {
        return _cdLevelSync().then(function(res) { if (res) _dpRefreshLevelStrip(); });
      });
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 4000 });
    } else {
      setTimeout(run, 1500);
    }
  }

  window.CDLevel = {
    snapshot: _cdLevelSnapshot,
    levelState: _cdLevelState,
    expToNext: _cdLevelExpToNext,
    minExpForLevel: _cdLevelMinExpForLevel,
    kstDate: _cdLevelKstDate,
    award: _cdLevelAward,
    sync: _cdLevelSync,
    publishQuests: _cdLevelPublishQuests,
    /* EXP 액수·하루 한도의 표시 정본. 다른 화면이 15/3 을 하드코딩하면 서버 규칙이 바뀔 때
       화면에 적힌 숫자와 실제 지급이 어긋난다(사주 RPG 시트가 실제로 그랬다). */
    awardRules: CD_LEVEL_AWARD,
    rewardTable: CD_LEVEL_REWARD_TABLE,
    maxLevel: CD_LEVEL_MAX,
    buildStrip: function() { return _dpBuildLevelStrip(); },
    // 보상 안내·연출은 순수 표시 계층이다(지급은 서버만 한다). 다른 화면에서도 같은 안내를 열 수 있게 노출한다.
    openRewardSheet: function() { return _dpOpenLevelRewardSheet(); },
    celebrate: function(options) { return _dpCelebrateLevelUp(options); }
  };

  /* ── 프로필 카드 레벨 스트립 UI ── */
  var DP_LEVEL_MARKER = 'profile-card-level-v20260721';
  var _dpLevelQuestsOpen = false;
  var _dpLevelBootDone = false;

  function _dpEnsureLevelStyles() {
    if (document.getElementById('dpLevelStyles')) return;
    var style = document.createElement('style');
    style.id = 'dpLevelStyles';
    style.textContent = ''
      + '.dp-lvl{margin-top:14px;padding:12px 13px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(255,215,0,.22);}'
      + '.dp-lvl__top{display:flex;align-items:center;justify-content:space-between;gap:8px;}'
      + '.dp-lvl__badge{display:inline-flex;align-items:center;gap:5px;font-size:.78rem;font-weight:900;color:#FFD700;letter-spacing:.02em;}'
      + '.dp-lvl__streak{font-size:.7rem;font-weight:800;color:rgba(255,235,180,.86);}'
      + '.dp-lvl__bar{position:relative;height:8px;margin-top:9px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden;}'
      /* 레이아웃을 다시 잡지 않도록 width가 아니라 scaleX로 채운다. */
      + '.dp-lvl__fill{display:block;width:100%;height:100%;border-radius:999px;background:linear-gradient(90deg,#FFD700,#ffb347);transform-origin:left center;transition:transform .45s ease;}'
      + '.dp-lvl__meta{margin-top:6px;font-size:.68rem;font-weight:700;color:rgba(226,232,240,.76);}'
      + '.dp-lvl__toggle{width:100%;min-height:44px;margin-top:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 12px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(255,255,255,.06);color:#f8fafc;font-size:.76rem;font-weight:800;cursor:pointer;touch-action:manipulation;}'
      + '.dp-lvl__toggle b{color:#FFD700;}'
      + '.dp-lvl__chev{transition:transform .25s ease;}'
      + '.dp-lvl__toggle[aria-expanded="true"] .dp-lvl__chev{transform:rotate(180deg);}'
      + '.dp-lvl__quests{display:grid;gap:7px;margin-top:9px;}'
      + '.dp-lvl__quest{width:100%;min-height:44px;display:flex;align-items:center;gap:9px;padding:9px 11px;border:1px solid rgba(255,255,255,.13);border-radius:10px;background:rgba(255,255,255,.05);color:#e8edf7;font-size:.76rem;font-weight:700;line-height:1.35;text-align:left;cursor:pointer;touch-action:manipulation;}'
      + '.dp-lvl__quest[aria-pressed="true"]{border-color:rgba(255,215,0,.44);background:rgba(255,215,0,.12);color:#ffe9a8;text-decoration:line-through;text-decoration-color:rgba(255,215,0,.5);cursor:default;}'
      + '.dp-lvl__quest-exp{margin-left:auto;flex-shrink:0;font-size:.66rem;font-weight:900;color:#FFD700;}'
      + '.dp-lvl__note{margin-top:9px;font-size:.66rem;line-height:1.5;color:rgba(203,213,225,.72);}'
      + '.dp-lvl__note--warn{color:#fca5a5;}'
      /* 보상 요약 1줄. 달빛(월정석) 계열로 골드 EXP 바와 역할을 구분한다. */
      + '.dp-lvl__reward{width:100%;min-height:44px;margin-top:9px;display:flex;align-items:center;gap:8px;padding:0 11px;border:1px solid rgba(196,181,253,.34);border-radius:10px;background:linear-gradient(120deg,rgba(124,101,214,.20),rgba(255,215,0,.08));color:#e9e4ff;font-size:.72rem;font-weight:800;line-height:1.35;text-align:left;cursor:pointer;touch-action:manipulation;}'
      + '.dp-lvl__reward-moon{flex-shrink:0;font-size:.86rem;}'
      + '.dp-lvl__reward-amt{margin-left:auto;flex-shrink:0;display:inline-flex;align-items:center;gap:4px;font-size:.72rem;font-weight:900;color:#d9cbff;}'
      + '.dp-lvl__reward-arrow{color:rgba(217,203,255,.7);font-weight:700;}'
      + '.dp-lvl__reward--done{cursor:pointer;color:rgba(233,228,255,.86);}'
      /* 보상 시트 — 기존 .dp-delete-gate 오버레이 관례를 그대로 따른다(스크롤락 없음). */
      + '.dp-lvlrw{position:fixed;inset:0;z-index:2147483200;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(5,8,18,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);}'
      + '.dp-lvlrw__card{width:min(430px,100%);max-height:min(86vh,760px);overflow-y:auto;-webkit-overflow-scrolling:touch;border-radius:18px;border:1px solid rgba(196,181,253,.34);background:linear-gradient(160deg,rgba(22,18,48,.99),rgba(12,10,28,.99));box-shadow:0 26px 80px rgba(0,0,0,.5);padding:20px 18px 18px;color:#f2effd;}'
      + '.dp-lvlrw__head{display:flex;align-items:flex-start;gap:10px;}'
      + '.dp-lvlrw__title{margin:0;font-size:1.02rem;font-weight:900;letter-spacing:.01em;color:#fff;}'
      + '.dp-lvlrw__sub{margin:6px 0 0;font-size:.74rem;line-height:1.6;color:rgba(221,214,254,.82);}'
      + '.dp-lvlrw__close{margin-left:auto;flex-shrink:0;width:34px;height:34px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#e9e4ff;font-size:1rem;font-weight:800;line-height:1;cursor:pointer;touch-action:manipulation;}'
      + '.dp-lvlrw__mine{margin-top:14px;padding:9px 12px;border-radius:10px;border:1px solid rgba(196,181,253,.28);background:rgba(196,181,253,.10);font-size:.72rem;font-weight:700;color:rgba(233,228,255,.9);}'
      + '.dp-lvlrw__mine b{color:#FFD700;font-weight:900;}'
      + '.dp-lvlrw__list{display:grid;gap:7px;margin-top:11px;}'
      + '.dp-lvlrw__row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:11px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.04);}'
      + '.dp-lvlrw__row--done{border-color:rgba(134,239,172,.34);background:rgba(134,239,172,.09);}'
      + '.dp-lvlrw__row--next{border-color:rgba(255,215,0,.44);background:rgba(255,215,0,.10);}'
      + '.dp-lvlrw__lv{flex-shrink:0;min-width:52px;font-size:.78rem;font-weight:900;color:#FFD700;}'
      + '.dp-lvlrw__row--done .dp-lvlrw__lv{color:rgba(187,247,208,.95);}'
      + '.dp-lvlrw__amt{font-size:.76rem;font-weight:800;color:#efeaff;}'
      + '.dp-lvlrw__krw{display:block;margin-top:2px;font-size:.64rem;font-weight:700;color:rgba(203,213,225,.66);}'
      + '.dp-lvlrw__right{margin-left:auto;flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:2px;text-align:right;}'
      + '.dp-lvlrw__state{font-size:.66rem;font-weight:800;color:rgba(221,214,254,.72);white-space:nowrap;}'
      + '.dp-lvlrw__req{font-size:.6rem;font-weight:700;color:rgba(203,213,225,.58);white-space:nowrap;}'
      + '.dp-lvlrw__row--done .dp-lvlrw__state{color:#86efac;}'
      + '.dp-lvlrw__row--next .dp-lvlrw__state{color:#FFD700;}'
      + '.dp-lvlrw__terms{margin:14px 0 0;padding:12px;border-radius:11px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.035);}'
      + '.dp-lvlrw__terms li{margin:0 0 6px;padding-left:14px;position:relative;font-size:.7rem;line-height:1.6;color:rgba(214,211,240,.82);list-style:none;}'
      + '.dp-lvlrw__terms li:last-child{margin-bottom:0;}'
      + '.dp-lvlrw__terms li::before{content:"·";position:absolute;left:4px;color:rgba(196,181,253,.8);font-weight:900;}'
      + '.dp-lvlrw__claim{width:100%;min-height:48px;margin-top:14px;border-radius:12px;border:1px solid rgba(255,215,0,.5);background:linear-gradient(120deg,rgba(255,215,0,.24),rgba(196,181,253,.22));color:#fff6d8;font-size:.84rem;font-weight:900;cursor:pointer;touch-action:manipulation;}'
      + '.dp-lvlrw__claim[disabled]{opacity:.6;cursor:default;}'
      /* 축하 연출 */
      + '.dp-lvlup{position:fixed;inset:0;z-index:2147483400;display:flex;align-items:center;justify-content:center;padding:18px;background:radial-gradient(circle at 50% 42%,rgba(76,58,150,.62),rgba(5,7,18,.9) 62%);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;transition:opacity .3s ease;}'
      + '.dp-lvlup--in{opacity:1;}'
      + '.dp-lvlup__card{position:relative;width:min(360px,100%);padding:26px 22px 20px;border-radius:22px;border:1px solid rgba(255,215,0,.36);background:linear-gradient(165deg,rgba(30,24,64,.98),rgba(12,10,28,.98));box-shadow:0 28px 90px rgba(0,0,0,.55),0 0 60px rgba(196,181,253,.18);text-align:center;color:#fff;transform:scale(.9);opacity:0;transition:transform .42s cubic-bezier(.16,1,.3,1),opacity .32s ease;}'
      + '.dp-lvlup--in .dp-lvlup__card{transform:scale(1);opacity:1;}'
      + '.dp-lvlup__eyebrow{margin:0;font-size:.68rem;font-weight:900;letter-spacing:.18em;color:rgba(255,215,0,.9);}'
      + '.dp-lvlup__lv{margin:8px 0 0;font-size:1.9rem;font-weight:900;line-height:1.1;color:#FFD700;text-shadow:0 0 24px rgba(255,215,0,.36);}'
      + '.dp-lvlup__stage{position:relative;height:96px;margin:10px 0 2px;display:flex;align-items:center;justify-content:center;}'
      + '.dp-lvlup__moon{font-size:2.6rem;filter:drop-shadow(0 0 18px rgba(196,181,253,.7));animation:dpLvlUpMoonPulse 1.6s ease-in-out infinite;}'
      + '.dp-lvlup__spark{position:absolute;left:50%;top:50%;font-size:1rem;opacity:0;animation:dpLvlUpGather .95s ease-out forwards;}'
      + '.dp-lvlup__amt{margin:6px 0 0;font-size:1.34rem;font-weight:900;color:#e6dcff;}'
      + '.dp-lvlup__amt b{color:#FFD700;}'
      + '.dp-lvlup__balance{margin:8px 0 0;min-height:18px;font-size:.72rem;font-weight:800;color:rgba(214,211,240,.8);}'
      + '.dp-lvlup__hint{margin:10px 0 0;font-size:.66rem;line-height:1.6;color:rgba(203,213,225,.66);}'
      + '.dp-lvlup__close{width:100%;min-height:44px;margin-top:14px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#f1eeff;font-size:.78rem;font-weight:800;cursor:pointer;touch-action:manipulation;}'
      + '@keyframes dpLvlUpGather{0%{opacity:0;transform:translate(-50%,-50%) translate(var(--dx),var(--dy)) scale(.5);}30%{opacity:1;}100%{opacity:0;transform:translate(-50%,-50%) scale(.2);}}'
      + '@keyframes dpLvlUpMoonPulse{0%,100%{transform:scale(1);}50%{transform:scale(1.09);}}'
      + '@media (prefers-reduced-motion: reduce){.dp-lvl__fill,.dp-lvl__chev{transition:none;}'
        + '.dp-lvlup,.dp-lvlup__card{transition:none;opacity:1;transform:none;}'
        + '.dp-lvlup__spark{display:none;}.dp-lvlup__moon{animation:none;}}';
    document.head.appendChild(style);
  }

  function _dpGardenText(key, fallback, vars) {
    return typeof window.cdTranslate === 'function' ? window.cdTranslate('home.myGarden.' + key, vars || {}, fallback) : _dpInterpolateText(fallback, vars);
  }

  function _dpBuildLevelStrip() {
    var snap = _cdLevelSnapshot();
    var characterCard = document.getElementById('dpMasterCard');
    var gameCard = characterCard && characterCard.classList.contains('pc-game-card');
    var questExp = characterCard && characterCard.dataset.profileQuestExp === '18' ? 18 : CD_LEVEL_AWARD.quest.exp;
    var pct = snap.currentLevel >= CD_LEVEL_MAX ? 100 : snap.nextLevelExp > 0
      ? Math.min(100, Math.round((snap.currentLevelExp / snap.nextLevelExp) * 100))
      : 0;
    var doneCount = snap.completedQuestIds.length;
    var note = '';
    if (snap.writeFailed) {
      note = '<div class="dp-lvl__note dp-lvl__note--warn">이 브라우저에 진행을 저장하지 못했습니다. 시크릿 모드라면 일반 창에서 열어주세요.</div>';
    } else if (!snap.loggedIn) {
      note = '<div class="dp-lvl__note">로그인하면 기기가 바뀌어도 이어집니다.</div>';
    }

    /* 보상 요약 1줄. 레벨을 올리면 월정석이 나온다는 사실 자체를 여기서 처음 알린다 —
       그동안 서버는 지급하고 있었는데 화면 어디에도 설명이 없었다. */
    var rewardLabel;
    var rewardAmount = '';
    if (!snap.loggedIn) {
      rewardLabel = _dpText('levelRewardGuest');
    } else if (snap.nextReward) {
      rewardLabel = '다음 보상 · Lv.' + snap.nextReward.level;
      rewardAmount = '월정석 ' + snap.nextReward.credits.toLocaleString('ko-KR');
    } else {
      rewardLabel = '모든 레벨 보상을 받았어요';
    }
    var rewardHtml = '<button type="button" class="dp-lvl__reward'
      + (snap.nextReward ? '' : ' dp-lvl__reward--done') + '" data-dp-level-reward'
      + ' aria-label="레벨 보상 안내 열기">'
      + '<span class="dp-lvl__reward-moon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 15.5A8.5 8.5 0 0 1 8.5 4a8.5 8.5 0 1 0 11.5 11.5Z"/></svg></span>'
      + '<span>' + rewardLabel + '</span>'
      + (rewardAmount ? '<span class="dp-lvl__reward-amt">' + rewardAmount + '</span>' : '<span class="dp-lvl__reward-amt"></span>')
      + '<span class="dp-lvl__reward-arrow" aria-hidden="true">›</span>'
      + '</button>';

    var questsHtml = snap.quests.map(function(quest) {
      var done = snap.completedQuestIds.indexOf(quest.id) >= 0;
      return '<button type="button" class="dp-lvl__quest" data-dp-quest="' + _esc(quest.id) + '"'
        + ' aria-pressed="' + (done ? 'true' : 'false') + '"' + (done ? ' disabled' : '') + '>'
        + '<span class="dp-lvl__quest-mark" aria-hidden="true">' + (done ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m5 12 4 4 10-10"/></svg>' : '') + '</span>'
        + '<span>' + _esc(quest.text) + '</span>'
        + '<span class="dp-lvl__quest-exp">' + (done ? _esc(_dpGardenText('done', '완료')) : '+' + questExp + ' EXP') + '</span>'
        + '</button>';
    }).join('');

    return '<div class="dp-lvl" data-cd-level-marker="' + DP_LEVEL_MARKER + '">'
      + '<span class="dp-lvl__bloom" aria-hidden="true" style="--garden-bloom:' + (0.10 + Math.min(snap.currentLevel, CD_LEVEL_MAX) / CD_LEVEL_MAX * 0.18).toFixed(2) + '"></span>'
      + (gameCard ? '<p class="dp-lvl__feedback pc-growth-feedback" role="status" aria-live="polite">작은 실천으로 오늘도 한 단계 가까이.</p>' : '<h3 class="dp-lvl__garden-title">' + _esc(_dpGardenText('growth', '나의 성장')) + '</h3>'
      + '<div class="dp-lvl__companion">'
        + '<img class="dp-lvl__yeoni" src="/images/first-visit/yeoni-profile-guide-v1.webp" width="320" height="480" alt="' + _esc(_dpGardenText('mascotAlt', '연꽃을 건네며 응원하는 꽃돼지 연이')) + '" decoding="async">'
        + '<p class="dp-lvl__feedback" role="status" aria-live="polite">' + _esc(_dpGardenText('cheer', '오늘도 한 걸음, 제가 곁에서 응원할게요.')) + '</p>'
      + '</div>'
      + '<p class="dp-lvl__garden-description">' + _esc(_dpGardenText('intro', '작은 실천을 쌓아, 좋은 흐름을 맞이할 준비를 해요.')) + '</p>')
      + '<div class="dp-lvl__top">'
        + '<span class="dp-lvl__badge">Lv.' + snap.currentLevel + '</span>'
        + (snap.streakDays > 0 ? '<span class="dp-lvl__streak">' + _esc(_dpGardenText('streak', '{days}일 함께했어요', { days: snap.streakDays })) + '</span>' : '')
      + '</div>'
      + '<div class="dp-lvl__bar" role="progressbar" aria-label="경험치"'
        + ' aria-valuemin="0" aria-valuemax="' + snap.nextLevelExp + '" aria-valuenow="' + (snap.currentLevel >= CD_LEVEL_MAX ? snap.nextLevelExp : snap.currentLevelExp) + '">'
        + '<span class="dp-lvl__fill" style="transform:scaleX(' + (pct / 100) + ')"></span>'
      + '</div>'
      + '<div class="dp-lvl__meta">' + (snap.currentLevel >= CD_LEVEL_MAX ? _esc(_dpGardenText('max', '마지막 레벨에 도달했어요. 오늘도 나의 흐름을 가꿔요.')) : _esc(_dpGardenText('next', '다음 레벨까지 경험치 {exp}', { exp: Math.max(0, snap.nextLevelExp - snap.currentLevelExp) }))) + ' · ' + _esc(_dpGardenText('shared', '계정 공통 성장')) + '</div>'
      + '<button type="button" class="dp-lvl__toggle" aria-expanded="' + (_dpLevelQuestsOpen ? 'true' : 'false') + '"'
        + ' aria-controls="dpLvlQuests" aria-label="' + _esc(_dpGardenText('practice', '오늘의 운 가꾸기')) + ' ' + (_dpLevelQuestsOpen ? '접기' : '펼치기') + '">'
        + '<span>' + _esc(_dpGardenText('practice', '오늘의 운 가꾸기')) + ' <b>' + doneCount + '/' + snap.quests.length + '</b></span>'
        + '<span class="dp-lvl__chev" aria-hidden="true">▾</span>'
      + '</button>'
      + '<div class="dp-lvl__quests" id="dpLvlQuests"' + (_dpLevelQuestsOpen ? '' : ' hidden') + '>' + questsHtml + '</div>'
      + rewardHtml
      + note
    + '</div>';
  }

  /* 카드 전체를 다시 그리면 열려 있던 메뉴·포커스가 날아가므로 레벨 블록만 바꿔 끼운다. */
  function _dpPreserveGrowthView(root) {
    var focused = document.activeElement;
    var owned = focused && root && root.contains(focused);
    var questId = owned ? focused.getAttribute('data-dp-quest') : null;
    var toggleFocused = owned && focused.classList.contains('dp-lvl__toggle');
    var feedback = root && root.querySelector('.dp-lvl__feedback');
    var message = feedback ? feedback.textContent : '';
    var mascot = root && root.querySelector('.dp-lvl__yeoni');
    var animations = mascot && typeof mascot.getAnimations === 'function' ? mascot.getAnimations() : [];
    return function(next) {
      if (!next) return;
      var status = next.querySelector('.dp-lvl__feedback');
      if (status && message) status.textContent = message;
      var nextMascot = next.querySelector('.dp-lvl__yeoni');
      if (nextMascot) animations.forEach(function(animation) { animation.effect.target = nextMascot; });
      var target = toggleFocused ? next.querySelector('.dp-lvl__toggle') : questId ? next.querySelector('[data-dp-quest="' + questId + '"]') : null;
      if (target) {
        if (target.disabled) target = next.querySelector('.dp-lvl__toggle');
        target.focus({ preventScroll: true });
      }
    };
  }

  function _dpRefreshLevelStrip() {
    var root = document.querySelector('#dpMasterCard .dp-lvl');
    if (!root) return;
    var restore = _dpPreserveGrowthView(root);
    var holder = document.createElement('div');
    holder.innerHTML = _dpBuildLevelStrip();
    var next = holder.firstElementChild;
    if (next && root.parentNode) root.parentNode.replaceChild(next, root);
    restore(next);
  }

  function _dpBindLevelEvents(el) {
    if (!el || el.__dpLevelBound) return;
    el.__dpLevelBound = true;
    el.addEventListener('click', function(event) {
      var toggle = event.target && event.target.closest ? event.target.closest('.dp-lvl__toggle') : null;
      if (toggle) {
        _dpLevelQuestsOpen = !_dpLevelQuestsOpen;
        _dpRefreshLevelStrip();
        return;
      }
      var rewardBtn = event.target && event.target.closest ? event.target.closest('[data-dp-level-reward]') : null;
      if (rewardBtn) {
        _dpOpenLevelRewardSheet();
        return;
      }
      var questBtn = event.target && event.target.closest ? event.target.closest('[data-dp-quest]') : null;
      if (!questBtn || questBtn.disabled) return;
      var result = _cdLevelAward('quest', questBtn.getAttribute('data-dp-quest') || '');
      if (result.changed) {
        _dpRefreshLevelStrip();
        var feedback = el.querySelector('.dp-lvl__feedback');
        if (feedback) feedback.textContent = result.leveledUp ? _dpGardenText('levelUp', '한 단계 성장했어요. 달빛 정원에 꽃빛이 더해졌어요.') : _dpGardenText('feedback', '오늘의 실천이 쌓였어요.');
        var mascot = el.querySelector('.dp-lvl__yeoni');
        if (result.leveledUp && mascot && typeof mascot.animate === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          mascot.animate([
            { transform: 'translateY(0) rotate(0)' },
            { transform: 'translateY(-10px) rotate(-5deg)', offset: 0.35 },
            { transform: 'translateY(-4px) rotate(4deg)', offset: 0.7 },
            { transform: 'translateY(0) rotate(0)' }
          ], { duration: 700, easing: 'ease-out' });
        }
        _dpNoteLocalLevelUp(result);
      }
    });
  }

  /* ── 레벨 보상 안내 시트 ── */

  function _dpLevelRewardKrw(credits) {
    return (credits * CD_LEVEL_REWARD_KRW_PER_CREDIT).toLocaleString('ko-KR');
  }

  function _dpLevelRewardWon(amount) {
    return (Number(amount) || 0).toLocaleString('ko-KR') + '원';
  }

  /* 내 결제 실적 한 줄. 서버가 준 값이 없으면(비로그인·degraded) 아예 그리지 않는다 —
     0으로 보여주면 "결제했는데 0으로 나온다"는 오해가 생긴다. */
  function _dpBuildLevelRewardProgress(status) {
    if (!status || status.degraded === true || typeof status.paymentCount !== 'number') return '';
    var note = status.accountAgeOk === false ? ' · 가입 14일 경과 대기' : '';
    return '<div class="dp-lvlrw__mine">내 결제 실적 · <b>' + status.paymentCount.toLocaleString('ko-KR') + '회</b>'
      + ' · <b>' + _dpLevelRewardWon(status.paidKrw) + '</b>' + note + '</div>';
  }

  /* 로컬 표만으로 그리는 기본형. 서버 상태를 못 받아도 시트가 비지 않게 하는 것이 목적이다. */
  function _dpBuildLevelRewardRows(status, currentLevel) {
    var granted = {};
    var claimable = {};
    var i;
    if (status && Array.isArray(status.grantedLevels)) {
      for (i = 0; i < status.grantedLevels.length; i += 1) granted[Number(status.grantedLevels[i])] = true;
    }
    if (status && Array.isArray(status.claimableLevels)) {
      for (i = 0; i < status.claimableLevels.length; i += 1) claimable[Number(status.claimableLevels[i])] = true;
    }
    var unknown = !status || status.degraded === true;
    var hasStats = !unknown && typeof status.paymentCount === 'number';
    var nextMarked = false;

    return CD_LEVEL_REWARD_TABLE.map(function(row) {
      var cls = 'dp-lvlrw__row';
      var state;
      if (granted[row.level]) {
        cls += ' dp-lvlrw__row--done';
        state = '수령 완료';
      } else if (unknown) {
        state = currentLevel >= row.level ? '도달' : 'Lv.' + row.level + ' 필요';
      } else if (claimable[row.level]) {
        cls += ' dp-lvlrw__row--next';
        state = '수령 대기';
      } else if (currentLevel >= row.level && hasStats) {
        /* 레벨은 도달했는데 결제 실적이 모자란 단계. 무엇이 얼마나 남았는지 그대로 보여준다. */
        cls += ' dp-lvlrw__row--next';
        state = status.accountAgeOk === false
          ? '가입 14일 대기'
          : (status.paymentCount < row.payments
            ? '결제 ' + status.paymentCount + '/' + row.payments + '회'
            : '누적 ' + Math.round(status.paidKrw / 1000) + '/' + Math.round(row.krw / 1000) + '천원');
      } else if (!nextMarked) {
        nextMarked = true;
        cls += ' dp-lvlrw__row--next';
        state = '다음 목표';
      } else {
        state = '잠김';
      }
      /* 요구 실적을 보상 밑에 붙이면 줄이 넘쳐 행이 3줄로 깨진다. 오른쪽 열에 상태와 세로로 쌓는다. */
      return '<div class="' + cls + '">'
        + '<span class="dp-lvlrw__lv">Lv.' + row.level + '</span>'
        + '<span class="dp-lvlrw__amt">월정석 ' + row.credits.toLocaleString('ko-KR') + '개'
          + '<span class="dp-lvlrw__krw">' + _dpLevelRewardKrw(row.credits) + '원 상당</span>'
        + '</span>'
        + '<span class="dp-lvlrw__right">'
          + '<span class="dp-lvlrw__state">' + state + '</span>'
          + '<span class="dp-lvlrw__req">결제 ' + row.payments + '회 · ' + _dpLevelRewardWon(row.krw) + '</span>'
        + '</span>'
      + '</div>';
    }).join('');
  }

  function _dpOpenLevelRewardSheet() {
    if (document.querySelector('.dp-lvlrw')) return;
    _dpEnsureLevelStyles();

    // 🔴 로컬 EXP 를 서버로 넘기는 유일한 지점이다. 예전에는 홈 진입 idle 에서 무조건 돌았는데,
    // POST /api/rpg/adopt 는 서버 캐시가 없고 Mongo 4~5 왕복이라 홈 팬아웃의 무게 대부분을
    // 차지했다. 레벨 UI 를 실제로 여는 사용자에게만 붙인다 — _cdLevelSync 의 in-flight 병합·
    // 60초 쿨다운·하루 1회 가드가 그대로 걸리므로 여기서 또 감싸지 않는다.
    try { _cdLevelSync({ force: true, adopt: true }).then(function(res) { if (res) _dpRefreshLevelStrip(); }); } catch (_) {}

    var snap = _cdLevelSnapshot();
    var overlay = document.createElement('div');
    overlay.className = 'dp-lvlrw';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', '레벨 보상 안내');

    function render(status) {
      var claimCount = (status && Array.isArray(status.claimableLevels)) ? status.claimableLevels.length : 0;
      var pendingCount = (status && Array.isArray(status.pendingLevels)) ? status.pendingLevels.length : 0;
      var loadFailed = !!(status && status.degraded);
      overlay.innerHTML = '<div class="dp-lvlrw__card">'
        + '<div class="dp-lvlrw__head">'
          + '<div>'
            + '<h3 class="dp-lvlrw__title">🌙 레벨 보상</h3>'
            + '<p class="dp-lvlrw__sub">레벨이 아래 단계에 도달하고 그 단계의 결제 실적을 채우면 월정석을 드립니다.'
              + (loadFailed ? '<br><b>수령 상태를 불러오지 못했어요.</b> 보상표만 표시합니다.' : '')
              + (snap.loggedIn ? '' : '<br>로그인하면 내 수령 상태까지 함께 보여드려요.')
            + '</p>'
          + '</div>'
          + '<button type="button" class="dp-lvlrw__close" data-dp-lvlrw-close aria-label="닫기">✕</button>'
        + '</div>'
        + _dpBuildLevelRewardProgress(status)
        /* 레벨은 서버 값이 정본이다. 로컬 스냅샷을 쓰면 서버가 이미 도달로 보는 단계를
           "다음 목표"로 잘못 표시해, 왜 못 받는지(=결제 실적 부족)를 못 보여준다. */
        + '<div class="dp-lvlrw__list">'
          + _dpBuildLevelRewardRows(status, (status && Number(status.currentLevel)) || snap.currentLevel)
        + '</div>'
        + '<ul class="dp-lvlrw__terms">'
          + '<li>가입 후 14일이 지나야 수령할 수 있어요.</li>'
          + '<li>단계가 올라갈수록 필요한 누적 결제 횟수와 금액이 함께 올라갑니다.</li>'
          + '<li>월정석·이용권으로 이용한 건은 결제 실적에 포함되지 않아요.</li>'
          + '<li>조건을 아직 못 채웠어도 보상은 사라지지 않아요 — 조건을 채우면 그동안 밀린 보상이 한 번에 지급됩니다.</li>'
          + '<li>지급된 월정석은 받은 날부터 ' + CD_LEVEL_REWARD_EXPIRE_DAYS + '일 뒤 소멸합니다.</li>'
          + '<li>월정석은 이벤트성 선불 재화로, 유료 기능 이용에 쓸 수 있어요.</li>'
        + '</ul>'
        + (claimCount
          ? '<button type="button" class="dp-lvlrw__claim" data-dp-lvlrw-claim>밀린 보상 ' + claimCount + '건 받기</button>'
          : (pendingCount
            ? '<button type="button" class="dp-lvlrw__claim" disabled>조건을 채우면 밀린 ' + pendingCount + '건이 한 번에 지급됩니다</button>'
            : ''))
      + '</div>';
    }

    render(null);
    document.body.appendChild(overlay);
    var closeBtn = overlay.querySelector('[data-dp-lvlrw-close]');
    if (closeBtn) { try { closeBtn.focus(); } catch (_) {} }

    function close() {
      try { overlay.remove(); } catch (_) {}
      document.removeEventListener('keydown', onKey);
    }
    function onKey(event) { if (event.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);

    overlay.addEventListener('click', function(event) {
      if (event.target === overlay || (event.target.closest && event.target.closest('[data-dp-lvlrw-close]'))) {
        close();
        return;
      }
      var claimBtn = event.target.closest ? event.target.closest('[data-dp-lvlrw-claim]') : null;
      if (!claimBtn || claimBtn.hasAttribute('disabled')) return;
      claimBtn.setAttribute('disabled', 'disabled');
      claimBtn.textContent = '수령 중...';
      _dpFetchJsonWithFallback('/api/rpg/level-rewards/claim', {
        method: 'POST',
        credentials: 'include',
        headers: _dpBuildAuthHeaders()
      }, { timeoutMs: 12000 }).then(function(res) {
        var grants = (res && res.ok && res.data && Array.isArray(res.data.granted)) ? res.data.granted : [];
        if (grants.length) {
          _cdLevelRewardStatus = null;
          close();
          _dpCelebrateLevelUp({ level: snap.currentLevel, grants: grants, force: true });
          _dpRefreshLevelStrip();
        } else {
          claimBtn.textContent = '아직 받을 수 있는 보상이 없어요';
        }
      }).catch(function() {
        claimBtn.textContent = '수령에 실패했어요. 잠시 후 다시 시도해 주세요';
      });
    });

    /* 🔴 시트를 열 때만 부른다. 홈 진입에서 자동 호출하면 트래픽 1위 화면에 Mongo 왕복이 얹힌다. */
    if (!snap.loggedIn) return;
    if (_cdLevelRewardStatus) { render(_cdLevelRewardStatus); return; }
    _dpFetchJsonWithFallback('/api/rpg/level-rewards', {
      method: 'GET',
      credentials: 'include',
      headers: _dpBuildAuthHeaders()
    }, { timeoutMs: 8000 }).then(function(res) {
      var data = (res && res.ok && res.data) ? res.data : null;
      if (!data) { render({ degraded: true }); return; }
      if (data.degraded !== true) _cdLevelRewardStatus = data;
      if (!overlay.parentNode) return; // 응답 전에 닫혔다
      render(data);
    }).catch(function() {
      if (overlay.parentNode) render({ degraded: true });
    });
  }

  /* ── 레벨업 축하 연출 ── */
  var _dpLevelUpCelebratedLevel = 0;
  var _dpLevelUpDeferTimer = null;

  /* 결제 완료 직후(cd:unlocks-changed) 레벨업이 터지면 결제 오버레이 위를 덮게 된다.
     사주 RPG 시트도 자체 레벨업 모달(entertain-engine.js [data-rpg-modal])을 띄우므로 겹친다.
     최상단 오버레이가 열려 있는 동안은 미뤘다가, 닫히면 그때 띄운다. */
  function _dpIsTopOverlayOpen() {
    return !!document.querySelector('.cd-direct-payment-modal, .cd-direct-payment-backdrop, .dp-delete-gate, #cdCoinGateOverlay, [data-cd-payment-overlay], [data-rpg-modal].is-open');
  }

  function _dpCelebrateLevelUp(options) {
    var opts = options || {};
    var level = Math.max(1, Number(opts.level) || 1);
    var grants = Array.isArray(opts.grants) ? opts.grants : [];
    var credits = grants.reduce(function(sum, row) { return sum + (Number(row && row.credits) || 0); }, 0);

    /* 로컬 낙관 → 서버 응답 → sync 재확인이 같은 레벨업을 세 번 통과할 수 있다. */
    if (!opts.force) {
      if (_dpLevelUpCelebratedLevel >= level && !credits) return;
      _dpLevelUpCelebratedLevel = Math.max(_dpLevelUpCelebratedLevel, level);
    }

    // 보상이 없는 순수 레벨업은 오버레이를 띄우지 않는다(과한 방해).
    if (!credits) {
      var snap = _cdLevelSnapshot();
      var tail = snap.nextReward ? ' · 다음 보상까지 ' + Math.max(1, snap.nextReward.level - level) + '레벨' : '';
      _toast('✦ Lv.' + level + ' 달성' + tail, 'success');
      return;
    }

    if (_dpIsTopOverlayOpen()) {
      if (_dpLevelUpDeferTimer) return;
      var waited = 0;
      _dpLevelUpDeferTimer = setInterval(function() {
        waited += 1200;
        if (!_dpIsTopOverlayOpen() || waited >= 15000) {
          clearInterval(_dpLevelUpDeferTimer);
          _dpLevelUpDeferTimer = null;
          _dpCelebrateLevelUp({ level: level, grants: grants, force: true });
        }
      }, 1200);
      return;
    }

    _dpEnsureLevelStyles();
    if (document.querySelector('.dp-lvlup')) return;

    var sparks = '';
    for (var i = 0; i < 12; i += 1) {
      var angle = (i / 12) * Math.PI * 2;
      var dx = Math.round(Math.cos(angle) * 88);
      var dy = Math.round(Math.sin(angle) * 62);
      sparks += '<span class="dp-lvlup__spark" aria-hidden="true" style="--dx:' + dx + 'px;--dy:' + dy + 'px;'
        + 'animation-delay:' + (i * 45) + 'ms">🌙</span>';
    }

    var overlay = document.createElement('div');
    overlay.className = 'dp-lvlup';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Lv.' + level + ' 달성 보상');
    overlay.innerHTML = '<div class="dp-lvlup__card">'
      + '<p class="dp-lvlup__eyebrow">LEVEL UP</p>'
      + '<p class="dp-lvlup__lv">Lv.' + level + ' 달성</p>'
      + '<div class="dp-lvlup__stage">' + sparks + '<span class="dp-lvlup__moon" aria-hidden="true">🌕</span></div>'
      + '<p class="dp-lvlup__amt">월정석 <b data-dp-lvlup-count>0</b>개 지급</p>'
      + '<p class="dp-lvlup__balance" data-dp-lvlup-balance></p>'
      + '<p class="dp-lvlup__hint">' + _dpLevelRewardKrw(credits) + '원 상당 · 받은 날부터 '
        + CD_LEVEL_REWARD_EXPIRE_DAYS + '일간 사용할 수 있어요.</p>'
      + '<button type="button" class="dp-lvlup__close" data-dp-lvlup-close>확인</button>'
    + '</div>';
    document.body.appendChild(overlay);
    requestAnimationFrame(function() { overlay.classList.add('dp-lvlup--in'); });

    var closeTimer = null;
    function close() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      document.removeEventListener('keydown', onKey);
      overlay.classList.remove('dp-lvlup--in');
      setTimeout(function() { try { overlay.remove(); } catch (_) {} }, 300);
    }
    function onKey(event) { if (event.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    overlay.addEventListener('click', function(event) {
      if (event.target === overlay || (event.target.closest && event.target.closest('[data-dp-lvlup-close]'))) close();
    });
    closeTimer = setTimeout(close, 5200);

    // 숫자 카운트업. reduced-motion 이면 곧장 최종값을 쓴다.
    var countEl = overlay.querySelector('[data-dp-lvlup-count]');
    var reduce = false;
    try {
      reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {}
    if (!countEl) { /* 렌더 실패는 무시 */ }
    else if (reduce) { countEl.textContent = credits.toLocaleString('ko-KR'); }
    else {
      var startedAt = Date.now();
      var tick = setInterval(function() {
        var ratio = Math.min(1, (Date.now() - startedAt) / 900);
        countEl.textContent = Math.round(credits * ratio).toLocaleString('ko-KR');
        if (ratio >= 1) clearInterval(tick);
      }, 40);
    }

    /* 갱신된 보유 잔량. fresh=1 이어야 서버의 5초 표시용 캐시를 우회한다.
       실패하면 그 줄만 비운다(지급 사실 자체는 이미 서버가 확정했다). */
    var balanceEl = overlay.querySelector('[data-dp-lvlup-balance]');
    if (balanceEl && typeof _dpFetchMoonlightStoneBalance === 'function') {
      _dpFetchMoonlightStoneBalance({ fresh: true }).then(function(result) {
        if (!balanceEl.isConnected || !result || !result.ok) return;
        balanceEl.textContent = '보유 월정석 ' + result.balance.toLocaleString('ko-KR') + '개';
      }).catch(function() {});
    }
  }

  /* 로컬 낙관 계산이 먼저 레벨업을 알아챈다. 월정석 지급 여부는 서버만 알기 때문에
     여기서는 가벼운 토스트까지만 하고, 실제 보상 연출은 award 응답이 맡는다. */
  function _dpNoteLocalLevelUp(result) {
    if (!result || !result.leveledUp) return;
    _dpCelebrateLevelUp({ level: result.level, grants: [] });
  }

  /* 하루 첫 방문에 출석 EXP를 주고 서버와 한 번 맞춘다. 세션당 1회만 돈다. */
  function _dpBootLevelDaily() {
    if (_dpLevelBootDone) return;
    _dpLevelBootDone = true;
    /* 로컬 적립·스트립 렌더·레벨업 토스트는 그대로 동기다 — 화면 동작은 바뀌지 않는다.
       서버로 나가는 쓰기만 idle 로 미룬다. 하루 첫 적립은 로컬 day.checkin 이 중복을 막고
       서버는 questId 로 멱등하므로, 미뤄도 이 POST 가 그날의 유일한 발송이다. */
    var checkin = _cdLevelAward('checkin', _cdLevelKstDate(0), { deferPost: true });
    _dpNoteLocalLevelUp(checkin);
    _cdLevelSyncWhenIdle(checkin && checkin.post);
    /* 🔴 신원이 **실제로 바뀐** 사건에서만 쿨다운을 무시한다.
       RPG 진행도는 사용자 단위 데이터라, "같은 사용자의 다른 상태가 갱신됐다"는 재조회 사유가 아니다.
       예전에는 거부 목록(`source === 'coin-api-auth'` 하나)이었는데 그 방식은 사고가 날 때마다
       한 줄씩 늘어난다. 실제로 두 번째가 났다 — 이용권 커버리지 캐시 write 가
       `membership-cache` source 로 같은 이벤트를 쏘는 바람에, 결제창을 열어 커버리지를 갱신할
       때마다 /api/rpg/progress 가 **쿨다운을 무시하고** 재발화했다. 게다가 그 요청은
       _dpRunTransientRetry 로 재시도까지 붙어서, 결제와 같은 Mongo admission 슬롯을 경합했다.
       그래서 허용 목록으로 뒤집는다. 다만 모르는 source 를 **버리지는 않는다** — 쿨다운을 지키는
       일반 동기화로 떨어뜨려, 새 source 가 생겨도 갱신을 놓치지 않으면서 폭주도 하지 않게 한다. */
    window.addEventListener('cd:auth-changed', function(event) {
      var detail = event && event.detail || {};
      var source = String(detail.source || '').toLowerCase();
      var identityChanged = CD_LEVEL_IDENTITY_SOURCES.some(function(key) { return source.indexOf(key) >= 0; });
      _cdLevelSync(identityChanged ? { force: true } : null).then(function(res) {
        if (res) _dpRefreshLevelStrip();
      });
    });
    /* 유료 기능이 해금·열람되면 보너스 EXP. 결제 경로는 건드리지 않고 이벤트만 듣는다. */
    window.addEventListener('cd:unlocks-changed', function(event) {
      var key = (event && event.detail && event.detail.featureKey) ? String(event.detail.featureKey) : 'paid-view';
      var paidResult = _cdLevelAward('paid', key);
      if (paidResult.changed) {
        _dpRefreshLevelStrip();
        _dpNoteLocalLevelUp(paidResult);
      }
    });
  }

  function renderMasterCard(profile) {
    var el = document.getElementById('dpMasterCard');
    if (!el) return;
    window.dispatchEvent(new CustomEvent('cd:profile-card-before-render', { detail: { root: el } }));
    el.__profileCharacterProfile = profile;
    var restoreGrowthView = _dpPreserveGrowthView(el);
    _dpEnsureProfileActionMenuStyles();
    _dpEnsureLevelStyles();
    _dpBootLevelDaily();
    if (!profile) {
      el.className = 'dp-master-card dp-master-card--empty';
      el.innerHTML = _emptyCard() + _dpBuildLevelStrip();
      _dpBindLevelEvents(el); restoreGrowthView(el); return;
    }
    var b = profile.birth || {};
    var l = profile.location || {};
    var gender = String(profile.gender || '').toLowerCase();
    var genderLabel = ['m','male','남성'].indexOf(gender) >= 0 ? '남성' : ['f','female','여성'].indexOf(gender) >= 0 ? '여성' : '성별 미입력';
    var calendar = b.calType === 'solar' ? '양력' : b.calType === 'lunar_leap' ? '음력 · 윤달' : '음력';
    var birthLabel = b.year && b.month && b.day ? calendar + ' ' + b.year + '.' + b.month + '.' + b.day : '생년월일 미입력';
    var timeLabel = b.timeUnknown || profile.birthTimeUnknown ? '생시 모름' : b.hour != null && b.minute != null ? String(b.hour).padStart(2,'0') + ':' + String(b.minute).padStart(2,'0') : '생시 미입력';
    el.className = 'dp-master-card dp-master-card--active pc-game-card';
    el.innerHTML = '<div class="pc-game-inner">'
      + '<header class="pc-game-hero">'
        + '<div class="pc-profile-portrait" data-pc-portrait aria-busy="true"></div>'
        + '<div class="pc-game-identity"><h2 class="dp-mc-name">' + _esc(profile.name) + '</h2><p data-pc-title>일주 캐릭터를 확인하고 있어요.</p><div data-pc-element></div><span class="pc-profile-gender">' + _esc(genderLabel) + '</span></div>'
        + '<div class="dp-mc-action-wrap"><button type="button" class="dp-mc-list-btn dp-mc-menu-btn" aria-label="' + _esc(_dpText('openProfileList')) + '" aria-controls="dpListInner">프로필 바꾸기<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m7 10 5 5 5-5"/></svg></button></div>'
      + '</header>'
      + '<button type="button" class="dp-mc-load-btn pc-fortune-action">이 프로필로 운세 보기<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m9 5 7 7-7 7"/></svg></button>'
      + '<div class="pc-panel" data-profile-character></div>'
      + '<details class="pc-growth-details"><summary>레벨 · 성장 미션 · 보상</summary>' + _dpBuildLevelStrip() + '</details>'
      + '<details class="pc-birth-details"><summary>출생 정보</summary><p>' + _esc(birthLabel + ' · ' + timeLabel) + '</p><p>' + _esc(l.label || l.name || '출생지 미입력') + '</p></details>'
      + '</div>';
    _dpBindMasterCardMenuEvents(el); _dpBindLevelEvents(el); restoreGrowthView(el);
    if (!el.closest('#dpListSheet')) return;
    import('/js/core/profile-character-card.mjs').then(function(module) {
      if (!el.isConnected || el.__profileCharacterProfile !== profile || !el.querySelector('[data-profile-character]')) return;
      return module.mountCharacterCard(el, profile, {
        onQuestExp: function(exp) {
          if (el.dataset.profileQuestExp === String(exp)) return;
          el.dataset.profileQuestExp = String(exp); _dpRefreshLevelStrip();
        },
        owner: function() { return _dpIsLoggedInScope() ? _dpSubSnapshotUserId() : ''; },
        request: _dpProfileCharacterRequest
      });
    }).catch(function() {
      if (!el.isConnected || el.__profileCharacterProfile !== profile) return;
      var title = el.querySelector('[data-pc-title]');
      if (title) title.textContent = '일주 캐릭터를 불러오지 못했어요.';
      var portrait = el.querySelector('[data-pc-portrait]');
      if (portrait) portrait.setAttribute('aria-busy', 'false');
      var panel = el.querySelector('[data-profile-character]');
      if (panel && !panel.querySelector('[data-pc-retry]')) {
        var retry = document.createElement('button');
        retry.type = 'button'; retry.textContent = '캐릭터 다시 확인하기';
        retry.onclick = function() { renderMasterCard(profile); };
        panel.prepend(retry);
      }
    });
  }

  function _dpProfileCharacterRequest(path, init) {
    init = init || {};
    init.headers = _dpBuildAuthHeaders(init.headers || {});
    init.credentials = 'include';
    return _dpFetchJsonWithFallback(path, init, { timeoutMs: 10000, allowWorkerFallback: false });
  }

  function _dpFortuneSeal(type) {
    var paths = {
      saju: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M12 7v10M7 12h10M9 9l6 6M15 9l-6 6"/>',
      sukuyo: '<path d="M16.8 15.2A7 7 0 1 1 9 6.2a5.5 5.5 0 0 0 7.8 9Z"/><path d="m17.5 5 .5 1.5L19.5 7 18 7.5 17.5 9 17 7.5 15.5 7 17 6.5Z"/>',
      ziwei: '<circle cx="12" cy="12" r="6"/><path d="m12 3 1.2 4.2L17 5l-2.2 3.8L19 10l-4.2 1.2L17 15l-3.8-2.2L12 17l-1.2-4.2L7 15l2.2-3.8L5 10l4.2-1.2L7 5l3.8 2.2Z"/>',
      astro: '<path d="m12 3 1.5 6 5.5 3-5.5 3L12 21l-1.5-6L5 12l5.5-3Z"/><circle cx="12" cy="12" r="2"/>',
      juyuk: '<path d="M6 7h12M6 11h4m4 0h4M6 15h4m4 0h4M6 19h12"/>',
      vedic: '<path d="M12 4c1.2 3.4 3.3 5.5 6.7 6.7-3.4 1.2-5.5 3.3-6.7 6.7-1.2-3.4-3.3-5.5-6.7-6.7C8.7 9.5 10.8 7.4 12 4Z"/><circle cx="12" cy="12" r="2"/>',
      tarot: '<rect x="7" y="4" width="10" height="16" rx="1.5"/><path d="M10 8h4m-2-2v4m-3 4h6m-5 3h4"/>',
      kemet: '<path d="M3.5 12s3.2-4 8.5-4 8.5 4 8.5 4-3.2 4-8.5 4-8.5-4-8.5-4Z"/><circle cx="12" cy="12" r="2.8"/><path d="M12 5V3m0 18v-2"/>'
    };
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">' + (paths[type] || paths.astro) + '</svg>';
  }

  function _emptyCard() {
    return '<div class="dp-mc-empty-inner" onclick="dpScrollToForm()">'
      + '<svg class="dp-mc-empty-bloom" viewBox="0 0 120 120" fill="none" aria-hidden="true" style="color:rgba(255,215,0,0.5)">'
        + '<circle cx="60" cy="60" r="52" stroke="currentColor" stroke-width="0.8"/>'
        + '<circle cx="60" cy="60" r="32" stroke="currentColor" stroke-width="0.8"/>'
        + '<ellipse cx="60" cy="60" rx="52" ry="13" stroke="currentColor" stroke-width="0.8" opacity="0.7"/>'
        + '<ellipse cx="60" cy="60" rx="52" ry="13" stroke="currentColor" stroke-width="0.8" opacity="0.7" transform="rotate(30 60 60)"/>'
        + '<ellipse cx="60" cy="60" rx="52" ry="13" stroke="currentColor" stroke-width="0.8" opacity="0.7" transform="rotate(60 60 60)"/>'
        + '<ellipse cx="60" cy="60" rx="52" ry="13" stroke="currentColor" stroke-width="0.8" opacity="0.7" transform="rotate(90 60 60)"/>'
        + '<ellipse cx="60" cy="60" rx="52" ry="13" stroke="currentColor" stroke-width="0.8" opacity="0.7" transform="rotate(120 60 60)"/>'
        + '<ellipse cx="60" cy="60" rx="52" ry="13" stroke="currentColor" stroke-width="0.8" opacity="0.7" transform="rotate(150 60 60)"/>'
        + '<circle cx="60" cy="60" r="5" fill="currentColor" opacity="0.5"/>'
      + '</svg>'
      + '<div class="dp-mc-empty-title">나의 운명 카드</div>'
      + '<div class="dp-mc-empty-desc">프로필 카드를 새로 작성해<br>운명의 지도를 다시 열어보세요</div>'
      + '<div class="dp-mc-empty-hint">↓ 아래에서 프로필 카드 작성</div>'
    + '</div>';
  }

  function _dpEnsureSavingCardStyles() {
    if (document.getElementById('dpSavingCardStyles')) return;
    var style = document.createElement('style');
    style.id = 'dpSavingCardStyles';
    style.textContent = ''
      + '.dp-master-card--saving{position:relative;overflow:hidden;min-height:238px;background:radial-gradient(circle at 50% 0%,rgba(186,230,253,.28),rgba(79,70,229,.2) 34%,rgba(8,6,32,.98) 100%);border:1px solid rgba(224,231,255,.46);box-shadow:0 22px 58px rgba(15,23,42,.58),0 0 46px rgba(125,211,252,.22),inset 0 1px 0 rgba(255,255,255,.18);}'
      + '.dp-saving-sky{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at 18% 24%,rgba(255,255,255,.75) 0 1px,transparent 2px),radial-gradient(circle at 72% 18%,rgba(253,224,71,.9) 0 1px,transparent 2px),radial-gradient(circle at 84% 62%,rgba(186,230,253,.8) 0 1px,transparent 2px),radial-gradient(circle at 28% 76%,rgba(255,255,255,.7) 0 1px,transparent 2px);animation:dpSavingTwinkle 2.8s ease-in-out infinite;}'
      + '.dp-saving-inner{position:relative;z-index:1;min-height:238px;padding:28px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#f8fafc;}'
      + '.dp-saving-orbit{position:relative;width:104px;height:104px;margin-bottom:16px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,rgba(255,255,255,.12),rgba(14,165,233,.08) 52%,transparent 70%);}'
      + '.dp-saving-orbit::before{content:"";position:absolute;inset:6px;border-radius:50%;border:1px solid rgba(191,219,254,.36);border-top-color:rgba(250,204,21,.95);animation:dpSavingOrbit 1.9s linear infinite;}'
      + '.dp-saving-moon{width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff7c2 0%,#fde68a 40%,#f59e0b 100%);box-shadow:0 0 28px rgba(253,224,71,.55),inset -13px 4px 0 rgba(67,56,202,.34);}'
      + '.dp-saving-star{position:absolute;width:9px;height:9px;background:#fff7ed;clip-path:polygon(50% 0,62% 36%,100% 50%,62% 64%,50% 100%,38% 64%,0 50%,38% 36%);box-shadow:0 0 14px rgba(255,255,255,.9);animation:dpSavingPulse 1.6s ease-in-out infinite;}'
      + '.dp-saving-star--a{left:18px;top:21px;}.dp-saving-star--b{right:16px;top:36px;animation-delay:.35s;}.dp-saving-star--c{left:55px;bottom:12px;animation-delay:.7s;}'
      + '.dp-saving-title{font-size:1.05rem;font-weight:900;letter-spacing:.02em;color:#fff7ed;text-shadow:0 0 18px rgba(255,255,255,.36);}'
      + '.dp-saving-desc{margin-top:7px;font-size:.82rem;font-weight:700;line-height:1.55;color:rgba(224,242,254,.9);}'
      + '.dp-saving-bar{width:min(210px,74%);height:6px;margin-top:17px;border-radius:999px;overflow:hidden;background:rgba(15,23,42,.54);border:1px solid rgba(191,219,254,.25);}'
      + '.dp-saving-bar::before{content:"";display:block;width:44%;height:100%;border-radius:inherit;background:linear-gradient(90deg,#fef3c7,#bae6fd,#c4b5fd);animation:dpSavingBar 1.45s ease-in-out infinite;}'
      + '@keyframes dpSavingOrbit{to{transform:rotate(360deg);}}'
      + '@keyframes dpSavingPulse{0%,100%{transform:scale(.85);opacity:.55;}50%{transform:scale(1.22);opacity:1;}}'
      + '@keyframes dpSavingTwinkle{0%,100%{opacity:.68;}50%{opacity:1;}}'
      + '@keyframes dpSavingBar{0%{transform:translateX(-80%);}100%{transform:translateX(230%);}}';
    document.head.appendChild(style);
  }

  function renderProfileSavingCard(profile) {
    var el = document.getElementById('dpMasterCard');
    if (!el) return;
    _dpEnsureSavingCardStyles();
    var safeName = profile && profile.name ? _esc(profile.name) : '새 프로필';
    el.className = 'dp-master-card dp-master-card--saving';
    el.innerHTML =
      '<div class="dp-saving-sky" aria-hidden="true"></div>'
      + '<div class="dp-saving-inner" role="status" aria-live="polite">'
        + '<div class="dp-saving-orbit" aria-hidden="true">'
          + '<div class="dp-saving-moon"></div>'
          + '<span class="dp-saving-star dp-saving-star--a"></span>'
          + '<span class="dp-saving-star dp-saving-star--b"></span>'
          + '<span class="dp-saving-star dp-saving-star--c"></span>'
        + '</div>'
        + '<div class="dp-saving-title">' + safeName + '님의 운명 카드를 새기는 중</div>'
        + '<div class="dp-saving-desc">달빛 아래 별의 좌표를 맞추고 있습니다.</div>'
        + '<div class="dp-saving-bar" aria-hidden="true"></div>'
      + '</div>';
  }

  function renderProfileLoadingCard() {
    var el = document.getElementById('dpMasterCard');
    if (!el) return;
    // \uCCAB \uD398\uC778\uD2B8 \uC815\uC801 \uC2A4\uCF08\uB808\uD1A4(dp-master-card--moon-loading)\uACFC \uB3D9\uC77C\uD55C \uB9C8\uD06C\uC5C5/\uD074\uB798\uC2A4\uB97C
    // \uC7AC\uC0AC\uC6A9\uD574 \uAE5C\uBE61\uC784\uC744 \uC5C6\uC560\uACE0, \uC5F0\uC774(\uAF43)\u00B7\uB124\uC624(\uB2EC\uBE5B) \uC591 \uD14C\uB9C8\uC5D0\uC11C \uB2E4\uD06C \uD50C\uB798\uC2DC \uC5C6\uC774
    // \uBC1D\uC740 \uAF43 \uC2A4\uCF08\uB808\uD1A4\uC744 \uC720\uC9C0\uD55C\uB2E4(\uB2E4\uD06C --saving \uCE74\uB4DC\uB85C \uAD50\uCCB4\uD558\uC9C0 \uC54A\uC74C).
    el.className = 'dp-master-card dp-master-card--empty dp-master-card--moon-loading moon-destiny-form';
    el.innerHTML =
      '<svg class="moon-form-stars" aria-hidden="true" width="72" height="28" viewBox="0 0 72 28">'
        + '<circle class="moon-form-progress-dot moon-form-progress-dot--active" cx="8" cy="14" r="4"></circle>'
        + '<ellipse class="moon-form-progress-petal" cx="24" cy="14" rx="3" ry="6" transform="rotate(-24 24 14)"></ellipse>'
        + '<circle class="moon-form-progress-dot" cx="38" cy="14" r="3"></circle>'
        + '<ellipse class="moon-form-progress-petal" cx="52" cy="14" rx="3" ry="6" transform="rotate(24 52 14)"></ellipse>'
        + '<circle class="moon-form-progress-dot" cx="66" cy="14" r="3"></circle>'
      + '</svg>'
      + '<div class="dp-mc-empty-inner moon-form-header" role="status" aria-live="polite">'
        + '<span class="moon-form-header__icon" aria-hidden="true">'
          + '<svg width="32" height="32" viewBox="0 0 32 32" fill="none">'
            + '<ellipse cx="16" cy="7.6" rx="4.2" ry="7.1" fill="currentColor" opacity="0.7"></ellipse>'
            + '<ellipse cx="16" cy="24.4" rx="4.2" ry="7.1" fill="currentColor" opacity="0.44"></ellipse>'
            + '<ellipse cx="7.6" cy="16" rx="7.1" ry="4.2" fill="currentColor" opacity="0.52"></ellipse>'
            + '<ellipse cx="24.4" cy="16" rx="7.1" ry="4.2" fill="currentColor" opacity="0.6"></ellipse>'
            + '<ellipse cx="10.1" cy="10.1" rx="3.5" ry="6.2" fill="currentColor" opacity="0.5" transform="rotate(-45 10.1 10.1)"></ellipse>'
            + '<ellipse cx="21.9" cy="21.9" rx="3.5" ry="6.2" fill="currentColor" opacity="0.38" transform="rotate(-45 21.9 21.9)"></ellipse>'
            + '<circle cx="16" cy="16" r="4.1" fill="rgba(255,250,235,0.96)" stroke="rgba(157,23,77,0.24)" stroke-width="0.8"></circle>'
          + '</svg>'
        + '</span>'
        + '<div class="moon-form-header__copy">'
          + '<span class="destiny-input-head__kicker" data-cd-trans="home.input.loadingKicker">DESTINY CARD</span>'
          + '<div class="dp-mc-empty-title destiny-input-head__title" data-cd-trans="home.input.loadingTitle">\uC6B4\uBA85 \uCE74\uB4DC\uAC00 \uD53C\uC5B4\uB0A0 \uC790\uB9AC\uB97C \uBC1D\uD788\uB294 \uC911\uC785\uB2C8\uB2E4.</div>'
          + '<div class="dp-mc-empty-desc destiny-input-head__desc" data-cd-trans="home.input.loadingDesc">\uC800\uC7A5\uB41C \uC0DD\uB144\uC6D4\uC77C\uC758 \uBCC4\uBE5B\uC744 \uB9DE\uCD94\uACE0 \uC788\uC2B5\uB2C8\uB2E4.</div>'
        + '</div>'
      + '</div>'
      + '<div class="dp-mc-loading-action moon-submit-btn moon-submit-btn--primary" aria-hidden="true">'
        + '<span class="moon-submit-btn__star lotus-icon"><svg width="8" height="8" viewBox="0 0 8 8"><path d="M4 0.8L4.9 3.1L7.2 4L4.9 4.9L4 7.2L3.1 4.9L0.8 4L3.1 3.1Z" fill="currentColor"></path></svg></span>'
        + '<span class="moon-submit-btn__text main-txt" data-cd-trans="home.input.loadingAction">\uB098\uC758 \uC6B4\uBA85 \uCE74\uB4DC\uB85C \uC774\uC5B4\uC9C0\uB294 \uC911</span>'
        + '<span class="moon-submit-btn__coin coin-pill">LOADING</span>'
      + '</div>';
  }

  /* 로그인 상태인데 서버 프로필을 못 받아온 최종 상태.
     예전에는 이 경우도 _emptyCard()(= "카드를 새로 작성하세요")로 내려앉아서, 서버에 카드가
     멀쩡히 있는 계정이 기기에 따라 "카드 없음"으로 보였다. 카드가 없는 것과 못 불러온 것은
     다른 상태이므로 분리하고, 사용자가 직접 재조회할 수 있게 한다. */
  /* 문구는 셸의 <template id="dpProfileSyncErrorTpl"> 에 있다(12개 로케일 사전으로 번역됨).
     여기에 한국어를 박지 않는 이유는 그 템플릿 주석 참고. 템플릿이 없는 진입점(다른 셸에서
     이 스크립트만 로드하는 경우)에서는 이미 번역된 기존 키로 최소 안내만 띄운다. */
  function renderProfileSyncErrorCard() {
    var el = document.getElementById('dpMasterCard');
    if (!el) return;
    el.className = 'dp-master-card dp-master-card--empty';
    var tpl = document.getElementById('dpProfileSyncErrorTpl');
    if (tpl && tpl.content) {
      el.innerHTML = '';
      el.appendChild(document.importNode(tpl.content, true));
      _dpApplyTranslationsWithin(el);
      return;
    }
    var inner = document.createElement('div');
    inner.className = 'dp-mc-empty-inner dp-mc-retry-btn';
    var desc = document.createElement('div');
    desc.className = 'dp-mc-empty-desc';
    desc.textContent = _dpText('networkError');
    inner.appendChild(desc);
    inner.onclick = dpRetryProfileSync;
    el.innerHTML = '';
    el.appendChild(inner);
  }

  /* 템플릿을 복제해 붙인 노드는 언어 런타임이 이미 훑고 지나간 뒤라 번역이 안 걸려 있다.
     한국어면 마크업 원문이 곧 정답이므로 아무것도 하지 않는다. */
  function _dpApplyTranslationsWithin(root) {
    try {
      if (!root || typeof window.cdApplyNativeTranslations !== 'function') return;
      if (_dpTextLang() === 'ko') return;
      window.cdApplyNativeTranslations(window.cdGetCurrentLanguage());
    } catch (e) { /* 번역 실패는 표시 자체를 막지 않는다 */ }
  }

  /* 재시도: 서버를 다시 조회한다. 실패 쿨다운을 걷어내야 즉시 재요청이 나간다. */
  function dpRetryProfileSync() {
    _dpClearCooldown('/api/profile');
    _dpClearCooldown('/api/auth/me');
    _dpSessionVerify.checkedAt = 0;
    renderProfileLoadingCard();
    // 🔴 로딩 카드를 그리는 곳은 반드시 실패안전을 함께 건다(아래 _dpArmProfileLoadingFailsafe 주석).
    // 여기만 빠져 있었다 — 콜백이 끝내 안 오면(응답이 영영 안 오는 fetch) 상한이 아예 없는 유일한 경로였다.
    _dpArmProfileLoadingFailsafe();
    _dpLoadFromServer(function(loaded) {
      if (loaded) {
        renderMasterCard(DPStorage.current());
        renderProfileList();
        return;
      }
      _dpRenderProfileSyncFallback();
    });
  }
  window.dpRetryProfileSync = dpRetryProfileSync;

  /* 서버 조회가 끝내 실패했을 때의 최종 렌더. 캐시된 카드가 있으면 그것을 유지하고
     (SWR — 이미 본 카드를 지우지 않는다), 아무것도 없을 때만 오류/재시도 카드를 띄운다. */
  function _dpRenderProfileSyncFallback() {
    var cached = DPStorage.current();
    if (cached) {
      renderMasterCard(cached);
      renderProfileList();
      return;
    }
    if (_dpHasSessionHint()) {
      renderProfileSyncErrorCard();
      return;
    }
    renderMasterCard(null);
    renderProfileList();
  }

  /* 로딩 카드는 스스로 빠져나오지 못한다. 부트스트랩이 어느 단계에서든 조용히 끊기면
     (네트워크 지연·앱의 교차 출처 401·콜백 미호출) 카드가 영구히 "불러오는 중"으로 남고,
     그 아래 입력 폼과 겹쳐 보여 카드가 두 개인 것처럼 읽힌다. 실패해도 최종 상태로 내려온다.
     🔴 로딩 카드를 그리는 곳은 반드시 이 실패안전을 함께 건다 — init 에만 걸려 있던 탓에
     가입 직후 경로(_dpRefreshAuthScopeNow)가 무방비였다.
     진행 중인 서버 조회를 잘라내면 안 된다 — 상한(10s)이 요청 타임아웃(20s)보다 짧아서,
     느린 기기·콜드 워커에서는 응답이 오기도 전에 먼저 터져 빈 카드를 그렸다.
     (앱은 후보 base 를 순회하므로 더 쉽게 걸린다.) 조회가 살아 있으면 한 번 더 기다린다.
     🔴 단 "조회가 살아 있는가"는 **자기가 기다리던 그 조회**로 판단한다. 예전에는 모듈 전역
     _dpLoadFromServerPending 을 그냥 봤는데, 그러면 **남의 갱신이 띄운 요청**이 살아 있는 동안
     3틱을 다 태워 구조가 10초가 아니라 40초로 늘어났다. 그 40초가 인증 이벤트 주기보다 길면
     카드는 사실상 영구히 로딩 상태가 된다. */
  function _dpArmProfileLoadingFailsafe() {
    var failsafeTicks = 0;
    var watchedRequest = _dpLoadFromServerPending;
    var runProfileLoadingFailsafe = function() {
      var card = document.getElementById('dpMasterCard');
      if (!card || card.className.indexOf('dp-master-card--moon-loading') < 0) return;
      if (!watchedRequest) watchedRequest = _dpLoadFromServerPending;
      var stillWaiting = !!watchedRequest && _dpLoadFromServerPending === watchedRequest;
      if (stillWaiting && failsafeTicks < 3) {
        failsafeTicks += 1;
        window.setTimeout(runProfileLoadingFailsafe, PROFILE_LOADING_FAILSAFE_MS);
        return;
      }
      _dpRenderProfileSyncFallback();
    };
    window.setTimeout(runProfileLoadingFailsafe, PROFILE_LOADING_FAILSAFE_MS);
  }

  function _zodiacEmoji(year) {
    var animals = ['🐀','🐂','🐅','🐇','🐉','🐍','🐎','🐑','🐒','🐓','🐕','🐖'];
    return animals[(year - 4 + 120) % 12];
  }
  function _esc(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  /* ──────────────────────────────────────────
     3-A. Data Injection & Execution Pipeline
          프로필 → 폼 → 비동기 계산 실행
  ────────────────────────────────────────── */
  /** 베다점 등 외부로 넘길 때 location/birth null 보정 (서울 기본값) */
  function _normalizeProfileForVedic(profile) {
    if (!profile) return profile;
    var parsedBirth = null;
    if (typeof profile.birthDate === 'string') {
      var dparts = profile.birthDate.split(/[-/]/);
      if (dparts.length >= 3) {
        parsedBirth = {
          year: parseInt(dparts[0], 10),
          month: parseInt(dparts[1], 10),
          day: parseInt(dparts[2], 10)
        };
      } else if (dparts.length === 1 && dparts[0].length >= 8) {
        parsedBirth = {
          year: parseInt(dparts[0].slice(0, 4), 10),
          month: parseInt(dparts[0].slice(4, 6), 10),
          day: parseInt(dparts[0].slice(6, 8), 10)
        };
      }
    }
    var b = profile.birth || {
      year: profile.birthYear != null ? profile.birthYear : (parsedBirth && parsedBirth.year),
      month: profile.birthMonth != null ? profile.birthMonth : (parsedBirth && parsedBirth.month),
      day: profile.birthDay != null ? profile.birthDay : (parsedBirth && parsedBirth.day),
      hour: profile.birthHour,
      minute: profile.birthMinute,
      calType: profile.calType
    };
    if (!b || (b.year == null && b.month == null && b.day == null && profile.birthDate == null)) return profile;
    if ((b.hour == null || b.hour === '') && profile.birthHour != null && profile.birthHour !== '') b.hour = profile.birthHour;
    if ((b.minute == null || b.minute === '') && profile.birthMinute != null && profile.birthMinute !== '') b.minute = profile.birthMinute;
    if ((b.hour == null || b.hour === '' || b.minute == null || b.minute === '') && typeof profile.birthTime === 'string') {
      var tparts = profile.birthTime.split(':');
      if (tparts.length >= 2) {
        if (b.hour == null || b.hour === '') b.hour = parseInt(tparts[0], 10);
        if (b.minute == null || b.minute === '') b.minute = parseInt(tparts[1], 10);
      }
    }
    var l = profile.location || {};
    var latNum = (typeof l.lat === 'number' && !isNaN(l.lat)) ? l.lat : parseFloat(l.lat);
    var lngNum = (typeof l.lng === 'number' && !isNaN(l.lng)) ? l.lng
      : ((typeof l.lon === 'number' && !isNaN(l.lon)) ? l.lon : (parseFloat(l.lng) || parseFloat(l.lon)));
    var baseTzNum = (typeof l.baseTzOffset === 'number' && !isNaN(l.baseTzOffset)) ? l.baseTzOffset : parseFloat(l.baseTzOffset);
    var tzOffsetNum = (typeof l.tzOffset === 'number' && !isNaN(l.tzOffset)) ? l.tzOffset : parseFloat(l.tzOffset);
    var lat = (typeof latNum === 'number' && !isNaN(latNum)) ? latNum : 37.5665;
    var lng = (typeof lngNum === 'number' && !isNaN(lngNum)) ? lngNum : 126.978;
    var tzHours = (typeof baseTzNum === 'number' && !isNaN(baseTzNum)) ? baseTzNum
      : ((typeof tzOffsetNum === 'number' && !isNaN(tzOffsetNum)) ? (Math.abs(tzOffsetNum) <= 24 ? tzOffsetNum : tzOffsetNum / 60) : 9);
    return {
      id: profile.id,
      name: profile.name,
      gender: profile.gender,
      birth: {
        year: parseInt(b.year, 10),
        month: parseInt(b.month, 10),
        day: parseInt(b.day, 10),
        hour: b.hour != null ? b.hour : 12,
        minute: b.minute != null ? b.minute : 0,
        calType: b.calType || 'solar'
      },
      location: {
        label: l.label || '대한민국 (서울)',
        tz: l.tz || 'Asia/Seoul',
        lat: lat,
        lng: lng,
        tzOffset: tzHours,
        baseTzOffset: tzHours,
        dstMinutes: l.dstMinutes
      }
    };
  }

  function _dpPad2(value) {
    var n = parseInt(value, 10);
    if (!isFinite(n)) n = 0;
    return String(n).padStart(2, '0');
  }

  function _buildVedicBridgePayload(profile) {
    var normalized = _normalizeProfileForVedic(profile) || profile || {};
    var b = normalized.birth || {};
    var l = normalized.location || {};

    var year = parseInt(b.year, 10);
    var month = parseInt(b.month, 10);
    var day = parseInt(b.day, 10);
    var hour = parseInt(b.hour, 10);
    var minute = parseInt(b.minute, 10);

    if (!isFinite(year)) year = 1990;
    if (!isFinite(month)) month = 1;
    if (!isFinite(day)) day = 1;
    if (!isFinite(hour)) hour = 12;
    if (!isFinite(minute)) minute = 0;

    var lat = parseFloat(l.lat);
    var lng = parseFloat(l.lng);
    if (!isFinite(lng)) lng = parseFloat(l.lon);
    if (!isFinite(lat)) lat = 37.5665;
    if (!isFinite(lng)) lng = 126.978;

    var tzHours = parseFloat(l.baseTzOffset);
    if (!isFinite(tzHours)) {
      tzHours = parseFloat(l.tzOffset);
      if (isFinite(tzHours) && Math.abs(tzHours) > 24) tzHours = tzHours / 60;
    }
    if (!isFinite(tzHours)) tzHours = 9;

    var bridge = {
      id: normalized.id,
      name: normalized.name,
      gender: normalized.gender,
      birth: {
        year: year,
        month: month,
        day: day,
        hour: b.timeUnknown ? null : hour,
        timeUnknown: b.timeUnknown === true,
        minute: b.timeUnknown ? null : minute,
        calType: b.calType || 'solar'
      },
      location: {
        label: l.label || '대한민국 (서울)',
        tz: l.tz || 'Asia/Seoul',
        lat: lat,
        lng: lng,
        tzOffset: tzHours,
        baseTzOffset: tzHours,
        dstMinutes: l.dstMinutes
      }
    };

    bridge.birthYear = year;
    bridge.birthMonth = month;
    bridge.birthDay = day;
    bridge.timeUnknown = bridge.birthTimeUnknown = b.timeUnknown === true;
    bridge.birthHour = b.timeUnknown ? null : hour;
    bridge.birthMinute = b.timeUnknown ? null : minute;
    bridge.calType = bridge.birth.calType;
    bridge.birthDate = year + '-' + _dpPad2(month) + '-' + _dpPad2(day);
    bridge.birthTime = b.timeUnknown ? '' : _dpPad2(hour) + ':' + _dpPad2(minute);
    bridge.lat = lat;
    bridge.lng = lng;
    bridge.lon = lng;
    bridge.timezone = tzHours;
    bridge.tzOffset = tzHours;
    bridge.baseTzOffset = tzHours;

    return bridge;
  }

  function _resolveVedicProfileCandidate() {
    function hasBirth(p) {
      if (!(p && p.birth)) return false;
      var by = parseInt(p.birth.year, 10);
      var bm = parseInt(p.birth.month, 10);
      var bd = parseInt(p.birth.day, 10);
      return !isNaN(by) && !isNaN(bm) && !isNaN(bd);
    }
    function hasTime(p) {
      return !!(p && p.birth && p.birth.hour != null && p.birth.minute != null);
    }
    var cur = _normalizeProfileForVedic(DPStorage.current());
    if (hasBirth(cur)) return cur;
    var list = DPStorage.list();
    if (!Array.isArray(list) || list.length === 0) return null;
    var firstBirth = null;
    for (var i = 0; i < list.length; i++) {
      var normalized = _normalizeProfileForVedic(list[i]);
      if (!hasBirth(normalized)) continue;
      if (!firstBirth) firstBirth = normalized;
      if (hasTime(normalized)) return normalized;
    }
    return firstBirth;
  }

  function _fortuneStartMessage(profileName, type) {
    var safeName = _esc(profileName || '');
    if (type === 'saju')   return '✦ ' + safeName + ' · 사주 풀이를 시작합니다';
    if (type === 'sukuyo') return '✦ ' + safeName + ' · 숙요점 분석을 준비합니다';
    if (type === 'ziwei')  return '✦ ' + safeName + ' · 자미두수 명반을 여는 중입니다';
    if (type === 'astro')  return '✦ ' + safeName + ' · 점성술 코즈믹 차트를 준비합니다';
    if (type === 'vedic')  return '✦ ' + safeName + ' · 베다 점성술로 이동합니다';
    if (type === 'flower') return '✦ ' + safeName + ' · 운명의 꽃 탭으로 이동합니다';
    if (type === 'tarot')  return '✦ ' + safeName + ' · 명리학 타로를 펼칩니다';
    if (type === 'juyuk')  return '✦ ' + safeName + ' · 주역 거북점을 준비합니다';
    if (type === 'kemet')  return '✦ ' + safeName + ' · 이집트 신탁을 준비합니다';
    return '✦ ' + safeName + ' · 운세 분석을 시작합니다';
  }

  /* 셸에 지연 로드되는 모달 오프너를 공용 경로로 연다(진입 과금 없음 — 각 모듈이 결과 시점에 자체 과금한다).
     🔴 모바일에서는 지연마운트가 오버레이를 DOM 에서 통째로 떼어내고(index.html 의
        mobile-home-lazy-mount), 오프너들은 오버레이가 없으면 조용히 return 한다.
        그래서 호출 전에 반드시 되붙인다 — 선례는 js/saju-engine.js 의 tsModal 마운트. */
  function _dpOpenShellAction(action, overlayId, failLabel) {
    function _fail() {
      _toast('⚠️ ' + failLabel + ' 모듈을 불러오지 못했습니다. 잠시 후 다시 시도하세요.', 'warn');
    }
    try {
      var lazy = window.__cdMobileHomeLazyMount;
      if (lazy && typeof lazy.mount === 'function') lazy.mount(overlayId);
    } catch (_) {}
    if (typeof window[action] === 'function') { window[action](); return; }

    var loaders = window.__cdLazyActionLoaders;
    if (!loaders || typeof loaders[action] !== 'function') { _fail(); return; }
    try { loaders[action](); } catch (_) { _fail(); return; }

    var tries = 0;
    (function _waitForOpener() {
      if (typeof window[action] === 'function') { window[action](); return; }
      tries += 1;
      if (tries >= 24) { _fail(); return; }
      setTimeout(_waitForOpener, 40);
    })();
  }

  function _runSajuWhenReady() {
    var scope = _dpGetProfileScope();
    var ready = typeof window.__cdEnsureSajuCoreLoaded === 'function' ? window.__cdEnsureSajuCoreLoaded() : Promise.resolve();
    return Promise.resolve(ready).then(function() {
      if (scope !== _dpGetProfileScope()) return;
      if (typeof window.checkPrivacyAndCalculate !== 'function') throw new Error('SAJU_MODULE_NOT_READY');
      return window.checkPrivacyAndCalculate();
    }).catch(function(err) {
      console.error('[DP] 사주 준비 실패:', err);
      _toast('사주 풀이를 준비하지 못했어요. 잠시 후 다시 눌러 주세요.', 'warn');
    }).finally(function() { if(window.__cdDirectSajuEntryState) window.__cdDirectSajuEntryState.inFlight=false; });
  }

  function _injectAndRun(profile, fortuneType) {
    if (!profile) {
      _toast('⚠️ 활성화된 프로필이 없습니다', 'warn');
      return;
    }
    var b = profile.birth;
    var l = profile.location || {};
    var profileLng = (l.lng !== undefined && l.lng !== null && !isNaN(Number(l.lng)))
      ? Number(l.lng)
      : ((l.lon !== undefined && l.lon !== null && !isNaN(Number(l.lon))) ? Number(l.lon) : null);

    /* 필수값 검증 */
    if (!b || !b.year || !b.month || !b.day) {
      _toast('⚠️ 생년월일 데이터가 없습니다. 프로필을 다시 저장하세요.', 'warn');
      var formEl = document.querySelector('.input-section');
      if (formEl) formEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (!l.tz || profileLng === null) {
      var fallbackSel = document.getElementById('birthCountry');
      var fallbackOpt = fallbackSel ? fallbackSel.options[fallbackSel.selectedIndex] : null;
      if (fallbackOpt) {
        if (!l.tz) l.tz = fallbackSel.value || 'Asia/Seoul';
        if (profileLng === null) {
          var fallbackLng = parseFloat(fallbackOpt.getAttribute('data-long') || '127');
          profileLng = isNaN(fallbackLng) ? 127.0 : fallbackLng;
        }
      } else {
        if (!l.tz) l.tz = 'Asia/Seoul';
        if (profileLng === null) profileLng = 127.0;
      }
    }

    /* 시각 피드백 먼저 */
    spawnStardust(document.getElementById('dpMasterCard'));
    _toast(_fortuneStartMessage(profile.name, fortuneType || 'saju'), 'success');

    /* ① 폼 데이터 주입 */
    var nameEl = document.getElementById('nameInput');
    if (nameEl) nameEl.value = profile.name || '';

    var bdEl = document.getElementById('birthDate');
    if (bdEl) bdEl.value = _dpBuildProfileBirthDateValue(b.year, b.month, b.day);

    var calBtns = document.querySelectorAll('input[name="calType"]');
    calBtns.forEach(function(btn) { btn.checked = btn.value === (b.calType || 'solar'); });

    var hourEl = document.getElementById('birthHour');
    var minEl  = document.getElementById('birthMinute');
    window.__cdBirthTimeUnknown = b.timeUnknown === true;
    if (hourEl) hourEl.value = b.timeUnknown ? '' : (b.hour != null ? b.hour : '');
    if (minEl) minEl.value = b.timeUnknown ? '' : (b.minute != null ? b.minute : '');

    /* ② 장소 선택 — tz 일치 옵션 중 좌표 최근접 매칭(전 지역 정확 복원), 폴백 tz-only */
    var countrySel = document.getElementById('birthCountry');
    if (countrySel && l.tz) {
      _dpSelectBirthPlaceOption(countrySel, l.tz, profileLng, (l.lat != null ? l.lat : l.latitude));
    }

    /* ③ 성별 동기화 */
    if (window.setGender) window.setGender(profile.gender || 'F');
    window._gender = profile.gender || 'F';

    /* ③-2. 성별 버튼 UI 동기화 */
    var btnF = document.getElementById('btnF');
    var btnM = document.getElementById('btnM');
    if (btnF || btnM) {
      var gender = profile.gender || 'F';
      if (btnF) {
        if (gender === 'F') {
          btnF.classList.add('selected');
          btnM && btnM.classList.remove('selected');
        } else {
          btnF.classList.remove('selected');
        }
      }
      if (btnM) {
        if (gender === 'M') {
          btnM.classList.add('selected');
          btnF && btnF.classList.remove('selected');
        } else {
          btnM.classList.remove('selected');
        }
      }
    }

    /* ④ 미리보기 갱신 — 예외 처리 강화 */
    try {
      if (window.updateLunarPreview && typeof window.updateLunarPreview === 'function') {
        window.updateLunarPreview('birthDate', 'calType', 'lunarPreview');
      }
    } catch (err) {
      console.error('[DP] 음력 미리보기 갱신 실패:', err);
    }
    try {
      if (window.updateCorrectedTimePreview && typeof window.updateCorrectedTimePreview === 'function') {
        window.updateCorrectedTimePreview();
      }
    } catch (err) {
      console.error('[DP] 시간 보정 미리보기 갱신 실패:', err);
    }

    requestAnimationFrame(function() { _runSajuWhenReady(); });
  }

  /* ──────────────────────────────────────────
     6. UI — Profile Constellation List (바텀 시트)
  ────────────────────────────────────────── */

  function _dpProfileListTimeLabel(profile, correctedTime) {
    var birth = profile && profile.birth || {};
    if (birth.timeUnknown === true || profile && profile.birthTimeUnknown === true) return '생시 모름';
    if (birth.hour == null || birth.minute == null) return '생시 미입력';
    return '진태양시 ' + correctedTime;
  }

  function renderProfileList() {
    _dpRenderBirthProfileChoices();
    var list = DPStorage.list();
    /* 편집 대상이 목록에서 사라졌으면(삭제·다른 탭 동기화·서버 재조회) 편집 모드를 닫는다.
       renderProfileList 는 프로필이 바뀌는 모든 지점에서 불리므로, 흩어놓는 대신 여기 한 곳에서 자가 치유한다. */
    if (_dpProfileEditTargetId && !_dpFindProfileById(list, _dpProfileEditTargetId)) _dpClearProfileEditMode();
    var currId = (DPStorage.current() || {}).id;
    var container = document.getElementById('dpListInner');
    if (!container) return;

    if (list.length === 0) {
      container.innerHTML = '<div class="dp-list-empty">' + _esc(_dpText('profileEmptyTitle'))
        + '<br><small>' + _esc(_dpText('profileEmptyHint')) + '</small>'
        + '<br><button type="button" class="dp-list-empty-cta" onclick="dpStartProfileCreate();"'
        + '>' + _esc(_dpText('profileAddNew')) + '</button></div>';
      return;
    }

    // Render placeholder first to prevent blank modal during slower mobile paints.
    container.innerHTML = '<div class="dp-list-empty">프로필 목록을 불러오는 중...</div>';

    var _dpRenderProfileListFrame = function(callback) { callback(); };
    _dpRenderProfileListFrame(function() {
      try {
        var access = _dpProfileAccess || {};
        var selectionRequired = !!access.selectionRequired;
        var lockedProfileId = String(access.lockedProfileId || '').trim();
        var lockedNotice = selectionRequired
          ? '<div style="margin-top:10px;padding:8px 12px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.4);border-radius:8px;text-align:center;font-size:0.72rem;color:#fbbf24;">계속 진행하려면 사용할 프로필을 골라 주세요.</div>'
          : '';

        /* 카드를 이미 가진 사용자에게도 추가 진입점이 보여야 한다. 빈 상태 CTA는 list.length === 0 에서만
           렌더되므로, 보유자에겐 이 버튼이 유일한 명시적 "새로 만들기" 경로다. 편집 모드 취소도 겸한다. */
        var addCardButton = '<button type="button" class="dp-list-add" onclick="dpStartProfileCreate();"'
          + ' aria-label="' + _esc(_dpText('profileAddNewAria')) + '">' + _esc(_dpText('profileAddNew')) + '</button>';

    container.innerHTML = addCardButton + list.map(function(p, idx) {
          var safe = p || {};
          var b = safe.birth || {};
          var l = safe.location || {};
          var safeHour = (typeof b.hour === 'number') ? b.hour : 12;
          var safeMinute = (typeof b.minute === 'number') ? b.minute : 0;
          var safeLng = (typeof l.lng === 'number') ? l.lng : 127.0;
          var safeTzOffset = (typeof l.tzOffset === 'number') ? l.tzOffset : 9;
          var safeYear = (typeof b.year === 'number') ? b.year : new Date().getFullYear();
          var safeMonth = (typeof b.month === 'number') ? b.month : 1;
          var safeDay = (typeof b.day === 'number') ? b.day : 1;

          var isActive = safe.id === currId;
                var tzResolved = resolveTimezoneOffset(
                  { year: safeYear, month: safeMonth, day: safeDay, hour: safeHour, minute: safeMinute },
                  { tz: l.tz, tzOffset: safeTzOffset, baseTzOffset: l.baseTzOffset }
                );
                var tso = calcTrueSolarOffset(safeLng, tzResolved.tzOffsetHours);
          var corrected = applyTrueSolarOffset(safeHour, safeMinute, tso);
          var tsStr = String(corrected.h).padStart(2,'0') + ':' + String(corrected.m).padStart(2,'0');
          var timeLabel = _dpProfileListTimeLabel(safe, tsStr);
          var genderKey = String(safe.gender || '').toLowerCase();
          var profileGender = ['m', 'male', '남성'].indexOf(genderKey) >= 0 ? '남성' : ['f', 'female', '여성'].indexOf(genderKey) >= 0 ? '여성' : '성별 미입력';
          var zodiac = _zodiacEmoji(safeYear);
          var calLabel = b.calType === 'solar' ? '양' : (b.calType === 'lunar_leap' ? '윤' : '음');
          var birthLabel = b.year && b.month && b.day ? '[' + calLabel + '] ' + b.year + '.' + b.month + '.' + b.day : '생년월일 미입력';
          var pid = safe.id || ('broken_' + idx);
          var pname = safe.name || '이름 없음';
          var locLabel = l.label || '출생지 미지정';

          return '<div class="dp-list-item' + (isActive ? ' dp-list-item--active' : '') + '"'
            + ' data-profile-id="' + pid + '"'
            + ' role="button" tabindex="0"'
            + ' style="animation-delay:' + (idx * 0.07) + 's; cursor:pointer; touch-action:manipulation; -webkit-tap-highlight-color:transparent;">'
            + '<div class="dp-li-left">'
              + '<div class="dp-li-avatar">' + zodiac + '</div>'
              + '<div class="dp-li-body">'
                + '<div class="dp-li-name">' + _esc(pname)
                  + (isActive ? ' <span class="dp-li-current-badge">현재</span>' : '')
                  + (lockedProfileId && pid === lockedProfileId
                    ? ' <span style="font-size:0.62rem;color:#34d399;background:rgba(52,211,153,0.12);border:1px solid rgba(52,211,153,0.3);padding:1px 6px;border-radius:10px;">확정</span>'
                    : '')
                  + ' <span class="dp-li-gender">' + _esc(profileGender) + '</span>'
                + '</div>'
                + '<div class="dp-li-meta">' + _esc(birthLabel)
                  + ' · ' + _esc(timeLabel) + '</div>'
                + '<div class="dp-li-loc">📍 ' + _esc(locLabel) + '</div>'
              + '</div>'
            + '</div>'
            + '<div class="dp-li-actions" aria-label="' + _esc(_dpText('profileCardManage')) + '">'
              + '<button type="button" class="dp-li-edit" aria-label="' + _esc(_dpText('profileEditAria')) + '" data-profile-edit-marker="profile-list-edit-free-v20261011">수정</button>'
              + '<button type="button" class="dp-li-del" aria-label="' + _esc(_dpText('profileDeleteAria')) + '" data-profile-delete-marker="profile-list-delete-free-v20261011">삭제</button>'
            + '</div>'
            + '</div>';
        }).join('') + lockedNotice;
      } catch (err) {
        console.error('[DP] renderProfileList failed', err);
        container.innerHTML = '<div class="dp-list-empty">프로필 목록을 표시할 수 없습니다.<br><small>새로고침 후 다시 시도해주세요.</small></div>';
      }
    });
  }

  /* ──────────────────────────────────────────
     7. 스타더스트(Stardust) 파티클 효과
  ────────────────────────────────────────── */
  function spawnStardust(el) {
    if (!el) return;
    var rect = el.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var cy = rect.top  + rect.height / 2;
    for (var i = 0; i < 12; i++) {
      var dot = document.createElement('div');
      dot.className = 'dp-stardust';
      var angle = (Math.PI * 2 / 12) * i + Math.random() * 0.5;
      var dist  = 30 + Math.random() * 50;
      var tx = Math.cos(angle) * dist;
      var ty = Math.sin(angle) * dist;
      dot.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;'
        + '--tx:' + tx.toFixed(1) + 'px;--ty:' + ty.toFixed(1) + 'px;';
      document.body.appendChild(dot);
      setTimeout(function(d) { if (d.parentNode) d.parentNode.removeChild(d); }, 900, dot);
    }
  }

  /* ──────────────────────────────────────────
     8. 공개 API (window.dp*)
  ────────────────────────────────────────── */
  function _dpApplyProfileToForm(profile) {
    if (!profile || !profile.birth) return;
    var b = profile.birth;
    var l = profile.location || {};
    var nameEl = document.getElementById('nameInput');
    if (nameEl) {
      nameEl.value = profile.name || '';
      _dpDispatchProfileFieldRefresh(nameEl);
    }
    var bdEl = document.getElementById('birthDate');
    if (bdEl) {
      bdEl.value = _dpBuildProfileBirthDateValue(b.year, b.month, b.day);
      try { bdEl.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
    }
    var calBtns = document.querySelectorAll('input[name="calType"]');
    calBtns.forEach(function(btn) {
      btn.checked = btn.value === (b.calType || 'solar');
      if (btn.checked) try { btn.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
    });
    window.__cdApplyingUnknownBirthTime = true;
    var hourEl = document.getElementById('birthHour');
    var minEl = document.getElementById('birthMinute');
    if (hourEl) {
      hourEl.value = b.timeUnknown ? '' : (b.hour != null ? b.hour : '');
      _dpDispatchProfileFieldRefresh(hourEl);
    }
    if (minEl) {
      minEl.value = b.timeUnknown ? '' : (b.minute != null ? b.minute : '');
      _dpDispatchProfileFieldRefresh(minEl);
    }
    window.__cdBirthTimeUnknown = b.timeUnknown === true;
    window.__cdApplyingUnknownBirthTime = false;
    var countrySel = document.getElementById('birthCountry');
    if (countrySel && l.tz) {
      var lng = (l.lng !== undefined && l.lng !== null) ? Number(l.lng) : Number(l.lon);
      _dpSelectBirthPlaceOption(countrySel, l.tz, lng, (l.lat != null ? l.lat : l.latitude));
    }
    if (window.setGender) window.setGender(profile.gender || 'F');
    window._gender = profile.gender || 'F';
    if (window.updateLunarPreview) window.updateLunarPreview('birthDate', 'calType', 'lunarPreview');
    if (window.updateCorrectedTimePreview) window.updateCorrectedTimePreview();
    /* 카드를 폼에 올린 뒤 보이는 시간 입력도 맞춘다 — 안 맞추면 select 만 바뀌고 텍스트는 옛 값이 남는다.
       이 함수는 메인 폼의 #birthHour/#birthMinute/#birthCountry 만 다루므로 메인 필드셋으로 고정한다. */
    _dpSyncBirthTimeTextFromSelects(_DP_BIRTH_TIME_FIELDSETS[0]);
  }

  function _dpDispatchProfileFieldRefresh(el) {
    if (!el) return;
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (_) {}
    try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
  }

  function _dpSetProfileFieldValue(id, value) {
    var el = document.getElementById(id);
    if (!el) return;
    el.value = value == null ? '' : String(value);
    _dpDispatchProfileFieldRefresh(el);
  }

  function _dpClearProfileForm() {
    window.__cdBirthTimeUnknown = false;
    _dpSetProfileFieldValue('nameInput', '');
    _dpSetProfileFieldValue('birthDate', '');
    _dpSetProfileFieldValue('birthHour', '');
    _dpSetProfileFieldValue('birthMinute', '');
    _dpSetProfileFieldValue('birthTimeText', '');
    var calBtns = document.querySelectorAll('input[name="calType"]');
    calBtns.forEach(function(btn) {
      btn.checked = btn.value === 'solar';
      _dpDispatchProfileFieldRefresh(btn);
    });
    if (window.setGender) window.setGender('F');
    window._gender = 'F';
    var btnF = document.getElementById('btnF');
    var btnM = document.getElementById('btnM');
    if (btnF) {
      btnF.classList.add('selected');
      btnF.classList.add('on');
      btnF.setAttribute('aria-pressed', 'true');
    }
    if (btnM) {
      btnM.classList.remove('selected');
      btnM.classList.remove('on');
      btnM.setAttribute('aria-pressed', 'false');
    }
    if (window.updateLunarPreview) window.updateLunarPreview('birthDate', 'calType', 'lunarPreview');
    if (window.updateCorrectedTimePreview) window.updateCorrectedTimePreview();
  }

  function _dpSyncProfileFormToCurrent(profile) {
    if (profile && profile.birth) _dpApplyProfileToForm(profile);
    else _dpClearProfileForm();
  }

  /* 편집 대상이 사라졌거나 맥락이 바뀐 지점에서 반드시 부른다. 플래그가 남으면 다음 "추가"가
     엉뚱한 카드를 덮어쓴다 — 이 기능에서 가장 위험한 실패 모드다. */
  function _dpClearProfileEditMode() {
    if (!_dpProfileEditTargetId) return;
    _dpProfileEditTargetId = '';
    _dpUpdateSaveBtn();
  }

  var _dpProfileSaveInFlight = false;
  window.dpSaveProfile = function() {
    if (_dpProfileSaveInFlight) return;
    var nameField = document.getElementById('nameInput');
    if (nameField && !nameField.value.trim()) { nameField.focus(); nameField.setCustomValidity(_dpBirthFieldText('nameSaveError', '프로필에 저장할 이름을 적어 주세요.')); nameField.reportValidity(); nameField.setCustomValidity(''); return; }
    if (!window.cdValidateBirthFields()) return;
    _dpSyncBirthTimeSelectsFromText(_DP_BIRTH_TIME_FIELDSETS[0]);
    var data = readFormData();
    if (!data) {
      alert('이름과 생년월일을 입력해주세요.');
      return;
    }
    var hasProfiles = DPStorage.list().length > 0;
    /* 수정인지 생성인지는 편집 플래그 하나로만 정한다. "현재 프로필이 있는가"로 유도하면
       카드 보유자가 영구 수정 모드에 갇혀 추가가 불가능해진다. */
    var isUpdate = !!_dpProfileEditTargetId;
    var currentProfile = isUpdate ? _dpFindProfileById(DPStorage.list(), _dpProfileEditTargetId) : null;
    if (isUpdate && !currentProfile) {
      /* 편집 대상이 사라졌다(다른 탭 삭제·서버 동기화). 조용히 생성으로 강등하지 않고 멈춘다. */
      _dpClearProfileEditMode();
      window.alert('수정할 프로필 카드를 찾을 수 없습니다. 목록에서 다시 선택해 주세요.');
      return;
    }
    var mutationAction = isUpdate ? 'update' : 'create';
    var previousBirthSignature = isUpdate ? _dpBirthScopeSignature(currentProfile) : '';
    var createDraftKey = 'cd_profile_create:' + _dpGetProfileScope();
    var createDraft = null;
    var createSignature = JSON.stringify(data);
    try { createDraft = JSON.parse(sessionStorage.getItem(createDraftKey) || 'null'); } catch (_) {}
    var createProfileId = isUpdate
      ? String(currentProfile.id || currentProfile.profileId)
      : String(data.profileId || data.id || '').trim() || _dpBuildProfileCreateId(data && data.name);
    if (!isUpdate && createDraft && createDraft.signature === createSignature) createProfileId = createDraft.profileId;
    if (!isUpdate) { try { sessionStorage.setItem(createDraftKey, JSON.stringify({ signature: createSignature, profileId: createProfileId })); } catch (_) {} }
    data.profileId = createProfileId;
    data.id = createProfileId;
    var createRequestId = _dpBuildProfileManageRequestId(mutationAction, createProfileId);
    var createScope = '';
    /* 2026-10-11: 추가·수정 모두 무료이고 개수 상한이 없다. 결제창은 열지 않는다. */
    var createConfirm = isUpdate ? _dpText('profileEditConfirm') : _dpText('profileCreateConfirm');
    if ((isUpdate || !hasProfiles) && !confirm(createConfirm)) return;
    var btn = document.getElementById('dpSaveBtn');
    notifyForestCard('busy');
    var savingCardVisible = false;
    function restoreCardAfterSaveAttempt() {
      notifyForestCard('ready');
      rollbackOptimisticCreate();
      _dpProfileSaveInFlight = false;
      if (!savingCardVisible) {
        renderMasterCard(DPStorage.current());
        renderProfileList();
        _dpUpdateSaveBtn();
        return;
      }
      savingCardVisible = false;
      renderMasterCard(DPStorage.current());
    }
    var optimisticState = null;
    function applyOptimisticCreate() {
      var scope = _dpGetProfileScope();
      var before = DPStorage.list();
      optimisticState = { scope: scope, profiles: before, currentId: _dpCurrentId };
      var optimisticProfile = _dpNormalizeProfile(Object.assign({}, data, {
        id: createProfileId,
        profileId: createProfileId,
        createdAt: new Date().toISOString(),
        ownerScope: scope,
        syncStatus: 'pending'
      }));
      if (!optimisticProfile) return null;
      var next = before.filter(function(item) { return _dpGetProfileId(item) !== createProfileId; });
      next.push(optimisticProfile);
      _dpSetProfileState(scope, next, createProfileId);
      renderMasterCard(optimisticProfile);
      renderProfileList();
      broadcastProfileChange(optimisticProfile);
      _dpUpdateSaveBtn();
      return optimisticProfile;
    }
    function rollbackOptimisticCreate() {
      if (!optimisticState) return;
      _dpSetProfileState(optimisticState.scope, optimisticState.profiles, optimisticState.currentId);
      optimisticState = null;
    }
    if (btn) {
      btn.disabled = true;
      btn.style.opacity = '0.65';
      btn.style.cursor = 'not-allowed';
    }
    _dpProfileSaveInFlight = true;
    if (!applyOptimisticCreate()) {
      restoreCardAfterSaveAttempt();
      if (btn) {
        btn.disabled = false;
        btn.style.opacity = '';
        btn.style.cursor = '';
      }
      window.alert('프로필 카드 정보를 정리하지 못했습니다. 입력값을 확인한 뒤 다시 시도해 주세요.');
      return;
    }

    _dpVerifyLoginSession(false, { allowIndeterminate: true }).then(function(ok) {
      if (!ok) {
        throw new Error('AUTH_REQUIRED');
      }
      createScope = _dpGetProfileScope();
      return _dpSendProfileMutation(mutationAction, createProfileId, createRequestId, data);
    }).then(function(result) {
      if (!result) return null;
      if (!result || !result.ok) {
        var payload = result && result.data ? result.data : null;
        var msg = String((payload && payload.message) || '').trim();
        if (_dpIsAuthRequiredResult(result)) {
          throw new Error('AUTH_REQUIRED');
        }
        if (result && (result.status === 503 || result.status === 504 || result.status === 0)) {
          throw new Error('PROFILE_MUTATION_TRANSIENT_UNAVAILABLE');
        }
        throw new Error(msg || '프로필 저장 중 오류가 발생했습니다.');
      }

      var payloadOk = result.data && typeof result.data === 'object' ? result.data : {};
      var created = payloadOk.profile && typeof payloadOk.profile === 'object' ? payloadOk.profile : null;
      var scope = _dpGetProfileScope();
      if (createScope && scope !== createScope) {
        restoreCardAfterSaveAttempt();
        _dpLoadFromServer(function(loaded) {
          if (!loaded) return;
          renderMasterCard(DPStorage.current());
          renderProfileList();
          _dpUpdateSaveBtn();
        });
        return null;
      }
      var list = DPStorage.list();
      var nextId = created && created.id ? String(created.id) : '';
      var currentId = String(payloadOk.currentId || nextId);
      if (Array.isArray(payloadOk.profiles)) {
        _dpSetProfileState(scope, payloadOk.profiles, currentId);
      } else if (created && created.id) {
        var replaced = false;
        for (var i = 0; i < list.length; i += 1) {
          if (String(list[i] && list[i].id || '') === nextId) {
            list[i] = created;
            replaced = true;
            break;
          }
        }
        if (!replaced) list.push(created);
        _dpSetProfileState(scope, list, currentId);
      }
      optimisticState = null;
      _dpProfileSaveInFlight = false;
      // 저장이 끝났으면 편집 모드를 닫아, 다음 저장이 이 카드를 다시 덮어쓰지 않게 한다.
      _dpClearProfileEditMode();
      // 시트 안에서 저장했다면 폼을 홈으로 돌려보내 아래 renderProfileList() 결과를 보여 준다.
      _dpReturnFormHome();

      // 저장 성공 직후에는 로컬 상태를 즉시 렌더링해 체감 반응 속도를 우선한다.
      var curr = DPStorage.current();
      savingCardVisible = false;
      spawnStardust(document.getElementById('dpSaveBtn'));
      renderMasterCard(curr);
      renderProfileList();
      _dpScrollProfileIntoViewMobile();
      broadcastProfileChange(curr || created || null);
      notifyForestCard('saved');
      _dpUpdateSaveBtn();
      _dpShowLifeCalibrationNudge(createProfileId);
      if (isUpdate) {
        var savedBirthProfile = _dpFindProfileById(DPStorage.list(), createProfileId) || created || curr || null;
        var savedBirthSignature = _dpBirthScopeSignature(savedBirthProfile);
        if (previousBirthSignature && savedBirthSignature && savedBirthSignature !== previousBirthSignature) {
          _dpBroadcastBirthEdited(createProfileId, savedBirthProfile);
        }
      }

      // 서버 재조회는 백그라운드로 수행해 최종 정합성만 보정한다.
      _dpLoadFromServer(function(loaded) {
        if (!loaded) return;
        var refreshedCurr = DPStorage.current();
        renderMasterCard(refreshedCurr || curr || created || null);
        renderProfileList();
        broadcastProfileChange(refreshedCurr || curr || created || null);
        _dpUpdateSaveBtn();
      });

      _toast('생년월일·출생시간·성별 정보는 운세 서비스 제공 목적에 한해 서버에 안전하게 저장됩니다.', 'privacy');
      return null;
    }).catch(function(err) {
      var msg = String((err && err.message) || '프로필 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
      restoreCardAfterSaveAttempt();
      if (msg === 'AUTH_REQUIRED') {
        if (window.confirm(_dpText('loginRequiredConfirm'))) {
          window.location.href = '/login?next=' + encodeURIComponent(_dpHomeEntryReturnPath());
          return;
        }
        msg = '로그인 상태를 확인한 뒤 다시 시도해 주세요.';
      }
      if (msg === 'PROFILE_MUTATION_TRANSIENT_UNAVAILABLE') {
        msg = '서버 연결이 잠시 불안정해요. 잠시 후 다시 시도해 주세요.';
      }
      window.alert(msg);
    }).finally(function() {
      _dpProfileSaveInFlight = false;
      if (btn) {
        btn.disabled = false;
        btn.style.opacity = '';
        btn.style.cursor = '';
      }
    });
  };

  /* 모바일 터치 이벤트 위임 — iOS Safari onclick 이벤트 유실 방지.
     #dpListInner 는 페이지 로드 시점엔 <template id="dpListSheetTemplate"> 안에 있어
     존재하지 않고, dpOpenList() 가 템플릿을 clone 할 때 비로소 생긴다. 그래서 init() 에서
     바인딩을 시도해도 조회가 실패할 수 있어 _dpEnsureListSheetMounted() 에서도 호출한다. */
  function _dpBindListInnerDelegation(listInner) {
    var listTouchState = { active: false, x: 0, y: 0, startedAt: 0 };
    listInner.addEventListener('touchstart', function(e) {
      _dpRecordTouchTapStart(listTouchState, e);
    }, { passive: true });
    listInner.addEventListener('click', function(e) {
      var targetEl = _resolveEventElement(e.target);
      if (!targetEl) return;
      if (listTouchState.lastHandledAt && Date.now() - listTouchState.lastHandledAt < 700) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        return;
      }
      var delBtn = targetEl.closest('.dp-li-del');
      var editBtn = targetEl.closest('.dp-li-edit');
      var actionItem = targetEl.closest('[data-profile-id]');
      var actionPid = actionItem ? actionItem.getAttribute('data-profile-id') : '';
      if (!actionPid) return;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      listTouchState.lastHandledAt = Date.now();
      listTouchState.lastHandledAction = editBtn ? 'update' : (delBtn ? 'delete' : 'select');
      listTouchState.lastHandledProfileId = actionPid;
      if (editBtn) dpEditProfile(actionPid);
      else if (delBtn) dpDeleteProfile(actionPid);
      else dpSelectProfile(actionPid);
    }, true);
    listInner.addEventListener('touchend', function(e) {
      /* 스크롤이 아닌 탭만 처리 (이동 10px 미만) */
      if (!_dpIsStableTouchTap(listTouchState, e, { moveX: 10, moveY: 16 })) return;
      var targetEl = _resolveEventElement(e.target);
      if (!targetEl) return;
      var delBtn = targetEl.closest('.dp-li-del');
      var editBtn = targetEl.closest('.dp-li-edit');
      if (editBtn) {
        var editItem = targetEl.closest('[data-profile-id]');
        var editPid = editItem ? editItem.getAttribute('data-profile-id') : '';
        if (editPid) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          listTouchState.lastHandledAt = Date.now();
          listTouchState.lastHandledAction = 'update';
          listTouchState.lastHandledProfileId = editPid;
          dpEditProfile(editPid);
        }
        return;
      }
      if (delBtn) {
        var delItem = targetEl.closest('[data-profile-id]');
        var delPid = delItem ? delItem.getAttribute('data-profile-id') : '';
        if (delPid) {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          listTouchState.lastHandledAt = Date.now();
          listTouchState.lastHandledAction = 'delete';
          listTouchState.lastHandledProfileId = delPid;
          dpDeleteProfile(delPid);
        }
        return;
      }
      var item = targetEl.closest('[data-profile-id]');
      if (item && !targetEl.closest('.dp-li-del')) {
        var pid = item.getAttribute('data-profile-id');
        if (pid) {
          if (e.cancelable) e.preventDefault();
          listTouchState.lastHandledAt = Date.now();
          listTouchState.lastHandledAction = 'select';
          listTouchState.lastHandledProfileId = pid;
          dpSelectProfile(pid);
        }
      }
    }, { passive: false });
    listInner.addEventListener('touchcancel', function() {
      _dpResetTouchTapState(listTouchState);
    }, { passive: true });
  }

  var _dpListOpenedAt = 0;
  /* 홈의 큰 카드는 상시 노출하지 않고 마이 시트 안에서만 보여 준다. DOM 을 복제하면
     레벨 이벤트와 프로필 메뉴 바인딩이 두 벌로 갈라지므로, 폼과 같은 대여 패턴을 쓴다. */
  var _dpMasterCardHomeAnchor = null;
  var _dpAttendanceHomeAnchor = null;

  function _dpBorrowMasterCardIntoSheet(sheet) {
    if (_dpMasterCardHomeAnchor) return true;
    var card = document.getElementById('dpMasterCard');
    var host = sheet ? sheet.querySelector('#dpMasterCardHost') : null;
    if (!card || !host || !card.parentNode) return false;
    _dpMasterCardHomeAnchor = { parent: card.parentNode, next: card.nextSibling };
    host.appendChild(card);
    // Keep one live attendance widget: its controller and request state stay intact.
    var attendance = document.querySelector('[data-cd-honey-widget]');
    if (attendance && attendance.parentNode) {
      _dpAttendanceHomeAnchor = { parent: attendance.parentNode, next: attendance.nextSibling };
      host.appendChild(attendance);
      attendance.hidden = false;
    }
    return true;
  }

  function _dpReturnMasterCardHome() {
    window.dispatchEvent(new CustomEvent('cd:profile-sheet-close'));
    var attendanceAnchor = _dpAttendanceHomeAnchor;
    var attendance = document.querySelector('[data-cd-honey-widget]');
    if (attendanceAnchor && attendance) {
      attendance.hidden = true;
      var attendanceBefore = attendanceAnchor.next && attendanceAnchor.next.parentNode === attendanceAnchor.parent ? attendanceAnchor.next : null;
      attendanceAnchor.parent.insertBefore(attendance, attendanceBefore);
    }
    _dpAttendanceHomeAnchor = null;
    var anchor = _dpMasterCardHomeAnchor;
    if (!anchor) return;
    _dpMasterCardHomeAnchor = null;
    var card = document.getElementById('dpMasterCard');
    if (!card || !anchor.parent) return;
    var before = (anchor.next && anchor.next.parentNode === anchor.parent) ? anchor.next : null;
    anchor.parent.insertBefore(card, before);
  }

  /* ── 시트 ↔ 홈 폼 노드 대여 ──────────────────────────────────────────────
     시트의 "새로 만들기"/"수정"은 원래 시트를 닫고 홈의 #destinyCardForm 까지 스크롤했다.
     화면이 통째로 바뀌어 맥락이 끊기므로, 시트가 열려 있는 동안에는 그 폼 노드를 시트 안으로
     그대로 옮겨 온다.
     🔴 마크업을 복제하지 않는다 — #birthDate·#birthHour·#birthMinute·#birthCountry 를 id 로
     읽는 곳이 8개 파일 28곳이라 두 벌이 되면 어느 쪽을 읽는지 알 수 없어진다. 노드를 옮기면
     입력값(select 선택·타이핑 중인 값)도 그대로 따라오므로 동기화 코드도 필요 없다. */
  var _dpFormHomeAnchor = null;

  function _dpBorrowFormIntoSheet(sheet) {
    if (_dpFormHomeAnchor) return true;
    var form = document.getElementById('destinyCardForm');
    var host = sheet ? sheet.querySelector('#dpFormHost') : null;
    if (!form || !host || !form.parentNode) return false;
    _dpFormHomeAnchor = {
      parent: form.parentNode,
      next: form.nextSibling,
      /* 홈 축약 규칙(html:not(.cd-home-expanded) body [data-cd-home-secondary]{display:none})은
         자손 선택자라 시트 안에서도 그대로 먹는다. 속성을 잠시 떼고 되돌릴 때 복구한다. */
      secondary: form.hasAttribute('data-cd-home-secondary')
    };
    if (_dpFormHomeAnchor.secondary) form.removeAttribute('data-cd-home-secondary');
    host.appendChild(form);
    host.hidden = false;
    sheet.classList.add('dp-sheet--form-view');
    return true;
  }

  function _dpReturnFormHome() {
    var anchor = _dpFormHomeAnchor;
    if (!anchor) return;
    _dpFormHomeAnchor = null;
    var form = document.getElementById('destinyCardForm');
    if (form && anchor.parent) {
      if (anchor.secondary) form.setAttribute('data-cd-home-secondary', '');
      var before = (anchor.next && anchor.next.parentNode === anchor.parent) ? anchor.next : null;
      anchor.parent.insertBefore(form, before);
    }
    var host = document.getElementById('dpFormHost');
    if (host) host.hidden = true;
    var sheet = document.getElementById('dpListSheet');
    if (sheet) sheet.classList.remove('dp-sheet--form-view');
  }

  /* 폼을 사용자 앞에 내놓는 단일 지점. 시트가 열려 있으면 시트 안에서 보여 주고, 아니면
     종전대로 시트를 닫고 홈의 폼으로 내려간다. 펼치기·스크롤 구현은 dpScrollToForm 하나뿐이다. */
  function _dpRevealProfileForm() {
    var sheet = document.getElementById('dpListSheet');
    if (sheet && sheet.classList.contains('dp-sheet--open') && _dpBorrowFormIntoSheet(sheet)) {
      var scroller = sheet.querySelector('.dp-list-scroll');
      if (scroller) scroller.scrollTop = 0;
      return;
    }
    dpCloseList();
    if (typeof window.dpScrollToForm === 'function') window.dpScrollToForm();
  }

  /* 가입 직후 1회. 카드 0장이 확정이라 빈 홈에 사용자를 세워 둘 이유가 없어 폼까지 데려간다.
     dpScrollToForm 이 이미 __cdExpandHome 을 부르므로 여기서 또 펼치지 않는다. */
  function _dpNudgeFreshSignupToForm() {
    if (typeof window.dpScrollToForm !== 'function') return;
    var run = function() {
      try { window.dpScrollToForm(); } catch (e) {}
    };
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(run);
    else window.setTimeout(run, 0);
  }

  function _dpEnsureListSheetMounted() {
    var sheet = document.getElementById('dpListSheet');
    var overlay = document.getElementById('dpListOverlay');
    if (sheet && overlay) return { sheet: sheet, overlay: overlay };
    var template = document.getElementById('dpListSheetTemplate');
    if (!template || !template.content) return null;
    var fragment = template.content.cloneNode(true);
    document.body.appendChild(fragment);
    sheet = document.getElementById('dpListSheet');
    overlay = document.getElementById('dpListOverlay');
    if (!sheet || !overlay) return null;
    if (!sheet.__dpLazyBound) {
      sheet.__dpLazyBound = true;
      var closeBtn = sheet.querySelector('.dp-sheet-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', function(e) {
          e.preventDefault();
          dpCloseList();
        });
      }
      overlay.addEventListener('click', function(e) {
        e.preventDefault();
        dpCloseList();
      });
      var listInner = sheet.querySelector('#dpListInner');
      if (listInner) _dpBindListInnerDelegation(listInner);
    }
    return { sheet: sheet, overlay: overlay };
  }

  function _dpUnmountListSheetAfterClose(sheet, overlay) {
    window.setTimeout(function() {
      var currentSheet = document.getElementById('dpListSheet');
      /* 260ms 안에 시트를 다시 열었다면 이 타이머는 남의 시트를 건드리는 셈이라 아무것도 하지 않는다.
         (여기서 무조건 되돌리면 새로 연 시트가 빌려간 폼을 빼앗는다.) */
      if (currentSheet && currentSheet.classList.contains('dp-sheet--open')) return;
      /* 🔴 시트는 닫히고 260ms 뒤 DOM 에서 제거된다. 폼을 빌려간 채로 지우면 홈의 입력 폼이
         통째로 사라지므로, 제거 전에 반드시 되돌린다(dpCloseList 가 이미 돌려놨으면 무동작). */
      _dpReturnFormHome();
      _dpReturnMasterCardHome();
      if (currentSheet) currentSheet.remove();
      var currentOverlay = document.getElementById('dpListOverlay');
      if (currentOverlay && (!currentSheet || !currentSheet.classList.contains('dp-sheet--open'))) currentOverlay.remove();
    }, 260);
  }

  // The same-origin forest panel reuses this editor and its existing payment and save rules.
  var forestCardMode = window.parent !== window && new URLSearchParams(window.location.search).get('forestCard');
  function notifyForestCard(state) {
    if (forestCardMode) window.parent.postMessage({ type: 'cd:forest-card', state: state }, window.location.origin);
  }

  // Main's compact companion entry opens the very same garden as My > Profile.
  // Consume once, and never enable the garden inside the embedded card editor.
  var linkedPetProfileEntry = new URLSearchParams(window.location.search).get('petEntry') === 'my';
  window.dpOpenList = function() {
    if (forestCardMode) {
      var style = document.querySelector('link[data-cd-noncritical-style-src^="/styles/fortune-ui.css"]');
      if (style && !style.sheet) {
        style.addEventListener('load', function() { window.dpOpenList(); }, { once: true });
        style.addEventListener('error', function() { notifyForestCard('error'); }, { once: true });
        style.rel = 'stylesheet';
        style.media = 'all';
        style.href = style.getAttribute('data-cd-noncritical-style-src');
        return;
      }
    }
    var mounted = _dpEnsureListSheetMounted();
    var sheet = mounted && mounted.sheet;
    var overlay = mounted && mounted.overlay;
    var scroller = sheet ? sheet.querySelector('.dp-list-scroll') : null;
    var container = document.getElementById('dpListInner');
    if (!sheet || !overlay) {
      console.error('[DP] list modal elements missing');
      return;
    }

    if (forestCardMode) document.documentElement.classList.add('dp-forest-card');
    var fromMyProfile = window.CodeDestinyShellSheet?.takePetProfileEntry?.();
    sheet.dataset.petEntry = !forestCardMode && (fromMyProfile || linkedPetProfileEntry) ? 'my' : '';
    linkedPetProfileEntry = false;
    _dpBorrowMasterCardIntoSheet(sheet);
    sheet.classList.add('dp-sheet--open');
    overlay.classList.add('dp-sheet--open');
    sheet.setAttribute('aria-hidden', 'false');
    _dpListOpenedAt = Date.now();

    function renderOpenList() {
      try {
        renderProfileList();
        renderMasterCard(DPStorage.current());
        if (forestCardMode === 'create' && !DPStorage.list().length) window.dpStartProfileCreate();
        notifyForestCard('ready');
        if (scroller) scroller.scrollTop = 0;
      } catch (err) {
        console.error('[DP] openList render failed', err);
        if (container) {
          container.innerHTML = '<div class="dp-list-empty">\uD504\uB85C\uD544 \uB85C\uB529 \uC911 \uBB38\uC81C\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4.<br><small>\uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574 \uC8FC\uC138\uC694.</small></div>';
        }
      }

      if (sheet && !_isMobileViewport()) {
        _bodyLocked = true;
        if (window._perf && window._perf.lockBody) window._perf.lockBody();
        else document.body.style.overflow = 'hidden';
      }
    }

    var hasCachedProfiles = false;
    try {
      hasCachedProfiles = DPStorage.list().length > 0;
    } catch (e) {}

    if (_dpHasSessionHint()) {
      if (hasCachedProfiles) {
        renderOpenList();
      } else if (container) {
        container.innerHTML = '<div class="dp-list-empty">\uC0DD\uC131\uD55C \uD504\uB85C\uD544 \uAD8C\uD55C\uC744 \uD655\uC778\uD558\uB294 \uC911...</div>';
      }
      _dpLoadFromServer(function(loaded) {
        if (!loaded) {
          notifyForestCard('error');
          if (!hasCachedProfiles && container) {
            container.innerHTML = '<div class="dp-list-empty">\uC11C\uBC84\uC5D0\uC11C \uD504\uB85C\uD544 \uAD8C\uD55C\uC744 \uD655\uC778\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.<br><small>\uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC5F4\uC5B4 \uC8FC\uC138\uC694.</small></div>';
          }
          return;
        }
        renderOpenList();
      });
      return;
    }

    renderOpenList();
  };

  window.dpCloseList = function() {
    _dpReturnFormHome();
    _dpReturnMasterCardHome();
    var sheet = document.getElementById('dpListSheet');
    var overlay = document.getElementById('dpListOverlay');
    if (sheet) {
      sheet.classList.remove('dp-sheet--open');
      sheet.setAttribute('aria-hidden', 'true');
      if (overlay) overlay.classList.remove('dp-sheet--open');
      _dpUnmountListSheetAfterClose(sheet, overlay);
    }
    if (_bodyLocked) {
      _bodyLocked = false;
      if (window._perf && window._perf.unlockBody) window._perf.unlockBody();
      else document.body.style.overflow = '';
    }

    /* lockBody 잔여 스타일 강제 정리 (모바일 fullscreen 고착 방지) */
    document.body.style.overflow = '';
    document.body.style.position = '';
    document.body.style.top = '';
    document.body.style.width = '';
  };

  window.dpEditProfile = function(id) {
    var profileId = String(id || '').trim();
    var profile = _dpFindProfileById(DPStorage.list(), profileId);
    if (!profile) {
      alert('수정할 프로필 카드를 찾을 수 없습니다.');
      return;
    }
    _dpProfileEditTargetId = profileId;
    DPStorage.setCurrent(profileId);
    _dpSyncProfileFormToCurrent(profile);
    renderMasterCard(profile);
    renderProfileList();
    _dpUpdateSaveBtn();
    _dpRevealProfileForm();
  };

  /* 새 카드 작성 진입점. 편집 모드를 해제하므로 "편집 취소" 역할도 겸한다. */
  window.dpStartProfileCreate = function() {
    _dpProfileEditTargetId = '';
    _dpClearProfileForm();
    renderProfileList();
    _dpUpdateSaveBtn();
    _dpRevealProfileForm();
  };

  window.dpSelectProfile = function(id) {
    var profileId = String(id || '').trim();
    var selectedProfile = _dpFindProfileById(DPStorage.list(), profileId);
    if (!selectedProfile) {
      alert('선택한 프로필 카드를 찾을 수 없습니다.');
      renderProfileList();
      return;
    }
    /* 다른 카드로 옮겨갔으면 이전 편집 대상은 더 이상 유효하지 않다. */
    _dpClearProfileEditMode();
    var access = _dpProfileAccess || {};
    var lockedId = String(access.lockedProfileId || '').trim();
    var isServerLocked = String(access.mode || '').trim() === 'single' || access.locked === true || !!lockedId;
    /* 🔴 서버 동기화는 DPStorage.setCurrent 안의 디바운스 PATCH 하나가 정본이다. 여기서
       _dpCommitSingleProfileSelection 으로 한 발을 더 쏘지 말 것 — 그 요청은 baseCurrentId 를
       싣지 않아 서버의 switchIsSafe 판정(worker/routes/profile.js)에서 **항상** staleSwitchIgnored
       로 거부된다. 즉 Mongo admission 슬롯만 두 배로 쓰면서 아무 일도 안 하고, 실패하면 방금
       고른 카드를 이전 카드로 되돌리기까지 했다(= "카드를 눌러도 이전 프로필로 회귀"의 정체). */
    function activateSelectedProfile() {
      DPStorage.setCurrent(profileId);
      var p = DPStorage.current() || selectedProfile;
      _dpSyncProfileFormToCurrent(p);
      renderMasterCard(p);
      renderProfileList();
      broadcastProfileChange(p);
      _dpUpdateSaveBtn();
      if (!forestCardMode) dpCloseList();
      spawnStardust(document.getElementById('dpMasterCard'));
      _toast('✨ ' + (p ? _esc(p.name) : '') + ' · 프로필 활성화', 'success');
    }

    if (isServerLocked && lockedId && profileId !== lockedId) {
      alert('지금은 이 프로필을 선택할 수 없어요. 프로필 목록을 다시 확인해 주세요.');
      return;
    }

    if (access.selectionRequired === true) {
      var profileName = selectedProfile && selectedProfile.name ? selectedProfile.name : '선택한 프로필';
      if (!confirm(profileName + ' 프로필을 사용할까요?')) return;
      _dpCommitSingleProfileSelection(profileId, function(ok) {
        if (!ok) {
          _dpClearPendingCurrentProfile(profileId);
          _dpLoadFromServer(function(loaded) {
            if (!loaded) return;
            var restored = DPStorage.current();
            _dpSyncProfileFormToCurrent(restored);
            renderMasterCard(restored);
            renderProfileList();
            broadcastProfileChange(restored || null);
            _dpUpdateSaveBtn();
          });
          return;
        }
        _dpProfileAccess.selectionRequired = false;
        _dpProfileAccess.locked = true;
        _dpProfileAccess.lockedProfileId = profileId;
        activateSelectedProfile();
      });
      return;
    }

    activateSelectedProfile();
    return;
  };

  window.dpToggleProfileMenu = function(event) {
    var btn = event && event.currentTarget ? event.currentTarget : document.querySelector('#dpMasterCard .dp-mc-menu-btn');
    _dpToggleProfileMenuFromButton(btn, event, event && event.source);
  };

  window.dpCloseProfileMenu = _dpCloseProfileMenu;

  window.dpRunProfileMenuAction = function(node, event) {
    _dpRunProfileMenuActionNode(node, event);
  };

  window.dpDeleteProfile = function(id) {
    var profileId = String(id || '').trim();
    var list = DPStorage.list();
    var profile = list.find(function(item) { return item && String((item.id || item.profileId) || '').trim() === profileId; });
    if (!profile) {
      alert('삭제할 프로필 카드를 찾을 수 없습니다.');
      return;
    }
    var currentBeforeDelete = DPStorage.current();
    var currentBeforeDeleteId = String((currentBeforeDelete && (currentBeforeDelete.id || currentBeforeDelete.profileId)) || '').trim();
    var wasCurrentProfile = currentBeforeDeleteId === profileId;
    var deletedBirth = profile.birth || {};
    var hasDeletedBirthDate = deletedBirth.year != null && deletedBirth.month != null && deletedBirth.day != null;
    var deletedBirthDate = hasDeletedBirthDate
      ? deletedBirth.year + '-' + String(deletedBirth.month).padStart(2, '0') + '-' + String(deletedBirth.day).padStart(2, '0')
      : '';
    var deletedBirthTime = deletedBirth.hour != null && deletedBirth.minute != null
      ? String(deletedBirth.hour).padStart(2, '0') + ':' + String(deletedBirth.minute).padStart(2, '0')
      : '';
    var formBirthDate = _dpNormalizeBirthDateInputValue((document.getElementById('birthDate') || {}).value || '');
    var rawFormHour = String((document.getElementById('birthHour') || {}).value || '').trim();
    var rawFormMinute = String((document.getElementById('birthMinute') || {}).value || '').trim();
    var formBirthTime = rawFormHour !== '' && rawFormMinute !== ''
      ? rawFormHour.padStart(2, '0') + ':' + rawFormMinute.padStart(2, '0')
      : '';
    var formName = String((document.getElementById('nameInput') || {}).value || '').trim();
    var wasLoadedFormProfile = !!deletedBirthDate
      && formBirthDate === deletedBirthDate
      && (!deletedBirthTime || formBirthTime === deletedBirthTime)
      && (!formName || !profile.name || formName === String(profile.name).trim());
    var deleteLock = _dpReadProfileDeleteLock();
    if (deleteLock.profileId === profileId) {
      var lockAgeMs = deleteLock.startedAt ? (Date.now() - deleteLock.startedAt) : 0;
      if (!lockAgeMs || lockAgeMs < 1200) return;
      if (lockAgeMs < 45000) return;
      _dpClearProfileDeleteLock(profileId);
    }
    var requestId = _dpBuildProfileManageRequestId('delete', profileId);
    _dpSetProfileDeleteLock(profileId);
    var deleteOptimisticState = null;

    function applyOptimisticDelete() {
      var scope = _dpGetProfileScope();
      var before = DPStorage.list();
      deleteOptimisticState = { scope: scope, profiles: before, currentId: _dpCurrentId };
      var nextProfiles = before.filter(function(item) {
        return _dpGetProfileId(item) !== profileId;
      });
      var nextCurrentId = wasCurrentProfile
        ? (_dpGetProfileId(nextProfiles[0]) || '')
        : String(_dpCurrentId || '');
      _dpClearPendingCurrentProfile(profileId);
      _dpSetProfileState(scope, nextProfiles, nextCurrentId);
      var current = DPStorage.current();
      if (wasCurrentProfile || wasLoadedFormProfile) {
        _dpSyncProfileFormToCurrent(current);
      }
      renderMasterCard(current);
      renderProfileList();
      broadcastProfileChange(current || null);
      _dpUpdateSaveBtn();
    }

    function rollbackOptimisticDelete() {
      if (!deleteOptimisticState) return;
      _dpSetProfileState(deleteOptimisticState.scope, deleteOptimisticState.profiles, deleteOptimisticState.currentId);
      deleteOptimisticState = null;
      var current = DPStorage.current();
      if (wasCurrentProfile || wasLoadedFormProfile) {
        _dpSyncProfileFormToCurrent(current);
      }
      renderMasterCard(current);
      renderProfileList();
      broadcastProfileChange(current || null);
      _dpUpdateSaveBtn();
    }

    function requestDelete(paymentContext) {
      _dpSetPaymentPending(true, '\uACB0\uC81C \uD655\uC778 \uD6C4 \uD504\uB85C\uD544 \uCE74\uB4DC\uB97C \uC0AD\uC81C\uD558\uB294 \uC911\uC785\uB2C8\uB2E4...', 'confirm');
      return _dpSendProfileMutation('delete', profileId, requestId, null, paymentContext);
    }

    // 삭제창은 로컬 카드만으로 먼저 열어 체감 지연을 없앤다. 인증과 결제 검증은
    // 사용자가 삭제/결제 방식을 확정한 뒤 서버 요청 직전에 수행한다.
    _dpSetPaymentPending(false);
    _dpRunProfileDeleteGate(profile, profileId, requestId).then(function(paymentContext) {
      if (!paymentContext) return null;
      return _dpVerifyLoginSession(true).then(function(ok) {
        if (!ok) throw new Error('AUTH_REQUIRED');
        return requestDelete(paymentContext);
      });
    }).then(function(result) {
      _dpSetPaymentPending(false);
      if (!result) return;
      if (!result.ok || !result.data || result.data.ok === false) {
        if (_dpIsAuthRequiredResult(result)) throw new Error('AUTH_REQUIRED');
        if (result && (result.status === 503 || result.status === 504 || result.status === 0)) {
          throw new Error('PROFILE_MUTATION_TRANSIENT_UNAVAILABLE');
        }
        throw new Error((result.data && result.data.message) || '프로필 카드 삭제에 실패했습니다.');
      }
      var payload = result.data || {};
      if (payload.profilePolicySnapshot) _dpApplyProfilePolicySnapshot(payload.profilePolicySnapshot, 'profile_delete');
      _dpClearPendingCurrentProfile(profileId);
      if (Array.isArray(payload.profiles)) {
        var nextProfiles = payload.profiles.filter(function(item) {
          return _dpGetProfileId(item) !== profileId;
        });
        var stateSynced = _dpSetProfileState(_dpGetProfileScope(), nextProfiles, payload.currentId || '');
        if (!stateSynced) DPStorage.remove(profileId);
      } else {
        DPStorage.remove(profileId);
      }
      deleteOptimisticState = null;
      var current = DPStorage.current();
      if (wasCurrentProfile || wasLoadedFormProfile) {
        _dpSyncProfileFormToCurrent(current);
      }
      renderMasterCard(current);
      renderProfileList();
      broadcastProfileChange(current || null);
      _dpUpdateSaveBtn();
      _toast('프로필 카드 "' + String((profile && profile.name) || '선택한 프로필') + '"를 삭제했습니다.', 'success');
      _dpLoadFromServer(function(loaded) {
        if (!loaded) return;
        var refreshed = DPStorage.current();
        if (wasCurrentProfile || wasLoadedFormProfile) {
          _dpSyncProfileFormToCurrent(refreshed);
        }
        renderMasterCard(refreshed);
        renderProfileList();
        broadcastProfileChange(refreshed || null);
        _dpUpdateSaveBtn();
      });
      return null;
    }).catch(function(error) {
      _dpSetPaymentPending(false);
      rollbackOptimisticDelete();
      if (String(error && error.message || '') === 'PROFILE_MUTATION_TRANSIENT_UNAVAILABLE') {
        error = new Error('서버 연결이 잠시 불안정해요. 결제 상태는 보존되며, 잠시 후 다시 시도해 주세요.');
      }
      var msg = String(error && error.message || '프로필 카드 삭제 중 오류가 발생했습니다.');
      if (msg === 'AUTH_REQUIRED') msg = '로그인 상태를 확인한 뒤 다시 시도해 주세요.';
      alert(msg);
      _dpLoadFromServer(function(loaded) {
        if (!loaded) return;
        var refreshed = DPStorage.current();
        if (wasCurrentProfile || wasLoadedFormProfile) {
          _dpSyncProfileFormToCurrent(refreshed);
        }
        renderMasterCard(refreshed);
        renderProfileList();
        broadcastProfileChange(refreshed || null);
        _dpUpdateSaveBtn();
      });
    }).then(function() {
      _dpClearProfileDeleteLock(profileId);
    });
  };

  /** 베다점 등 외부 페이지로 넘길 현재 프로필 (저장된 현재 선택 프로필 또는 폼 데이터) */
  window.dpGetDataForVedic = function() {
    var p = _resolveVedicProfileCandidate();
    if (p && p.birth) return _buildVedicBridgePayload(p);
    return _buildVedicBridgePayload(readFormData());
  };

  window.dpLoadProfile = function() {
    var p = DPStorage.current();
    if (!p && _dpHasSessionHint()) {
      _dpLoadFromServer(function(loaded) {
        var refreshed = loaded ? DPStorage.current() : null;
        if (refreshed) {
          window.dpLoadProfile();
          return;
        }
        _toast('⚠️ 불러올 프로필이 없습니다', 'warn');
      });
      return;
    }
    if (!p) { _toast('⚠️ 불러올 프로필이 없습니다', 'warn'); return; }

    var card = document.getElementById('dpMasterCard');
    var b = p.birth, l = p.location || {};

    /* 사주 폼 동기화 (사주 실행 경로 사전 준비)
       🔴 이 블록은 창을 붙인 **뒤** 다음 태스크에서 돈다(아래 _dpSyncFormFromProfile 호출부).
       같은 태스크에 두면 창이 그 작업이 끝난 뒤에야 페인트된다.
       A/B 실측(dist·412x823·CPU 4×·5회, 탭→창이 보이기까지 중앙값):
         같은 태스크 388ms [326–428]  →  다음 태스크 294ms [281–327]  (−94ms)
       운세 실행 경로는 이 동기화에 의존하지 않는다: _injectAndRun 이 프로필 객체로 폼을 다시
       주입하고(:8364), #birthCountry 폴백은 l.tz 가 없을 때만 쓰는데 아래 _dpSelectBirthPlaceOption
       은 l.tz 가 있을 때만 돈다 = 두 조건이 서로 배타적이다. */
    function _dpSyncFormFromProfile() {
      var nameEl = document.getElementById('nameInput');
      if (nameEl) nameEl.value = p.name || '';
      var bdEl = document.getElementById('birthDate');
      if (bdEl) {
        bdEl.value = _dpBuildProfileBirthDateValue(b.year, b.month, b.day);
        try { bdEl.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
      }
      var calBtns = document.querySelectorAll('input[name="calType"]');
      calBtns.forEach(function(btn) {
        btn.checked = btn.value === (b.calType || 'solar');
        if (btn.checked) try { btn.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
      });
      var hourEl = document.getElementById('birthHour');
      var minEl  = document.getElementById('birthMinute');
      if (hourEl) {
        var hVal = String((b.hour !== undefined && b.hour !== null) ? b.hour : 12);
        hourEl.value = hVal;
        try { hourEl.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
      }
      if (minEl) {
        var mVal = String((b.minute !== undefined && b.minute !== null) ? b.minute : 0);
        minEl.value = mVal;
        try { minEl.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
      }
      var countrySel = document.getElementById('birthCountry');
      if (countrySel && l.tz) {
        _dpSelectBirthPlaceOption(countrySel, l.tz, l.lng, (l.lat != null ? l.lat : l.latitude));
      }
      if (window.setGender) window.setGender(p.gender || 'F');
      window._gender = p.gender || 'F';
      /* 성별 버튼 UI 동기화 */
      var dpBtnF = document.getElementById('btnF');
      var dpBtnM = document.getElementById('btnM');
      if (dpBtnF || dpBtnM) {
        var dpGender = p.gender || 'F';
        if (dpBtnF) {
          if (dpGender === 'F') {
            dpBtnF.classList.add('selected');
            dpBtnM && dpBtnM.classList.remove('selected');
          } else {
            dpBtnF.classList.remove('selected');
          }
        }
        if (dpBtnM) {
          if (dpGender === 'M') {
            dpBtnM.classList.add('selected');
            dpBtnF && dpBtnF.classList.remove('selected');
          } else {
            dpBtnM.classList.remove('selected');
          }
        }
      }
      if (window.updateLunarPreview) window.updateLunarPreview('birthDate', 'calType', 'lunarPreview');
      if (window.updateCorrectedTimePreview) window.updateCorrectedTimePreview();
      broadcastProfileChange(p);
    }

    /* ── 운세 유형 선택 모달 ── */
    var zodiac   = _zodiacEmoji(b.year);
    var calLabel = b.calType === 'solar' ? '양력' : (b.calType === 'lunar_leap' ? '음력(윤)' : '음력');
    var dateStr  = calLabel + ' ' + b.year + '.' + String(b.month).padStart(2,'0') + '.' + String(b.day).padStart(2,'0')
                 + '&nbsp;·&nbsp;' + String(b.hour != null ? b.hour : 12).padStart(2,'0')
                 + ':' + String(b.minute != null ? b.minute : 0).padStart(2,'0');
    if (window._dpFortuneSelEl && window._dpFortuneSelEl.isConnected) {
      window._dpFortuneSelEl.focus();
      return;
    }
    var ov = document.createElement('div');
    var fortuneSelReturnFocus = document.activeElement && document.activeElement !== document.body
      ? document.activeElement
      : document.querySelector('.dp-mc-load-btn');
    ov.className = 'dp-fsel-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-labelledby', 'dpFortuneSelTitle');
    ov.setAttribute('aria-hidden', 'false');
    ov.tabIndex = -1;
    ov.__dpReturnFocus = fortuneSelReturnFocus;
    var fortuneTypes = [
      ['saju', '사주 풀이'], ['sukuyo', '숙요점'], ['ziwei', '자미두수'], ['astro', '점성술'],
      ['juyuk', '주역 거북점'], ['vedic', '베다점'], ['tarot', '타로'], ['kemet', '이집트 신탁']
    ];
    ov.innerHTML =
      '<div class="dp-fsel-modal">'
      + '<div class="dp-fsel-ornament" aria-hidden="true"></div>'
      + '<button type="button" class="dp-fsel-close-btn" aria-label="' + _esc(_dpText('close')) + '" onclick="window._dpCloseFortuneSel && window._dpCloseFortuneSel(); return false;"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button>'
      + '<div class="dp-fsel-profile">'
        + '<div class="dp-fsel-character" data-fsel-character><span class="dp-fsel-zodiac" aria-label="띠 캐릭터">' + zodiac + '</span></div>'
        + '<div class="dp-fsel-identity">'
          + '<div class="dp-fsel-heading">달빛이 비추는<br>당신의 타고난 결</div>'
          + '<div class="dp-fsel-pname">' + _esc(p.name) + '</div>'
          + '<div class="dp-fsel-character-name" data-fsel-character-name role="status">일주 캐릭터를 만나고 있어요.</div>'
          + '<div data-fsel-element></div>'
        + '</div>'
      + '</div>'
      + '<div class="dp-fsel-meta"><span class="dp-fsel-pdate">' + dateStr + '</span>'
        + (l.label ? '<span class="dp-fsel-ploc"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z"/><circle cx="12" cy="10" r="2"/></svg>' + _esc(l.label) + '</span>' : '')
      + '</div>'
      + '<div class="dp-fsel-divider" aria-hidden="true"></div>'
      + '<section class="dp-fsel-finder" aria-label="운세 검색과 가격 필터">'
        + '<div class="dp-fsel-finder-heading"><h2 id="dpFortuneSelTitle">어떤 운세를 볼까요?<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 15.4A8.5 8.5 0 0 1 8.6 4a8.5 8.5 0 1 0 11.4 11.4Z"/></svg></h2><button type="button" data-fsel-reset>초기화</button></div>'
        + '<p class="dp-fsel-intro">궁금한 것과 원하는 가격으로 찾아요.</p>'
        + '<label class="dp-fsel-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg><input type="search" data-fsel-query aria-label="서비스명 또는 고민 검색" placeholder="서비스명 · 고민을 검색해요" autocomplete="off"></label>'
        + '<div class="dp-fsel-chips" role="group" aria-label="가격 선택">'
          + [['', '전체'], ['0', '무료'], ['5000', '5,000원 이하'], ['10000', '10,000원 이하']].map(function(item) { return '<button type="button" data-fsel-price="' + item[0] + '" aria-pressed="' + (item[0] === '') + '">' + item[1] + '</button>'; }).join('')
        + '</div>'
        + '<label class="dp-fsel-budget">최대 가격 직접 입력 <span><input type="number" data-fsel-budget min="0" step="1" inputmode="numeric" placeholder="제한 없음" aria-describedby="dpFortunePriceHint"> 원</span></label>'
        + '<p class="dp-fsel-price-hint" id="dpFortunePriceHint">가격 범위가 있는 상품은 시작가 기준이에요. 추가 구성·이용권·월정석 적용은 상세에서 확인해요.</p>'
        + '<div class="dp-fsel-chips dp-fsel-methods" role="group" aria-label="운세 분야">'
          + [['', '모든 분야'], ['saju', '사주'], ['tarot', '타로'], ['astrology', '별자리'], ['sukuyo', '숙요점'], ['ziwei', '자미두수']].map(function(item) { return '<button type="button" data-fsel-method="' + item[0] + '" aria-pressed="' + (item[0] === '') + '">' + item[1] + '</button>'; }).join('')
        + '</div>'
        + '<p class="dp-fsel-summary" data-fsel-summary role="status" aria-live="polite">운세 목록을 불러오고 있어요.</p>'
        + '<div data-fsel-results></div>'
        + '<div class="dp-fsel-empty" data-fsel-empty hidden><strong>찾는 운세가 없어요.</strong><p>다른 검색어나 가격으로 찾아보세요.</p><button type="button" data-fsel-reset>조건 초기화</button></div>'
        + '<button type="button" class="dp-fsel-more" data-fsel-more hidden>운세 더 보기</button>'
      + '</section>'
      + '<p class="dp-fsel-shortcuts-title">운세 방식으로 바로 시작하기</p>'
      + '<div class="dp-fsel-btns">'
        + fortuneTypes.map(function(item) { return '<button type="button" class="dp-fsel-btn dp-fsel-btn--' + item[0] + '" data-fortune-type="' + item[0] + '" onclick="window._dpOpenFortuneType(\'' + item[0] + '\')" style="touch-action:manipulation"><span class="dp-fsel-btn-icon">' + _dpFortuneSeal(item[0]) + '</span><span class="dp-fsel-btn-label">' + item[1] + '</span></button>'; }).join('')
      + '</div></div>';
    document.body.appendChild(ov);
    window._dpFortuneSelEl = ov;
    import('/js/core/profile-fortune-finder.mjs').then(function(module) {
      return module.waitForProfileFortuneCatalogue(window).then(function(api) {
        if (!ov.isConnected || window._dpFortuneSelEl !== ov) return;
        module.mountProfileFortuneFinder(ov.querySelector('.dp-fsel-finder'), api);
      });
    }).catch(function() {
      var summary = ov.querySelector('[data-fsel-summary]');
      if (summary) summary.textContent = '검색을 불러오지 못했어요. 아래 운세 방식으로 시작하거나 창을 다시 열어 주세요.';
    });
    import('/js/core/profile-character-card.mjs').then(function(module) {
      return module.loadProfileCharacterPreview(p, { request: _dpProfileCharacterRequest }).then(function(preview) {
        if (!ov.isConnected || window._dpFortuneSelEl !== ov || !preview || !preview.character) return;
        var character = preview.character;
        var characterSlot = ov.querySelector('[data-fsel-character]');
        var nameSlot = ov.querySelector('[data-fsel-character-name]');
        var elementSlot = ov.querySelector('[data-fsel-element]');
        if (characterSlot) characterSlot.innerHTML = module.spriteMarkup(character.id, character.name, false);
        if (nameSlot) nameSlot.textContent = character.ganji + ' · ' + character.name;
        if (elementSlot) elementSlot.innerHTML = module.elementBadgeMarkup(character.element);
        ov.classList.add('dp-fsel-overlay--character-ready');
      });
    }).catch(function() {
      var nameSlot = ov.querySelector('[data-fsel-character-name]');
      if (nameSlot) nameSlot.textContent = '띠 캐릭터로 먼저 안내할게요.';
    });
    /* 🔴 창이 먼저 페인트되도록, 폼 동기화와 장식(파티클 12개 + getBoundingClientRect 강제 레이아웃)은
       다음 태스크로 넘긴다. 사용자가 유형을 고르기까지는 최소 모달 진입 0.38s + 이탈 0.35s 가 있어
       그 전에 반드시 끝난다.
       ⚠ 아래 rAF 안으로 옮겨 "페인트 뒤"로 더 미뤄도 봤는데 **차이가 노이즈 범위 안이었다**
       (n=3 에서 나빠 보였으나 n=5 밴드가 겹쳤다). 이득이 없으므로 단순한 쪽을 남긴다. */
    setTimeout(function() {
      spawnStardust(card);
      _dpSyncFormFromProfile();
    }, 0);
    var doClose = function(e) {
      if (e && e.cancelable) e.preventDefault();
      if (typeof window._dpCloseFortuneSel === 'function') window._dpCloseFortuneSel();
    };
    var closeBtnEl = ov.querySelector('.dp-fsel-close-btn');
    if (closeBtnEl) {
      var closeBtnTouchState = { active: false, x: 0, y: 0, startedAt: 0 };
      closeBtnEl.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();
        doClose(e);
      });
      closeBtnEl.addEventListener('touchstart', function(e) {
        _dpRecordTouchTapStart(closeBtnTouchState, e);
      }, { passive: true });
      closeBtnEl.addEventListener('touchend', function(e) {
        if (!_dpIsStableTouchTap(closeBtnTouchState, e, { moveX: 24, moveY: 24 })) return;
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        doClose(e);
      }, { passive: false });
      closeBtnEl.addEventListener('touchcancel', function() {
        _dpResetTouchTapState(closeBtnTouchState);
      }, { passive: true });
    }
    ov.addEventListener('click', function(e) {
      if (e.target === ov) doClose(e);
    });
    ov.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        doClose(e);
        return;
      }
      if (e.key !== 'Tab') return;
      var focusable = Array.prototype.slice.call(ov.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'))
        .filter(function(el) { return !el.disabled && el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null; });
      if (!focusable.length) {
        e.preventDefault();
        ov.focus();
        return;
      }
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !ov.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !ov.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    });
    requestAnimationFrame(function() {
      ov.classList.add('dp-fsel-overlay--in');
      var initialFocus = ov.querySelector('.dp-fsel-close-btn');
      if (initialFocus && typeof initialFocus.focus === 'function') initialFocus.focus();
    });
  };

  var _dpProfileFortuneEntryVersion = 0;
  function _dpProfileFortuneIdentity() {
    var profile = DPStorage.current();
    return JSON.stringify([_dpGetProfileScope(), _dpHasAuthToken(), profile && profile.id, profile && profile.name, profile && profile.birth, profile && profile.gender, profile && profile.location]);
  }
  function _dpInvalidateProfileFortuneEntry(event) {
    var detail = event && event.detail;
    if (detail && (detail.source === 'subscription-sync' || detail.source === 'membership-cache') && (detail.event || detail.type) === 'subscription') return;
    _dpProfileFortuneEntryVersion += 1;
  }
  ['cd:auth-changed', 'cd:auth-session-invalidated', 'cd:profile-changed', 'destiny:profile-changed', 'popstate', 'pagehide'].forEach(function(name) {
    window.addEventListener(name, _dpInvalidateProfileFortuneEntry);
  });
  document.addEventListener('destinyProfileChanged', _dpInvalidateProfileFortuneEntry);
  /* 다른 탭의 무관한 쓰기(예: 새 탭이 로드 때 쓰는 cd_lang)까지 진입을 무효화하면 오버레이 페이드(350ms) 사이에
     올림푸스·꽃 진입이 아무 안내 없이 사라진다(2026-11-12 mock 재현). 계정·프로필 키와 전체 비우기만 본다. */
  window.addEventListener('storage', function(event) {
    var key = event && event.key;
    if (key == null || /^fortune_auth_/.test(key) || String(key).indexOf(NS) === 0) _dpInvalidateProfileFortuneEntry(event);
  });

  window._dpCloseFortuneSel = function() {
    _dpProfileFortuneEntryVersion += 1;
    var ov = window._dpFortuneSelEl || document.querySelector('.dp-fsel-overlay');
    if (!ov) return;
    var returnFocus = ov.__dpReturnFocus;
    ov.setAttribute('aria-hidden', 'true');
    ov.classList.remove('dp-fsel-overlay--in');
    setTimeout(function() {
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      var focusTarget = returnFocus && document.documentElement.contains(returnFocus)
        ? returnFocus
        : document.querySelector('.dp-mc-load-btn');
      if (focusTarget && typeof focusTarget.focus === 'function') {
        try { focusTarget.focus({ preventScroll: true }); } catch (_) { focusTarget.focus(); }
      }
    }, 260);
    window._dpFortuneSelEl = null;
  };

  window._dpOpenFortuneType = function(type) {
    var entryVersion = ++_dpProfileFortuneEntryVersion;
    var entryIdentity = _DP_FEATURE_LOCKS[type] ? _dpProfileFortuneIdentity() : '';
    function entryIsCurrent() {
      return !entryIdentity || (entryVersion === _dpProfileFortuneEntryVersion && entryIdentity === _dpProfileFortuneIdentity());
    }
    /* fsel 오버레이를 페이드아웃 후 DOM에서 완전 제거한 뒤 모달 열기
       (backdrop-filter stacking context → iOS WebKit 화이트스크린 방지) */
    var ov = window._dpFortuneSelEl || document.querySelector('.dp-fsel-overlay');
    if ((type === 'sukuyo' || type === 'ziwei') && ov && ov.__dpReturnFocus) {
      window.__cdBasicFortuneReturnFocus = ov.__dpReturnFocus;
    }
    window._dpFortuneSelEl = null;

    function _openTarget() {
      if (!entryIsCurrent()) return;
      /* 유료 잠금 대상 기능은 게이트를 통과해야 실행 */
      if (_DP_FEATURE_LOCKS[type]) {
        _dpGateLockFeature(type, function() { if (entryIsCurrent()) _runFortuneType(type); });
        return;
      }
      _runFortuneType(type);
    }

    function _runFortuneType(type) {
      function _olympusSunSignFromDate(month, day) {
        if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) return 'aries';
        if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) return 'taurus';
        if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) return 'gemini';
        if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) return 'cancer';
        if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) return 'leo';
        if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) return 'virgo';
        if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) return 'libra';
        if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) return 'scorpio';
        if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) return 'sagittarius';
        if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) return 'capricorn';
        if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) return 'aquarius';
        return 'pisces';
      }
      function _olympusTimezoneOffset() {
        var offset = -new Date().getTimezoneOffset() / 60;
        return Number.isFinite(offset) ? offset : 9;
      }
      function _olympusToDateString(birth) {
        var mm = String(birth.month).padStart(2, '0');
        var dd = String(birth.day).padStart(2, '0');
        return birth.year + '-' + mm + '-' + dd;
      }
      function _olympusToTimeString(birth) {
        var hh = String(birth.hour != null ? birth.hour : 12).padStart(2, '0');
        var mm = String(birth.minute != null ? birth.minute : 0).padStart(2, '0');
        return hh + ':' + mm;
      }
      function _olympusCommitProfile(payload) {
        try {
          sessionStorage.setItem('OLYMPUS_ORACLE_PROFILE', JSON.stringify(payload));
        } catch (e) {}
        window.location.href = '/olympus';
      }

      if (type === 'saju') {
        var p = _dpResolveCurrentProfileForSaju();
        if (p) _injectAndRun(p, 'saju');
        else _toast('⚠️ 프로필 카드의 생년월일·출생시간을 불러오지 못했습니다.', 'warn');
      } else if (type === 'sukuyo') {
        var pSukuyo = DPStorage.current();
        if (pSukuyo) _toast(_fortuneStartMessage(pSukuyo.name, 'sukuyo'), 'success');
        if (typeof openSukuyoModal === 'function') openSukuyoModal();
      } else if (type === 'ziwei') {
        var pZiwei = DPStorage.current();
        if (pZiwei) _toast(_fortuneStartMessage(pZiwei.name, 'ziwei'), 'success');
        if (typeof openZiweiModal === 'function') openZiweiModal();
      } else if (type === 'astro') {
        var pAstro = DPStorage.current();
        if (pAstro) _toast(_fortuneStartMessage(pAstro.name, 'astro'), 'success');
        if (typeof openAstroModal === 'function') openAstroModal();
      } else if (type === 'olympus') {
        var pOlympus = DPStorage.current();
        if (!pOlympus || !pOlympus.birth) {
          try { pOlympus = _normalizeProfileForVedic(readFormData()); } catch (_) {}
        }
        if (!pOlympus || !pOlympus.birth) {
          _toast('⚠️ 올림푸스 신탁은 생년월일·시간이 있는 프로필이 필요합니다.', 'warn');
          return;
        }
        if (pOlympus.id) {
          try { DPStorage.setCurrent(pOlympus.id); } catch (_) {}
        }

        function _runOlympusBridge() {
          if (!entryIsCurrent()) return true;
          if (typeof window.openOlympusOracleModal === 'function') {
            window.openOlympusOracleModal();
            return true;
          }
          return false;
        }

        if (_runOlympusBridge()) return;

        var _olympusScript = document.querySelector('script[src*="/js/olympus-oracle.js"]');
        if (_olympusScript) {
          setTimeout(function() {
            if (!_runOlympusBridge()) {
              _toast('⚠️ 올림푸스 신탁 모듈 로딩이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.', 'warn');
            }
          }, 0);
          return;
        }

        try {
          var _s = document.createElement('script');
          _s.src = '/js/olympus-oracle.js?v=20260506-swiss';
          _s.async = true;
          _s.defer = true;
          _s.onload = function() {
            if (!_runOlympusBridge()) {
              _toast('⚠️ 올림푸스 신탁 모듈 로딩이 지연되고 있습니다. 잠시 후 다시 시도해 주세요.', 'warn');
            }
          };
          _s.onerror = function() {
            _toast('⚠️ 올림푸스 신탁 모듈 로딩에 실패했습니다. 잠시 후 다시 시도해 주세요.', 'warn');
          };
          document.head.appendChild(_s);
        } catch (_) {
          _toast('⚠️ 올림푸스 신탁 모듈 로딩에 실패했습니다. 잠시 후 다시 시도해 주세요.', 'warn');
        }
      } else if (type === 'vedic') {
        var pVedic = _resolveVedicProfileCandidate();
        if (!pVedic || !pVedic.birth) {
          try { pVedic = _normalizeProfileForVedic(readFormData()); } catch (_) {}
        }
        if (!pVedic || !pVedic.birth) {
          _toast('⚠️ 베다점을 보려면 생년월일·시간이 있는 프로필을 선택해 주세요.', 'warn');
          return;
        }
        if (pVedic.id) {
          try { DPStorage.setCurrent(pVedic.id); } catch (e0) {}
        }
        var forVedic = _buildVedicBridgePayload(pVedic);
        try {
          sessionStorage.setItem('FORTUNE_APP_VEDIC_PAYLOAD', JSON.stringify(forVedic));
          localStorage.setItem('FORTUNE_APP_VEDIC_PAYLOAD', JSON.stringify(forVedic));
          sessionStorage.setItem('FORTUNE_APP_USER_PROFILE', JSON.stringify(forVedic));
          localStorage.setItem('FORTUNE_APP_USER_PROFILE', JSON.stringify(forVedic));
          window.FORTUNE_APP_VEDIC_PAYLOAD = forVedic;
        } catch (e) {}
        if (pVedic) _toast(_fortuneStartMessage(pVedic.name, 'vedic'), 'success');
        var _vdTarget = '/vedic-astrology.html';
        try {
          var _vp = encodeURIComponent(JSON.stringify(forVedic));
          _vdTarget += (_vdTarget.indexOf('?') >= 0 ? '&' : '?') + 'vp=' + _vp;
        } catch (_) {}
        window.location.href = _vdTarget;
      } else if (type === 'tarot') {
        var pTarot = DPStorage.current();
        if (pTarot) _toast(_fortuneStartMessage(pTarot.name, 'tarot'), 'success');
        /* 🔴 예전에는 #tarotCollection 으로 스크롤만 했는데 그 컬렉션은 data-collection-open="false"
              (접힘)이라 화면에 아무 변화가 없었다 — 홈의 다른 타로 진입점처럼 모달을 직접 연다. */
        if (typeof window.openTarotModal === 'function') {
          _dpOpenShellAction('openTarotModal', 'tarotModalOverlay', '타로');
        } else {
          /* 이 파일은 독립 정적 페이지에도 실린다 — 거기엔 셸 오프너가 없으므로 홈으로 돌려보낸다 */
          window.location.href = (window.location.pathname === '/' ? '#' : '/#') + 'tarotCollection';
        }
      } else if (type === 'juyuk') {
        var pJuyuk = DPStorage.current();
        if (pJuyuk) _toast(_fortuneStartMessage(pJuyuk.name, 'juyuk'), 'success');
        _dpOpenShellAction('openJuyukModal', 'juyukModalOverlay', '주역 거북점');
      } else if (type === 'kemet') {
        var pKemet = DPStorage.current();
        if (pKemet) _toast(_fortuneStartMessage(pKemet.name, 'kemet'), 'success');
        _dpOpenShellAction('openKemetModal', 'kemetOracleOverlay', '이집트 신탁');
      } else if (type === 'flower') {
        var pFlower = DPStorage.current();
        if (pFlower) _toast(_fortuneStartMessage(pFlower.name, 'flower'), 'success');
        var openStudio = window.openDestinyFlowerStudio;
        var openFlower = window.openDestinyFlower;
        if (typeof openStudio === 'function') {
          openStudio();
        } else if (typeof openFlower === 'function') {
          openFlower(false);
          var flowerCard = document.querySelector('.feature-card.feature-card--destiny-flower');
          if (flowerCard && typeof flowerCard.scrollIntoView === 'function') {
            setTimeout(function() {
              if (!entryIsCurrent()) return;
              flowerCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }, 80);
          }
        } else {
          _toast('⚠️ 운명의 꽃 모듈이 아직 로딩 중입니다. 잠시 후 다시 시도하세요.', 'warn');
        }
      }
    }

    if (!ov) { _openTarget(); return; }

    /* CSS 트랜지션 후 제거 → 모달 열기 */
    ov.setAttribute('aria-hidden', 'true');
    ov.classList.remove('dp-fsel-overlay--in');
    setTimeout(function() {
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      _openTarget();
    }, 350);
  };

  window.openFortuneFromProfile = function(type) {
    var targetType = type || 'saju';
    if (typeof window._dpOpenFortuneType !== 'function') return false;

    if (targetType === 'olympus') {
      var olympusProfile = DPStorage.current();
      if (!olympusProfile || !olympusProfile.birth) {
        try { olympusProfile = _normalizeProfileForVedic(readFormData()); } catch (_) {}
      }
      if (!olympusProfile || !olympusProfile.birth) {
        _toast('⚠️ 올림푸스 신탁은 생년월일·시간이 있는 프로필을 먼저 입력해 주세요.', 'warn');
        if (typeof window.dpScrollToForm === 'function') window.dpScrollToForm();
        return false;
      }
    }

    if (targetType === 'vedic') {
      var vedicProfile = _resolveVedicProfileCandidate();
      if (!vedicProfile || !vedicProfile.birth) {
        try { vedicProfile = _normalizeProfileForVedic(readFormData()); } catch (_) {}
      }
      if (!vedicProfile || !vedicProfile.birth) {
        _toast('⚠️ 베다점을 보려면 생년월일·시간이 있는 프로필을 먼저 입력해 주세요.', 'warn');
        if (typeof window.dpScrollToForm === 'function') window.dpScrollToForm();
        return false;
      }
    }

    window._dpOpenFortuneType(targetType);
    return true;
  };

  window.dpScrollToForm = function() {
    /* 🔴 폼(#destinyCardForm)은 기본이 접힘이다 — 프로필 카드 아래 패널(#dpDestinyPanel)이
       닫혀 있으면 display:none 이다. 펼치지 않고 스크롤하면 사용자는 빈 화면을 본다 —
       시트의 "새로 만들기"/"수정"이 정확히 그랬다.
       펼치기 구현은 셸이 노출한 전역 둘만 쓴다(여기서 클래스를 직접 붙이지 말 것):
         __cdExpandHome        홈 축약(cd-home-secondary-v20260817) 해제 — 폼 위아래 섹션용
         __cdOpenDestinyForm   카드 아래 입력폼 패널 열기(home-profile-card-form-panel-v20260820) */
    if (typeof window.__cdExpandHome === 'function') {
      try { window.__cdExpandHome(); } catch (_) {}
    }
    if (typeof window.__cdOpenDestinyForm === 'function') {
      try { window.__cdOpenDestinyForm(); } catch (_) {}
    }
    var el = document.querySelector('.input-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* 외부에서 _injectAndRun 호출 — 프로필 전환 후 사주 재계산 */
  window.dpRunWithProfile = function(profileId) {
    var list = DPStorage.list();
    var p = null;
    for (var i = 0; i < list.length; i++) { if (list[i].id === profileId) { p = list[i]; break; } }
    if (!p) p = _dpResolveCurrentProfileForSaju(profileId);
    if (!p) {
      _toast('⚠️ 프로필 카드의 생년월일·출생시간을 불러오지 못했습니다.', 'warn');
      return;
    }
    if (_dpFindProfileById(list, profileId)) DPStorage.setCurrent(profileId);
    _injectAndRun(p, 'saju');
  };

  /* '오늘의 한 걸음' → '무료 사주 원국' 카드 진입점. cdSajuTabEntry와 달리 로그인 게이트가 없다
     — 게스트가 로컬에만 저장한 프로필 카드도 커버해야 하기 때문. */
  var __cdDirectSajuEntryState = window.__cdDirectSajuEntryState || { inFlight: false };
  window.__cdDirectSajuEntryState = __cdDirectSajuEntryState;

  // Entry intent contains only a service name, never a birth record or a free result.
  var _dpHomeEntryKey = 'cd:home-fortune-intent:v1';
  /* R5 서양 점성술(2026-11-21 승인 "서양 점성술만 먼저"): 프로필이 없는 점성술 진입은 /astrology/ 공통 스텝 출생 입력으로 보낸다.
     그 화면이 확인을 마치면 입력 초안(sessionStorage, 30분)을 남기고 이 진입으로 돌아온다 — 초안은 기존 프로필 폼에 채우기만 하고,
     저장·동의·로그인은 기존 dpSaveProfile 그대로다. 결과(점성술 모달·유료 패널)는 바뀌지 않는다.
     false 면 지금처럼 프로필 폼으로 간다. lib/guided-flow/flags.mjs 와 값을, lib/guided-flow/astro-draft.mjs 와 키·만료를 함께 바꾼다(테스트가 묶는다). */
  /* 인생 보정 P2(2026-11-28): 프로필 저장 뒤 "한 걸음 더" 링크로 /profile/life/ 입력 화면을 연다.
     2027-01-01 처리방침 개정 시행과 함께 켰다 — false 면 아무것도 그리지 않는다. lib/life-calibration/flags.mjs LIFE_CALIBRATION_INPUT_ENABLED 와 값을 함께 바꾼다(테스트가 묶는다). */
  var LIFE_CALIBRATION_INPUT_ENABLED = true;
  // Bind markers to the saved card used for this calculation, not a later selection.
  if (LIFE_CALIBRATION_INPUT_ENABLED) {
    window.cdLifeChartProfile = function(date, hour, minute, calendar, gender) {
      var card = DPStorage.current(), birth = card && card.birth;
      if (!birth || _dpGetProfileScope() === 'guest') return '';
      var cardDate = _dpBuildProfileBirthDateValue(birth.year, birth.month, birth.day);
      if (cardDate !== date || birth.hour !== hour || birth.minute !== minute ||
          birth.timeUnknown || (birth.calType || 'solar') !== calendar || card.gender !== gender) return '';
      return String(card.profileId || card.id || '');
    };
    window.cdLoadLifeChartTimeline = async function(profileId, lang) {
      var owner = _dpGetProfileScope(), current = DPStorage.current();
      if (!profileId || !current || owner === 'guest' || profileId !== String(current.profileId || current.id)) return null;
      var result = await _dpFetchJsonWithFallback('/api/life-calibration/timeline?profileId=' + encodeURIComponent(profileId),
        { method: 'GET', credentials: 'include', cache: 'no-store', headers: _dpBuildAuthHeaders() }, { allowWorkerFallback: false });
      if (!result.ok || !result.data || result.data.profileId !== profileId) return null;
      var response = await fetch('/i18n/' + encodeURIComponent(lang.toLowerCase()) + '/lifeCalibration.json');
      if (!response.ok) return null;
      var dictionary = (await response.json()).lifeCalibration;
      current = DPStorage.current();
      return current && profileId === String(current.profileId || current.id) && owner === _dpGetProfileScope()
        ? { events: result.data.events, copy: dictionary } : null;
    };
  }
  function _dpShowLifeCalibrationNudge(profileId) {
    if (LIFE_CALIBRATION_INPUT_ENABLED !== true) return null;
    try {
      var anchor = document.getElementById('dpSaveBtn');
      if (!anchor || !anchor.parentNode) return null;
      var link = document.getElementById('dpLifeCalibrationNudge');
      if (!link) {
        link = document.createElement('a');
        link.id = 'dpLifeCalibrationNudge';
        link.className = 'dp-life-calibration-nudge';
        anchor.parentNode.insertBefore(link, anchor.nextSibling);
      }
      link.textContent = _dpText('lifeCalibrationNudge');
      link.href = '/profile/life/' + (profileId ? '?profileId=' + encodeURIComponent(String(profileId)) : '');
      return link;
    } catch (_) { return null; }
  }
  var GUIDED_ASTRO_ENABLED = true;
  var _dpAstroDraftKey = 'cd:guided-astro-draft:v1';
  var _dpAstroDraftTtl = 30 * 60 * 1000;
  var _dpAstroBounceKey = 'cd:guided-astro-bounce:v1';
  var _dpAstroBounceTtl = 2 * 60 * 1000;
  /* R5 숙요·베다(2026-11-21 사용자 "승인 받지 않은 부분에 대해서는 권장안으로 진행해줘"): 점성술과 같은 방식으로 /sukuyo/·/vedic/ 공통 스텝 입력을 쓴다.
     결과(숙요점 모달, 베다는 /vedic-astrology.html 로 넘기는 기존 페이로드)는 그대로다. false 면 지금처럼 프로필 폼으로 간다.
     lib/guided-flow/flags.mjs 와 값을, lib/guided-flow/astro-draft.mjs BIRTH_DRAFT_TARGETS 와 키·주소를 함께 바꾼다(테스트가 묶는다). */
  var GUIDED_SUKUYO_ENABLED = true;
  var GUIDED_VEDIC_ENABLED = true;
  /* R5 자미(같은 승인, 결제 감사 CLEAR): /ziwei/ 공통 스텝 입력. 결과(셸 자미두수 모달)는 그대로. lib/guided-flow/flags.mjs GUIDED_ZIWEI_ENABLED 와 값을 함께 바꾼다. */
  var GUIDED_ZIWEI_ENABLED = true;
  var _dpGuidedBirth = {
    astro: { on: GUIDED_ASTRO_ENABLED, key: _dpAstroDraftKey, bounce: _dpAstroBounceKey, landing: '/astrology/?step=name' },
    sukuyo: { on: GUIDED_SUKUYO_ENABLED, key: 'cd:guided-sukuyo-draft:v1', bounce: 'cd:guided-sukuyo-bounce:v1', landing: '/sukuyo/?step=name' },
    vedic: { on: GUIDED_VEDIC_ENABLED, key: 'cd:guided-vedic-draft:v1', bounce: 'cd:guided-vedic-bounce:v1', landing: '/vedic/?step=name' },
    ziwei: { on: GUIDED_ZIWEI_ENABLED, key: 'cd:guided-ziwei-draft:v1', bounce: 'cd:guided-ziwei-bounce:v1', landing: '/ziwei/?step=name' }
  };
  function _dpTakeAstroDraft(type) {
    var g = _dpGuidedBirth[type || 'astro'];
    if (!g || !g.on) return null;
    try {
      var raw = sessionStorage.getItem(g.key);
      if (!raw) return null;
      sessionStorage.removeItem(g.key);
      sessionStorage.removeItem(g.bounce);
      var draft = JSON.parse(raw);
      var age = Date.now() - Number(draft && draft.at);
      var p = draft && draft.profile;
      if (!(age >= 0 && age < _dpAstroDraftTtl) || !p || !p.birth) return null;
      return p;
    } catch (_) { return null; }
  }
  // 정적 셸 한국어 웹에서만 보낸다. 앱 런타임·다른 로케일·저장 불가·방금 보냈는데 초안 없이 돌아온 경우는 지금처럼 폼으로 간다(되돌이 방지).
  function _dpAstroGuidedRedirect(type) {
    var g = _dpGuidedBirth[type || 'astro'];
    if (!g || !g.on) return false;
    var loc = window.location;
    if (!loc || typeof loc.replace !== 'function' || !/^\/ggulggul\/?(index\.html)?$/.test(String(loc.pathname || ''))) return false;
    try { if (typeof _dpIsMobileAppRuntime === 'function' && _dpIsMobileAppRuntime()) return false; } catch (_) {}
    try {
      var last = Number(sessionStorage.getItem(g.bounce));
      if (last && Date.now() - last >= 0 && Date.now() - last < _dpAstroBounceTtl) return false;
      sessionStorage.setItem(g.bounce, String(Date.now()));
      if (!sessionStorage.getItem(g.bounce)) return false;
    } catch (_) { return false; }
    _dpHomeIntent('');
    loc.replace(g.landing);
    return true;
  }
  // 출생지 목록은 늦게 채워진다(populateBirthCountrySelector). 채워진 뒤 한 번 더 고른다.
  function _dpApplyAstroDraft(draft) {
    if (typeof _dpApplyProfileToForm !== 'function') return;
    _dpApplyProfileToForm(draft);
    var l = draft.location;
    if (!l || !l.tz || typeof document === 'undefined' || !document.getElementById) return;
    var tries = 0;
    (function retry() {
      var sel = document.getElementById('birthCountry');
      if (sel && sel.options && sel.options.length > 1) { _dpSelectBirthPlaceOption(sel, l.tz, l.lng, l.lat); if (window.updateCorrectedTimePreview) window.updateCorrectedTimePreview(); return; }
      if (++tries < 40) setTimeout(retry, 250);
    })();
  }
  var _dpHomeEntryNames = {saju:'사주',ziwei:'자미두수',sukuyo:'숙요점',vedic:'베다점',astro:'점성술',tarot:'타로'};
  var _dpHomeEntryMemory = '';
  var _dpHomeFormOriginal = null;
  var _dpHomeSectionKey = 'cd:home-fortune-section:v1';
  var _dpHomeSections = {sajuCard:'명식·12신살',terms24Card:'절기 리듬',sajuFourCutCard:'사주 네컷',dopamineCard:'도파민·집중력','hormone-vibe-section':'테토·에겐 바이브',tTestCard:'극T 테스트',lottoCard:'사주 로또 리추얼',aiPromptCard:'AI 프롬프트 카드',skillTreeCard:'인생 스킬 트리',compatCard:'사주 궁합',destinyAnatomyCard:'나의 뇌구조'};
  var _dpHomeSection = '';
  var _dpHomeSectionObserver = null;
  try {
    var homeParams = new URLSearchParams(window.location.search);
    var requestedSection = homeParams.get('action') === 'cdOneStepFreeSajuEntry' ? homeParams.get('section') : '';
    _dpHomeSection = _dpHomeSections[requestedSection] ? requestedSection : sessionStorage.getItem(_dpHomeSectionKey) || '';
    if (!_dpHomeSections[_dpHomeSection]) _dpHomeSection = '';
    if (_dpHomeSection) sessionStorage.setItem(_dpHomeSectionKey,_dpHomeSection);
  } catch (_) {}
  function _dpHomePendingType() {
    try { return sessionStorage.getItem(_dpHomeEntryKey)||_dpHomeEntryMemory; } catch (_) { return _dpHomeEntryMemory; }
  }
  function _dpHomeEntryReturnPath() {
    var actions={saju:'cdOneStepFreeSajuEntry',ziwei:'cdHomeZiweiEntry',sukuyo:'cdHomeSukuyoEntry',vedic:'cdHomeVedicEntry',astro:'cdHomeAstroEntry',tarot:'cdHomeTarotEntry'};
    var type=_dpHomePendingType(),action=actions[type];
    if(!action)return '/';
    return '/ggulggul/?action='+action+(type==='saju'&&_dpHomeSections[_dpHomeSection]?'&section='+encodeURIComponent(_dpHomeSection):'');
  }
  function _dpHomeInputLabel(type) {
    if (!document.getElementById) return;
    var button=document.getElementById('run-btn'),form=document.getElementById('destinyCardForm');
    if (!button||!form) return;
    var context=document.getElementById('dpHomeEntryContext');
    if (!type) {
      if (_dpHomeFormOriginal) {
        button.innerHTML=_dpHomeFormOriginal.html;button.setAttribute('data-action',_dpHomeFormOriginal.action);
        button.setAttribute('aria-label',_dpHomeFormOriginal.label);
        button.setAttribute('data-cd-trans-attr',_dpHomeFormOriginal.translate);
        _dpHomeFormOriginal=null;
      }
      if(context)context.remove();
      return;
    }
    if(!context){context=document.createElement('p');context.id='dpHomeEntryContext';context.className='dp-home-entry-context';context.setAttribute('role','status');form.prepend(context);}
    var name=type==='saju'&&_dpHomeSection?_dpHomeSections[_dpHomeSection]:_dpHomeEntryNames[type];
    context.textContent=name+' 시작하기 · 입력한 프로필로 선택한 운세를 이어서 열어요.';
    if(type==='saju')return;
    if(!_dpHomeFormOriginal)_dpHomeFormOriginal={html:button.innerHTML,action:button.getAttribute('data-action'),label:button.getAttribute('aria-label'),translate:button.getAttribute('data-cd-trans-attr')||''};
    // Reuse the existing save/consent/login flow; its profile event resumes this intent.
    button.textContent='프로필 저장하고 '+name+' 보기';button.setAttribute('aria-label',button.textContent);
    button.removeAttribute('data-cd-trans-attr');button.setAttribute('data-action','dpSaveProfile');
  }
  function _dpHomeIntent(type) {
    _dpHomeEntryMemory=type||'';
    try { if(type) sessionStorage.setItem(_dpHomeEntryKey,type); else sessionStorage.removeItem(_dpHomeEntryKey); } catch (_) {}
    if(!type)_dpHomeInputLabel('');
  }
  // 낙관적 저장(syncStatus 'pending') 카드도 생년월일이 유효하면 바로 쓴다 — 서버 확인을 기다리면
  // 저장된 프로필이 있는데도 '프로필을 설정해 주세요'가 뜬다(2026-11-12 홈 무료 타일 회귀).
  function _dpHomeEntryProfileReady(profile) {
    return !!(profile && profile.birth && _dpHasValidProfileDate(profile.birth.year,profile.birth.month,profile.birth.day));
  }
  function _dpPromptHomeEntryProfile(type, draft) {
    if(_dpGuidedBirth[type]&&!draft&&_dpAstroGuidedRedirect(type)) return;
    _dpHomeIntent(type);
    var entryName=_dpHomeEntryNames[type];
    var entryParticle=(type==='saju'||type==='ziwei')?'를':'을';
    if(draft) _toast('입력한 출생 정보를 채웠어요.','profile-guide','프로필을 저장하면 바로 '+entryName+(type==='sukuyo'?' 풀이를':type==='ziwei'?' 명반을':' 차트를')+' 열어드릴게요.');
    else _toast(entryName+entryParticle+' 보려면 프로필을 설정해 주세요.','profile-guide','프로필을 저장하면 지금 고른 운세를 이어서 열어드릴게요.');
    if(typeof window.dpStartProfileCreate==='function') window.dpStartProfileCreate();
    if(draft) _dpApplyAstroDraft(draft);
    _dpHomeInputLabel(type);
  }
  function _dpHomeEntryProfile(type) {
    // Birth modals consume DPStorage, not the broader guest/form cache used by saju.
    return type === 'saju' ? _dpResolveCurrentProfileForSaju('') : DPStorage.current();
  }
  function _dpResumeHomeEntry() {
    // A newly submitted draft must survive rollback/login; consume it only after save succeeds.
    if (_dpProfileSaveInFlight) return;
    var type=_dpHomePendingType();
    var profile=_dpHomeEntryProfile(type);
    if(!_dpHomeEntryNames[type] || !_dpHomeEntryProfileReady(profile)) return;
    _dpHomeIntent('');
    _dpSyncProfileFormToCurrent(profile);
    window._dpOpenFortuneType(type);
  }
  window.cdHomeFortuneEntry = function(type) {
    if(!_dpHomeEntryNames[type]) return;
    _dpHomeIntent('');
    if(type==='tarot') { window._dpOpenFortuneType(type); return; }
    // /astrology/·/sukuyo/·/vedic/ 공통 스텝에서 방금 입력하고 온 경우: 그 입력으로 새 프로필 폼을 채운다(저장 프로필이 있어도 방금 입력이 우선).
    var astroDraft=_dpGuidedBirth[type]?_dpTakeAstroDraft(type):null;
    if(astroDraft) { _dpPromptHomeEntryProfile(type, astroDraft); return; }
    var profile=_dpHomeEntryProfile(type);
    if(_dpHomeEntryProfileReady(profile)) {
      _dpSyncProfileFormToCurrent(profile);
      window._dpOpenFortuneType(type);
      return;
    }
    // 로그인 사용자의 로컬 캐시가 비었으면(콜드 탭, 첫 /api/profile 실패) cdSajuTabEntry처럼 서버에서
    // 먼저 받아 본다. 서버에도 없을 때만 프로필 생성으로 보낸다.
    if(_dpHasSessionHint()) {
      _dpHomeIntent(type);
      _dpLoadFromServer(function() {
        var pending=_dpHomePendingType();
        if(pending!==type) return; // server-ready 이벤트가 이미 이어서 열었다
        var loaded=_dpHomeEntryProfile(type);
        if(_dpHomeEntryProfileReady(loaded)) { _dpResumeHomeEntry(); return; }
        _dpPromptHomeEntryProfile(type);
      });
      return;
    }
    _dpPromptHomeEntryProfile(type);
  };
  window.cdHomeZiweiEntry=function(){window.cdHomeFortuneEntry('ziwei');};
  window.cdHomeSukuyoEntry=function(){window.cdHomeFortuneEntry('sukuyo');};
  window.cdHomeVedicEntry=function(){window.cdHomeFortuneEntry('vedic');};
  window.cdHomeAstroEntry=function(){window.cdHomeFortuneEntry('astro');};
  // R4-3(2026-11-21 승인): 홈 타로 진입은 /tarot/mingri/ 랜딩 안 무료 세 장으로 간다. 셸 모달은 ?action=openTarotModal
  // (한 장 리딩·결제 후 리딩·기존 딥링크)로 그대로 열린다. 롤백은 false — lib/guided-flow/flags.mjs
  // GUIDED_MINGRI_TAROT_ENABLED 와 함께 바꾼다(__tests__/ui/home-profile-fortune-entry.test.mjs 가 묶는다).
  var MINGRI_TAROT_ROUTE_ENABLED = true;
  var MINGRI_TAROT_ROUTE = '/tarot/mingri/';
  window.cdHomeTarotEntry=function(){
    if(MINGRI_TAROT_ROUTE_ENABLED){
      _dpHomeIntent('');
      var loc=window.location;
      // 주소의 ?action= 으로 들어온 경우 뒤로 가기가 이 주소로 돌아와 다시 보내지 않도록 기록을 바꾼다.
      var fromRoute=window.__cdRouteActionHandled==='cdHomeTarotEntry'||/[?&]action=cdHomeTarotEntry(?:&|$)/.test(String(loc.search||''));
      if(fromRoute) loc.replace(MINGRI_TAROT_ROUTE); else loc.assign(MINGRI_TAROT_ROUTE);
      return;
    }
    window.cdHomeFortuneEntry('tarot');
  };
  document.addEventListener('destinyProfileChanged',_dpResumeHomeEntry);
  window.addEventListener('cd:destiny-profile-server-ready',_dpResumeHomeEntry);
  function _dpClearHomeSection() {
    _dpHomeSection='';try{sessionStorage.removeItem(_dpHomeSectionKey);}catch(_){}
    if(_dpHomeSectionObserver){_dpHomeSectionObserver.disconnect();_dpHomeSectionObserver=null;}
  }
  // 결과는 요약 이벤트 뒤에도 카드가 이어 붙고(높이 증가) 요약 이벤트가 한 번 더 와서 맨 위로 돌아간다.
  // 첫 도착 뒤 잠시(_DP_HOME_SECTION_SETTLE_MS) 카드를 붙잡아 두고, 사용자가 직접 스크롤·조작하면 바로 놓는다.
  var _DP_HOME_SECTION_SETTLE_MS = 8000;
  var _dpHomeSectionSettleTimer = 0;
  var _dpHomeSectionHeld = false;
  function _dpReleaseHomeSection(){
    if(_dpHomeSectionSettleTimer){clearTimeout(_dpHomeSectionSettleTimer);_dpHomeSectionSettleTimer=0;}
    if(_dpHomeSectionHeld){_dpHomeSectionHeld=false;['wheel','touchstart','keydown','pointerdown'].forEach(function(t){window.removeEventListener(t,_dpReleaseHomeSection,true);});}
    _dpClearHomeSection();
  }
  function _dpRevealHomeSection() {
    _dpHomeIntent('');
    if(!_dpHomeSection||!document.getElementById)return;
    function reveal(){
      if(!_dpHomeSection)return true;
      var node=document.getElementById(_dpHomeSection);
      if(!node||!node.getClientRects().length)return false;
      var top=node.getBoundingClientRect().top;
      if(!_dpHomeSectionHeld){
        var heading=node.querySelector('h2,h3,h4')||node;
        heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});
        _dpHomeSectionHeld=true;
        ['wheel','touchstart','keydown','pointerdown'].forEach(function(t){window.addEventListener(t,_dpReleaseHomeSection,true);});
        _dpHomeSectionSettleTimer=setTimeout(_dpReleaseHomeSection,_DP_HOME_SECTION_SETTLE_MS);
      }
      if(Math.abs(top)>2)node.scrollIntoView({block:'start',behavior:'instant'});
      return true;
    }
    window.requestAnimationFrame(function(){
      reveal();
      if(!_dpHomeSection)return;
      if(_dpHomeSectionObserver)_dpHomeSectionObserver.disconnect();
      _dpHomeSectionObserver=new MutationObserver(reveal);
      _dpHomeSectionObserver.observe(document.getElementById('resultPage')||document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','hidden']});
    });
  }
  window.addEventListener('cd:saju-summary-ready',_dpRevealHomeSection);
  window.addEventListener('pagehide',function(){if(_dpHomeSectionObserver)_dpHomeSectionObserver.disconnect();});
  document.addEventListener('click',function(event){
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    var link=event.target.closest&&event.target.closest('a[data-cd-free-promo-item],a[data-cd-free-promo-yeoni]');
    if(!link)return;
    _dpClearHomeSection();
    var selected=new URL(link.href,location.href).searchParams.get('section');
    if(_dpHomeSections[selected]){_dpHomeSection=selected;try{sessionStorage.setItem(_dpHomeSectionKey,selected);}catch(_){}}
  },true);
  document.addEventListener('click',function(event){
    var target=event.target && event.target.closest ? event.target : null;
    if(target && target.closest('[data-nav-key="home"]')) {_dpHomeIntent('');_dpClearHomeSection();}
    // 입력 취소는 home-funnel의 캡처 핸들러가 기본 이동을 막은 뒤에도 예약을 지운다.
    if(target && target.closest('[data-cdh-input-return]') && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {_dpHomeIntent('');_dpClearHomeSection();}
  });

  window.cdOneStepFreeSajuEntry = function() {
    if (new URLSearchParams(window.location.search).get('entry') === 'snulife') {
      if (__cdDirectSajuEntryState.inFlight) return;
      __cdDirectSajuEntryState.inFlight = true;
      var entryScope = _dpGetProfileScope();
      // A route marker never grants access or chooses a cached/other profile.
      // Read the receipt and refresh this account's owned profiles first.
      import('/js/core/snu-reading-flow.mjs').then(function(flow) {
        return _dpFetchJsonWithFallback('/api/activation-rewards/snu/status', {
          method: 'GET', credentials: 'include', cache: 'no-store', headers: _dpBuildAuthHeaders()
        }, { allowWorkerFallback: false, retryOn401: true, timeoutMs: _DP_FETCH_TIMEOUT_MS }).then(function(result) {
          if (entryScope !== _dpGetProfileScope()) return;
          var state = result && result.ok && result.data;
          if (!state || !state.verified || !state.profileId) throw new Error('SNULIFE_CODE_REQUIRED');
          return new Promise(function(resolve) {
            _dpLoadFromServer(function(loaded) {
              if (entryScope !== _dpGetProfileScope()) { resolve(); return; }
              var profile = loaded && flow.resolveSnuReadingProfile(state, DPStorage.list());
              if (!profile) { resolve(false); return; }
              DPStorage.setCurrent(_dpGetProfileId(profile));
              _dpHomeIntent(''); _injectAndRun(profile, 'saju'); resolve(true);
            });
          }).then(function(opened) { if (opened === false) throw new Error('SNU_PROFILE_REQUIRED'); });
        });
      }).catch(function() {
        __cdDirectSajuEntryState.inFlight = false;
        if (entryScope === _dpGetProfileScope()) window.location.href = '/snu/';
      });
      return;
    }
    // SEO 랜딩 폼에서 넘어온 진입은 방금 입력한 생년 정보를 저장 프로필보다 우선한다.
    var landingHandoff = window.__cdSeoLandingEntryHandoffApplied;
    window.__cdSeoLandingEntryHandoffApplied = null;
    if (landingHandoff && landingHandoff.action === 'cdOneStepFreeSajuEntry' && Date.now() - Number(landingHandoff.at || 0) < 60 * 1000) {
      var landingProfile = null;
      try { landingProfile = readFormData({ allowAnonymous: true }); } catch (_) {}
      if (landingProfile) {
        _dpHomeIntent('');
        if (__cdDirectSajuEntryState.inFlight) return;
        __cdDirectSajuEntryState.inFlight = true;
        _injectAndRun(landingProfile, 'saju');
        return;
      }
    }
    // 보관함(/records/) 라이트 사주 풀이 다시 보기는 구매 프로필 카드 id(profile)를 싣는다. 표식은 권한을 주지 않는다 —
    // 서버에서 새로 받은 이 계정 소유 프로필 목록에 있을 때만 그 프로필로 열고, 없으면(삭제·다른 계정) 평소 진입으로 간다.
    var recordProfileId = '';
    try { recordProfileId = String(new URLSearchParams(window.location.search).get('profile') || '').trim().slice(0, 80); } catch (_) {}
    if (recordProfileId && !__cdDirectSajuEntryState.recordProfileTried) {
      __cdDirectSajuEntryState.recordProfileTried = true;
      if (__cdDirectSajuEntryState.inFlight) return;
      var recordScope = _dpGetProfileScope();
      _dpLoadFromServer(function(loaded) {
        var owned = loaded && recordScope === _dpGetProfileScope() ? _dpFindProfileById(DPStorage.list(), recordProfileId) : null;
        if (owned && owned.birth && _dpHasValidProfileDate(owned.birth.year, owned.birth.month, owned.birth.day)) {
          if (__cdDirectSajuEntryState.inFlight) return;
          __cdDirectSajuEntryState.inFlight = true;
          DPStorage.setCurrent(recordProfileId);
          _dpHomeIntent('');
          _injectAndRun(owned, 'saju');
          return;
        }
        window.cdOneStepFreeSajuEntry();
      });
      return;
    }
    var cached = _dpResolveCurrentProfileForSaju('');
    if (cached && cached.birth && _dpHasValidProfileDate(cached.birth.year, cached.birth.month, cached.birth.day)) {
      _dpHomeIntent('');
      if (__cdDirectSajuEntryState.inFlight) return;
      __cdDirectSajuEntryState.inFlight = true;
      _injectAndRun(cached, 'saju');
      return;
    }

    var formProfile = null;
    try { formProfile = readFormData({ allowAnonymous: true }); } catch (_) {}
    if (formProfile) {
      _dpHomeIntent('');
      if (__cdDirectSajuEntryState.inFlight) return;
      __cdDirectSajuEntryState.inFlight = true;
      _injectAndRun(formProfile, 'saju');
      return;
    }

    window.cdHomeFortuneEntry('saju');
  };

  /**
   * 모바일 하단 네비 '사주' 탭 진입점.
   * 로그인 + 대표 프로필이 있으면 재입력 없이 곧바로 사주를 계산한다.
   * 정적 셸에서는 탭이 직접 호출하고, React 페이지에서는 /?action=cdSajuTabEntry 로 넘어와
   * 라우트 액션 러너가 호출한다(허용목록: js/core/index-inline-runtime.js).
   */
  window.cdSajuTabEntry = function() {
    var loginUrl = '/login?next=' + encodeURIComponent('/?action=cdSajuTabEntry');

    function goCreateProfile() {
      _toast('사주를 보려면 먼저 프로필을 만들어 주세요.', 'warn');
      var form = document.getElementById('destinyCardForm') || document.querySelector('.input-section');
      if (form) {
        try { form.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
      }
    }

    // 세션 힌트조차 없으면 왕복 없이 바로 로그인으로 보낸다.
    if (!_dpHasSessionHint()) {
      window.location.href = loginUrl;
      return;
    }

    // 캐시에 대표 프로필이 있으면 낙관적으로 즉시 실행한다(서버 왕복 대기 없음).
    var cached = _dpResolveCurrentProfileForSaju('');
    if (cached && cached.birth && cached.birth.year) {
      _injectAndRun(cached, 'saju');
      return;
    }

    // 캐시가 비었을 때만 서버에서 대표 프로필을 받아온다.
    _dpLoadFromServer(function(loaded) {
      if (!loaded) {
        if (!_dpHasSessionHint()) window.location.href = loginUrl;
        else goCreateProfile();
        return;
      }
      var profile = _dpResolveCurrentProfileForSaju('');
      if (profile && profile.birth && profile.birth.year) _injectAndRun(profile, 'saju');
      else goCreateProfile();
    });
  };

  /* ──────────────────────────────────────────
     9. 토스트
  ────────────────────────────────────────── */
  function _toast(msg, type, detail) {
    /* 기존 같은 타입 토스트 제거 */
    var prev = document.querySelector('.dp-toast.dp-toast--' + (type || 'info'));
    if (prev && prev.parentNode) prev.parentNode.removeChild(prev);
    var t = document.createElement('div');
    t.className = 'dp-toast dp-toast--' + (type || 'info');
    if(type==='profile-guide') {
      t.setAttribute('role','status');
      t.setAttribute('aria-live','polite');
      var header=document.createElement('span');
      header.className='dp-toast__header';
      var moon=document.createElement('span');
      moon.className='dp-toast__moon';
      moon.setAttribute('aria-hidden','true');
      var moonSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      moonSvg.setAttribute('viewBox','0 0 24 24');
      moonSvg.setAttribute('focusable','false');
      var moonPath=document.createElementNS('http://www.w3.org/2000/svg','path');
      moonPath.setAttribute('d','M19.2 15.1A8.2 8.2 0 0 1 8.9 4.8 8.3 8.3 0 1 0 19.2 15.1Z');
      moonSvg.appendChild(moonPath);
      moon.appendChild(moonSvg);
      var eyebrow=document.createElement('span');
      eyebrow.className='dp-toast__eyebrow';
      eyebrow.textContent='PROFILE GUIDE';
      header.appendChild(moon);
      header.appendChild(eyebrow);
      var title=document.createElement('strong');
      title.className='dp-toast__title';
      title.textContent=msg;
      var message=document.createElement('span');
      message.className='dp-toast__message';
      message.textContent=detail || '';
      t.appendChild(header);
      t.appendChild(title);
      t.appendChild(message);
    } else {
      t.textContent = msg;
    }
    document.body.appendChild(t);
    requestAnimationFrame(function() { t.classList.add('dp-toast--show'); });
    setTimeout(function() {
      t.classList.remove('dp-toast--show');
      setTimeout(function() { if(t.parentNode) t.parentNode.removeChild(t); }, 400);
    }, 2600);
  }

  /* ──────────────────────────────────────────
     10. 초기화
  ────────────────────────────────────────── */
  function _dpRenderCachedProfileNow() {
    _dpEnsureScopedStorageReady();
    var cachedProfile = DPStorage.current();
    if (!cachedProfile) return false;
    renderMasterCard(cachedProfile);
    renderProfileList();
    return true;
  }

  function init() {
    /* 모바일 브라우저(BFCache/세션 복원)에서 시트 열린 상태가 남는 문제 방지 */
    dpCloseList();

    _dpBindTouchScrollMark();

    var hasInitialSessionHint = _dpHasSessionHint();
    if (!hasInitialSessionHint) _dpEnsureScopedStorageReady();

    // 로그인 사용자도 현재 스코프에 저장된 프로필이 있으면 즉시 렌더(SWR식) —
    // DPStorage.current()는 인증 사용자 스코프 기준으로 읽으므로 이전 사용자
    // 카드가 노출되지 않는다. 저장분이 없을 때만 로딩 카드를 띄운다.
    var initialProfile = DPStorage.current();
    // 가입 직후라면 "카드 0장"이 이미 확정이므로 서버 왕복을 기다리지 않고 작성 유도 카드를 바로 그린다.
    // (아래 _dpLoadFromServer 는 그대로 돌아 서버 결과로 정정한다.)
    var freshSignup = hasInitialSessionHint && !initialProfile
      && _dpConsumeFreshSignupHint(_dpGetProfileScope());
    // 이미 동기화한 적 있는 스코프에서 카드가 없다면 "없음이 확정"이다 — 재진입마다 로딩 카드를
    // 다시 보여 줄 이유가 없다(서버 조회는 아래에서 그대로 돌아 정정한다).
    var confirmedEmpty = hasInitialSessionHint && !initialProfile && !freshSignup
      && _dpHasSyncedScopeState(_dpGetProfileScope());
    var shouldShowProfileLoading = hasInitialSessionHint && !freshSignup && !confirmedEmpty;
    if (initialProfile) renderMasterCard(initialProfile);
    else if (shouldShowProfileLoading) renderProfileLoadingCard();
    else renderMasterCard(null);
    if (freshSignup) _dpNudgeFreshSignupToForm();

    if (shouldShowProfileLoading && !initialProfile) _dpArmProfileLoadingFailsafe();

    /* ★ 구독 플랜 기반 저장 버튼 초기화 */
    _dpLoadSubCache();
    _dpUpdateSaveBtn();

    // 프로필 조회를 세션검증(/api/auth/me) 성공에 종속시키지 않는다.
    //
    // /api/profile 은 쿠키/Authorization 으로 독립 인증되므로(worker requireUserFromRequest)
    // me 를 기다릴 이유도, me 가 실패했다고 조회를 건너뛸 이유도 없다. 예전에는 me 가
    // 일시적으로 실패하기만 해도(타임아웃 20s·5xx·앱 교차출처 401) 프로필 조회 자체가
    // 스킵되어, 서버에 카드가 있는 로그인 사용자에게 빈 카드가 떴다 — 기기·회선에 따라
    // 결과가 달라지던 원인. _dpLoadFromServer 가 내부에서 검증을 병렬로 돌리고
    // 토큰 정리·세션 유저 persist 같은 부수효과도 그대로 수행한다.
    _dpLoadFromServer(function(loaded) {
      if (loaded) {
        renderMasterCard(DPStorage.current());
        renderProfileList();
        return;
      }
      // 실패도 하나의 최종 상태로 내려준다 — 로딩 카드가 남지 않게.
      if (shouldShowProfileLoading || initialProfile) _dpRenderProfileSyncFallback();
    });

    /* ESC 키로 시트 닫기 */
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        dpCloseList();
        _dpCloseProfileMenu();
      }
    });

    document.addEventListener('pointerdown', function(e) {
      var targetEl = _resolveEventElement(e.target);
      if (!targetEl || !targetEl.closest) return;
      var menuItem = targetEl.closest('#dpMasterCard .dp-mc-action-menu__item');
      if (menuItem) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        _dpMarkProfileMenuPointerHandled(menuItem);
        _dpProfileMenuSyntheticEvent = true;
        try {
          dpRunProfileMenuAction(menuItem, { preventDefault: function(){}, stopPropagation: function(){} });
        } finally {
          _dpProfileMenuSyntheticEvent = false;
        }
        return;
      }
      var menuBtn = targetEl.closest('#dpMasterCard .dp-mc-menu-btn');
      if (menuBtn) {
        if (e.cancelable) e.preventDefault();
        e.stopPropagation();
        _dpMarkProfileMenuPointerHandled(menuBtn);
        _dpProfileMenuSyntheticEvent = true;
        try {
          dpToggleProfileMenu({ currentTarget: menuBtn, source: 'pointer', preventDefault: function(){}, stopPropagation: function(){} });
        } finally {
          _dpProfileMenuSyntheticEvent = false;
        }
        return;
      }
      if (!targetEl.closest('#dpMasterCard .dp-mc-action-wrap')) _dpCloseProfileMenu();
    }, { capture: true, passive: false });

    document.addEventListener('click', function(e) {
      var targetEl = _resolveEventElement(e.target);
      if (targetEl && targetEl.closest && targetEl.closest('#dpMasterCard .dp-mc-action-wrap')) return;
      _dpCloseProfileMenu();
    });

    /* 오버레이 클릭으로 시트 닫기 */
    var overlay = document.getElementById('dpListOverlay');
    if (overlay) overlay.addEventListener('click', function() {
      // 시트를 방금 연 탭(하단 '마이' 등)의 합성 click이 전체화면 오버레이로 새어
      // 시트를 즉시 닫는 "깜빡임" 회귀 방지 — 개방 직후 짧은 구간의 클릭은 무시한다.
      if (Date.now() - _dpListOpenedAt < 500) return;
      dpCloseList();
    });
    var sheet = document.getElementById('dpListSheet');
    if (sheet) {
      var sheetCloseTouchState = { active: false, x: 0, y: 0, startedAt: 0 };
      /* 시트 내부 클릭: data-action 요소는 버블링 허용, 나머지는 stopPropagation */
      sheet.addEventListener('click', function(e) {
        var targetEl = _resolveEventElement(e.target);
        if (targetEl && targetEl.closest('[data-action]')) return;
        e.stopPropagation();
      });
      /* 닫기 버튼: 시트 위임으로 처리 (직접 바인딩 실패·모바일 터치 대응) */
      sheet.addEventListener('click', function(e) {
        var targetEl = _resolveEventElement(e.target);
        if (targetEl && targetEl.closest('.dp-sheet-close')) {
          e.preventDefault();
          e.stopPropagation();
          dpCloseList();
        }
      }, true);
      sheet.addEventListener('touchstart', function(e) {
        var targetEl = _resolveEventElement(e.target);
        if (targetEl && targetEl.closest && targetEl.closest('.dp-sheet-close')) {
          _dpRecordTouchTapStart(sheetCloseTouchState, e);
          return;
        }
        _dpResetTouchTapState(sheetCloseTouchState);
      }, { capture: true, passive: true });
      sheet.addEventListener('touchend', function(e) {
        var targetEl = _resolveEventElement(e.target);
        if (!targetEl || !targetEl.closest) return;
        if (targetEl.closest('.dp-sheet-close')) {
          if (!_dpIsStableTouchTap(sheetCloseTouchState, e, { moveX: 36, moveY: 36 })) return;
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          dpCloseList();
        }
      }, { capture: true, passive: false });
      sheet.addEventListener('touchcancel', function() {
        _dpResetTouchTapState(sheetCloseTouchState);
      }, { capture: true, passive: true });
    }

    var closeBtn = document.querySelector('#dpListSheet .dp-sheet-close');
    if (closeBtn) {
      var closeBtnTouchState = { active: false, x: 0, y: 0, startedAt: 0 };
      closeBtn.addEventListener('click', function(e) {
        e.preventDefault();
        dpCloseList();
      });
      closeBtn.addEventListener('touchstart', function(e) {
        _dpRecordTouchTapStart(closeBtnTouchState, e);
      }, { passive: true });
      closeBtn.addEventListener('touchend', function(e) {
        if (!_dpIsStableTouchTap(closeBtnTouchState, e, { moveX: 36, moveY: 36 })) return;
        if (e.cancelable) e.preventDefault();
        dpCloseList();
      }, { passive: false });
      closeBtn.addEventListener('touchcancel', function() {
        _dpResetTouchTapState(closeBtnTouchState);
      }, { passive: true });
    }

    /* 모바일: document 터치 위임 — dp-sheet 닫기 버튼 (iOS Safari onclick 유실 방지) */
    var dpSheetDocTouchState = { active: false, x: 0, y: 0, startedAt: 0 };
    document.addEventListener('touchstart', function(e) {
      if (e.touches && e.touches[0]) {
        var t = _resolveEventElement(e.target);
        if (t && t.closest && t.closest('#dpListSheet .dp-sheet-close')) {
          _dpRecordTouchTapStart(dpSheetDocTouchState, e);
          return;
        }
      }
      _dpResetTouchTapState(dpSheetDocTouchState);
    }, { passive: true });
    document.addEventListener('touchend', function(e) {
      var targetEl = _resolveEventElement(e.target);
      if (!targetEl || !targetEl.closest) return;
      var closeBtnEl = targetEl.closest('#dpListSheet .dp-sheet-close');
      if (!closeBtnEl) return;
      var sheetEl = document.getElementById('dpListSheet');
      if (!sheetEl || !sheetEl.classList.contains('dp-sheet--open')) return;
      if (_dpIsStableTouchTap(dpSheetDocTouchState, e, { moveX: 36, moveY: 36, recentScrollBlockMs: 240 })) {
        if (e.cancelable) e.preventDefault();
        dpCloseList();
      }
    }, { passive: false });
    document.addEventListener('touchcancel', function() {
      _dpResetTouchTapState(dpSheetDocTouchState);
    }, { passive: true });

    var card = document.getElementById('dpMasterCard');
    if (card) {
      var cardTouchState = { active: false, x: 0, y: 0, startedAt: 0 };
      /* 모바일에서 onclick 유실되는 경우를 대비해 터치 핸들러를 추가한다. */
      card.addEventListener('touchstart', function(e) {
        _dpRecordTouchTapStart(cardTouchState, e);
      }, { passive: true });
      card.addEventListener('touchend', function(e) {
        if (!_dpIsStableTouchTap(cardTouchState, e, { moveX: 14, moveY: 20, recentScrollBlockMs: 260 })) return;
        var targetEl = _resolveEventElement(e.target);
        if (!targetEl) return;
        var menuItem = targetEl.closest('.dp-mc-action-menu__item');
        if (menuItem) {
          if (Date.now() - _dpProfileMenuPointerHandledAt < 700) return;
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          dpRunProfileMenuAction(menuItem, { preventDefault: function(){}, stopPropagation: function(){} });
          return;
        }
        var menuBtn = targetEl.closest('.dp-mc-menu-btn');
        if (menuBtn) {
          if (Date.now() - _dpProfileMenuPointerHandledAt < 700) return;
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          dpToggleProfileMenu({ currentTarget: menuBtn, source: 'touch', preventDefault: function(){}, stopPropagation: function(){} });
          return;
        }
        /* 재시도 버튼은 .dp-mc-load-btn 스타일을 공유하므로 반드시 먼저 걸러낸다.
           아래 분기에 먼저 걸리면 카드도 없는 상태에서 dpLoadProfile()이 돈다. */
        var retryBtn = targetEl.closest('.dp-mc-retry-btn');
        if (retryBtn) {
          if (e.cancelable) e.preventDefault();
          dpRetryProfileSync();
          return;
        }
        var loadBtn = targetEl.closest('.dp-mc-load-btn');
        if (loadBtn) {
          if (e.cancelable) e.preventDefault();
          dpLoadProfile();
          return;
        }
      }, { passive: false });
      card.addEventListener('touchcancel', function() {
        _dpResetTouchTapState(cardTouchState);
      }, { passive: true });
    }

    function _dpRefreshAuthScopeNow() {
      /* 🔴 계정이 실제로 바뀌었을 때만 스코프 상태를 버린다.
         예전에는 무조건 버렸는데, _dpSessionVerify.userId 까지 지우면 **쿠키 전용 세션**에서
         _dpResolveProfileScope 의 폴백이 사라져 스코프가 guest 로 붕괴한다(웹은 로그인 후
         localStorage 토큰을 지우고 HttpOnly 쿠키만 남긴다 — index.html 주석 참고). 그러면
         DPStorage.current() 가 guest 키를 읽어 null 이 되고, 카드가 있는 계정까지 로딩 카드로
         떨어졌다. 같은 계정이면 버릴 이유가 없다 — 아래 _dpLoadFromServer 가 SWR 로 갱신한다. */
      var _dpNextScope = _dpGetProfileScope();
      var _dpScopeChanged = _dpNextScope !== _dpProfileMemoryScope;
      if (_dpScopeChanged) {
        _dpScopedStorageReadyScope = '';
        _dpProfileMemoryScope = '';
        _dpProfiles = [];
        _dpCurrentId = '';
        _dpSessionVerify.checkedAt = 0;
        _dpSessionVerify.ok = false;
        _dpSessionVerify.userId = '';
        _dpSessionVerify.signature = '';
        _dpSessionVerify.pending = null;
        _dpClearGlobalProfileBridge();
        _dpPublishCurrentProfile();
      } else {
        // 같은 계정의 재검증이면 세션 검증 TTL 만 만료시켜 다음 조회가 나가게 한다.
        _dpSessionVerify.checkedAt = 0;
      }

      // init()과 동일하게 SWR식으로: 스코프 캐시가 있으면 로딩 카드로 되돌리지 않고
      // 마스터 카드를 유지한 채 백그라운드 갱신만 한다(이미 본 카드가 재로딩되는 증상 방지).
      // 로딩 카드는 "세션 힌트는 있으나 캐시가 없을 때"만 노출.
      var _dpScopedCurrent = DPStorage.current();
      if (_dpHasSessionHint()) {
        if (_dpScopedCurrent) renderMasterCard(_dpScopedCurrent);
        // 가입 직후면 카드 0장이 확정이므로 로딩 카드를 건너뛰고 작성 유도 카드를 즉시 그린다.
        else if (_dpConsumeFreshSignupHint(_dpGetProfileScope())) { renderMasterCard(null); _dpNudgeFreshSignupToForm(); }
        // 이미 동기화한 적 있는 스코프에서 카드가 없다면 "없음이 확정"이다 — 로딩이 아니라 작성 유도.
        else if (_dpHasSyncedScopeState(_dpNextScope)) renderMasterCard(null);
        else {
          renderProfileLoadingCard();
          _dpArmProfileLoadingFailsafe();
        }
      } else {
        _dpEnsureScopedStorageReady();
      }
      _dpLoadSubCache();
      _dpUpdateSaveBtn();
      if (!_dpHasSessionHint()) renderMasterCard(DPStorage.current());
      renderProfileList();

      // 구독 상태는 _dpLoadFromServer가 /api/profile 응답으로 갱신하므로
      // 별도 _fetchSubscription() 호출(중복 네트워크)을 제거한다.
      _dpLoadFromServer(function(loaded) {
        /* 🔴 실패를 그냥 return 하지 말 것 — 위에서 로딩 카드를 그려 놓았으므로 아무도 다시
           그리지 않으면 카드가 영구히 "불러오는 중"으로 남는다. 이 경로는 가입 직후
           cd:auth-changed 로 도는 곳이라, 신규 회원이 처음 보는 화면이 그대로 멈췄다.
           init() 과 같은 최종 상태 처리로 내려준다(캐시가 있으면 유지, 없으면 재시도 카드). */
        if (!loaded) { _dpRenderProfileSyncFallback(); return; }
        renderMasterCard(DPStorage.current());
        renderProfileList();
        _dpUpdateSaveBtn();
      });
    }

    // cd:auth-changed / BroadcastChannel / storage 세 리스너가 동일 인증 변경에
    // 대해 거의 동시에 발화하므로, 트레일링 디바운스로 1회 실행으로 합쳐
    // 프로필+구독 재조회 중복을 막는다(최종 인증 상태 기준으로 실행).
    var _dpAuthScopeRefreshTimer = null;

    /* 🔴 자격(entitlement) 갱신이 스스로 쏘는 되울림은 **인증 변경이 아니다.**
       subscription-sync(index.html 의 __cdSyncSubscription) 와 membership-cache
       (_cdStoreMembershipStatusToCache) 는 이용권 커버리지를 갱신할 때마다 cd:auth-changed 를
       발행하는데, 계정이 바뀐 것이 아니므로 프로필 목록은 그대로다. 이걸 인증 변경으로 처리하면
       _dpRefreshAuthScopeNow 가 스코프 상태를 통째로 버리고 **로딩 카드를 다시 그린다.**
       카드가 0장인 계정은 되돌아갈 캐시가 없어서 매번 로딩 카드로 떨어지고, 5분 세션 하트비트와
       탭 재포커스가 이 이벤트를 계속 만들어내므로 사용자 눈에는 무한 로딩이 된다.
       (실측: 이벤트 2발에 로딩 카드 재그림 3회 + /api/profile 3회.)
       같은 이벤트를 듣는 다른 리스너 4곳(index.html:400 · :15035 ·
       js/core/index-inline-runtime.js · js/core/access-store.js)은 전부 이 필터를 갖고 있었고
       여기만 빠져 있었다. 필터의 축은 event 가 아니라 **source** 다.
       가드: scripts/verify-auth-event-loop-guard.mjs */
    function _dpIsEntitlementEchoAuthEvent(detail) {
      if (!detail || typeof detail !== 'object') return false;
      var source = String(detail.source || '').toLowerCase();
      var ev = String(detail.event || detail.type || '').toLowerCase();
      return (source === 'subscription-sync' || source === 'membership-cache') && ev === 'subscription';
    }

    function _dpScheduleAuthScopeRefresh(detail) {
      /* 자격 되울림이면 프로필 상태를 건드리지 않는다. 다만 이용권 한도에 걸린 저장 버튼은
         최신으로 유지해야 하므로 **네트워크 0회짜리 로컬 갱신만** 수행한다. */
      if (_dpIsEntitlementEchoAuthEvent(detail)) {
        _dpLoadSubCache();
        _dpUpdateSaveBtn();
        return;
      }
      _dpRenderBirthProfileChoices();
      // 인증이 바뀌면 이용권 판정 근거(스냅샷·미커버 캐시)가 다른 계정 것이 된다 — 즉시 버린다.
      try { if (typeof _dpClearPaidPassGateCache === 'function') _dpClearPaidPassGateCache('auth-changed'); } catch (_) {}
      try { window.__cdSubscriptionSnapshotPrewarmed = false; } catch (_) {}
      if (_dpAuthScopeRefreshTimer) clearTimeout(_dpAuthScopeRefreshTimer);
      _dpAuthScopeRefreshTimer = setTimeout(function() {
        _dpAuthScopeRefreshTimer = null;
        _dpRefreshAuthScopeNow();
      }, 150);
    }

    window.addEventListener('cd:auth-changed', function(event) {
      _dpScheduleAuthScopeRefresh(event && event.detail);
    });

    try {
      if (typeof BroadcastChannel !== 'undefined') {
        var authSyncChannel = new BroadcastChannel('code-destiny-auth-sync');
        // BroadcastChannel 은 _cdPublishAuthSync 가 같은 payload 를 그대로 실어 보내므로
        // 같은 필터를 태운다(안 그러면 필터를 우회하는 두 번째 통로가 된다).
        authSyncChannel.onmessage = function(message) {
          _dpScheduleAuthScopeRefresh(message && message.data);
        };
      }
    } catch (e) {}

    window.addEventListener('storage', function(ev) {
      var key = ev && ev.key ? String(ev.key) : '';
      if (!key) return;
      if (key === 'fortune_auth_user' || key === 'fortune_auth_token' || key === 'fortune_auth_role') {
        _dpScheduleAuthScopeRefresh();
      }
    });

    /* 운세 유형 선택 모달(dp-fsel) — 모바일 터치 위임 (onclick 유실 방지) */
    var fselTouchState = { active: false, x: 0, y: 0, startedAt: 0 };
    document.addEventListener('touchstart', function(e) {
      if (e.touches && e.touches[0]) {
        var t = _resolveEventElement(e.target);
        if (t && t.closest && t.closest('.dp-fsel-overlay')) {
          _dpRecordTouchTapStart(fselTouchState, e);
          return;
        }
      }
      _dpResetTouchTapState(fselTouchState);
    }, { passive: true });
    document.addEventListener('touchend', function(e) {
      var targetEl = _resolveEventElement(e.target);
      if (!targetEl || !targetEl.closest) return;
      var closeBtn = targetEl.closest('.dp-fsel-overlay .dp-fsel-close-btn');
      if (closeBtn) {
        if (_dpIsStableTouchTap(fselTouchState, e, { moveX: 24, moveY: 24 }) && typeof window._dpCloseFortuneSel === 'function') {
          if (e.cancelable) e.preventDefault();
          e.stopPropagation();
          window._dpCloseFortuneSel();
        }
        return;
      }
      var btn = targetEl.closest('.dp-fsel-overlay .dp-fsel-btn');
      if (!btn) return;
      if (!_dpIsStableTouchTap(fselTouchState, e, { moveX: 10, moveY: 16 })) return; /* 스크롤로 간주 */
      if (e.cancelable) e.preventDefault();
      var type = '';
      if (btn.classList.contains('dp-fsel-btn--saju')) type = 'saju';
      else if (btn.classList.contains('dp-fsel-btn--sukuyo')) type = 'sukuyo';
      else if (btn.classList.contains('dp-fsel-btn--ziwei')) type = 'ziwei';
      else if (btn.classList.contains('dp-fsel-btn--astro')) type = 'astro';
      else if (btn.classList.contains('dp-fsel-btn--juyuk')) type = 'juyuk';
      else if (btn.classList.contains('dp-fsel-btn--vedic')) type = 'vedic';
      else if (btn.classList.contains('dp-fsel-btn--tarot')) type = 'tarot';
      else if (btn.classList.contains('dp-fsel-btn--kemet')) type = 'kemet';
      if (type && typeof window._dpOpenFortuneType === 'function') {
        window._dpOpenFortuneType(type);
      }
    }, { passive: false });
    document.addEventListener('touchcancel', function() {
      _dpResetTouchTapState(fselTouchState);
    }, { passive: true });

    /* 모바일 터치 이벤트 위임 — iOS Safari onclick 이벤트 유실 방지 */
    var listInner = document.getElementById('dpListInner');
    if (listInner) _dpBindListInnerDelegation(listInner);

    /* 폼 변경 시 카드 자동 갱신 (저장 전이라도 장소는 반영) */
    ['birthCountry'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('change', function() {
        /* 현재 프로필이 있을 때만 리렌더 */
        if (DPStorage.current()) renderMasterCard(DPStorage.current());
      });
    });

    window.addEventListener('pageshow', function(event) {
      /* 초기 진입의 pageshow 는 ?action=dpOpenList 딥링크를 연 직후에도 발생한다.
         BFCache 복원 때만 닫아야 마이 시트가 잠깐 보였다가 튕기지 않는다. */
      if (!event || event.persisted !== true) return;
      dpCloseList();
    }, { passive: true });

    /* 포그라운드 복귀 시 서버와 재동기화.
       앱은 화면을 오래 띄워둔 채 다른 기기에서 카드를 추가·삭제·전환할 수 있어, 복귀 시점의
       로컬 캐시가 낡아 있다. 서버가 정본이므로 다시 읽어온다.
       요청 중복은 _dpFetchJsonWithFallback 의 in-flight dedup 과 _dpLoadFromServerPending 이
       이미 막으므로 여기서 또 감싸지 않고, 성공 직후 반복 호출만 최소 간격으로 거른다. */
    var PROFILE_RESUME_SYNC_MIN_GAP_MS = 15000;
    document.addEventListener('visibilitychange', function() {
      if (document.visibilityState !== 'visible') return;
      if (!_dpHasSessionHint()) return;
      if (Date.now() - _dpLastServerSyncAt < PROFILE_RESUME_SYNC_MIN_GAP_MS) return;
      _dpLoadFromServer(function(loaded) {
        if (!loaded) return;
        renderMasterCard(DPStorage.current());
        renderProfileList();
        _dpUpdateSaveBtn();
      });
    }, { passive: true });
  }

  /* 독립 정적 페이지(셸 밖)에는 access-store 가 없어서, 이 파일의 로컬 해금 기록만으로 잠금을
     판정했다 — 새 기기·저장소 삭제 후에는 이미 산 콘텐츠도 잠금으로 보였고, 소유를 확인할 방법이
     결제 게이트를 열어 coin-gate 를 쏘는 것뿐이었다. 여기서 한 번만 스토어를 세워
     _dpIsUnlockedByAccessStore 가 답을 갖게 한다. 실패해도 기존 동작 그대로다(전부 catch). */
  var _dpAccessStoreBootstrapped = false;
  function _dpBootstrapAccessStore() {
    if (_dpAccessStoreBootstrapped) return;
    _dpAccessStoreBootstrapped = true;
    try {
      if (!_dpHasAuthToken()) return;
      var hydrate = function() {
        try {
          var store = window.CodeDestinyAccessStore;
          if (!store || typeof store.ensureLoaded !== 'function') return;
          var profileId = String(_dpResolvePaidGateProfileId() || '');
          if (!profileId) return;
          Promise.resolve(store.ensureLoaded({
            profileId: profileId,
            authenticated: true,
            reason: 'destiny-profile-unlock-hydrate'
          })).catch(function() {});
        } catch (_hydrateError) {}
      };
      /* 셸 안에서 로드된 경우 스토어는 이미 있고 하이드레이션도 셸이 소유한다
         (_cdShouldFetchSajuAccessUnlocks). 여기서 또 부르면 같은 조회를 두 주인이 트리거한다. */
      if (window.CodeDestinyAccessStore) return;
      var script = document.createElement('script');
      script.src = '/js/core/access-store.js';
      script.async = true;
      script.onload = hydrate;
      script.onerror = function() {};
      document.head.appendChild(script);
    } catch (_bootstrapError) {}
  }

  /* ── 생년월일·출생시간 직접 타이핑 (birth-time-text-sync-v20260819) ──────────────
     생년월일은 type="date" 를, 출생시간은 select 2개를 쓰고 있어 둘 다 타이핑이 막혀 있었다.
     🔴 select 는 없애지 않는다 — #birthHour/#birthMinute 를 .value 로 읽는 곳이
        8개 파일 28곳(js/saju-engine.js 7 · index.html 6 · 이 파일 6 …)이라
        제거하면 전부 손봐야 한다. 보이는 텍스트 입력과 양방향으로 맞추기만 한다.
     정규화는 이미 있는 _dpNormalizeBirthDateInputValue 를 재사용한다(새 파서 금지).
     궁합 카드(#compatBirthTimeText/#compatBirthHour/#compatBirthMinute)도 같은 구조를 타므로
     필드셋을 배열로 등록해 함수를 공유한다 — 복제하면 정규화 규칙이 갈라져 드리프트한다. */
  function _dpNormalizeBirthTimeText(raw) {
    var text = String(raw || '').trim();
    if (!text) return '';
    var digits = text.replace(/\D/g, '');
    var hour;
    var minute;
    if (digits.length === 3) { hour = digits.slice(0, 1); minute = digits.slice(1); }
    else if (digits.length === 4) { hour = digits.slice(0, 2); minute = digits.slice(2); }
    else if (digits.length === 2) { hour = digits; minute = '0'; }
    else if (digits.length === 1) { hour = digits; minute = '0'; }
    else return '';
    var h = parseInt(hour, 10);
    var m = parseInt(minute, 10);
    if (!isFinite(h) || !isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return '';
    return _dpPad2(h) + ':' + _dpPad2(m);
  }

  /* 생년월일 입력 중 자동 하이픈. 🔴 규칙은 lib/birthDateInput.ts 의 maskBirthDateInput 과
     글자 그대로 같아야 한다 — 화면마다 다르면 같은 값을 치고도 다른 결과를 본다.
     4자리 이하에서는 하이픈을 붙이지 않는다(연도를 다 치기 전에 커서가 튀는 것을 막는다). */
  function _dpMaskBirthDateText(raw) {
    var digits = String(raw == null ? '' : raw).replace(/[^0-9]/g, '').slice(0, 8);
    if (digits.length <= 4) return digits;
    if (digits.length <= 6) return digits.slice(0, 4) + '-' + digits.slice(4);
    return digits.slice(0, 4) + '-' + digits.slice(4, 6) + '-' + digits.slice(6);
  }

  /* 출생시간 필드셋 — 메인 폼과 궁합 카드가 같은 구조(텍스트 1 + select 2)를 반복하므로
     하드코딩 대신 배열로 등록해 함수를 공유한다. 새 폼이 생기면 여기에 한 줄만 추가한다. */
  var _DP_BIRTH_TIME_FIELDSETS = [
    { text: 'birthTimeText', hour: 'birthHour', minute: 'birthMinute' },
    { text: 'compatBirthTimeText', hour: 'compatBirthHour', minute: 'compatBirthMinute' }
  ];

  function _dpBirthTimeEls(fieldset) {
    return {
      text: document.getElementById(fieldset.text),
      hour: document.getElementById(fieldset.hour),
      minute: document.getElementById(fieldset.minute)
    };
  }

  function _dpFindBirthTimeFieldsetByTextId(id) {
    for (var i = 0; i < _DP_BIRTH_TIME_FIELDSETS.length; i += 1) {
      if (_DP_BIRTH_TIME_FIELDSETS[i].text === id) return _DP_BIRTH_TIME_FIELDSETS[i];
    }
    return null;
  }

  function _dpFindBirthTimeFieldsetBySelectId(id) {
    for (var i = 0; i < _DP_BIRTH_TIME_FIELDSETS.length; i += 1) {
      if (_DP_BIRTH_TIME_FIELDSETS[i].hour === id || _DP_BIRTH_TIME_FIELDSETS[i].minute === id) return _DP_BIRTH_TIME_FIELDSETS[i];
    }
    return null;
  }

  /** select → 텍스트 입력. "시간 모름"(12:00 설정)과 프로필 불러오기가 이 경로를 탄다. */
  function _dpSyncBirthTimeTextFromSelects(fieldset) {
    var els = _dpBirthTimeEls(fieldset);
    if (!els.text || !els.hour || !els.minute) return;
    var h = parseInt(els.hour.value, 10);
    var m = parseInt(els.minute.value, 10);
    if (!isFinite(h) || !isFinite(m)) return;
    els.text.value = _dpPad2(h) + ':' + _dpPad2(m);
    if (els.text.id === 'birthTimeText') _dpShowBirthFieldError(els.text, 'birthTimeError', '');
  }

  /** 텍스트 입력 → select. 해석 못 하면 select 를 건드리지 않고 텍스트도 되돌린다. */
  function _dpSyncBirthTimeSelectsFromText(fieldset) {
    var els = _dpBirthTimeEls(fieldset);
    if (!els.text || !els.hour || !els.minute) return;
    var normalized = _dpNormalizeBirthTimeText(els.text.value);
    if (els.text.id === 'birthTimeText' && !_dpValidateBirthTime(els.text)) return;
    if (!normalized) { _dpSyncBirthTimeTextFromSelects(fieldset); return; }
    var parts = normalized.split(':');
    var typedHour = parseInt(parts[0], 10);
    els.hour.value = String(typedHour);
    els.minute.value = String(parseInt(parts[1], 10));
    els.text.value = normalized;
    /* 보정 시각 프리뷰 등 기존 change 구독자가 있으므로 실제 이벤트를 쏜다. */
    try {
      els.hour.dispatchEvent(new Event('change', { bubbles: true }));
      els.minute.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (_) {}
  }

  function _dpBirthFieldText(key, fallback, vars) {
    return typeof window.cdTranslate === 'function'
      ? window.cdTranslate('home.input.' + key, vars || {}, fallback)
      : _dpInterpolateText(fallback, vars || {});
  }

  function _dpBirthDateError(field) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(_dpMaskBirthDateText(field.value));
    if (!match) return _dpBirthFieldText('dateFormatError', '연도 네 자리, 월과 일 두 자리씩 입력해 주세요.');
    var year = Number(match[1]), month = Number(match[2]), day = Number(match[3]);
    var calendar = document.querySelector('input[name="calType"]:checked');
    var solar = {year: year, month: month, day: day};
    if (calendar && calendar.value !== 'solar') {
      var engine = window.KasiEngine || window.KoreanCalendar;
      if (engine && typeof engine.lunarToSolar === 'function') {
        solar = engine.lunarToSolar(year, month, day, calendar.value === 'lunar_leap');
      } else {
        if (month >= 1 && month <= 12 && day >= 1 && day <= 30) return '';
        solar = null;
      }
    }
    if (!solar || !_dpHasValidProfileDate(Number(solar.year), Number(solar.month), Number(solar.day))) {
      return _dpBirthFieldText('dateInvalidError', '달력 종류와 날짜를 확인해 주세요.');
    }
    var today = new Date();
    if (new Date(solar.year, solar.month - 1, solar.day) > today) {
      return _dpBirthFieldText('dateFutureError', '오늘까지의 날짜를 입력해 주세요.');
    }
    return '';
  }

  function _dpShowBirthFieldError(field, errorId, message) {
    var output = document.getElementById(errorId);
    if (output) output.textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    return !message;
  }

  function _dpValidateBirthTime(field) {
    var error = _dpNormalizeBirthTimeText(field.value) ? '' : _dpBirthFieldText('timeFormatError', '00:00부터 23:59 사이의 시각을 적거나 시간 모름을 선택해 주세요.');
    return _dpShowBirthFieldError(field, 'birthTimeError', error);
  }

  window.cdValidateBirthFields = function () {
    var date = document.getElementById('birthDate'), time = document.getElementById('birthTimeText');
    if (date && !_dpShowBirthFieldError(date, 'birthDateError', _dpBirthDateError(date))) { date.focus(); return false; }
    // The optional time can be populated after this form opens. Reuse its existing select defaults.
    if (time && !time.value.trim()) _dpSyncBirthTimeTextFromSelects(_DP_BIRTH_TIME_FIELDSETS[0]);
    if (time && !_dpValidateBirthTime(time)) {
      var more = document.getElementById('cdMobileSajuDetailToggle');
      if (!time.getClientRects().length && more && more.getAttribute('aria-expanded') === 'false') more.click();
      time.focus();
      return false;
    }
    return true;
  };

  function _dpBindTypedBirthInputs() {
    if (window.__cdTypedBirthInputsBound) return;
    window.__cdTypedBirthInputsBound = true;

    /* blur 는 버블링하지 않으므로 캡처로 받는다. 폼이 나중에 시트로 옮겨가도 계속 동작한다. */
    document.addEventListener('blur', function (event) {
      var el = event.target;
      if (!el || !el.id) return;
      if (el.hasAttribute && el.hasAttribute('data-cd-birth-date')) {
        /* 입력 중에는 아무것도 막지 않고, 필드를 떠날 때만 정규화한다(프롬프트 §6).
           #birthDate.value 를 읽는 곳이 8곳이라 필드 자체를 YYYY-MM-DD 로 만들어 둔다.
           속성 기반이라 data-cd-birth-date 를 단 새 필드도 이 스크립트를 다시 안 고치고
           같은 규칙을 상속한다(#compatBirthDate 포함). */
        if (el.id === 'birthDate') _dpShowBirthFieldError(el, 'birthDateError', _dpBirthDateError(el));
        var normalizedDate = _dpNormalizeBirthDateInputValue(el.value);
        if (normalizedDate && normalizedDate !== el.value) {
          el.value = normalizedDate;
          try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
        }
        return;
      }
      var textFieldset = _dpFindBirthTimeFieldsetByTextId(el.id);
      if (textFieldset) _dpSyncBirthTimeSelectsFromText(textFieldset);
    }, true);

    /* 입력 중 자동 하이픈. 캐럿이 값 끝에 있을 때만 손댄다 — 중간을 고치는 중에 값을 바꾸면
       커서가 끝으로 튀어 이어서 입력할 수 없다. */
    document.addEventListener('input', function (event) {
      var el = event.target;
      if (el && el.id === 'birthTimeText' && /^\d{4}$/.test(el.value) && el.selectionStart === 4) el.value = el.value.slice(0, 2) + ':' + el.value.slice(2);
      if (!el || !el.hasAttribute || !el.hasAttribute('data-cd-birth-date')) return;
      var caretAtEnd = true;
      try { caretAtEnd = el.selectionStart == null || el.selectionStart === String(el.value).length; } catch (_) {}
      if (!caretAtEnd) return;
      var masked = _dpMaskBirthDateText(el.value);
      if (masked !== el.value) el.value = masked;
    });

    document.addEventListener('change', function (event) {
      var el = event.target;
      if (el && el.name === 'calType') {
        var date = document.getElementById('birthDate');
        if (date && date.value) _dpShowBirthFieldError(date, 'birthDateError', _dpBirthDateError(date));
      }
      if (!el || !el.id) return;
      var selectFieldset = _dpFindBirthTimeFieldsetBySelectId(el.id);
      if (selectFieldset) _dpSyncBirthTimeTextFromSelects(selectFieldset);
    });

    /* "출생 시간 모름"은 셸 핸들러가 select 를 12:00 으로 바꾼다. 버블 단계라 그 뒤에 돈다.
       이 버튼은 메인 폼에만 있으므로 첫 번째(메인) 필드셋으로 고정한다. */
    document.addEventListener('click', function (event) {
      var btn = event.target && event.target.closest ? event.target.closest('[data-cd-set-unknown-time]') : null;
      if (btn) window.setTimeout(function () { _dpSyncBirthTimeTextFromSelects(_DP_BIRTH_TIME_FIELDSETS[0]); }, 0);
    });

    for (var i = 0; i < _DP_BIRTH_TIME_FIELDSETS.length; i += 1) {
      _dpSyncBirthTimeTextFromSelects(_DP_BIRTH_TIME_FIELDSETS[i]);
    }
  }

  /* ── 태어난 장소 검색형 콤보박스(cd-birth-country-combo-v20260820) ──────────────────────────
     실제 값의 소스는 여전히 #birthCountry select다(15개 지점이 .options[selectedIndex]를 직접
     읽으므로 select는 지우지 않고 display:none으로만 숨긴다). 이 콤보박스는 그 select의
     selectedIndex를 옮기고 change 이벤트만 대신 쏴 준다. 프로그래밍적으로 select가 바뀌는
     지점(populateBirthCountrySelector/_dpSelectBirthPlaceOption)은
     window._cdSyncBirthCountryDisplay()를 각자 호출해 입력창 표시값을 맞춘다. */
  var _cdBirthCountryComboBound = false;
  var _cdBirthCountryActiveIndex = -1;
  var _cdBirthCountryMatches = [];

  window._cdSyncBirthCountryDisplay = function() {
    var sel = document.getElementById('birthCountry');
    var input = document.getElementById('birthCountryInput');
    if (!sel || !input) return;
    var opt = sel.options[sel.selectedIndex];
    if (opt) input.value = opt.text;
  };

  function _cdFilterBirthCountryOptions(query) {
    var sel = document.getElementById('birthCountry');
    var results = [];
    if (!sel) return results;
    var q = String(query || '').trim().toLowerCase();
    var options = sel.options;
    for (var i = 0; i < options.length; i++) {
      var opt = options[i];
      var text = opt.text || '';
      var groupLabel = (opt.parentElement && opt.parentElement.tagName === 'OPTGROUP') ? opt.parentElement.label : '';
      if (!q || text.toLowerCase().indexOf(q) !== -1 || String(groupLabel).toLowerCase().indexOf(q) !== -1) {
        results.push({ optIndex: i, text: text });
        if (results.length >= 20) break;
      }
    }
    return results;
  }

  function _cdPositionBirthCountryListbox() {
    var input = document.getElementById('birthCountryInput');
    var listbox = document.getElementById('birthCountryListbox');
    if (!input || !listbox) return;
    if (listbox.parentElement !== document.body) document.body.appendChild(listbox);
    var rect = input.getBoundingClientRect();
    listbox.style.left = rect.left + 'px';
    listbox.style.top = (rect.bottom + 4) + 'px';
    listbox.style.width = rect.width + 'px';
  }

  function _cdCloseBirthCountryListbox() {
    var listbox = document.getElementById('birthCountryListbox');
    var input = document.getElementById('birthCountryInput');
    if (listbox) listbox.hidden = true;
    if (input) { input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    _cdBirthCountryActiveIndex = -1;
  }

  function _cdRenderBirthCountryListbox(matches) {
    var listbox = document.getElementById('birthCountryListbox');
    var input = document.getElementById('birthCountryInput');
    if (!listbox || !input) return;
    var status = document.getElementById('birthCountryStatus');
    if (status) status.textContent = matches.length ? _dpBirthFieldText('placesShown', '표시된 출생지 {count}곳', { count: matches.length }) : _dpBirthFieldText('placesEmpty', '검색 결과가 없어요. 다른 지명을 입력해 주세요.');
    _cdBirthCountryMatches = matches;
    _cdBirthCountryActiveIndex = -1;
    if (!matches.length) { _cdCloseBirthCountryListbox(); return; }
    listbox.innerHTML = '';
    matches.forEach(function (m, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.id = 'birthCountryOpt' + i;
      li.setAttribute('aria-selected', 'false');
      li.dataset.optIndex = String(m.optIndex);
      li.textContent = m.text;
      listbox.appendChild(li);
    });
    _cdPositionBirthCountryListbox();
    listbox.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function _cdSetBirthCountryActiveIndex(nextIndex) {
    var listbox = document.getElementById('birthCountryListbox');
    if (!listbox) return;
    var items = listbox.querySelectorAll('li');
    if (!items.length) return;
    if (nextIndex < 0) nextIndex = items.length - 1;
    if (nextIndex >= items.length) nextIndex = 0;
    Array.prototype.forEach.call(items, function (li, i) {
      li.setAttribute('aria-selected', i === nextIndex ? 'true' : 'false');
    });
    _cdBirthCountryActiveIndex = nextIndex;
    var input = document.getElementById('birthCountryInput');
    if (input) input.setAttribute('aria-activedescendant', items[nextIndex].id);
    try { items[nextIndex].scrollIntoView({ block: 'nearest' }); } catch (_) {}
  }

  function _cdApplyBirthCountrySelection(optIndex) {
    var sel = document.getElementById('birthCountry');
    if (!sel || !(optIndex >= 0) || optIndex >= sel.options.length) return;
    sel.selectedIndex = optIndex;
    try { sel.dispatchEvent(new Event('change', { bubbles: true })); } catch (_) {}
    window._cdSyncBirthCountryDisplay();
    var status = document.getElementById('birthCountryStatus');
    if (status) status.textContent = '';
    _cdCloseBirthCountryListbox();
  }

  function _cdBindBirthCountryCombo() {
    if (_cdBirthCountryComboBound) return;
    var input = document.getElementById('birthCountryInput');
    if (!input) return;
    _cdBirthCountryComboBound = true;

    input.addEventListener('focus', function () {
      _cdRenderBirthCountryListbox(_cdFilterBirthCountryOptions(''));
    });
    input.addEventListener('input', function () {
      _cdRenderBirthCountryListbox(_cdFilterBirthCountryOptions(input.value));
    });
    input.addEventListener('keydown', function (event) {
      var listbox = document.getElementById('birthCountryListbox');
      var isOpen = !!(listbox && !listbox.hidden);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (!isOpen) { _cdRenderBirthCountryListbox(_cdFilterBirthCountryOptions(input.value)); }
        _cdSetBirthCountryActiveIndex(_cdBirthCountryActiveIndex + 1);
      } else if (event.key === 'ArrowUp') {
        if (isOpen) { event.preventDefault(); _cdSetBirthCountryActiveIndex(_cdBirthCountryActiveIndex - 1); }
      } else if (event.key === 'Enter') {
        if (isOpen && _cdBirthCountryMatches[_cdBirthCountryActiveIndex]) {
          event.preventDefault();
          _cdApplyBirthCountrySelection(_cdBirthCountryMatches[_cdBirthCountryActiveIndex].optIndex);
        }
      } else if (event.key === 'Escape') {
        if (isOpen) { event.preventDefault(); event.stopPropagation(); _cdCloseBirthCountryListbox(); }
        window._cdSyncBirthCountryDisplay();
        var status = document.getElementById('birthCountryStatus');
        if (status) status.textContent = '';
      }
    });
    /* mousedown에서 선택을 반영해야(preventDefault) 클릭이 input의 blur보다 먼저 처리된다. */
    document.addEventListener('mousedown', function (event) {
      var li = event.target && event.target.closest ? event.target.closest('#birthCountryListbox li') : null;
      if (!li) return;
      event.preventDefault();
      _cdApplyBirthCountrySelection(parseInt(li.dataset.optIndex, 10));
    });
    /* blur는 버블링하지 않으므로 캡처로 받는다(_dpBindTypedBirthInputs와 동일 패턴). */
    document.addEventListener('blur', function (event) {
      if (event.target !== input) return;
      window.setTimeout(function () {
        var active = document.activeElement;
        if (active && active.closest && active.closest('#birthCountryListbox')) return;
        _cdCloseBirthCountryListbox();
      }, 0);
    }, true);
    document.addEventListener('scroll', function () {
      var listbox = document.getElementById('birthCountryListbox');
      if (listbox && !listbox.hidden) _cdCloseBirthCountryListbox();
    }, true);
    window.addEventListener('resize', function () {
      var listbox = document.getElementById('birthCountryListbox');
      if (listbox && !listbox.hidden) _cdPositionBirthCountryListbox();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() { init(); _dpBindTypedBirthInputs(); _cdBindBirthCountryCombo(); _dpBootstrapAccessStore(); });
  } else {
    init();
    _dpBindTypedBirthInputs();
    _cdBindBirthCountryCombo();
    _dpBootstrapAccessStore();
  }

  function _dpOpenCharacterDeepLink() {
    if (window.location.hash === '#dpMasterCard') window.dpOpenList();
  }
  window.addEventListener('hashchange', _dpOpenCharacterDeepLink);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _dpOpenCharacterDeepLink, { once: true });
  else _dpOpenCharacterDeepLink();

  // Consultation choices read the profile cards' scoped list, without changing the active profile.
  function _dpRenderBirthProfileChoices() {
    var list = DPStorage.list();
    document.querySelectorAll('[data-cd-profile-target]').forEach(function(select) {
      var selected = select.value;
      select.replaceChildren();
      var empty = document.createElement('option'); empty.value = ''; empty.textContent = '저장된 프로필 선택하기'; select.appendChild(empty);
      list.forEach(function(profile) {
        var option = document.createElement('option'); option.value = _dpGetProfileId(profile);
        option.textContent = (profile.name || '프로필') + (profile.birthDate ? ' · ' + profile.birthDate : ''); select.appendChild(option);
      });
      select.value = list.some(function(profile) { return _dpGetProfileId(profile) === selected; }) ? selected : '';
    });
  }
  window.__cdRefreshBirthProfileChoices = _dpRenderBirthProfileChoices;
  document.addEventListener('change', function(event) {
    var select = event.target;
    if (!select || !select.matches || !select.matches('[data-cd-profile-target]')) return;
    var profile = _dpFindProfileById(DPStorage.list(), select.value);
    if (!profile) return;
    var target = select.getAttribute('data-cd-profile-target');
    if (target === 'compat') {
      var birth = profile.birth || {};
      _dpSetProfileFieldValue('compatName', profile.name || '');
      _dpSetProfileFieldValue('compatBirthDate', profile.birthDate || _dpBuildProfileBirthDateValue(birth.year,birth.month,birth.day));
      _dpSetProfileFieldValue('compatBirthHour', birth.timeUnknown ? '' : birth.hour);
      _dpSetProfileFieldValue('compatBirthMinute', birth.timeUnknown ? '' : birth.minute);
      document.querySelectorAll('input[name="compatCalType"]').forEach(function(input) { input.checked = input.value === (birth.calType || profile.calType || 'solar'); if(input.checked)_dpDispatchProfileFieldRefresh(input); });
      var timeText = document.getElementById('compatBirthTimeText');
      if (timeText && (birth.timeUnknown || birth.hour == null)) timeText.value = '';
      else _dpSyncBirthTimeTextFromSelects(_DP_BIRTH_TIME_FIELDSETS[1]);
    } else document.dispatchEvent(new CustomEvent('cd:birth-profile-selected', {detail:{target:target,profile:profile}}));
  });
  document.addEventListener('destinyProfileChanged', _dpRenderBirthProfileChoices);
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _dpRenderBirthProfileChoices, {once:true});
  else _dpRenderBirthProfileChoices();

  /* 외부 노출 */
  window.DestinyProfileManager = {
    storage: DPStorage,
    calcTrueSolarOffset: calcTrueSolarOffset,
    resolveTimezoneOffset: resolveTimezoneOffset,
    getTimeZoneOffsetHoursForDate: getTimeZoneOffsetHoursForDate
  };
  window.__cdGetCurrentDestinyProfile = function() {
    return DPStorage.current();
  };
  window.__cdListDestinyProfiles = function() {
    return DPStorage.list();
  };

  // 정적/외부 페이지 공용: 월정석 잔량 정본 조회(/api/billing/balance?moonlightStone=1).
  // 반환 Promise<{ ok, degraded, signedOut, balance }>. degrade(503)·미인증은 ok:false로 구분해 '확인 필요'로 처리한다.
  function _dpFetchMoonlightStoneBalance(opts) {
    if (typeof _dpFetchJsonWithFallback !== 'function') {
      return Promise.resolve({ ok: false, degraded: true, signedOut: false, balance: 0 });
    }
    // opts.fresh=true(수동 재조회)면 서버 표시용 잔량 캐시를 우회해 항상 최신값을 읽는다.
    var _balUrl = '/api/billing/balance?moonlightStone=1&compact=1' + ((opts && opts.fresh) ? '&fresh=1' : '');
    return _dpFetchJsonWithFallback(_balUrl, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: _dpBuildAuthHeaders()
    }, {
      allowWorkerFallback: false,
      retryOn401: true,
      timeoutMs: _DP_FETCH_TIMEOUT_MS
    }).then(function(result) {
      if (!result || !result.ok) {
        var signedOut = _dpIsAuthRequiredResult(result);
        return { ok: false, degraded: !signedOut, signedOut: signedOut, balance: 0 };
      }
      var data = (result.data && typeof result.data === 'object') ? result.data : {};
      if (data.degraded === true || (data.raw && data.raw.degraded === true)) {
        return { ok: false, degraded: true, signedOut: false, balance: 0 };
      }
      var membership = (data.membership && typeof data.membership === 'object') ? data.membership : {};
      // 같은 응답에 이미 들어있는 등급 정보를 버리지 않고 구독 스냅샷에 반영한다(추가 요청 0).
      // 이 값이 있어야 다음 결제 클릭에서 서버 왕복 없이 이용권 유무를 판정할 수 있다.
      // degraded 응답은 위에서 이미 반환됐고, 미인증이면 '이용권 없음'이 확정이다.
      try {
        if (data.authenticated === false) _dpWriteSubscriptionSnapshot({ isActive: false }, 'billing-balance');
        else if (data.membership && typeof data.membership === 'object') _dpWriteSubscriptionSnapshot(membership, 'billing-balance');
      } catch (_) {}
      var raw = (data.monthlyStoneBalance != null) ? data.monthlyStoneBalance
        : (data.membershipCreditBalance != null) ? data.membershipCreditBalance
        : (membership.monthlyStoneBalance != null) ? membership.monthlyStoneBalance : 0;
      var bal = Math.floor(Number(raw));
      if (!isFinite(bal) || bal < 0) bal = 0;
      return { ok: true, degraded: false, signedOut: data.authenticated === false, balance: bal };
    }).catch(function() {
      return { ok: false, degraded: true, signedOut: false, balance: 0 };
    });
  }
  try { window._dpFetchMoonlightStoneBalance = _dpFetchMoonlightStoneBalance; } catch (_) {}

  // 진입 시 1회 구독 스냅샷 프리워밍 — 사용자가 리딩 버튼을 누르는 시점에는 이용권 판정이 이미 끝나 있어
  // 서버 왕복 없이 결제창이 열린다. 요청은 늘지 않는다(결제창이 어차피 쓰던 /api/billing/balance 를 앞당길 뿐).
  // 셸(index.html)은 자체 스냅샷 워밍 경로가 있으므로 독립 정적 페이지에서만 돈다.
  function _dpPrewarmSubscriptionSnapshot() {
    try {
      if (window.__cdSubscriptionSnapshotPrewarmed) return;
      if (typeof window.__cdReadSubscriptionSnapshot === 'function'
        && window.__cdReadSubscriptionSnapshot !== _dpReadSubscriptionSnapshotLocal) return;
      if (!_dpHasSessionHint()) return;
      if (_dpReadSubscriptionSnapshotLocal()) return;
      window.__cdSubscriptionSnapshotPrewarmed = true;
      _dpFetchMoonlightStoneBalance({});
    } catch (_) {}
  }
  // 이용권·월정석 잔량은 결제 선택창을 열 때만 조회한다. 독립 정적 페이지 진입 시
  // idle/load 예열을 하면 사용자가 결제하지 않아도 잔액 API가 실행되어 메인 타일 판정과
  // 결제 잔액 조회가 다시 결합된다.

  // 독립(정적) 페이지용 자체 결제 선택 모달 스타일(1회 주입).
  function _dpEnsureStandalonePaymentChoiceStyle() {
    // 정본은 js/core/checkout-entry.js의 PAYMENT_CHOICE_CSS_RULES — 규칙 텍스트가 동일해야 하고
    // verify:payment-choice-parity가 세 구현(셸/React/독립 폴백)이 모두 이 배열을 참조하는지 강제한다.
    if (typeof document === 'undefined' || document.getElementById('cdDirectPaymentStyles')) return;
    var __dpPaymentCssApi = _dpCheckoutEntry();
    var __dpPaymentCssRules = (__dpPaymentCssApi && Array.isArray(__dpPaymentCssApi.PAYMENT_CHOICE_CSS_RULES))
      ? __dpPaymentCssApi.PAYMENT_CHOICE_CSS_RULES
      : [];
    var style = document.createElement('style');
    style.id = 'cdDirectPaymentStyles';
    style.textContent = __dpPaymentCssRules.join('\n');
    document.head.appendChild(style);
  }

  // 독립(정적) 페이지 전용 결제 선택 모달. 단건결제(DIRECT_KRW)와 월정석(MOONLIGHT_STONE)을 항상 동등 노출한다.
  // 이용권 선검사는 호출부(_cdOpenPaidServiceGate)에서 이미 끝난 뒤 열리므로 pass-first 순서를 지키며,
  // 실제 결제 실행은 기존 배관(_cdRunDirectKrwCheckout / _dpRunMonthlyCreditFromMainGate)이 담당한다.
  // 반환: 'direct' | 'monthly' | 'cancel'.
  function _dpRenderStandalonePaymentChoice(options) {
    if (typeof document === 'undefined') return Promise.resolve('cancel');
    var opts = options || {};
    // iOS(R2, 2026-11-18 승인): 셸 _cdChooseServicePaymentMode 와 같은 분기 — 결제창(서버 원화·Google Play 배지)을
    // 그리지 않고 scripts/app-payment-guard.js resolveIosPaymentChoice 에 맡긴다(앱 무료면 'direct', 아니면 'cancel').
    var iosAppCtx = window.__cdAppContext;
    var iosApp = iosAppCtx && typeof iosAppCtx.getPlatform === 'function'
      ? iosAppCtx.getPlatform() === 'ios'
      : !!(window.Capacitor && typeof window.Capacitor.getPlatform === 'function' && window.Capacitor.getPlatform() === 'ios');
    if (iosApp) {
      var iosGuard = window.__cdAppPaymentGuard;
      return Promise.resolve(iosGuard && typeof iosGuard.resolveIosPaymentChoice === 'function' ? iosGuard.resolveIosPaymentChoice(opts) : 'cancel');
    }
    var cost = Math.max(0, Math.floor(Number(opts.coinPrice || opts.cost || 0)));
    var amountKrw = Math.max(0, Math.floor(Number(opts.amountKrw || (cost * 100)))) - Math.max(0, Number(opts.directDiscountKRW) || 0);
    // 월정석 필요분 = 코인 × MEMBERSHIP_CREDIT_PER_COIN(10). *10이 빠지면 500석짜리를 50석으로 표시하고
    // 아래 insufficient 판정까지 오염돼 '잔량 충분'으로 오인 → 클릭 → 서버 402가 된다.
    var monthlyStones = Math.max(0, Math.floor(Number(opts.membershipCreditCost || (cost * 10))));
    // 결제창은 잔량을 조회하지 않는다(2026-08-12). 호출부가 넘겨준 잔량만 쓴다 — 402 부족 후 재노출
    // 경로가 lot 정본 잔량을 실어 보내므로, 그때만 '모자라요 + 회색'이 되고 평소에는 미확정으로 열린다.
    var providedMonthlyBalance = Number(opts.monthlyBalance !== undefined ? opts.monthlyBalance : opts.membershipCreditBalance);
    var monthlyBalanceFresh = isFinite(providedMonthlyBalance) && providedMonthlyBalance >= 0;
    var monthlyInsufficient = monthlyBalanceFresh && Math.floor(providedMonthlyBalance) < monthlyStones;
    // 🔴 서버 정책상 월정석 제외(정가 10,000원 미만·hiddenMethods·allowedPaymentMethods 누락·정가 모름)는
    // 카드를 아예 숨긴다. 판정은 셸·React 와 공유하는 코어 하나(checkout-entry isMonthlyChoiceExcluded)이고,
    // 정가는 할인 전 금액이다. 코어가 없으면 fail-closed(숨김) — 이용권·단건은 그대로 남는다.
    var monthlyPolicyExcluded = opts.monthlyExcludedReason === 'not_allowed';
    if (!monthlyPolicyExcluded) {
      var __dpMonthlyPolicyApi = _dpCheckoutEntry();
      try {
        monthlyPolicyExcluded = !(__dpMonthlyPolicyApi && typeof __dpMonthlyPolicyApi.isMonthlyChoiceExcluded === 'function')
          || __dpMonthlyPolicyApi.isMonthlyChoiceExcluded({
            featureKey: opts.featureKey,
            amountKRW: Math.max(0, Math.floor(Number(opts.amountKrw || (cost * 100)))),
            paymentOptions: opts.paymentOptions
          }) === true;
      } catch (_dpMonthlyPolicyError) { monthlyPolicyExcluded = true; }
    }
    var allowMonthlyChoice = !monthlyPolicyExcluded;
    var title = String(opts.title || opts.reason || _dpCheckoutText('payment.directModal.defaultTitle', '유료 서비스')).trim();
    var coverage = opts.membershipCoverage && typeof opts.membershipCoverage === 'object' ? opts.membershipCoverage : null;
    var tierName = String((coverage && (coverage.tier || coverage.passTier)) || '').trim();
    // 무료/미보유 등급을 등급명으로 오표기하지 않는다(무료 이용권이라는 재화는 없음).
    var hasActivePassTier = !!(tierName && tierName.toLowerCase() !== 'free');
    // 어느 카드를 '추천'으로 올릴지는 셸·React 와 공유하는 순수 함수 하나가 정한다.
    // 🔴 서버를 부르지 않는다. 여기서는 잔량을 아직 모르므로(마운트 후 조회) 월정석 추천은 성립하지 않고,
    // 사실상 종전과 같이 '등급 미상이면 이용권이 첫 카드'가 된다 — 무회귀다.
    var checkoutRecommendation = _dpResolveCheckoutRecommendation({
      amountKRW: cost * 100,
      allowPass: true,
      allowDirect: true,
      allowMonthly: allowMonthlyChoice,
      hasActivePassTier: hasActivePassTier,
      monthlyBalanceFresh: false,
      monthlyBalance: 0,
      requiredMonthlyCredits: monthlyStones
    });
    var recommendedOption = checkoutRecommendation.recommended;
    var passStoreFirst = recommendedOption === 'pass';
    // 🔴 결제창 문구는 셸·React 와 **같은 i18n 키**를 쓴다(js/core/checkout-entry.js 의 text()).
    // 한국어 인자는 ko 정본 폴백이며 public/i18n/*.json 12개와 함께 유지된다.
    var passBadgeLabel = _dpCheckoutText('payment.directModal.passBadge', '꿀단지 이용권');
    var passBadge = hasActivePassTier ? (tierName.toUpperCase() + ' ' + passBadgeLabel) : passBadgeLabel;
    var passTitle = hasActivePassTier
      ? _dpCheckoutText('payment.directModal.passUpgradeTitle', '이용권 등급 올리기')
      : _dpCheckoutText('payment.directModal.passBuyTitle', '이용권으로 열기');
    var passHint = hasActivePassTier
      ? _dpCheckoutText('payment.directModal.passHint.upgrade', '지금 등급으로는 이 콘텐츠가 열리지 않아요. 더 넓은 등급을 확인해 보세요.')
      : _dpCheckoutText('payment.directModal.passHint.store', '한 번 결제하고 이용 한도를 다 쓸 때까지 여러 콘텐츠를 열 수 있어요. 이미 있다면 눌러서 바로 확인돼요.');
    // 활성 스냅샷이 월 잔여를 알면 "이번 달 남은 한도"를 덧붙인다(coin-gate 응답이 되쓴 값). 모르면 붙이지 않는다.
    try {
      var passCardApi = _dpPassVerdict();
      var passCardSnap = passCardApi && hasActivePassTier ? _dpReadSubscriptionSnapshot() : null;
      var passCardRemaining = passCardSnap && passCardSnap.state === 'active' ? Number(passCardSnap.monthlySpendRemainingCoin) : NaN;
      // 분모는 서버 누적 한도(재구매로 쌓인 값) → 현행 정책 표. legacy 표를 쓰지 않는다.
      var passCardMonthlyLimit = passCardSnap ? passCardApi.displayMonthlyLimit(passCardSnap) : 0;
      // 왜 못 여는지(건당 상한·남은 한도 부족·소진). 카드 제목·안내 분기 전용이며 판정은 서버가 한다.
      var passShortfall = passCardSnap ? passCardApi.passShortfallReason(passCardSnap, cost) : '';
      if (passShortfall === 'exhausted') {
        passTitle = _dpCheckoutText('payment.directModal.passExhaustedTitle', '상담 한도를 다 썼어요');
        passHint = _dpCheckoutText('payment.directModal.passHint.exhausted', '이용권은 그대로이고 가벼운 운세는 계속 이용할 수 있어요. 이 상담은 단건 결제로 열거나 이용권을 다시 구매해 한도를 더할 수 있어요.');
      } else if (passShortfall === 'limit_short') {
        passTitle = _dpCheckoutText('payment.directModal.passLimitShortTitle', '남은 한도가 부족해요');
        passHint = _dpCheckoutText('payment.directModal.passHint.limitShort', '남은 한도가 이 상담 가격보다 적어요 · 이용권은 그대로이고 가벼운 운세는 계속 이용할 수 있어요. 단건 결제로 열거나 더 큰 이용권을 확인해 보세요.');
      }
      if (Number.isFinite(passCardRemaining) && passCardMonthlyLimit > 0) {
        passHint += ' · ' + _dpCheckoutText('payment.directModal.passMonthlyRemaining', '이용권 남은 한도 {remaining} / {limit}', {
          remaining: _dpCheckoutFormatKrw(Math.max(0, Math.floor(passCardRemaining)) * 100),
          limit: _dpCheckoutFormatKrw(passCardMonthlyLimit * 100)
        });
      }
    } catch (_passCardMonthlyError) {}
    // 🔴 소비자에게 PG사 이름을 보여주지 않는다(내부 결제 인프라). 앱만 'Google Play 결제'를 유지한다 —
    // 외부 PG를 안내하면 사실과 다르고 Play 정책에도 걸린다.
    var directUsesAppStore = _dpShouldUseAppStoreEntry();
    var directBadge = directUsesAppStore
      ? _dpCheckoutText('payment.directModal.pgBadgeApp', 'Google Play 결제')
      : _dpCheckoutText('payment.directModal.pgBadge', '카드 · 간편결제');
    var directHint = directUsesAppStore
      ? _dpCheckoutText('payment.directModal.directHintApp', '지금 보고 있는 콘텐츠 하나만. Google Play 결제로 바로 열려요.')
      : _dpCheckoutText('payment.directModal.directHint', '지금 보고 있는 콘텐츠 하나만 바로 열려요.');
    var directTitleLabel = _dpCheckoutText('payment.directModal.directTitleLabel', '이번 콘텐츠만');
    // 🔴 셸·React 와 같은 3분기·같은 문구다(verify-payment-choice-parity 가 문구 동일성을 강제).
    var monthlyHintText = monthlyInsufficient
      ? _dpCheckoutText('payment.directModal.monthlyHint.insufficient', '월정석이 모자라요. 이번 콘텐츠만 구매로 열 수 있어요.')
      : (monthlyBalanceFresh
        ? _dpCheckoutText('payment.directModal.monthlyHint.use', '이미 가지고 있는 월정석으로 열어요. 추가 지출이 없어요.')
        : _dpCheckoutText('payment.directModal.monthlyHint.checking', '월정석 잔량은 선택하면 바로 확인돼요. 그대로 눌러 봐도 괜찮아요.'));
    var moonTitleText = _dpCheckoutText('payment.directModal.moonTitle', '이 콘텐츠를 열어볼까요?');
    var recommendBadgeText = _dpCheckoutText('payment.directModal.recommendBadge', '꽃돼지 추천');
    var goLabelText = _dpCheckoutText('payment.directModal.goLabel', '이 방법으로 열기');
    var monthlyBadgeText = _dpCheckoutText('payment.directModal.monthlyBadge', '월정석');
    var monthlyTitleText = _dpCheckoutText('payment.directModal.monthlyTitle', '월정석으로 열기');
    var monthlyUnitText = _dpCheckoutText('payment.directModal.monthlyUnit', '이벤트 재화');
    var monthlyRewardHtml = '<span class="cd-direct-payment-reward__copy"><span class="cd-direct-payment-reward__eyebrow">' + esc(_dpCheckoutText('payment.directModal.monthlyReward.eyebrow', '보유 보상으로 이용')) + '</span><span class="cd-direct-payment-reward__title">' + esc(_dpCheckoutText('payment.directModal.monthlyReward.title', '이용권 혜택·이벤트/마케팅·확정된 오류 제보 보상으로 받을 수 있어요.')) + '</span><span class="cd-direct-payment-reward__detail">' + esc(_dpCheckoutText('payment.directModal.monthlyReward.detail', '보유분으로 열면 추가 결제 없이 바로 이용할 수 있어요.')) + '</span></span>';
    var guideBubbleText = recommendedOption === 'monthly'
      ? _dpCheckoutText('payment.directModal.guide.monthly', '가지고 있는 월정석으로 추가 지출 없이 열 수 있어요!')
      : (recommendedOption === 'pass'
        ? _dpCheckoutText('payment.directModal.guide.pass', '이용권이 있다면 결제 없이 바로 열려요. 먼저 확인해 볼까요?')
        : _dpCheckoutText('payment.directModal.guide.direct', '이번 콘텐츠 하나만 바로 열어볼 수 있어요.'));
    function esc(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function(ch) {
        return ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;';
      });
    }
    // 🔴 온디맨드 잔량 확인(2026-08-13, 셸 index.html bindMonthlyBalanceCheck 와 같은 계약).
    // 결제창은 열릴 때 잔량을 조회하지 않는다 — 사용자가 눌러야만 조회하고, 실패해도 월정석 카드의
    // disabled 는 건드리지 않는다. data-mode 를 주지 않는다(아래 델리게이션이 "고르면 닫는" 동작이라
    // 붙이면 창이 닫힌다). <button> 중첩도 금지라 카드 아래 형제로 놓는다(그리드가 1열).
    var monthlyBalanceCheckHtml = allowMonthlyChoice
      ? '<button type="button" class="cd-direct-payment-balance-check" data-monthly-balance-check>' + esc(_dpCheckoutText('payment.directModal.monthlyBalance.checkButton', '보유 월정석 확인')) + '</button>' +
        '<span class="cd-direct-payment-balance-value" data-monthly-balance-text role="status" aria-live="polite" hidden></span>'
      : '';
    // 카드 뼈대(배지·추천 리본·go 스트립·variant 클래스) 조립은 세 렌더러 공유 함수 하나가 맡는다
    // (js/core/checkout-entry.js buildPaymentChoiceCardsHtml). 추천 카드 하나만 크게, 나머지 둘은
    // 컴팩트 행. 🔴 숨기거나 접지 않는다 — 세 옵션은 항상 함께 보인다.
    var __dpPaymentCardsApi = _dpCheckoutEntry();
    var orderedChoiceCardsHtml = (__dpPaymentCardsApi && typeof __dpPaymentCardsApi.buildPaymentChoiceCardsHtml === 'function')
      ? __dpPaymentCardsApi.buildPaymentChoiceCardsHtml({
          order: checkoutRecommendation.order || [],
          recommendedOption: recommendedOption,
          escape: esc,
          recommendLabel: recommendBadgeText,
          goLabel: goLabelText,
          cards: {
            pass: {
              allow: true,
              dataMode: 'pass-store',
              extraClass: ' is-store',
              glyph: '🎫',
              badgeLabel: passBadge,
              titleHtml: esc(passTitle),
              descHtml: esc(passHint),
            },
            direct: {
              allow: true,
              dataMode: 'direct',
              glyph: '💳',
              badgeLabel: directBadge,
              titleHtml: esc(directTitleLabel) + ' · <span class="cd-direct-payment-amount">' + esc(_dpCheckoutFormatKrw(amountKrw)) + '</span>',
              descHtml: esc(directHint),
            },
            monthly: {
              allow: allowMonthlyChoice,
              dataMode: 'monthly',
              extraDataAttrs: ' data-monthly-option' + (monthlyInsufficient ? ' disabled aria-disabled="true"' : ''),
              extraClass: monthlyInsufficient ? ' is-disabled' : '',
              glyph: '🌙',
              badgeLabel: monthlyBadgeText,
              titleHtml: esc(monthlyTitleText) + ' · <span class="cd-direct-payment-amount">' + esc(monthlyStones.toLocaleString(_dpCheckoutDisplayLocale())) + '</span> ' + esc(monthlyUnitText),
              descHtml: esc(monthlyHintText),
              descAttr: ' data-monthly-hint',
              rewardHtml: monthlyRewardHtml,
              afterHtml: monthlyBalanceCheckHtml,
            },
          },
        })
      : '';
    // 🔴 단건결제 2단계(결제수단 고르기). 마크업·문구·수단 표는 공유 코어 하나가 소유한다.
    // 앱(Play Billing)에서는 만들지 않는다 — KR PG 수단 목록은 사실과 다르고 Play 정책에도 걸린다.
    // 🔴 해외카드 고지. 문구·환산 규격은 세 렌더러 공유 코어 하나가 소유한다
    // (js/core/checkout-entry.js buildOverseasChargeNoticeHtml) — 사본을 만들면 한 렌더러만 낡는다.
    // 한국어 화면에서는 빈 문자열이라 기존 마크업과 완전히 같다.
    var overseasNoticeHtml = (__dpPaymentCardsApi && typeof __dpPaymentCardsApi.buildOverseasChargeNoticeHtml === 'function')
      ? __dpPaymentCardsApi.buildOverseasChargeNoticeHtml({ amountKrw: amountKrw, escape: esc })
      : '';
    // 🔴 정책 링크 줄(이용약관·환불·개인정보·결제 문의). URL 표도 세 렌더러 공유 코어 하나가
    // 소유한다(js/core/checkout-entry.js buildPaymentPolicyLinksHtml) — 해외 고지와 달리
    // 한국어 화면에서도 그린다. 코어가 없으면 빈 문자열 → 종전 마크업 그대로다.
    var policyLinksHtml = (__dpPaymentCardsApi && typeof __dpPaymentCardsApi.buildPaymentPolicyLinksHtml === 'function')
      ? __dpPaymentCardsApi.buildPaymentPolicyLinksHtml({ escape: esc })
      : '';
    var directMethodStepHtml = (!directUsesAppStore
      && __dpPaymentCardsApi && typeof __dpPaymentCardsApi.buildDirectPayMethodStepHtml === 'function')
      ? __dpPaymentCardsApi.buildDirectPayMethodStepHtml({ escape: esc })
      : '';
    // 🔴 단건 환불·청약철회 동의 줄. 마크업과 잠금 배선 모두 공유 코어 하나가 소유한다
    // (js/core/checkout-entry.js buildRefundConsentCheckboxHtml / bindRefundConsentGate).
    // 2단계와 같은 조건이다: PG 단건일 때만 그린다 — 앱스토어 결제는 스토어 환불 정책이
    // 적용되고, 코어가 없으면 빈 문자열 → 잠금도 없음 → 종전 동작 그대로다.
    var refundConsentHtml = (!directUsesAppStore
      && __dpPaymentCardsApi && typeof __dpPaymentCardsApi.buildRefundConsentCheckboxHtml === 'function')
      ? __dpPaymentCardsApi.buildRefundConsentCheckboxHtml({ escape: esc })
      : '';
    // 이용권 선검사 결과를 결제창에서 한 줄로 설명한다(왜 결제창이 떴는지 모르겠다는 피드백).
    // 계약·클래스는 셸 index.html 의 passOutcomeNote 와 같고, CSS 는 공유 코어
    // (js/core/checkout-entry.js '.cd-direct-payment-sub--reason')가 이미 갖고 있어 추가가 없다.
    var passOutcomeNote = String(opts.passOutcomeNote || '').trim();
    var passOutcomeNoteHtml = passOutcomeNote
      ? '<p class="cd-direct-payment-sub cd-direct-payment-sub--reason">' + esc(passOutcomeNote) + '</p>'
      : '';
    _dpEnsureStandalonePaymentChoiceStyle();
    return new Promise(function(resolve) {
      var settled = false;
      var choiceLockToken = null;
      // 🔴 이미 결제창이 떠 있으면(다른 렌더러 것 포함) 두 번째를 붙이지 않는다 — 셸의
      // __cdDirectPaymentChoiceActive 가드와 같은 계약이다. 여기만 이 확인이 빠져 있어서, 고정 id
      // 오버레이가 두 겹으로 깔리고 아래 깔린 창이 살아 있는 keydown 리스너와 미해결 프로미스를
      // 붙든 채 남았다(사용자가 본 "다시 누르니 다른 결제창").
      var openChoiceNode = _dpOpenChoiceModalNode();
      if (openChoiceNode) {
        try {
          var openFocus = openChoiceNode.querySelector('[data-mode]:not([disabled]), .cd-direct-payment-cancel');
          if (openFocus && typeof openFocus.focus === 'function') openFocus.focus();
        } catch (_openFocusError) {}
        resolve('cancel');
        return;
      }
      var root = document.createElement('div');
      root.id = 'cdStandalonePaymentChoice';
      root.className = 'cd-direct-payment-modal is-open';
      root.setAttribute('data-marker', 'direct-payment-pass-store-v20260607');
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.setAttribute('aria-label', moonTitleText);
      root.innerHTML =
        '<div class="cd-direct-payment-dialog">' +
          // 떠다니는 CSS 달·별빛 레이어를 걷어내고 상단 골드 헤어라인 하나로 격을 만든다.
          '<span class="cd-direct-payment-hairline" aria-hidden="true"></span>' +
          // 꽃돼지 연이 안내자. 같은 출처(/public) 자산만 쓴다 — 결제 경로에 교차출처 이미지를 두면
          // PortOne SDK 와 대역폭을 다툰다(verify-portone-single-payment 가 막는 회귀).
          // 헤더 로고와 같은 마스코트 아트(정사각 176px)라 width/height 는 88:88 이다.
          '<div class="cd-direct-payment-guide">' +
            '<img class="cd-direct-payment-guide__pig" src="/icons/app-logo-176.webp?v=build-269f04a25a8b" alt="" width="88" height="88" loading="eager" decoding="async">' +
            '<div class="cd-direct-payment-guide__copy">' +
              '<h2 class="cd-direct-payment-title">' + esc(moonTitleText) + '</h2>' +
              '<p class="cd-direct-payment-sub">' + esc(guideBubbleText) + '</p>' +
            '</div>' +
          '</div>' +
          passOutcomeNoteHtml +
          '<div class="cd-direct-payment-note"><strong>' + esc(title) + '</strong>' +
            '<span>' + esc(_dpCheckoutText('payment.directModal.note.basis', '결제 금액 {amount}', { amount: _dpCheckoutFormatKrw(amountKrw) })) + '</span>' +
            '<span>' + esc(allowMonthlyChoice ? _dpCheckoutText('payment.directModal.note.withPass', '이용권 · 월정석 · 카드 중에서 고를 수 있어요.') : _dpCheckoutText('payment.directModal.note.withPassNoMonthly', '이용권 · 카드 중에서 고를 수 있어요.')) + '</span>' +
          '</div>' +
          refundConsentHtml +
          '<div class="cd-direct-payment-choice-grid" data-choice-step="options">' +
            orderedChoiceCardsHtml +
          '</div>' +
          // 🔴 1단계 그리드를 교체하지 않고 hidden 으로 감춘다(셸과 같은 계약).
          (directMethodStepHtml ? '<div data-choice-step="methods" hidden>' + directMethodStepHtml + '</div>' : '') +
          '<div class="cd-direct-payment-status" data-payment-status role="status" aria-live="polite"></div>' +
          overseasNoticeHtml +
          '<p class="cd-direct-payment-legal">' + esc(_dpCheckoutText('payment.directModal.legal.provisionTiming', '본 서비스는 결제 완료 즉시 제공됩니다. 결제가 확인되는 시점부터 서비스 이용이 시작되며, 서비스 제공이 개시된 콘텐츠는 전자상거래법에 따라 청약철회가 제한될 수 있습니다. 미성년자가 법정대리인의 동의 없이 체결한 계약은 미성년자 본인 또는 법정대리인이 취소할 수 있습니다.')) + '</p>' +
          policyLinksHtml +
          '<div class="cd-direct-payment-actions"><button type="button" class="cd-direct-payment-cancel" data-mode="cancel">' + esc(_dpCheckoutText('common.cancel', '취소')) + '</button></div>' +
        '</div>';
      var themeEntry = _dpCheckoutEntry();
      if (themeEntry && typeof themeEntry.applyPaymentChoiceTheme === 'function') themeEntry.applyPaymentChoiceTheme(root);
      var modalOpenedAt = Date.now();
      // 이용권 상점으로 떠날 때도 finish('cancel') 로 닫는다(호출부 계약 유지) — 그건 이탈이 아니므로
      // 계측에서 제외한다. pass_store_entered 가 그 전이를 이미 남긴다.
      var leavingForPassStore = false;
      function finish(choice) {
        if (settled) return;
        settled = true;
        try { document.removeEventListener('keydown', onKey, true); } catch (_) {}
        _dpReleaseChoiceLock(choiceLockToken);
        choiceLockToken = null;
        if (root.parentNode) root.parentNode.removeChild(root);
        var resolved = (choice === 'direct' || choice === 'monthly' || choice === 'pass') ? choice : 'cancel';
        // 'direct' 로 닫힐 때만 고른 결제수단을 남긴다(셸 close() 와 같은 계약).
        if (resolved !== 'direct') _dpClearSelectedDirectPayMethod();
        if (resolved === 'cancel' && !leavingForPassStore) {
          _dpTrackCheckoutEvent('checkout_dismissed', { coinPrice: cost, featureKey: opts.featureKey, dwellMs: Date.now() - modalOpenedAt });
        }
        resolve(resolved);
      }
      // 🔴 노드 교체가 아니라 hidden 토글이다(셸과 같은 계약). 교체하면 [뒤로] 복귀가 원래 카드를
      // 잃는다 — 카드에 걸린 상태(disabled·is-loading)와 잔량 확인 버튼의 진행 상태까지 함께 사라진다.
      function _dpMethodStepNodes() {
        return {
          options: root.querySelector('[data-choice-step="options"]'),
          methods: root.querySelector('[data-choice-step="methods"]')
        };
      }
      function _dpSetPaymentStatusText(message) {
        var node = root.querySelector('[data-payment-status]');
        if (!node) return;
        node.textContent = String(message || '');
        node.style.color = '#fbbf24';
      }
      function _dpEnterMethodStep() {
        var nodes = _dpMethodStepNodes();
        if (!nodes.options || !nodes.methods) return false;
        nodes.options.hidden = true;
        nodes.methods.hidden = false;
        _dpSetPaymentStatusText('');
        try {
          var first = nodes.methods.querySelector('[data-pay-method]:not([aria-disabled="true"])')
            || nodes.methods.querySelector('[data-pay-step="back"]');
          if (first && typeof first.focus === 'function') first.focus();
        } catch (_focusError) {}
        return true;
      }
      function _dpLeaveMethodStep() {
        var nodes = _dpMethodStepNodes();
        if (!nodes.options || !nodes.methods) return;
        nodes.methods.hidden = true;
        nodes.options.hidden = false;
        _dpSetPaymentStatusText('');
        try {
          var back = nodes.options.querySelector('[data-mode="direct"]');
          if (back && typeof back.focus === 'function') back.focus();
        } catch (_focusError) {}
      }
      function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); finish('cancel'); } }
      function goPassStore() {
        _dpTrackCheckoutEvent('pass_store_entered', { option: 'pass', coinPrice: cost, featureKey: opts.featureKey });
        leavingForPassStore = true;
        finish('cancel');
        // 앱: /points 는 앱 번들에 없고 app-payment-guard 는 앵커 클릭만 가로챈다 — 반드시 이 경로를 먼저 탄다.
        try {
          if (_dpShouldUseAppStoreEntry() && typeof window.__cdOpenChargeModal === 'function') { window.__cdOpenChargeModal(); return; }
        } catch (_) {}
        // 웹: 중간 충전 모달을 건너뛰고 /points 의 이용권 결제 확인 모달까지 한 번에 간다.
        var storeUrl = _dpBuildPassStoreUrl(cost, coverage, 'standalone-payment-pass-store');
        if (storeUrl) {
          _dpRememberCheckoutReturn(opts.featureKey, opts);
          try { window.location.assign(storeUrl); } catch (_) { window.location.href = storeUrl; }
          return;
        }
        try { if (typeof window.__cdOpenChargeModal === 'function') { window.__cdOpenChargeModal(); return; } } catch (_) {}
        try { window.location.assign('/points?source=standalone-payment-pass-store'); } catch (_) { window.location.href = '/points?source=standalone-payment-pass-store'; }
      }
      // 🔴 온디맨드 잔량 확인. 열릴 때는 조회하지 않고, 이 버튼을 눌렀을 때만 확인한다. 첫 클릭은
      // fresh 없이 보내 서버 표시용 잔량 캐시를 허용하고, 두 번째부터만 fresh 로 최신값을 강제한다.
      var monthlyBalanceShown = false;
      root.addEventListener('click', async function(e) {
        var balanceHit = e.target && e.target.closest ? e.target.closest('[data-monthly-balance-check]') : null;
        if (balanceHit) {
          e.preventDefault();
          if (balanceHit.hasAttribute('disabled')) return;
          var balanceOut = root.querySelector('[data-monthly-balance-text]');
          var wasShown = monthlyBalanceShown;
          balanceHit.setAttribute('disabled', 'disabled');
          balanceHit.textContent = _dpCheckoutText('payment.directModal.monthlyBalance.checking', '확인 중…');
          var balanceResult = null;
          try {
            balanceResult = await _dpFetchMoonlightStoneBalance({ fresh: wasShown });
          } catch (_balanceCheckError) { balanceResult = null; }
          if (balanceOut) {
            var balanceIsError = true;
            var balanceMessage = _dpCheckoutText('payment.directModal.monthlyBalance.error', '확인하지 못했어요. 잠시 후 다시 눌러 주세요.');
            if (balanceResult && balanceResult.ok && !balanceResult.signedOut) {
              monthlyBalanceShown = true;
              balanceIsError = false;
              balanceMessage = _dpCheckoutText('payment.directModal.currentMonthly', '현재 잔여') + ' ' + Math.max(0, Math.floor(Number(balanceResult.balance) || 0)).toLocaleString(_dpCheckoutDisplayLocale());
            } else if (balanceResult && balanceResult.signedOut) {
              balanceMessage = _dpCheckoutText('payment.directModal.monthlyBalance.signedOut', '로그인 후 확인할 수 있어요.');
            }
            balanceOut.textContent = balanceMessage;
            balanceOut.hidden = false;
            if (balanceIsError) balanceOut.classList.add('is-error');
            else balanceOut.classList.remove('is-error');
          }
          balanceHit.textContent = monthlyBalanceShown
            ? _dpCheckoutText('payment.directModal.monthlyBalance.recheckButton', '다시 확인')
            : _dpCheckoutText('payment.directModal.monthlyBalance.checkButton', '보유 월정석 확인');
          balanceHit.removeAttribute('disabled');
          return;
        }
        // 🔴 2단계 버튼에는 data-mode 가 없다 — 붙이면 아래 [data-mode] 분기가 창을 닫는다.
        // 그래서 선택·복귀는 이 두 분기가 [data-mode] 분기보다 **앞에서** 받는다.
        var backHit = e.target && e.target.closest ? e.target.closest('[data-pay-step="back"]') : null;
        if (backHit) {
          e.preventDefault();
          _dpLeaveMethodStep();
          return;
        }
        var methodHit = e.target && e.target.closest ? e.target.closest('[data-pay-method]') : null;
        if (methodHit) {
          e.preventDefault();
          if (methodHit.getAttribute('aria-disabled') === 'true') {
            // 아직 PG 계약이 끝나지 않은 수단. 창을 닫지 않고 왜 못 누르는지만 말한다.
            _dpSetPaymentStatusText(_dpDirectPayMethodComingSoonText());
            return;
          }
          var pickedMethod = _dpSetSelectedDirectPayMethod(methodHit.getAttribute('data-pay-method'));
          if (!pickedMethod) return;
          _dpTrackCheckoutEvent('checkout_option_click', { option: 'direct_' + pickedMethod.toLowerCase(), coinPrice: cost, featureKey: opts.featureKey });
          Array.prototype.forEach.call(root.querySelectorAll('[data-mode],[data-pay-method],[data-pay-step]'), function(node) {
            node.setAttribute('disabled', 'disabled');
            node.classList.add('is-loading');
          });
          finish('direct');
          return;
        }
        var hit = e.target && e.target.closest ? e.target.closest('[data-mode]') : null;
        if (hit) {
          var act = hit.getAttribute('data-mode');
          // 🔴 '이용권으로 구매' = 이용권 검사 지점(셸 index.html 과 같은 계약). 진입 선검사가 사라졌으므로
          // 결제창을 여는 시점에는 보유 여부를 모른다 — 여기서 서버에 한 번 묻고, 커버되면 결제 없이
          // 'pass' 로 닫아 호출부가 무료로 열게 하고, 아니면 이용권 상점으로 보낸다.
          if (act === 'pass-store') {
            e.preventDefault();
            if (hit.hasAttribute('disabled')) return;
            hit.setAttribute('disabled', 'disabled');
            hit.classList.add('is-loading');
            _dpTrackCheckoutEvent('checkout_option_click', { option: 'pass', coinPrice: cost, featureKey: opts.featureKey });
            var passReady = null;
            try {
              if (typeof window.__cdApplyMembershipPassBeforePayment === 'function') {
                passReady = await window.__cdApplyMembershipPassBeforePayment(Object.assign({}, opts, {
                  title: title,
                  coinPrice: cost,
                  cost: cost
                }));
              }
            } catch (_passProbeError) { passReady = null; }
            if (passReady && (passReady.status === 'pass_applied' || passReady.status === 'already_unlocked')) {
              _dpTrackCheckoutEvent('pass_verified_free', { option: 'pass', coinPrice: cost, featureKey: opts.featureKey });
              finish('pass');
              return;
            }
            // 확인 자체가 실패(5xx/degrade/타임아웃)면 상점으로 보내지 않는다 — 지연을 미커버 근거로 쓰면
            // 실제 보유자가 이미 가진 이용권을 또 사러 가게 된다. 모달을 열어 둔 채 재시도를 안내한다.
            if (!passReady || passReady.status === 'error') {
              hit.removeAttribute('disabled');
              hit.classList.remove('is-loading');
              var passRetryNode = root.querySelector('[data-payment-status]');
              if (passRetryNode) {
                passRetryNode.textContent = _dpCheckoutText('payment.directModal.passCheckRetry', '이용권 상태를 확인하지 못했습니다. 잠시 후 다시 눌러 주세요.');
                passRetryNode.style.color = '#fca5a5';
              }
              return;
            }
            // 서버 판정의 월 잔여를 활성 스냅샷에 되쓴다 — 다음 진입은 스냅샷만으로 판정한다.
            var passMonthlyApi = _dpPassVerdict();
            try { if (passMonthlyApi) passMonthlyApi.storeMonthlyQuotaFromPayload(_dpSubSnapshotUserId(), passReady.payload); } catch (_) {}
            try { if (passMonthlyApi) passMonthlyApi.markPassEndedFromPayload(_dpSubSnapshotUserId(), passReady.payload); } catch (_) {}
            // 월 한도 소진(decisionReason MONTHLY_PASS_LIMIT_EXCEEDED)은 이용권이 **있는** 상태다 — 상점으로
            // 보내면 이미 가진 이용권을 또 사라는 화면이 된다. 모달을 연 채 단건·월정석을 고르게 한다.
            if (passMonthlyApi && passMonthlyApi.isMonthlyLimitPayload(passReady.payload)) {
              hit.removeAttribute('disabled');
              hit.classList.remove('is-loading');
              var passMonthlyNode = root.querySelector('[data-payment-status]');
              if (passMonthlyNode) {
                var passShortSnap = _dpReadSubscriptionSnapshot();
                var passShortRemaining = passShortSnap && passShortSnap.state === 'active' ? Number(passShortSnap.monthlySpendRemainingCoin) : NaN;
                passMonthlyNode.textContent = Number.isFinite(passShortRemaining)
                  ? _dpCheckoutText('payment.directModal.passMonthlyShortAmount', '남은 한도 {remaining}이 이 상담 가격보다 적어요 · 이용권은 그대로이고 가벼운 운세는 계속 이용할 수 있어요. 이 상담은 단건 결제나 월정석으로 열 수 있어요.', { remaining: _dpCheckoutFormatKrw(Math.max(0, Math.floor(passShortRemaining)) * 100) })
                  : _dpCheckoutText('payment.directModal.passMonthlyExhausted', '남은 한도가 이 상담 가격보다 적어요 · 이용권은 그대로이고 가벼운 운세는 계속 이용할 수 있어요. 이 상담은 단건 결제나 월정석으로 열 수 있어요.');
                passMonthlyNode.style.color = '#fca5a5';
              }
              return;
            }
            goPassStore();
            return;
          }
          if (hit.hasAttribute('disabled')) return; // 잔량 부족으로 비활성화된 월정석 버튼
          if (act === 'direct' || act === 'monthly') {
            _dpTrackCheckoutEvent('checkout_option_click', { option: act, coinPrice: cost, featureKey: opts.featureKey });
            // 🔴 단건은 닫지 않고 결제수단 2단계로 넘어간다. 아직 로딩이 없으므로 잠그지도 않는다 —
            // 잠그면 [뒤로] 로 돌아온 카드가 죽는다.
            if (act === 'direct' && _dpEnterMethodStep()) return;
            // 🔴 고른 즉시 세 카드를 모두 잠근다(셸 index.html · React billing-client 와 같은 계약).
            // 여기만 그 표시가 없어서, 주문 발급이 도는 동안 카드가 그대로 눌리는 상태로 보였다 —
            // finish() 의 settled 가 중복 실행은 이미 막지만, 반응이 없는 것처럼 보이면 사용자는
            // 다시 누른다. 모달은 바로 아래 finish() 에서 제거되므로 이 잠금은 그 찰나만 산다.
            Array.prototype.forEach.call(root.querySelectorAll('[data-mode]'), function(node) {
              node.setAttribute('disabled', 'disabled');
              node.classList.add('is-loading');
            });
          }
          finish(act);
          return;
        }
        if (e.target === root) finish('cancel'); // 배경 클릭 = 취소
      });
      document.addEventListener('keydown', onKey, true);
      // 🔴 붙이기 직전에 남의(그리고 내 옛) 고아 결제창을 걷어낸다. 안 걷으면 같은 id 오버레이가
      // 두 겹으로 깔려, 아래 깔린 창이 살아 있는 keydown 리스너와 미해결 프로미스를 붙든 채 남는다.
      _dpSweepOrphanChoiceModals(root);
      // 이전 결제 시도가 남긴 결제수단 선택은 여기서 비운다(셸과 같은 계약 + checkout-entry TTL 이중 방어).
      _dpClearSelectedDirectPayMethod();
      document.body.appendChild(root);
      // 🔴 환불 동의 잠금(셸과 같은 자리·같은 계약). 미체크 상태에서는 [data-mode="direct"] 카드가
      // 진짜 disabled 다 — 코어가 없거나 체크박스를 안 그렸으면 아무것도 잠그지 않는다.
      if (__dpPaymentCardsApi && typeof __dpPaymentCardsApi.bindRefundConsentGate === 'function') {
        __dpPaymentCardsApi.bindRefundConsentGate({ root: root });
      }
      // 전용 채널키가 없는 수단을 **주문을 만들기 전에** 타일에서 내린다(셸과 같은 자리·같은 계약).
      _dpWarmDirectPayMethodTiles(root);
      choiceLockToken = _dpAcquireChoiceLock(root);
      // 퍼널 시작점. 여기부터 checkout_option_click / checkout_dismissed 까지가 한 세션이다.
      _dpTrackCheckoutEvent('checkout_opened', {
        coinPrice: cost,
        featureKey: opts.featureKey,
        hasPassHint: hasActivePassTier ? 'active' : 'unknown'
      });
      // 🔴 결제창은 월정석 잔량을 조회하지 않는다(재조회 바·자동 조회 제거, 2026-08-12 — 셸·React 와 같은
      // 계약). 그 왕복은 결제창이 열릴 때 나가지 않는다(잔량 표시는 [보유 월정석 확인] 온디맨드) — 최종 판정은 어차피 월정석
      // 선택 시 서버 coin-gate 가 원자적으로 확인+차감하고, 부족하면 lot 정본 잔량을 실은 402 로 되돌아온다.
    });
  }

  if (typeof window.__cdRestoreCanonicalPaymentMode === 'function') {
    try { window.__cdRestoreCanonicalPaymentMode(); } catch (_) {}
  }
  if (typeof window._cdChooseServicePaymentMode !== 'function' || window._cdChooseServicePaymentMode.__cdSupportsPassChoice !== true) {
    var _dpCanonicalPaymentChoice = function(options) {
      var restored = null;
      if (typeof window.__cdRestoreCanonicalPaymentMode === 'function') {
        try { restored = window.__cdRestoreCanonicalPaymentMode(); } catch (_) { restored = null; }
      }
      var canonical = restored || window.__cdChooseServicePaymentModeCanonical;
      if (typeof canonical === 'function' && canonical !== _dpCanonicalPaymentChoice && canonical.__cdSupportsPassChoice === true) {
        return canonical(options || {});
      }
      // canonical 모달이 없는 독립(정적) 페이지: 정책준수 자체 결제 선택 모달(단건/월정석 동등)을 연다.
      // 🔴 예열은 여기서 한다(2026-08-13). _dpOpenPaidServiceGate 를 거치지 않고 이 통로로 바로 들어오는
      // 독립 페이지는 SDK 다운로드가 클릭 핸들러 안(최대 8초)으로 밀려 결제창이 늦게 떴다.
      _dpPreloadPortOneV2Sdk();
      return _dpRenderStandalonePaymentChoice(options || {});
    };
    _dpCanonicalPaymentChoice.__cdSupportsPassChoice = true;
    if (window.CodeDestinyPaymentService && typeof window.CodeDestinyPaymentService.registerPaymentWindow === 'function') {
      window.CodeDestinyPaymentService.registerPaymentWindow(_dpCanonicalPaymentChoice, 'standalone');
      var _dpPaymentServiceChoice = function(options) {
        return window.CodeDestinyPaymentService.openPaymentWindow(options || {});
      };
      _dpPaymentServiceChoice.__cdSupportsPassChoice = true;
      window._cdChooseServicePaymentMode = _dpPaymentServiceChoice;
    } else {
      window._cdChooseServicePaymentMode = _dpCanonicalPaymentChoice;
    }
  }

  window._cdCoinGatePerUse = function(cost, reason, cb, onCancel, options) {
    if (!options && onCancel && typeof onCancel === 'object' && typeof cb === 'function') {
      options = onCancel;
      onCancel = undefined;
    }

    var optionBag = (options && typeof options === 'object') ? options : {};
    var normalizedFeatureKey = _dpResolvePaidGateFeatureKey(optionBag, reason);
    var requestId = String(optionBag.requestId || '').trim().slice(0, 120);
    if (!requestId) {
      requestId = 'coin-gate-per-use-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    }
    var token = '';
    try { token = localStorage.getItem('fortune_auth_token') || ''; } catch (_) {}

    if (_cdIsAdminLikeUser()) {
      if (typeof cb === 'function') cb();
      return;
    }

    // 2026-11-12 무료 목록(정본 lib/payment/free-fortune-policy.mjs)은 결제창·이용권 확인 없이 바로 연다.
    // 무료 키의 신규 결제는 서버가 409 FEATURE_NOW_FREE 로 막으므로 결제 경로로 보내면 막다른 길이 된다.
    if (typeof window.cdIsFreeFortuneFeatureKey === 'function' && window.cdIsFreeFortuneFeatureKey(normalizedFeatureKey)) {
      if (typeof cb === 'function') cb(requestId, { requestId: requestId, featureKey: normalizedFeatureKey, accessSource: 'public', accessType: 'public', chargedCoins: 0 });
      return;
    }

    var now = Date.now();
    var lockAt = Number(window.__cdCoinGatePerUseLockAt || 0);
    var lockAgeMs = lockAt > 0 ? (now - lockAt) : 0;
    var isStaleLock = !lockAt || lockAgeMs > 45000;
    if (window._cdCoinGatePerUseInFlight) {
      if (isStaleLock) {
        window._cdCoinGatePerUseInFlight = false;
        window.__cdCoinGatePerUseLockAt = 0;
        _dpSetPaymentPending(false);
        window.alert('이전 결제 상태를 복구했습니다. 다시 시도해 주세요.');
      } else {
        window.alert('이전 결제 처리 중입니다. 잠시 후 다시 시도해 주세요.');
      }
      if (typeof onCancel === 'function') onCancel();
      return;
    }

    var dedupeKey = normalizedFeatureKey + '|' + String(reason || '') + '|' + String(cost || 0);
    var dedupeMap = window.__cdCoinGatePromptDedup || (window.__cdCoinGatePromptDedup = {});
    if (dedupeMap[dedupeKey] && (now - dedupeMap[dedupeKey] < 2500)) {
      if (typeof onCancel === 'function') onCancel();
      return;
    }
    dedupeMap[dedupeKey] = now;

    var gateGrantedDelivered = false;
    function deliverGateGrant(transactionId, payload) {
      gateGrantedDelivered = true;
      _dpEmitPaymentSuccess(transactionId, payload, optionBag, normalizedFeatureKey, requestId);
      if (typeof cb === 'function') cb(String(transactionId || requestId), payload || {});
    }

    if (typeof window._cdOpenPaidServiceGate === 'function') {
      return window._cdOpenPaidServiceGate({
        title: reason,
        reason: reason,
        coinPrice: cost,
        cost: cost,
        featureKey: normalizedFeatureKey,
        requestId: requestId,
        categoryKey: optionBag.categoryKey,
        subFeatureKey: optionBag.subFeatureKey,
        contentKey: optionBag.contentKey,
        productId: optionBag.productId,
        reportType: optionBag.reportType,
        serviceKey: optionBag.serviceKey,
        reportId: optionBag.reportId,
        sessionId: optionBag.sessionId,
        reportSessionId: optionBag.reportSessionId || optionBag.sessionId,
        purchaseId: optionBag.purchaseId,
        actionType: optionBag.actionType,
        profileAction: optionBag.profileAction,
        action: optionBag.action,
        profileId: optionBag.profileId,
        selectedProfileId: optionBag.selectedProfileId,
        amountKrw: optionBag.amountKrw,
        membershipCreditCost: optionBag.membershipCreditCost,
        allowedPaymentModes: optionBag.allowedPaymentModes,
        disablePassFirst: optionBag.disablePassFirst,
        disablePassChoice: optionBag.disablePassChoice,
        // 🔴 모바일 PortOne 리다이렉트는 이 프레임을 통째로 날린다 — 결제 전 화면 상태를 담은 재개
        //    서술자를 게이트까지 넘겨야 복귀 문서가 기능을 다시 열 수 있다(없으면 홈으로 떨어진다).
        resume: optionBag.resume,
        onGranted: function(transactionId, payload) {
          deliverGateGrant(transactionId, payload);
        },
        onCancel: onCancel
      }).then(function(result) {
        if (result && result.status === 'granted' && !gateGrantedDelivered) {
          deliverGateGrant(result.transactionId, result.payload || result);
        } else if (result && result.status === 'cancelled' && result.reason === 'pass_applied_in_modal' && !gateGrantedDelivered) {
          deliverGateGrant(requestId, { __cdPassGateResolved: true, requestId: requestId, featureKey: normalizedFeatureKey });
        }
        return result;
      }).catch(function(error) {
        console.error('[main-paid-service-gate]', error);
        var gateMessage = String(error && error.message || '\uACB0\uC81C\uB97C \uC644\uB8CC\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.');
        var gateCode = String(error && error.code || '').toUpperCase();
        if (gateCode === 'AUTH_STATUS_TEMPORARILY_UNAVAILABLE' || gateCode === 'AUTH_DB_UNAVAILABLE' || gateCode === 'AUTH_REFRESH_TEMPORARY_FAILURE') {
          gateMessage = '로그아웃되지 않았어요. 이용권 확인이 잠시 지연되고 있으니 잠시 후 다시 시도해 주세요.';
        } else if (Number(error && error.status || 0) >= 500 || gateCode.indexOf('SERVICE_UNAVAILABLE') >= 0 || gateMessage.toLowerCase().indexOf('database is temporarily unavailable') >= 0) {
          gateMessage = '이용권 확인 서버 연결을 일시적으로 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.';
        }
        window.alert(gateMessage);
        if (typeof onCancel === 'function') onCancel(error);
        return null;
      });
    }

    if (typeof window._cdResolvePaidContentAccess === 'function' && optionBag.disablePassFirst !== true && optionBag.disablePassChoice !== true) {
      return window._cdResolvePaidContentAccess({ title: reason, reason: reason, coinPrice: cost, cost: cost, featureKey: normalizedFeatureKey, requestId: requestId, categoryKey: optionBag.categoryKey, subFeatureKey: optionBag.subFeatureKey, contentKey: optionBag.contentKey, productId: optionBag.productId, reportType: optionBag.reportType, serviceKey: optionBag.serviceKey, reportId: optionBag.reportId, sessionId: optionBag.sessionId, reportSessionId: optionBag.reportSessionId || optionBag.sessionId, purchaseId: optionBag.purchaseId, actionType: optionBag.actionType, profileAction: optionBag.profileAction, action: optionBag.action, profileId: optionBag.profileId, selectedProfileId: optionBag.selectedProfileId, allowSnapshotFastPath: true, snapshotVerdictOnly: true }).then(function(access) {
        if (access && (access.status === 'already_unlocked' || access.status === 'pass_applied')) {
          var passPayload = access.payload || access.rawPayload || {};
          var passTransactionId = String(passPayload.transactionId || passPayload.paymentId || passPayload.purchaseId || passPayload.requestId || access.requestId || requestId);
          if (typeof cb === 'function') cb(passTransactionId, passPayload);
          return passPayload;
        }
        if (access && access.status === 'error') { window.alert(access.message || '\uC774\uC6A9\uAD8C \uD655\uC778\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.'); if (typeof onCancel === 'function') onCancel(access); return null; }
        if (typeof window._cdChooseServicePaymentMode === 'function') { return window._cdChooseServicePaymentMode({ title: reason, reason: reason, coinPrice: cost, cost: cost, featureKey: normalizedFeatureKey || undefined, amountKrw: optionBag.amountKrw, membershipCreditCost: optionBag.membershipCreditCost, allowedPaymentModes: optionBag.allowedPaymentModes, disablePassFirst: optionBag.disablePassFirst, disablePassChoice: optionBag.disablePassChoice }).then(function(choice) { if (choice === 'direct') return runDirectCheckout(); if (choice === 'monthly') return runMonthlyCreditGate(); if ((choice === 'pass' || choice === 'pass_applied') && optionBag.disablePassChoice !== true) { if (typeof cb === 'function') cb(); return null; } if (typeof onCancel === 'function') onCancel(); return null; }); }
        return runMonthlyCreditGate();
      }).catch(function(error) { window.alert(String(error && error.message || '\uC774\uC6A9\uAD8C \uD655\uC778 \uC911 \uC624\uB958\uAC00 \uBC1C\uC0DD\uD588\uC2B5\uB2C8\uB2E4.')); if (typeof onCancel === 'function') onCancel(error); return null; });
    }

    function runMonthlyCreditGate() {
      var consumeHeaders = { 'Content-Type': 'application/json' };
      if (token) consumeHeaders.Authorization = 'Bearer ' + token;
      window._cdCoinGatePerUseInFlight = true;
      window.__cdCoinGatePerUseLockAt = Date.now();
      var pendingLabel = String(reason || '').trim() || '유료 서비스';
      _dpSetPaymentPending(true, pendingLabel + ' 결제 권한을 확인하고 있습니다.', 'monthly');
      return _dpWaitForPaymentOverlayPaint().then(function() {
        return _dpRunMoonstoneWithRetry(function () {
          return _dpFetchJsonWithFallback('/api/billing/coin-gate', {
            method: 'POST',
            headers: consumeHeaders,
            credentials: 'include',
            cache: 'no-store',
            body: JSON.stringify({
              cost: cost,
              reason: reason,
              featureKey: normalizedFeatureKey || undefined,
              reportType: optionBag.reportType,
              serviceKey: optionBag.serviceKey,
              reportId: optionBag.reportId,
              sessionId: optionBag.sessionId,
              reportSessionId: optionBag.reportSessionId || optionBag.sessionId,
              purchaseId: optionBag.purchaseId,
              actionType: optionBag.actionType,
              profileAction: optionBag.profileAction,
              action: optionBag.action,
              profileId: optionBag.profileId,
              selectedProfileId: optionBag.selectedProfileId,
              paymentMode: 'MOONLIGHT_STONE',
              requestId: requestId
            })
          }, {
            retryOn401: true,
            timeoutMs: _DP_FETCH_TIMEOUT_MS,
          });
        }, function (r) {
          var raw = (r && r.data && typeof r.data === 'object') ? r.data : {};
          var inner = (raw.data && typeof raw.data === 'object') ? raw.data : raw;
          return { ok: !!(r && r.ok), status: r && r.status, code: _dpReadBillingCode(inner) || _dpReadBillingCode(raw) };
        });
      })
      .then(function(res) {
        window._cdCoinGatePerUseInFlight = false;
        window.__cdCoinGatePerUseLockAt = 0;
        _dpSetPaymentPending(false);
        if (_dpIsAuthRequiredResult(res)) {
          if (typeof window.__cdOpenLoginRequiredModal === 'function') {
            window.__cdOpenLoginRequiredModal({
              reason: '로그인이 필요한 기능입니다.',
              redirectTo: window.location.pathname + window.location.search + window.location.hash,
            });
          }
          if (typeof onCancel === 'function') onCancel();
          return;
        }

        var rawData = (res && res.data && typeof res.data === 'object') ? res.data : {};
        var data = (rawData.data && typeof rawData.data === 'object') ? rawData.data : rawData;
        if (res.status === 402 || !res.ok || !data || data.ok === false) {
          var failMessage = String((data && data.message) || rawData.message || '결제 권한을 확인하지 못했습니다. 단건 결제를 선택해 주세요.');
          window.alert(failMessage);
          if (typeof onCancel === 'function') onCancel();
          return;
        }

        var consumeData = (data && data.consume && typeof data.consume === 'object') ? data.consume : {};
        var accessGrant = (data && data.accessGrant && typeof data.accessGrant === 'object') ? data.accessGrant : {};
        var transactionId = String(data.transactionId || consumeData.transactionId || accessGrant.evidenceId || accessGrant.purchaseId || accessGrant.requestId || '');
        if (typeof cb === 'function') cb(transactionId, data);
        return data;
      })
      .catch(function(error) {
        window._cdCoinGatePerUseInFlight = false;
        window.__cdCoinGatePerUseLockAt = 0;
        _dpSetPaymentPending(false);
        console.error('[coin-gate-per-use]', error);
        window.alert('결제를 처리하는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.');
        if (typeof onCancel === 'function') onCancel();
      });
    }

    function runDirectCheckout() {
      if (typeof window._cdRunDirectKrwCheckout !== 'function') {
        window.alert('단건 결제 모듈을 찾을 수 없습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.');
        if (typeof onCancel === 'function') onCancel();
        return Promise.resolve();
      }
      window._cdCoinGatePerUseInFlight = true;
      window.__cdCoinGatePerUseLockAt = Date.now();
      // 🔴 PG창이 열리기 전에는 어떤 대기 UI도 켜지 않는다. 예전에는 여기서 '단건 결제를 진행
      // 중입니다' 오버레이를 띄웠고, 사용자에게는 결제수단을 고른 뒤 또 한 겹 로딩이 끼는 것으로 보였다.
      // _cdRunDirectKrwCheckout 이 진입 시점부터 PG 오픈까지 억제 창을 걸고 스스로 오버레이를 내린다.
      return window._cdRunDirectKrwCheckout({
        coinPrice: cost,
        cost: cost,
        title: reason,
        reason: reason,
        featureKey: normalizedFeatureKey,
        requestId: requestId,
        forceDirectPayment: true,
        // 🔴 위 폴백과 같은 이유로 재개 서술자를 싣는다 — 같은 optionBag 을 쓰는 길이 둘이라
        //    한쪽만 실으면 어느 문서에서 결제했느냐에 따라 복귀가 갈린다.
        resume: optionBag.resume,
        internalMainGate: true,
        __cdPaymentGateAuthorized: true,
        __cdDirectPaymentChoiceConfirmed: true,
        checkoutPayload: {
          categoryKey: optionBag.categoryKey,
          subFeatureKey: optionBag.subFeatureKey,
          contentKey: optionBag.contentKey,
          productId: optionBag.productId,
          reportType: optionBag.reportType,
          serviceKey: optionBag.serviceKey,
          reportId: optionBag.reportId,
          sessionId: optionBag.sessionId,
          reportSessionId: optionBag.reportSessionId || optionBag.sessionId,
          purchaseId: optionBag.purchaseId,
          actionType: optionBag.actionType,
          profileAction: optionBag.profileAction,
          action: optionBag.action,
          profileId: optionBag.profileId,
          selectedProfileId: optionBag.selectedProfileId,
          paymentMode: 'DIRECT_KRW'
        }
      }).then(function(payload) {
        window._cdCoinGatePerUseInFlight = false;
        window.__cdCoinGatePerUseLockAt = 0;
        _dpSetPaymentPending(false);
        var txId = String((payload && (payload.transactionId || payload.paymentId || payload.purchaseId || payload.requestId)) || requestId);
        if (typeof cb === 'function') cb(txId, payload || {});
        return payload;
      }).catch(function(error) {
        window._cdCoinGatePerUseInFlight = false;
        window.__cdCoinGatePerUseLockAt = 0;
        _dpSetPaymentPending(false);
        console.error('[direct-checkout]', error);
        window.alert(String(error && error.message || '단건 결제를 완료하지 못했습니다. 결제 수단을 확인한 뒤 다시 시도해 주세요.'));
        if (typeof onCancel === 'function') onCancel(error);
      });
    }

    if (typeof window._cdChooseServicePaymentMode === 'function') {
      return window._cdChooseServicePaymentMode({
        title: reason,
        coinPrice: cost,
        cost: cost,
        reason: reason,
        featureKey: normalizedFeatureKey || undefined,
        reportType: optionBag.reportType,
        serviceKey: optionBag.serviceKey,
        actionType: optionBag.actionType,
        profileAction: optionBag.profileAction,
        action: optionBag.action,
        profileId: optionBag.profileId,
        selectedProfileId: optionBag.selectedProfileId,
        amountKrw: optionBag.amountKrw,
        membershipCreditCost: optionBag.membershipCreditCost,
        allowedPaymentModes: optionBag.allowedPaymentModes,
        disablePassFirst: optionBag.disablePassFirst,
        disablePassChoice: optionBag.disablePassChoice
      }).then(function(choice) {
        if (choice === 'direct') return runDirectCheckout();
        if (choice === 'monthly') return runMonthlyCreditGate();
        if ((choice === 'pass' || choice === 'pass_applied') && optionBag.disablePassChoice !== true) { if (typeof cb === 'function') cb(); return null; }
        if (typeof onCancel === 'function') onCancel();
      });
    }

    return runMonthlyCreditGate();
  };

  /* 폴링 안전망(_dpStartDirectOrderPoll)의 유일한 시작점은 requestPayment 호출부 안이라, 실행
     검증이 결제창 전체를 재현하지 않고는 그 진입점에 닿지 못한다. 그 한 지점만 밖으로 낸다 —
     상태를 바꾸는 것은 없고, 프로덕션에서 이걸 부르는 곳은 없다
     (__tests__/ui/direct-payment-poll-safety-net.behavior.test.js 가 소비자). */
  window.__cdDirectOrderPollHook = { start: _dpStartDirectOrderPoll, stop: _dpStopDirectOrderPoll };

  // 리다이렉트 복귀 확정은 한 번만 시도한다(같은 페이지에 이 스크립트가 두 번 주입되는 경우 대비).
  if (!window.__cdDirectPaymentResumeStarted) {
    window.__cdDirectPaymentResumeStarted = true;
    try {
      // 복귀 확정이 끝난 뒤에 본다 — 같은 고정 카드 자리를 두고 다투지 않게.
      Promise.resolve(_dpResumeDirectPaymentAfterRedirect()).catch(function () {}).then(function () {
        return _dpProbeBirthProfilePending(false);
      }).catch(function () {});
    } catch (_) {}
    // Mobile app switches and bfcache restores do not reload this script. Resume
    // the owned order poll on activation; approval is still verified server-side.
    var recoverDirectOrder = function () {
      if (document.hidden || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
      var ticket = _dpReadDirectResumeTicket();
      if (ticket && ticket.merchantUid) _dpStartDirectOrderPoll(ticket.merchantUid);
      else void _dpResumeDirectPaymentAfterRedirect();
    };
    window.addEventListener('pageshow', recoverDirectOrder);
    window.addEventListener('online', recoverDirectOrder);
    document.addEventListener('visibilitychange', recoverDirectOrder);
  }

})();
