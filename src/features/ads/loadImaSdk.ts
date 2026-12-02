import { IMA_SDK_URL } from './adConfig'

let loading: Promise<ImaNamespace> | null = null

// Loads Google's ad player script once. Fails (instead of hanging) when it is blocked, for example by an ad blocker.
export function loadImaSdk(): Promise<ImaNamespace> {
  if (window.google?.ima) return Promise.resolve(window.google.ima)
  if (loading) return loading

  loading = new Promise<ImaNamespace>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = IMA_SDK_URL
    script.async = true
    script.onload = () => {
      const ima = window.google?.ima
      if (ima) resolve(ima)
      else reject(new Error('ima-missing'))
    }
    script.onerror = () => reject(new Error('ima-blocked'))
    document.head.appendChild(script)
  }).catch((error: unknown) => {
    loading = null // allow another try later
    throw error
  })

  return loading
}
