import { YEONI_BEAUTY_INPUT_OPTIONS, YEONI_BEAUTY_PREFERENCE_KEYS, parseYeoniBeautyInput } from '@/lib/lifestyle/yeoni-beauty-contract.mjs';

const keys = YEONI_BEAUTY_PREFERENCE_KEYS as readonly (keyof typeof YEONI_BEAUTY_INPUT_OPTIONS)[];
const labels = {
  goal: '관리 목표', texturePreference: '사용감', fragrancePreference: '향',
  budgetKRW: '홈케어 준비물', routineMinutes: '회당 관리 시간',
};
const options: Record<string, string> = {
  any: '선호 없음', null: '선호 없음', unknown: '잘 모르겠어요',
  simple: '기본 관리', moisturizing: '보습', daytime: '낮 관리',
  light: '가벼운 사용감', rich: '풍부한 사용감', fragrance_free: '향료 무첨가 선호',
  0: '집에 있는 것 활용', 30000: '3만 원까지', 60000: '6만 원까지', 3: '3분', 5: '5분', 10: '10분',
};

function choiceLabel(key: keyof typeof labels, value: unknown) {
  return key === 'budgetKRW' && value === 'unknown' ? '선택 안 함' : options[String(value)];
}

export function readBeautyForm(form: HTMLFormElement) {
  const values = new FormData(form);
  return parseYeoniBeautyInput({
    profileId: values.get('profileId'),
    ...Object.fromEntries(keys.map(key => [key, YEONI_BEAUTY_INPUT_OPTIONS[key].find(value => String(value) === values.get(key))])),
  });
}

export function describeBeautyPreferences(input: NonNullable<ReturnType<typeof readBeautyForm>>) {
  return keys.map(key => {
    const value = input[key];
    const label = key === 'budgetKRW' && typeof value === 'number' && value > 0 ? '화장품 예산' : labels[key];
    return `${label} ${choiceLabel(key, value)}`;
  });
}

export default function BeautyPreferenceFields() {
  return keys.map(key => (
    <label key={key}>{labels[key]}
      <select name={key} defaultValue="unknown">
        {(key === 'budgetKRW' ? ['unknown', 0] : YEONI_BEAUTY_INPUT_OPTIONS[key]).map(value => (
          <option key={String(value)} value={String(value)}>{choiceLabel(key, value)}</option>
        ))}
      </select>
    </label>
  ));
}
