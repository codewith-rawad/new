/**
 * Question Engine – Deutsch mit Rawad
 * Handles new JSON formats (Lesen1–5, Horen1–4)
 */
(function () {
    'use strict'

    const POINTS = 10

    function esc(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
    }

    function shuffle(arr) {
        const a = arr.slice()
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1))
            const t = a[i]; a[i] = a[j]; a[j] = t
        }
        return a
    }

    function answersMatch(a, b) {
        if (a === b) return true
        if (!a || !b) return false
        if (typeof a === 'object' && typeof b === 'object') {
            if (a.de && b.de && a.de === b.de) return true
            if (a.ar && b.ar && a.ar === b.ar) return true
        }
        return false
    }

    function pickRandom(arr) {
        if (!arr || !arr.length) return ''
        return arr[Math.floor(Math.random() * arr.length)]
    }

    function bilingual(obj, lang) {
        if (!obj || typeof obj !== 'string') {
            if (obj && typeof obj === 'object') {
                return lang === 'ar' ? (obj.ar || obj.de || '') : (obj.de || obj.ar || '')
            }
            return String(obj || '')
        }
        return obj
    }

    function textDe(obj) {
        return bilingual(obj, 'de')
    }

    function textAr(obj) {
        return bilingual(obj, 'ar')
    }

    function bilingualBlock(de, ar, extraClass) {
        const deText = typeof de === 'string' ? de : textDe(de)
        let arText = typeof ar === 'string' ? ar : textAr(ar)
        if (!arText && de && typeof de === 'object') arText = textAr(de)
        const showAr = arText && arText !== deText
        return `<div class="qe-bilingual${extraClass ? ' ' + extraClass : ''}">
            <p class="qe-line-de" dir="ltr">${esc(deText)}</p>
            ${showAr ? `<p class="qe-line-ar" dir="rtl">${esc(arText)}</p>` : ''}
        </div>`
    }

    function langPrefBar() {
        return `<div class="qe-lang-pref" role="group" aria-label="Arabic translation">
            <span class="qe-lang-pref-label">Deutsch</span>
            <button type="button" class="qe-ar-toggle-btn" aria-pressed="false" title="Arabische Übersetzung einblenden">
                <i class="fas fa-language"></i>
                <span>+ عربي</span>
            </button>
        </div>`
    }

    function bindLangPref(root) {
        if (!root) return
        const saved = localStorage.getItem('qe_show_ar') === '1'
        applyArMode(root, saved)
        const btn = root.querySelector('.qe-ar-toggle-btn')
        if (!btn) return
        btn.addEventListener('click', function () {
            const on = !root.classList.contains('qe-ar-enabled')
            localStorage.setItem('qe_show_ar', on ? '1' : '0')
            applyArMode(root, on)
        })
    }

    function applyArMode(root, enabled) {
        root.classList.toggle('qe-ar-enabled', !!enabled)
        const btn = root.querySelector('.qe-ar-toggle-btn')
        if (btn) {
            btn.setAttribute('aria-pressed', enabled ? 'true' : 'false')
            btn.classList.toggle('active', !!enabled)
            btn.querySelector('span').textContent = enabled ? 'DE + عربي' : '+ عربي'
        }
    }

    function exerciseToolbar() {
        return `<div class="qe-toolbar">
            ${langPrefBar()}
            <button type="button" class="qe-show-answers-btn" aria-pressed="false">
                <i class="fas fa-eye"></i>
                <span>Antworten anzeigen / إظهار الإجابات</span>
            </button>
        </div>`
    }

    function bindShowAnswers(root) {
        if (!root) return
        const btn = root.querySelector('.qe-show-answers-btn')
        if (!btn) return
        btn.addEventListener('click', function () {
            const on = root.classList.toggle('qe-answers-visible')
            btn.setAttribute('aria-pressed', on ? 'true' : 'false')
            btn.querySelector('span').textContent = on
                ? 'Antworten verbergen / إخفاء الإجابات'
                : 'Antworten anzeigen / إظهار الإجابات'
            btn.classList.toggle('active', on)
        })
    }

    function bindExerciseControls(root) {
        bindShowAnswers(root)
        bindLangPref(root)
    }

    function scoreBar(total, answered, points) {
        const pct = total ? Math.round((answered / total) * 100) : 0
        return `
            <div class="qe-score-bar">
                <div class="qe-score-meta">
                    <span class="qe-points"><i class="fas fa-star"></i> <strong id="qePoints">${points}</strong> Punkte</span>
                    <span class="qe-counter" id="qeCounter">${answered} / ${total}</span>
                </div>
                <div class="qe-progress"><div class="qe-progress-fill" id="qeProgress" style="width:${pct}%"></div></div>
            </div>`
    }

    function showResultModal(opts) {
        const pct = opts.total ? Math.round((opts.correct / opts.total) * 100) : 0
        const passed = pct >= 60
        const level = pct >= 90 ? 'Sehr gut' : pct >= 70 ? 'Gut' : pct >= 60 ? 'Bestanden' : 'Nicht bestanden'
        const overlay = document.createElement('div')
        overlay.className = 'qe-result-overlay show'
        overlay.innerHTML = `
            <div class="qe-result-modal">
                <button type="button" class="qe-result-close" aria-label="Schließen"><i class="fas fa-times"></i></button>
                <div class="qe-result-icon ${passed ? 'pass' : 'fail'}"><i class="fas fa-${passed ? 'trophy' : 'redo'}"></i></div>
                <h2>${level}</h2>
                <div class="qe-result-score">${opts.points}</div>
                <p class="qe-result-label">Punkte · ${pct}%</p>
                <div class="qe-result-stats">
                    <span class="ok"><i class="fas fa-check"></i> ${opts.correct} richtig</span>
                    <span class="bad"><i class="fas fa-times"></i> ${opts.wrong} falsch</span>
                </div>
                <div class="qe-result-actions">
                    <a href="${esc(opts.retryUrl)}" class="btn-secondary"><i class="fas fa-redo"></i> Nochmal</a>
                    <a href="${esc(opts.listUrl)}" class="btn-secondary"><i class="fas fa-list"></i> Teilliste</a>
                    <a href="dashboard.html" class="btn-primary"><i class="fas fa-th-large"></i> Dashboard</a>
                </div>
            </div>`
        document.body.appendChild(overlay)
        overlay.querySelector('.qe-result-close').addEventListener('click', function () { overlay.remove() })
        overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove() })
    }

    function detectTopicType(topic) {
        if (topic.persons && topic.persons[0] && topic.persons[0].opinion && topic.persons[0].correct_match) return 'lesen4'
        if (topic.persons && topic.persons[0] && topic.persons[0].questions && !topic.persons[0].opinion) return 'lesen1'
        if (topic.story && topic.words_in_order) return 'words_order'
        if (topic.story && topic.questions && topic.questions[0] && topic.questions[0].distractors) return 'lesen3'
        if (topic.story && topic.words_in_order) return 'words_order'
        return 'unknown'
    }

    function detectDataShape(data, fileKey) {
        if (data && data.topics) return 'topics'
        if (Array.isArray(data)) {
            if (data[0] && data[0].questions && data[0].title) return 'horen_themes'
            if (data[0] && (data[0].options || data[0].question)) return 'horen_flat'
            if (data[0] && data[0].words_in_order) return 'words_array'
        }
        if (data && data.sections) return 'legacy_sections'
        if (Array.isArray(data) && data[0] && data[0].questions && data[0].questions[0] && data[0].questions[0].texts) return 'legacy_stories'
        return 'unknown'
    }

    function viewerUrl(fileKey, params) {
        const q = new URLSearchParams({ file: fileKey })
        if (params) Object.keys(params).forEach(function (k) { if (params[k] != null) q.set(k, params[k]) })
        return 'viewer.html?' + q.toString()
    }

    function renderWordsArrayList(container, data, fileKey, meta) {
        let html = `
            <div class="qe-viewer">
                <header class="qe-header">
                    <a href="dashboard.html" class="qe-back"><i class="fas fa-arrow-left"></i> Dashboard</a>
                    <div class="qe-header-main">
                        <div class="qe-header-icon"><i class="fas ${esc(meta.icon)}"></i></div>
                        <div>
                            <h1>${esc(meta.titleDe)}</h1>
                            <p>${data.length} Themen · Premium</p>
                        </div>
                    </div>
                </header>
                <div class="qe-topic-grid">`

        data.forEach(function (topic, idx) {
            const title = bilingual(topic.title, 'de')
            const count = (topic.words_in_order || []).length
            html += `
                <a href="${viewerUrl(fileKey, { topic: idx })}" class="qe-topic-card">
                    <span class="qe-topic-num">Thema ${idx + 1}</span>
                    <h3>${esc(title)}</h3>
                    <p class="qe-topic-type"><i class="fas fa-sort-numeric-down"></i> Wörter ordnen</p>
                    <p class="qe-topic-count"><i class="fas fa-tasks"></i> ${count} Wörter</p>
                    <span class="qe-topic-go">Starten <i class="fas fa-arrow-right"></i></span>
                </a>`
        })
        html += '</div></div>'
        container.innerHTML = html
    }

    function renderTopicList(container, data, fileKey, meta) {
        const topics = data.topics || []
        let html = `
            <div class="qe-viewer">
                <header class="qe-header">
                    <a href="dashboard.html" class="qe-back"><i class="fas fa-arrow-left"></i> Dashboard</a>
                    <div class="qe-header-main">
                        <div class="qe-header-icon"><i class="fas ${esc(meta.icon)}"></i></div>
                        <div>
                            <h1>${esc(meta.titleDe)}</h1>
                            <p>${topics.length} Themen · Premium</p>
                        </div>
                    </div>
                </header>
                <div class="qe-topic-grid">`

        topics.forEach(function (topic, idx) {
            const title = bilingual(topic.title, 'de')
            const type = detectTopicType(topic)
            const typeLabel = {
                lesen1: 'Personen zuordnen',
                lesen3: 'Multiple Choice',
                lesen4: 'Meinungen zuordnen',
                words_order: 'Wörter ordnen'
            }[type] || 'Übung'
            let taskCount = 0
            if (type === 'lesen1') {
                topic.persons.forEach(function (p) { taskCount += (p.questions || []).length })
            } else if (type === 'lesen3') taskCount = (topic.questions || []).length
            else if (type === 'lesen4') taskCount = (topic.persons || []).length
            else if (type === 'words_order') taskCount = (topic.words_in_order || []).length

            html += `
                <a href="${viewerUrl(fileKey, { topic: idx })}" class="qe-topic-card">
                    <span class="qe-topic-num">Thema ${idx + 1}</span>
                    <h3>${esc(title)}</h3>
                    <p class="qe-topic-type"><i class="fas fa-tag"></i> ${typeLabel}</p>
                    <p class="qe-topic-count"><i class="fas fa-tasks"></i> ${taskCount || '?'} Aufgaben</p>
                    <span class="qe-topic-go">Starten <i class="fas fa-arrow-right"></i></span>
                </a>`
        })

        html += '</div></div>'
        container.innerHTML = html
    }

    function renderHorenThemeList(container, data, fileKey, meta) {
        let html = `
            <div class="qe-viewer">
                <header class="qe-header">
                    <a href="dashboard.html" class="qe-back"><i class="fas fa-arrow-left"></i> Dashboard</a>
                    <div class="qe-header-main">
                        <div class="qe-header-icon"><i class="fas ${esc(meta.icon)}"></i></div>
                        <div>
                            <h1>${esc(meta.titleDe)}</h1>
                            <p>${data.length} Themen · Premium</p>
                        </div>
                    </div>
                </header>
                <div class="qe-topic-grid">`

        data.forEach(function (theme, idx) {
            const count = (theme.questions || []).length
            html += `
                <a href="${viewerUrl(fileKey, { theme: idx })}" class="qe-topic-card">
                    <span class="qe-topic-num">Thema ${idx + 1}</span>
                    <h3>${esc(theme.title || 'Thema ' + (idx + 1))}</h3>
                    <p class="qe-topic-count"><i class="fas fa-headphones"></i> ${count} Fragen</p>
                    <span class="qe-topic-go">Starten <i class="fas fa-arrow-right"></i></span>
                </a>`
        })
        html += '</div></div>'
        container.innerHTML = html
    }

    function renderLesen1Topic(container, topic, fileKey, topicIdx, meta) {
        const persons = topic.persons || []
        let allQuestions = []
        persons.forEach(function (p) {
            (p.questions || []).forEach(function (q) {
                allQuestions.push({ person: p, question: q })
            })
        })
        allQuestions = shuffle(allQuestions)
        const total = allQuestions.length
        let points = 0, correct = 0, wrong = 0, answered = 0

        let html = `
            <div class="qe-viewer" id="qeRoot">
                <header class="qe-header compact">
                    <a href="${viewerUrl(fileKey)}" class="qe-back"><i class="fas fa-arrow-left"></i> Teilliste</a>
                    <h1>${esc(textDe(topic.title))}</h1>
                    ${bilingualBlock(textDe(topic.title), textAr(topic.title), 'qe-title-bilingual')}
                </header>
                ${exerciseToolbar()}
                ${scoreBar(total, 0, 0)}
                <section class="qe-persons-panel">
                    <h2><i class="fas fa-users"></i> Personen</h2>
                    <div class="qe-persons-grid">`

        persons.forEach(function (p) {
            html += `
                <article class="qe-person-card" data-person="${esc(p.id)}">
                    <span class="qe-person-id">${esc(p.id)}</span>
                    ${bilingualBlock(p.german_text, p.arabic_text)}
                </article>`
        })

        html += `</div></section><section class="qe-questions-panel"><h2><i class="fas fa-question-circle"></i> Fragen</h2><div class="qe-questions-list">`

        allQuestions.forEach(function (item, idx) {
            const q = item.question
            const qDe = q.de || q.ar || ''
            const qAr = q.ar || q.de || ''
            const varsDe = (q.variations && q.variations.de) ? q.variations.de : [qDe]
            const varsAr = (q.variations && q.variations.ar) ? q.variations.ar : [qAr]
            const shownDe = pickRandom(varsDe) || qDe
            const shownAr = pickRandom(varsAr) || qAr
            const btns = shuffle(persons.map(function (p) { return p.id }))
            const correctId = item.person.id

            html += `
                <div class="qe-question-card" data-qidx="${idx}" data-answer="${esc(correctId)}" data-done="0">
                    <span class="qe-q-num">${idx + 1}</span>
                    ${bilingualBlock(shownDe, shownAr, 'qe-q-text')}
                    <div class="qe-person-btns">${btns.map(function (id) {
                return `<button type="button" class="qe-person-btn" data-pick="${esc(id)}" data-is-correct="${id === correctId ? '1' : '0'}">${esc(id)}</button>`
            }).join('')}</div>
                    <div class="qe-answer-hint"><i class="fas fa-check"></i> Richtig: Person <strong>${esc(correctId)}</strong></div>
                    <div class="qe-feedback" hidden></div>
                </div>`
        })

        html += '</div></section></div>'
        container.innerHTML = html

        function updateBar() {
            const ptsEl = document.getElementById('qePoints')
            const cntEl = document.getElementById('qeCounter')
            const progEl = document.getElementById('qeProgress')
            if (ptsEl) ptsEl.textContent = points
            if (cntEl) cntEl.textContent = answered + ' / ' + total
            if (progEl) progEl.style.width = (total ? (answered / total) * 100 : 0) + '%'
        }

        bindExerciseControls(container.querySelector('#qeRoot'))

        container.querySelectorAll('.qe-person-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const card = btn.closest('.qe-question-card')
                if (card.dataset.done === '1') return
                const answer = card.dataset.answer
                const pick = btn.dataset.pick
                const fb = card.querySelector('.qe-feedback')
                card.querySelectorAll('.qe-person-btn').forEach(function (b) { b.disabled = true })
                card.dataset.done = '1'
                answered++

                if (pick === answer) {
                    btn.classList.add('correct')
                    points += POINTS; correct++
                    fb.innerHTML = '<i class="fas fa-check"></i> Richtig! +' + POINTS
                    fb.className = 'qe-feedback ok'
                } else {
                    btn.classList.add('wrong')
                    card.querySelector('[data-pick="' + answer + '"]').classList.add('correct')
                    wrong++
                    fb.innerHTML = '<i class="fas fa-times"></i> Richtig: Person ' + esc(answer)
                    fb.className = 'qe-feedback bad'
                }
                fb.hidden = false
                updateBar()
                if (answered >= total) {
                    setTimeout(function () {
                        showResultModal({
                            points: points, correct: correct, wrong: wrong, total: total,
                            retryUrl: viewerUrl(fileKey, { topic: topicIdx }),
                            listUrl: viewerUrl(fileKey)
                        })
                    }, 500)
                }
            })
        })
    }

    function renderWordsOrderTopic(container, topic, fileKey, topicIdx, meta) {
        const words = topic.words_in_order || []
        const total = words.length
        let points = 0, correct = 0, wrong = 0, answered = 0
        const shuffled = shuffle(words.map(function (w, i) { return { w: w, origIdx: i } }))
        const picks = new Array(total).fill(null)

        let html = `
            <div class="qe-viewer" id="qeRoot">
                <header class="qe-header compact">
                    <a href="${viewerUrl(fileKey)}" class="qe-back"><i class="fas fa-arrow-left"></i> Teilliste</a>
                    <h1>${esc(textDe(topic.title))}</h1>
                    ${bilingualBlock(textDe(topic.title), textAr(topic.title), 'qe-title-bilingual')}
                </header>
                ${exerciseToolbar()}
                ${scoreBar(total, 0, 0)}
                <section class="qe-story-box">
                    <h2><i class="fas fa-book-open"></i> Text</h2>
                    ${bilingualBlock(textDe(topic.story), textAr(topic.story))}
                </section>
                <section class="qe-order-panel">
                    <h2><i class="fas fa-sort-numeric-down"></i> Ordne die Wörter (Position 1–${total})</h2>
                    <div class="qe-slots">${words.map(function (w, i) {
            return `<div class="qe-slot" data-slot="${i}">
                <span class="qe-slot-num">${i + 1}</span>
                <span class="qe-slot-word"></span>
                <div class="qe-slot-answer">${bilingualBlock(w.german, w.arabic)}</div>
            </div>`
        }).join('')}</div>
                    <div class="qe-word-bank">${shuffled.map(function (item) {
            const w = item.w
            return `<button type="button" class="qe-word-chip" data-idx="${item.origIdx}" data-is-correct="1">${bilingualBlock(w.german, w.arabic, 'qe-chip-text')}</button>`
        }).join('')}</div>
                    <button type="button" class="btn-primary qe-check-order" disabled><i class="fas fa-check"></i> Antwort prüfen</button>
                    <div class="qe-feedback" id="qeOrderFeedback" hidden></div>
                </section>
            </div>`

        container.innerHTML = html
        let activeSlot = 0

        function updateBar() {
            const progEl = document.getElementById('qeProgress')
            const filled = picks.filter(function (p) { return p !== null }).length
            const cntEl = document.getElementById('qeCounter')
            if (cntEl) cntEl.textContent = filled + ' / ' + total
            if (progEl) progEl.style.width = (total ? (filled / total) * 100 : 0) + '%'
        }

        bindExerciseControls(container.querySelector('#qeRoot'))

        container.querySelectorAll('.qe-word-chip').forEach(function (chip) {
            chip.addEventListener('click', function () {
                if (chip.classList.contains('used')) return
                const slotEl = container.querySelector('.qe-slot[data-slot="' + activeSlot + '"]')
                if (!slotEl || picks[activeSlot] !== null) return
                picks[activeSlot] = parseInt(chip.dataset.idx, 10)
                slotEl.querySelector('.qe-slot-word').innerHTML = chip.innerHTML
                chip.classList.add('used')
                activeSlot = picks.findIndex(function (p) { return p === null })
                if (activeSlot === -1) container.querySelector('.qe-check-order').disabled = false
                updateBar()
            })
        })

        container.querySelector('.qe-check-order').addEventListener('click', function () {
            if (answered) return
            answered = 1
            let ok = 0
            picks.forEach(function (pick, i) {
                if (pick === i) {
                    ok++
                    container.querySelector('.qe-slot[data-slot="' + i + '"]').classList.add('correct')
                } else {
                    container.querySelector('.qe-slot[data-slot="' + i + '"]').classList.add('wrong')
                }
            })
            correct = ok; wrong = total - ok
            points = ok * POINTS
            document.getElementById('qePoints').textContent = points
            const fb = document.getElementById('qeOrderFeedback')
            fb.hidden = false
            fb.className = ok === total ? 'qe-feedback ok' : 'qe-feedback bad'
            fb.innerHTML = ok === total
                ? '<i class="fas fa-check"></i> Perfekt! Alle Wörter richtig geordnet.'
                : '<i class="fas fa-times"></i> ' + ok + ' von ' + total + ' richtig.'
            setTimeout(function () {
                showResultModal({
                    points: points, correct: correct, wrong: wrong, total: total,
                    retryUrl: viewerUrl(fileKey, { topic: topicIdx }),
                    listUrl: viewerUrl(fileKey)
                })
            }, 600)
        })
    }

    function renderLesen3Topic(container, topic, fileKey, topicIdx, meta) {
        const questions = topic.questions || []
        const total = questions.length
        let points = 0, correct = 0, wrong = 0, answered = 0

        let html = `
            <div class="qe-viewer" id="qeRoot">
                <header class="qe-header compact">
                    <a href="${viewerUrl(fileKey)}" class="qe-back"><i class="fas fa-arrow-left"></i> Teilliste</a>
                    <h1>${esc(textDe(topic.title))}</h1>
                    ${bilingualBlock(textDe(topic.title), textAr(topic.title), 'qe-title-bilingual')}
                </header>
                ${exerciseToolbar()}
                ${scoreBar(total, 0, 0)}
                <section class="qe-story-box">
                    ${bilingualBlock(textDe(topic.story), textAr(topic.story))}
                </section>
                <div class="qe-questions-list">`

        questions.forEach(function (q, idx) {
            const corr = q.correct_answer
            const opts = shuffle([corr].concat(q.distractors || []))
            html += `
                <div class="qe-question-card mc" data-qidx="${idx}" data-done="0">
                    <span class="qe-q-num">${idx + 1}</span>
                    ${bilingualBlock(textDe(q.question), textAr(q.question), 'qe-q-text')}
                    <div class="qe-mc-options">${opts.map(function (opt) {
                const isCorr = answersMatch(opt, corr)
                return `<button type="button" class="qe-mc-btn" data-correct="${isCorr ? '1' : '0'}">${bilingualBlock(textDe(opt), textAr(opt), 'qe-opt-bilingual')}</button>`
            }).join('')}</div>
                    <div class="qe-feedback" hidden></div>
                </div>`
        })
        html += '</div></div>'
        container.innerHTML = html

        function updateBar() {
            document.getElementById('qePoints').textContent = points
            document.getElementById('qeCounter').textContent = answered + ' / ' + total
            document.getElementById('qeProgress').style.width = (total ? (answered / total) * 100 : 0) + '%'
        }

        bindExerciseControls(container.querySelector('#qeRoot'))

        container.querySelectorAll('.qe-mc-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const card = btn.closest('.qe-question-card')
                if (card.dataset.done === '1') return
                card.dataset.done = '1'
                answered++
                card.querySelectorAll('.qe-mc-btn').forEach(function (b) { b.disabled = true })
                const fb = card.querySelector('.qe-feedback')
                if (btn.dataset.correct === '1') {
                    btn.classList.add('correct'); points += POINTS; correct++
                    fb.className = 'qe-feedback ok'; fb.innerHTML = '<i class="fas fa-check"></i> Richtig!'
                } else {
                    btn.classList.add('wrong')
                    card.querySelector('[data-correct="1"]').classList.add('correct')
                    wrong++
                    fb.className = 'qe-feedback bad'; fb.innerHTML = '<i class="fas fa-times"></i> Falsch'
                }
                fb.hidden = false
                updateBar()
                if (answered >= total) setTimeout(function () {
                    showResultModal({ points: points, correct: correct, wrong: wrong, total: total, retryUrl: viewerUrl(fileKey, { topic: topicIdx }), listUrl: viewerUrl(fileKey) })
                }, 500)
            })
        })
    }

    function renderLesen4Topic(container, topic, fileKey, topicIdx, meta) {
        const persons = topic.persons || []
        const personNumMap = {}
        persons.forEach(function (p, i) { personNumMap[p.id] = i + 1 })
        const headlines = shuffle(persons.map(function (p) { return { id: p.id, match: p.correct_match, opinion: p.opinion } }))
        const total = headlines.length
        let points = 0, correct = 0, wrong = 0, answered = 0

        let html = `
            <div class="qe-viewer" id="qeRoot">
                <header class="qe-header compact">
                    <a href="${viewerUrl(fileKey)}" class="qe-back"><i class="fas fa-arrow-left"></i> Teilliste</a>
                    <h1>${esc(textDe(topic.title))}</h1>
                    ${bilingualBlock(textDe(topic.title), textAr(topic.title), 'qe-title-bilingual')}
                </header>
                ${exerciseToolbar()}
                ${scoreBar(total, 0, 0)}
                <section class="qe-opinions-panel">
                    <h2><i class="fas fa-comment-dots"></i> Meinungen</h2>
                    <div class="qe-opinions-list">${persons.map(function (p, i) {
            return `<article class="qe-opinion-card"><span class="qe-op-num">${i + 1}</span>${bilingualBlock(textDe(p.opinion), textAr(p.opinion))}</article>`
        }).join('')}</div>
                </section>
                <section class="qe-match-panel">
                    <h2><i class="fas fa-link"></i> Überschriften zuordnen</h2>
                    <div class="qe-match-list">${headlines.map(function (h) {
            const correctNum = personNumMap[h.id]
            const opts = shuffle(persons.map(function (_, pi) { return pi + 1 }))
            return `<div class="qe-match-row" data-person-id="${h.id}" data-correct-num="${correctNum}" data-done="0">
                            ${bilingualBlock(textDe(h.match), textAr(h.match), 'qe-match-headline')}
                            <div class="qe-match-btns">${opts.map(function (n) {
                return `<button type="button" class="qe-match-btn" data-num="${n}" data-is-correct="${n === correctNum ? '1' : '0'}">${n}</button>`
            }).join('')}</div>
                            <div class="qe-answer-hint"><i class="fas fa-check"></i> Richtig: <strong>${correctNum}</strong></div>
                            <div class="qe-feedback" hidden></div>
                        </div>`
        }).join('')}</div>
                </section>
            </div>`

        container.innerHTML = html

        function updateBar() {
            document.getElementById('qePoints').textContent = points
            document.getElementById('qeCounter').textContent = answered + ' / ' + total
            document.getElementById('qeProgress').style.width = (total ? (answered / total) * 100 : 0) + '%'
        }

        bindExerciseControls(container.querySelector('#qeRoot'))

        container.querySelectorAll('.qe-match-btn').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const row = btn.closest('.qe-match-row')
                if (row.dataset.done === '1') return
                row.dataset.done = '1'
                answered++
                const correctNum = personNumMap[row.dataset.personId]
                const pick = parseInt(btn.dataset.num, 10)
                row.querySelectorAll('.qe-match-btn').forEach(function (b) { b.disabled = true })
                const fb = row.querySelector('.qe-feedback')
                if (pick === correctNum) {
                    btn.classList.add('correct'); points += POINTS; correct++
                    fb.className = 'qe-feedback ok'; fb.innerHTML = '<i class="fas fa-check"></i> Richtig!'
                } else {
                    btn.classList.add('wrong'); wrong++
                    row.querySelector('[data-num="' + correctNum + '"]').classList.add('correct')
                    fb.className = 'qe-feedback bad'; fb.innerHTML = '<i class="fas fa-times"></i> Richtig: ' + correctNum
                }
                fb.hidden = false
                updateBar()
                if (answered >= total) setTimeout(function () {
                    showResultModal({ points: points, correct: correct, wrong: wrong, total: total, retryUrl: viewerUrl(fileKey, { topic: topicIdx }), listUrl: viewerUrl(fileKey) })
                }, 500)
            })
        })
    }

    function renderHorenQuestions(container, questions, fileKey, listUrl, retryParams, title) {
        const total = questions.length
        let points = 0, correct = 0, wrong = 0, answered = 0

        let html = `
            <div class="qe-viewer qe-horen-mode" id="qeRoot">
                <header class="qe-header compact">
                    <a href="${esc(listUrl)}" class="qe-back"><i class="fas fa-arrow-left"></i> Zurück</a>
                    <h1>${esc(title || 'Hörverstehen')}</h1>
                </header>
                ${exerciseToolbar()}
                ${scoreBar(total, 0, 0)}
                <div class="qe-questions-list qe-horen-scroll">`

        questions.forEach(function (q, idx) {
            const opts = q.options || []
            const trans = q.translation_options || opts
            const correctIdx = q.correct_option_index != null ? q.correct_option_index : 0
            const shuffledOpts = shuffle(opts.map(function (opt, oi) {
                return { de: opt, ar: (trans[oi] || opt), idx: oi }
            }))

            html += `
                <div class="qe-question-card mc qe-horen-item" data-qidx="${idx}" data-done="0">
                    <span class="qe-q-num">${idx + 1}</span>
                    ${bilingualBlock(q.question, q.translation || q.question, 'qe-q-text')}
                    <div class="qe-mc-options">${shuffledOpts.map(function (item) {
                const isCorr = item.idx === correctIdx
                return `<button type="button" class="qe-mc-btn qe-horen-opt" data-correct="${isCorr ? '1' : '0'}">${bilingualBlock(item.de, item.ar, 'qe-opt-bilingual')}</button>`
            }).join('')}</div>
                    <div class="qe-feedback" hidden></div>
                </div>`
        })

        html += `
                </div>
                <div class="qe-finish-bar">
                    <button type="button" class="btn-primary qe-finish-btn" disabled>
                        <i class="fas fa-flag-checkered"></i> Ergebnis anzeigen
                    </button>
                </div>
            </div>`

        container.innerHTML = html
        const root = container.querySelector('#qeRoot')
        const finishBtn = root.querySelector('.qe-finish-btn')

        function updateBar() {
            document.getElementById('qePoints').textContent = points
            document.getElementById('qeCounter').textContent = answered + ' / ' + total
            document.getElementById('qeProgress').style.width = (total ? (answered / total) * 100 : 0) + '%'
            if (finishBtn) finishBtn.disabled = answered < total
        }

        bindExerciseControls(root)

        root.querySelectorAll('.qe-horen-opt').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const card = btn.closest('.qe-question-card')
                if (card.dataset.done === '1') return
                card.dataset.done = '1'
                answered++
                card.querySelectorAll('.qe-horen-opt').forEach(function (b) { b.disabled = true })
                const fb = card.querySelector('.qe-feedback')
                if (btn.dataset.correct === '1') {
                    btn.classList.add('correct')
                    points += POINTS
                    correct++
                    fb.className = 'qe-feedback ok'
                    fb.innerHTML = '<i class="fas fa-check"></i> Richtig! +' + POINTS
                } else {
                    btn.classList.add('wrong')
                    card.querySelector('.qe-horen-opt[data-correct="1"]').classList.add('correct')
                    wrong++
                    fb.className = 'qe-feedback bad'
                    fb.innerHTML = '<i class="fas fa-times"></i> Falsch'
                }
                fb.hidden = false
                updateBar()
            })
        })

        if (finishBtn) {
            finishBtn.addEventListener('click', function () {
                if (answered < total) return
                showResultModal({
                    points: points,
                    correct: correct,
                    wrong: wrong,
                    total: total,
                    retryUrl: viewerUrl(fileKey, retryParams || {}),
                    listUrl: listUrl
                })
            })
        }

        updateBar()
    }

    window.QuestionEngine = {
        detectDataShape: detectDataShape,
        detectTopicType: detectTopicType,
        render: function (container, data, fileKey, params) {
            params = params || {}
            const meta = window.getQuestionFileMeta ? window.getQuestionFileMeta(fileKey) : { icon: 'fa-book', titleDe: fileKey }
            const shape = detectDataShape(data, fileKey)

            if (shape === 'topics') {
                const topicIdx = params.topic != null ? parseInt(params.topic, 10) : null
                if (topicIdx == null || isNaN(topicIdx)) {
                    renderTopicList(container, data, fileKey, meta)
                    return true
                }
                const topic = data.topics[topicIdx]
                if (!topic) { container.innerHTML = '<p class="error-message">Thema nicht gefunden.</p>'; return true }
                const type = detectTopicType(topic)
                if (type === 'lesen1') renderLesen1Topic(container, topic, fileKey, topicIdx, meta)
                else if (type === 'words_order') renderWordsOrderTopic(container, topic, fileKey, topicIdx, meta)
                else if (type === 'lesen3') renderLesen3Topic(container, topic, fileKey, topicIdx, meta)
                else if (type === 'lesen4') renderLesen4Topic(container, topic, fileKey, topicIdx, meta)
                else container.innerHTML = '<p class="error-message">Unbekannter Themtyp.</p>'
                return true
            }

            if (shape === 'horen_themes') {
                const themeIdx = params.theme != null ? parseInt(params.theme, 10) : null
                if (themeIdx == null || isNaN(themeIdx)) {
                    renderHorenThemeList(container, data, fileKey, meta)
                    return true
                }
                const theme = data[themeIdx]
                if (!theme) { container.innerHTML = '<p class="error-message">Thema nicht gefunden.</p>'; return true }
                renderHorenQuestions(container, theme.questions || [], fileKey, viewerUrl(fileKey), { theme: themeIdx }, theme.title)
                return true
            }

            if (shape === 'horen_flat') {
                renderHorenQuestions(container, data, fileKey, 'dashboard.html', {}, meta.titleDe)
                return true
            }

            if (shape === 'words_array') {
                const topicIdx = params.topic != null ? parseInt(params.topic, 10) : null
                if (topicIdx == null || isNaN(topicIdx)) {
                    renderWordsArrayList(container, data, fileKey, meta)
                    return true
                }
                const topic = data[topicIdx]
                if (!topic) { container.innerHTML = '<p class="error-message">Thema nicht gefunden.</p>'; return true }
                renderWordsOrderTopic(container, topic, fileKey, topicIdx, meta)
                return true
            }

            return false
        }
    }
})()
