const extApi = typeof browser !== 'undefined' && browser?.runtime ? browser : chrome

const DEFAULT_BASE_URL = 'http://127.0.0.1:8080'

let cachedHasRemotePassword = false

function fmtTime(ts) {
  if (!ts) return '-'
  try {
    return new Date(ts).toLocaleTimeString('vi-VN', { hour12: false })
  } catch {
    return '-'
  }
}

function isLocalHostname(hostname) {
  const host = String(hostname || '').trim().toLowerCase()
  return host === '127.0.0.1' || host === 'localhost' || host === '[::1]' || host === '::1'
}

function parseGatewayUrl(urlStr) {
  const raw = typeof urlStr === 'string' ? urlStr.trim() : ''
  if (!raw) {
    return { ok: false, error: 'Địa chỉ Gateway không được để trống', isLocal: true, protocol: '', baseUrl: '' }
  }
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    return {
      ok: false,
      error: 'Định dạng địa chỉ Gateway không hợp lệ, hãy nhập đầy đủ http:// hoặc https://',
      isLocal: false,
      protocol: '',
      baseUrl: '',
    }
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      ok: false,
      error: 'Chỉ cho phép địa chỉ Gateway dùng giao thức http:// hoặc https://',
      isLocal: false,
      protocol: parsed.protocol,
      baseUrl: '',
    }
  }
  return {
    ok: true,
    error: '',
    parsed,
    protocol: parsed.protocol,
    isLocal: isLocalHostname(parsed.hostname),
    baseUrl: `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, ''),
  }
}

function updateModeVisibility(urlStr) {
  const parsed = parseGatewayUrl(urlStr || DEFAULT_BASE_URL)
  const isLocal = parsed.ok ? parsed.isLocal : false
  const remoteWrap = document.getElementById('remotePwdWrap')
  const hint = document.getElementById('localModeHint')
  if (remoteWrap) remoteWrap.style.display = isLocal ? 'none' : 'block'
  if (hint) {
    if (!parsed.ok) {
      hint.textContent = parsed.error
    } else if (isLocal) {
      hint.textContent =
        'Đang kết nối trực tiếp máy này: không cần mật khẩu, không bị ảnh hưởng khi đổi mật khẩu quản trị hay bị khóa 429 từ bên ngoài.'
    } else {
      hint.textContent =
        'Phát hiện địa chỉ Gateway thiết bị khác/từ xa: bắt buộc nhập mật khẩu quản trị của Gateway đích để đẩy Cookie.'
    }
  }
}

function setSafePanelHref(linkEl, baseUrl) {
  if (!linkEl) return
  const parsed = parseGatewayUrl(baseUrl)
  if (parsed.ok) {
    linkEl.href = `${parsed.baseUrl}/`
  } else {
    linkEl.href = `${DEFAULT_BASE_URL}/`
  }
}

async function refreshStatus() {
  const res = await extApi.runtime.sendMessage({ type: 'status' })
  if (!res) return

  const instanceBadge = document.getElementById('instanceBadge')
  const gwBadge = document.getElementById('gwBadge')
  const loginBadge = document.getElementById('loginBadge')
  const statusMsg = document.getElementById('statusMsg')
  const browserLabelInput = document.getElementById('browserLabelInput')
  const baseUrlInput = document.getElementById('baseUrlInput')
  const remotePwdInput = document.getElementById('remotePwdInput')
  const openPanelLink = document.getElementById('openPanelLink')

  cachedHasRemotePassword = Boolean(res.settings?.hasRemotePassword)

  if (instanceBadge && res.identity) {
    instanceBadge.textContent = `${res.identity.browserLabel} (${res.identity.instanceId.slice(-6)})`
    instanceBadge.className = 'badge ok'
  }

  if (res.remoteAuthPaused) {
    gwBadge.textContent = 'Xác thực từ xa (tạm dừng)'
    gwBadge.className = 'badge warn'
  } else if (res.gatewayReachable) {
    gwBadge.textContent = res.settings?.isLocal ? 'Đã kết nối cục bộ' : 'Đã kết nối từ xa'
    gwBadge.className = 'badge ok'
  } else {
    gwBadge.textContent = 'Chưa kết nối'
    gwBadge.className = 'badge warn'
  }

  if (res.hasLogin) {
    loginBadge.textContent = `Đã đăng nhập (${res.cookieCount} mục)`
    loginBadge.className = 'badge ok'
  } else {
    loginBadge.textContent = 'Chưa đăng nhập'
    loginBadge.className = 'badge warn'
  }

  const last = res.lastResult
  if (res.localAuthPaused && res.localAuthError) {
    statusMsg.textContent = `Tạm dừng: ${res.localAuthError}`
  } else if (res.remoteAuthPaused && res.remoteAuthError) {
    statusMsg.textContent = `Tạm dừng: ${res.remoteAuthError}`
  } else if (last && last.message) {
    statusMsg.textContent = `Gần nhất (${fmtTime(last.at)}): ${last.message}`
  } else {
    statusMsg.textContent = 'Chờ lần đồng bộ đầu tiên...'
  }

  if (browserLabelInput && !browserLabelInput.dataset.dirty) {
    browserLabelInput.value = res.identity?.browserLabel || ''
  }
  if (baseUrlInput && !baseUrlInput.dataset.dirty) {
    baseUrlInput.value = res.settings?.baseUrl || DEFAULT_BASE_URL
  }
  if (remotePwdInput && !remotePwdInput.dataset.dirty) {
    remotePwdInput.value = ''
    remotePwdInput.placeholder = cachedHasRemotePassword
      ? 'Đã lưu mật khẩu quản trị (để trống để giữ nguyên, nhập mới để thay thế)'
      : 'Nhập mật khẩu quản trị Web của thiết bị đích'
  }

  const displayUrl = baseUrlInput?.value || res.settings?.baseUrl || DEFAULT_BASE_URL
  updateModeVisibility(displayUrl)
  setSafePanelHref(openPanelLink, res.settings?.baseUrl || DEFAULT_BASE_URL)
}

document.addEventListener('DOMContentLoaded', () => {
  const browserLabelInput = document.getElementById('browserLabelInput')
  const baseUrlInput = document.getElementById('baseUrlInput')
  const remotePwdInput = document.getElementById('remotePwdInput')
  const syncBtn = document.getElementById('syncBtn')
  const refreshBtn = document.getElementById('refreshBtn')
  const importAllBtn = document.getElementById('importAllBtn')
  const saveBtn = document.getElementById('saveBtn')
  const statusMsg = document.getElementById('statusMsg')

  browserLabelInput?.addEventListener('input', () => {
    browserLabelInput.dataset.dirty = '1'
  })
  baseUrlInput?.addEventListener('input', () => {
    baseUrlInput.dataset.dirty = '1'
    updateModeVisibility(baseUrlInput.value)
  })
  remotePwdInput?.addEventListener('input', () => {
    remotePwdInput.dataset.dirty = '1'
  })

  syncBtn?.addEventListener('click', async () => {
    syncBtn.disabled = true
    syncBtn.textContent = 'Đang đồng bộ...'
    try {
      await extApi.runtime.sendMessage({ type: 'push-now' })
      await refreshStatus()
    } finally {
      syncBtn.disabled = false
      syncBtn.textContent = 'Đồng bộ tài khoản đã có'
    }
  })

  importAllBtn?.addEventListener('click', async () => {
    importAllBtn.disabled = true
    importAllBtn.textContent = 'Đang kiểm tra và nhập toàn bộ tài khoản...'
    try {
      await extApi.runtime.sendMessage({ type: 'import-all' })
      await refreshStatus()
    } finally {
      importAllBtn.disabled = false
      importAllBtn.textContent = 'Nhập toàn bộ PG Cookie của trình duyệt này'
    }
  })

  refreshBtn?.addEventListener('click', async () => {
    refreshBtn.disabled = true
    refreshBtn.textContent = 'Đang làm mới...'
    try {
      await extApi.runtime.sendMessage({ type: 'refresh-now' })
      await refreshStatus()
    } finally {
      refreshBtn.disabled = false
      refreshBtn.textContent = 'Làm mới PG nền'
    }
  })

  saveBtn?.addEventListener('click', async () => {
    const rawUrl = baseUrlInput?.value?.trim() || DEFAULT_BASE_URL
    const parsed = parseGatewayUrl(rawUrl)
    if (!parsed.ok) {
      statusMsg.textContent = parsed.error
      baseUrlInput?.focus()
      return
    }
    const typedRemotePwd = (remotePwdInput?.value || '').trim()
    if (!parsed.isLocal && !typedRemotePwd && !cachedHasRemotePassword) {
      statusMsg.textContent = 'Đẩy Cookie sang thiết bị khác bắt buộc nhập mật khẩu quản trị Gateway đích.'
      remotePwdInput?.focus()
      return
    }

    saveBtn.disabled = true
    try {
      // 跨设备推送时仅在所有校验通过后按需申请目标站点的可选主机权限（符合 Firefox 用户手势策略）
      if (!parsed.isLocal && extApi.permissions?.request) {
        try {
          await extApi.permissions.request({
            origins: [`${parsed.protocol}//${parsed.parsed.host}/*`],
          })
        } catch {
          // 忽略可选权限申请异常
        }
      }
      const saveResp = await extApi.runtime.sendMessage({
        type: 'save-settings',
        browserLabel: browserLabelInput?.value?.trim() || '',
        baseUrl: parsed.baseUrl,
        remotePassword: typedRemotePwd,
        keepExistingRemotePassword: !typedRemotePwd && cachedHasRemotePassword,
      })
      delete browserLabelInput.dataset.dirty
      delete baseUrlInput.dataset.dirty
      if (remotePwdInput) {
        delete remotePwdInput.dataset.dirty
        remotePwdInput.value = ''
      }
      statusMsg.textContent =
        saveResp?.ok === false
          ? saveResp.error || 'Lưu thất bại'
          : 'Đã lưu cài đặt và thử đồng bộ.'
      await refreshStatus()
    } finally {
      saveBtn.disabled = false
    }
  })

  refreshStatus()
})
