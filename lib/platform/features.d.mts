export type Platform = 'web' | 'android' | 'ios' | 'toss';

export type PlatformFeature =
  | 'analyticsConsentBanner'
  | 'moonriseCutscene'
  | 'dailyCompanionEntry'
  | 'lockScreenFortune'
  | 'resultReadingTutorial'
  | 'passPaymentTutorial'
  | 'adsense'
  | 'kakaoSendToMe'
  | 'teaHouseFullPetals'
  | 'prologueWithoutConsent'
  | 'webLandingSections'
  | 'cookieSettingsLink'
  | 'footerAllServicesLink'
  | 'offlineTempleFallback'
  | 'resultShareActions'
  | 'resultDownload'
  | 'resultOpenInNewTab'
  | 'resultNextSteps'
  | 'chapterReader'
  | 'consultationSavedProfilePicker'
  | 'paidCheckout'
  | 'portoneCheckout'
  | 'playBillingCheckout'
  | 'tossInAppPurchase'
  | 'servicePackPurchase'
  | 'eventMoonstoneDiscount'
  | 'savedConsultationCheckout'
  | 'neoConsultationCheckout'
  | 'neoEducationCheckout'
  | 'beautySinglePurchase'
  | 'businessApiPurchase'
  | 'bearerTokenSession'
  | 'oauthProviderLookup'
  | 'legacyAuthTokenCleanup'
  | 'tossLogin';

export type PlatformFeatureRow = Readonly<
  Record<Platform, boolean | null> & {
    group: 'ui' | 'payment' | 'auth';
    axis: 'runtime' | 'build' | 'prop';
    wired: boolean;
    sources: readonly string[];
    note: string;
  }
>;

export const PLATFORMS: readonly Platform[];
export const PLATFORM_FEATURES: Readonly<Record<PlatformFeature, PlatformFeatureRow>>;

export function detectPlatform(options?: {
  surface?: string | null;
  context?: { getPlatform(): string } | null;
}): Platform;

export function isFeatureEnabled(feature: PlatformFeature, platform: Platform): boolean;
