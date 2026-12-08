const basePath = import.meta.env.BASE_URL.replace(/\/+$/, '')

export function sitePath(path = '') {
  const suffix = String(path).replace(/^\/+/, '')
  return suffix ? `${basePath}/${suffix}` : `${basePath || ''}/`
}

export function isSiteRoute(pathname, route) {
  return pathname.replace(/\/+$/, '') === sitePath(route).replace(/\/+$/, '')
}

export function feedPostPath(postId) {
  return sitePath(`feed/post/${postId}`)
}

export function getFeedPostIdFromPath(pathname = window.location.pathname) {
  const normalized = pathname.replace(/\/+$/, '')
  const prefix = sitePath('feed/post').replace(/\/+$/, '')
  if (!normalized.startsWith(`${prefix}/`)) return ''
  const id = normalized.slice(prefix.length + 1).split('/')[0]
  return /^[0-9a-f-]{36}$/i.test(id) ? id : ''
}
