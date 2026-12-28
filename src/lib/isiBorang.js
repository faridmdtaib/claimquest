(async () => {
  // Dijalankan sebagai penanda buku pada laman e-invoice kedai. Ia mengisi medan sahaja dan tak pernah menekan Hantar.
  let s = '', d = null
  const baca = x => { try { const j = JSON.parse(x); return j && j.claimquest === 1 ? j : null } catch { return null } }
  try { s = await navigator.clipboard.readText() } catch { /* tak dibenarkan */ }
  d = baca(s) || baca(prompt('Tampal data yang disalin dari ClaimQuest:') || '')
  if (!d) return alert('Tiada data ClaimQuest. Dalam ClaimQuest, tekan "Salin untuk isi automatik" dahulu.')
  const teks = e => (e && e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120)
  const label = e => {
    const l = [...(e.labels || [])].map(teks).join(' ') || teks(document.getElementById(e.getAttribute('aria-labelledby') || '-'))
    let dekat = ''
    if (!l) for (let p = e, i = 0; p && i < 3 && !dekat; p = p.parentElement, i++) { const q = p.previousElementSibling; if (q && !q.querySelector('input,select,textarea') && !/^(INPUT|SELECT|TEXTAREA)$/.test(q.tagName)) dekat = teks(q) }
    return [l || dekat, e.placeholder, e.getAttribute('aria-label'), e.name, e.id].filter(Boolean).join(' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.[\]*:]+/g, ' ').toLowerCase()
  }
  const syarikat = d.untuk === 'syarikat'
  const P = [
    ['', /captcha|otp|password|kata laluan|search|cari\b|coupon|promo|remark|verification/],
    ['emel', /e ?mail|emel/], ['jenisId', /(id|identification|registration|document) ?type|jenis (id|pengenalan)/], ['tin', /\btin\b|tin ?(no|num)|tax ?(payer )?(ident|id\b|no|num)|no\.? cukai/], ['sst', /\bsst\b|sales (and|&) service|service tax/],
    ['tel', /phone|mobile|\btel\b|telefon|contact (no|num)|handphone/], ['poskod', /post ?(al )?code|\bzip|poskod/], ['bandar', /\b(city|town|bandar)\b/], ['negeri', /\b(state|negeri|province)\b/], ['negara', /country|negara/],
    ['', /(address|alamat).*(line )?\b[23]\b/], ['alamat', /address|alamat/],
    ['masa', /\b(time|masa)\b/], ['tarikh', /\b(date|tarikh)\b/], ['jumlah', /amount|\btotal\b|jumlah/], ['idKedai', /(store|outlet|branch|shop|restaurant) ?(id|code|no|num)/], ['noInvois', /(invoice|receipt|bill|transaction|order|resit|invois) ?(no|num|id|#|ref)|\b(invoice|receipt|bill)\b(?!.*name)/],
    ['id', /nric|my ?kad|\bic\b|\bbrn\b|passport|identification|registration ?(no|num)|company ?(reg|no)|\bid (no|num)/], ['', /(store|outlet|branch|user|bank) ?name/], ['nama', /name|nama/],
  ]
  const nampak = e => !e.disabled && !e.readOnly && e.getClientRects().length > 0
  const letak = (e, v) => { const p = e.tagName === 'SELECT' ? HTMLSelectElement : e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement; Object.getOwnPropertyDescriptor(p.prototype, 'value').set.call(e, v); for (const n of ['input', 'change', 'blur']) e.dispatchEvent(new Event(n, { bubbles: true })); e.style.outline = '3px solid #2fbf8a' }
  const rapat = x => x.toLowerCase().replace(/w\.?p\.?|wilayah persekutuan|federal territory( of)?/g, '').replace(/penang/g, 'pulau pinang').replace(/malacca/g, 'melaka').replace(/[^a-z0-9]/g, '')
  let n = 0; const kosong = []
  for (const e of document.querySelectorAll('input[type=radio]')) {
    const t = (label(e) + ' ' + e.value).toLowerCase(), i = /individu|personal/.test(t), k = /company|business|syarikat|corporate|organi[sz]ation/.test(t)
    if (nampak(e) && !e.checked && (syarikat ? k && !i : i && !k)) { e.click(); n++ }
  }
  await new Promise(r => setTimeout(r, 300))
  for (const e of document.querySelectorAll('input,select,textarea')) {
    if (/^(hidden|password|checkbox|radio|submit|button|file|image|reset)$/.test(e.type) || !nampak(e) || (e.tagName !== 'SELECT' && e.value)) continue
    const l = label(e), k = (P.find(x => x[1].test(l)) || [''])[0]; if (!k) continue
    let v = k === 'negara' ? 'Malaysia' : k === 'jenisId' ? (syarikat ? 'BRN' : 'NRIC') : d[k] || ''
    if (!v) { kosong.push(l.slice(0, 40)); continue }
    if (e.tagName === 'SELECT') {
      const o = [...e.options].find(o => { const a = rapat(o.text); return k === 'jenisId' ? (syarikat ? /brn|business|company/i : /nric|mykad|\bic\b|identity/i).test(o.text) : a && o.value && (a === rapat(v) || a.includes(rapat(v)) || a.length > 3 && rapat(v).includes(a)) })
      if (o) { letak(e, o.value); n++ } else kosong.push(l.slice(0, 40)); continue
    }
    if (k === 'jenisId') continue
    if (k === 'tarikh' && e.type !== 'date') v = v.split('-').reverse().join('/')
    if (k === 'tel' && e.type === 'number') v = v.replace(/\D/g, '')
    if (e.maxLength > 0 && v.length > e.maxLength) { const r = v.replace(/[^A-Za-z0-9]/g, ''); if (r.length > e.maxLength) { kosong.push(l.slice(0, 40)); continue } v = r }
    letak(e, v); n++
  }
  alert(n ? n + ' medan diisi (garisan hijau). Semak semuanya, kemudian tekan Hantar sendiri.' + (kosong.length ? '\n\nBelum diisi: ' + [...new Set(kosong)].slice(0, 6).join('; ') : '') : 'Tiada medan yang dikenali pada halaman ini. Guna butang salin dalam ClaimQuest.')
})()
