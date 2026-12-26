const extApi = typeof browser !== 'undefined' && browser?.runtime ? browser : chrome

function fmtTime(ts) {
  if (!ts) return '-'
  try {
    return new Date(ts).toLocaleTimeString('vi-VN', { hour12: false })
  } catch {
    return '-'
  }
}

function isLocalGatewayUrl(urlStr) {
  if (!urlStr || typeof urlStr !== 'string') return true
  try {
    const parsed = new URL(urlStr.trim())
    const host = (parsed.hostname || '').toLowerCase()
    return host === '127.0.0.1' || host === 'localhost' || host === '[::1]' || host === '::1'
  } catch {
    return false
  }
}

function updateRemotePwdVisibility(urlStr) {
  const isLocal = isLocalGatewayUrl(urlStr)
  const wrap = document.getElementById('remotePwdWrap')
  const hint = document.getElementById('localModeHint')
  if (wrap) wrap.style.display = isLocal ? 'none' : 'block'
  if (hint) {
    hint.textContent = isLocal
      ? 'Đang kết nối nội bộ: miễn mật khẩu, không bị ảnh hưởng bởi mật khẩu quản trị hay tấn công bên ngoài.'
      : 'Phát hiện địa chỉ Gateway từ xa: bắt buộc nhập mật khẩu quản trị để đẩy Cookie.'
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

  if (instanceBadge && res.identity) {
    instanceBadge.textContent = `${res.identity.browserLabel} (${res.identity.instanceId.slice(-6)})`
    instanceBadge.className = 'badge ok'
  }

  if (res.remoteAuthPaused) {
    gwBadge.textContent = 'Từ xa cần mật khẩu (đã dừng)'
    gwBadge.className = 'badge warn'
  } else if (res.gatewayReachable) {
    gwBadge.textContent = res.settings?.isLocal ? 'Đã nối nội bộ' : 'Đã nối từ xa'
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
  if (res.remoteAuthPaused && res.remoteAuthError) {
    statusMsg.textContent = `Đã tạm dừng: ${res.remoteAuthError}`
  } else if (last && last.message) {
    statusMsg.textContent = `Gần nhất (${fmtTime(last.at)}): ${last.message}`
  } else {
    statusMsg.textContent = 'Đang chờ đồng bộ lần đầu...'
  }

  if (browserLabelInput && !browserLabelInput.dataset.dirty) {
    browserLabelInput.value = res.identity?.browserLabel || ''
  }
  if (baseUrlInput && !baseUrlInput.dataset.dirty) {
    baseUrlInput.value = res.settings?.baseUrl || 'http://127.0.0.1:8080'
  }
  if (remotePwdInput && !remotePwdInput.dataset.dirty) {
    remotePwdInput.value = res.settings?.remotePassword || ''
  }
  updateRemotePwdVisibility(baseUrlInput?.value || res.settings?.baseUrl || 'http://127.0.0.1:8080')
  if (openPanelLink) {
    openPanelLink.href = `${(res.settings?.baseUrl || 'http://127.0.0.1:8080').replace(/\/+$/, '')}/`
  }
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

  browserLabelInput?.addEventListener('input', () => { browserLabelInput.dataset.dirty = '1' })
  baseUrlInput?.addEventListener('input', () => {
    baseUrlInput.dataset.dirty = '1'
    updateRemotePwdVisibility(baseUrlInput.value)
  })
  remotePwdInput?.addEventListener('input', () => { remotePwdInput.dataset.dirty = '1' })

  syncBtn?.addEventListener('click', async () => {
    syncBtn.disabled = true
    syncBtn.textContent = 'Đang đồng bộ...'
    try {
      await extApi.runtime.sendMessage({ type: 'push-now' })
      await refreshStatus()
    } finally {
      syncBtn.disabled = false
      syncBtn.textContent = 'Đồng bộ Pool hiện có'
    }
  })

  importAllBtn?.addEventListener('click', async () => {
    importAllBtn.disabled = true
    importAllBtn.textContent = 'Đang dò và nhập toàn bộ tài khoản...'
    try {
      await extApi.runtime.sendMessage({ type: 'import-all' })
      await refreshStatus()
    } finally {
      importAllBtn.disabled = false
      importAllBtn.textContent = 'Nhập toàn bộ Cookie PG của trình duyệt'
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
      refreshBtn.textContent = 'Làm mới PG ngầm'
    }
  })

  saveBtn?.addEventListener('click', async () => {
    const nextUrl = baseUrlInput?.value?.trim() || 'http://127.0.0.1:8080'
    const isLocal = isLocalGatewayUrl(nextUrl)
    const remotePassword = isLocal ? '' : (remotePwdInput?.value || '').trim()
    if (!isLocal && !remotePassword) {
      statusMsg.textContent = 'Đẩy Cookie sang thiết bị khác bắt buộc nhập mật khẩu quản trị Gateway đích.'
      remotePwdInput?.focus()
      return
    }
    saveBtn.disabled = true
    try {
      // 跨设备推送时在用户点击同步调用栈中按需申请目标站点的可选主机权限（符合 Firefox 用户手势策略）
      if (!isLocal && extApi.permissions?.request) {
        try {
          const parsed = new URL(nextUrl)
          await extApi.permissions.request({ origins: [`${parsed.protocol}//${parsed.host}/*`] })
        } catch {
          // 忽略可选权限申请异常
        }
      }
      const saveResp = await extApi.runtime.sendMessage({
        type: 'save-settings',
        browserLabel: browserLabelInput?.value?.trim() || '',
        baseUrl: nextUrl,
        remotePassword,
      })
      delete browserLabelInput.dataset.dirty
      delete baseUrlInput.dataset.dirty
      if (remotePwdInput) delete remotePwdInput.dataset.dirty
      statusMsg.textContent = saveResp?.ok === false
        ? (saveResp.error || 'Lưu thất bại')
        : 'Đã lưu cài đặt và thử đồng bộ.'
      await refreshStatus()
    } finally {
      saveBtn.disabled = false
    }
  })

  refreshStatus()
})
