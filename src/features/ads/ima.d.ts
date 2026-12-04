// Minimal typings for the parts of the Google IMA SDK that we use.
type ImaEventHandler = (event: ImaEvent) => void

interface ImaEvent {
  type: string
  getError?: () => ImaAdError
  getAdData?: () => Record<string, unknown> | null
  getAdsManager?: (video: HTMLVideoElement) => ImaAdsManager
}

interface ImaAdError {
  getMessage: () => string
  getErrorCode: () => number
  getVastErrorCode?: () => number
}

interface ImaEventTarget {
  addEventListener: (type: string, handler: ImaEventHandler, capture?: boolean) => void
}

interface ImaAdsManager extends ImaEventTarget {
  init: (width: number, height: number, viewMode: string) => void
  start: () => void
  resize: (width: number, height: number, viewMode: string) => void
  destroy: () => void
  pause: () => void
  resume: () => void
}

interface ImaAdsLoader extends ImaEventTarget {
  requestAds: (request: ImaAdsRequest) => void
  destroy: () => void
}

interface ImaAdsRequest {
  adTagUrl: string
  linearAdSlotWidth: number
  linearAdSlotHeight: number
}

interface ImaAdDisplayContainer {
  initialize: () => void
  destroy: () => void
}

interface ImaNamespace {
  AdDisplayContainer: new (container: HTMLElement, video: HTMLVideoElement) => ImaAdDisplayContainer
  AdsLoader: new (container: ImaAdDisplayContainer) => ImaAdsLoader
  AdsRequest: new () => ImaAdsRequest
  AdsManagerLoadedEvent: { Type: { ADS_MANAGER_LOADED: string } }
  AdErrorEvent: { Type: { AD_ERROR: string } }
  AdEvent: { Type: { COMPLETE: string; SKIPPED: string; ALL_ADS_COMPLETED: string; STARTED: string; CLICK: string; LOG: string; AD_PAUSED?: string; PAUSED?: string; RESUMED?: string; LOADED: string; SKIPPABLE_STATE_CHANGED: string } }
  ViewMode: { NORMAL: string }
}

interface Window {
  google?: { ima?: ImaNamespace }
}
