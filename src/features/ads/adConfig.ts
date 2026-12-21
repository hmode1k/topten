// The game now uses Playgama Ad (see playgama.ts). The VAST tag and IMA settings below are only used by the private /ad-test page.
export const VAST_TAG_URL =
  'https://troubled-entertainment.com/dNmqFVzvd.GuNfvHZvGQUB/leEmP9zuxZ/UslzkzPhTxcM2/O-DIU/1ANrDBUVtaNuzjYr4/N/TBUa0BOQSnZcsKagW/1/pFd_DH0Qxo'

export const IMA_SDK_URL = 'https://imasdk.googleapis.com/js/sdkloader/ima3.js'

// If the ad has not started after this long, give up and tell the player.
export const AD_START_TIMEOUT_MS = 15_000

// A rewarded ad is requested up to this many times in a row (the first try plus quiet retries) before the player
// is told that no ad is available.
export const AD_MAX_ATTEMPTS = 3
export const AD_RETRY_DELAY_MS = 1_200
