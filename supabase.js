window.API_URL = 'https://qrznwrvfjacoepegjpov.supabase.co/functions/v1'

window.ALL_QUESTION_FILES = [
    'lesen1', 'lesen2', 'lesen3', 'lesen4', 'lesen5',
    'horen1', 'horen2', 'horen3', 'horen4'
]

// ملفات JSON في نفس مجلد الموقع (الفرونت)
window.LOCAL_QUESTION_FILES = {
    lesen1: 'Lesen1.json',
    lesen2: 'Lesen2.json',
    lesen3: 'Lesen3.json',
    lesen4: 'Lesen4.json',
    lesen5: 'Lesen5.json',
    horen1: 'Horen1.json',
    horen2: 'Horen2.json',
    horen3: 'Horen3.json',
    horen4: 'Horen4.json'
}

window.getToken = function () {
    return localStorage.getItem('auth_token')
}

window.setToken = function (token) {
    if (token) {
        localStorage.setItem('auth_token', token)
    } else {
        localStorage.removeItem('auth_token')
    }
}

window.hashDeviceString = function (input) {
    let hash = 5381
    const str = String(input || '')
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) + hash) + str.charCodeAt(i)
        hash = hash & hash
    }
    return Math.abs(hash).toString(36)
}

window.buildDeviceFingerprint = function () {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    const parts = [
        navigator.platform || '',
        String(screen.width || ''),
        String(screen.height || ''),
        String(screen.colorDepth || ''),
        tz
    ]
    return parts.join('|')
}

window.getDeviceId = function () {
    const fingerprint = window.buildDeviceFingerprint()
    const fingerprintId = 'fp_' + window.hashDeviceString(fingerprint)
    localStorage.setItem('device_id', fingerprintId)
    return fingerprintId
}

window.loginUser = async function (username, password) {
    try {
        const response = await fetch(`${window.API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: username,
                password: password,
                deviceId: window.getDeviceId(),
                deviceFingerprint: window.buildDeviceFingerprint()
            })
        })

        const result = await response.json()

        if (result.success) {
            window.setToken(result.token)
            sessionStorage.setItem('username', username)
            sessionStorage.setItem('user_id', result.user.id)
            sessionStorage.setItem('logged_in', 'true')
            return { success: true }
        }
        return { success: false, message: result.message }
    } catch (error) {
        console.error('Login error:', error)
        return { success: false, message: '❌ فشل الاتصال بالخادم' }
    }
}

window.checkSession = function () {
    if (sessionStorage.getItem('logged_in') !== 'true') return false
    const token = window.getToken()
    if (!token) return false
    try {
        const userData = JSON.parse(atob(token))
        if (userData.exp < Date.now()) {
            sessionStorage.clear()
            window.setToken(null)
            return false
        }
        return true
    } catch (e) {
        return false
    }
}

window.logout = function () {
    sessionStorage.clear()
    window.setToken(null)
    window.location.href = 'login.html'
}

window.getCurrentUsername = function () {
    return sessionStorage.getItem('username') || 'Premium'
}

window._questionsCache = window._questionsCache || {}
window._questionsInFlight = window._questionsInFlight || {}

window.loadQuestionsFile = async function (fileKey, options) {
    const opts = options || {}
    const maxAgeMs = typeof opts.maxAgeMs === 'number' ? opts.maxAgeMs : 6 * 60 * 60 * 1000
    const forceReload = !!opts.forceReload
    const allowStale = opts.allowStale !== false
    const cacheKey = 'questions_cache_' + fileKey
    const localPath = window.LOCAL_QUESTION_FILES[fileKey]

    if (!localPath) {
        console.error('Unknown file key:', fileKey)
        return null
    }

    if (!window.checkSession()) {
        console.error('Login required for file:', fileKey)
        return null
    }

    const isValidData = function (payload) {
        if (!payload) return false
        if (Array.isArray(payload) && payload.length > 0) return true
        if (payload.topics && Array.isArray(payload.topics) && payload.topics.length > 0) return true
        if (payload.sections && Array.isArray(payload.sections) && payload.sections.length > 0) return true
        return false
    }

    const fetchFromLocal = async function () {
        if (window._questionsInFlight[fileKey]) {
            return window._questionsInFlight[fileKey]
        }

        window._questionsInFlight[fileKey] = (async function () {
            const response = await fetch(localPath, { cache: 'no-store' })
            if (!response.ok) {
                console.error('Failed to load local file:', localPath, response.status)
                return null
            }

            const data = await response.json()
            if (!isValidData(data)) {
                console.error('Invalid JSON structure in:', localPath)
                return null
            }

            window._questionsCache[fileKey] = data
            try {
                localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: data }))
            } catch (e) { }
            return data
        })()

        try {
            return await window._questionsInFlight[fileKey]
        } finally {
            delete window._questionsInFlight[fileKey]
        }
    }

    if (!forceReload && window._questionsCache[fileKey] && isValidData(window._questionsCache[fileKey])) {
        return window._questionsCache[fileKey]
    }

    if (!forceReload) {
        try {
            const cachedRaw = localStorage.getItem(cacheKey)
            if (cachedRaw) {
                const cached = JSON.parse(cachedRaw)
                if (cached && typeof cached.ts === 'number' && isValidData(cached.data)) {
                    const age = Date.now() - cached.ts
                    window._questionsCache[fileKey] = cached.data
                    if (age < maxAgeMs) {
                        fetchFromLocal().catch(function () { })
                        return cached.data
                    }
                    if (allowStale) {
                        fetchFromLocal().catch(function () { })
                        return cached.data
                    }
                }
            }
        } catch (e) {
            console.warn('Error reading questions cache for', fileKey, e)
        }
    }

    try {
        return await fetchFromLocal()
    } catch (error) {
        console.error('Error loading file:', localPath, error)
        return null
    }
}

window.getQuestionFileMeta = function (fileKey) {
    const meta = {
        lesen1: { icon: 'fa-book-open', titleDe: 'Leseverstehen Teil 1', titleAr: 'الفهم القرائي – الجزء ١', category: 'Lesen' },
        lesen2: { icon: 'fa-link', titleDe: 'Leseverstehen Teil 2', titleAr: 'الفهم القرائي – الجزء ٢', category: 'Lesen' },
        lesen3: { icon: 'fa-list-ul', titleDe: 'Leseverstehen Teil 3', titleAr: 'الفهم القرائي – الجزء ٣', category: 'Lesen' },
        lesen4: { icon: 'fa-check-double', titleDe: 'Leseverstehen Teil 4', titleAr: 'الفهم القرائي – الجزء ٤', category: 'Lesen' },
        lesen5: { icon: 'fa-scroll', titleDe: 'Leseverstehen Teil 5', titleAr: 'الفهم القرائي – الجزء ٥', category: 'Lesen' },
        horen1: { icon: 'fa-headphones', titleDe: 'Hörverstehen Teil 1', titleAr: 'الفهم السمعي – الجزء ١', category: 'Hören' },
        horen2: { icon: 'fa-phone', titleDe: 'Hörverstehen Teil 2', titleAr: 'الفهم السمعي – الجزء ٢', category: 'Hören' },
        horen3: { icon: 'fa-users', titleDe: 'Hörverstehen Teil 3', titleAr: 'الفهم السمعي – الجزء ٣', category: 'Hören' },
        horen4: { icon: 'fa-microphone', titleDe: 'Hörverstehen Teil 4', titleAr: 'الفهم السمعي – الجزء ٤', category: 'Hören' }
    }
    return meta[fileKey] || { icon: 'fa-book', titleDe: fileKey, titleAr: fileKey, category: 'Übung' }
}

window.countQuestionItems = function (data) {
    if (!data) return 0
    if (data.topics) return data.topics.length
    if (Array.isArray(data)) {
        if (data[0] && data[0].questions) {
            return data.reduce(function (acc, theme) { return acc + (theme.questions ? theme.questions.length : 0) }, 0) || data.length
        }
        return data.length
    }
    if (data.sections) return data.sections.length
    return 0
}
