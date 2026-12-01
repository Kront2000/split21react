const configuredUrl = new URL(import.meta.env.VITE_SERVER_URL)

if (configuredUrl.protocol === 'wss:') {
    configuredUrl.protocol = 'https:'
} else if (configuredUrl.protocol === 'ws:') {
    configuredUrl.protocol = 'http:'
}

export const API_BASE_URL = configuredUrl.toString().replace(/\/+$/, '')

export function getWebSocketUrl(type: 'ai' | 'pvp', token?: string) {
    const url = new URL(API_BASE_URL)
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
    url.searchParams.set('type', type)
    if (token) {
        url.searchParams.set('token', token)
    }
    return url.toString()
}
