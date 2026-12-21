// If an ad has not started after this long, that try counts as "no ad".
export const AD_START_TIMEOUT_MS = 15_000

// A rewarded ad is requested up to this many times in a row (the first try plus quiet retries) before the player
// is told that no ad is available.
export const AD_MAX_ATTEMPTS = 3
export const AD_RETRY_DELAY_MS = 1_200
