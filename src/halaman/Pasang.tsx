import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import kod from '../../gas/Code.gs?raw'

const versi = /VERSI\s*=\s*"([^"]+)"/.exec(kod)?.[1]

/** Langkah pasang backend sendiri. Kod diambil terus daripada gas/Code.gs, jadi sentiasa versi terkini. */
export function Pasang() {
  const [siap, setSiap] = useState(false), [lihat, setLihat] = useState(false)
  const salin = async () => { try { await navigator.clipboard.writeText(kod); setSiap(true); setTimeout(() => setSiap(false), 4000) } catch { setLihat(true) } }
  return <div className="pasang">
    <p>Setiap orang pasang backend sendiri, sekali sahaja. Data anda disimpan dalam Google Drive anda sendiri. Guna komputer, kerana editor Apps Script susah dibuka di telefon.</p>
    <button type="button" className="btn" onClick={salin}>{siap ? <Check /> : <Copy />}{siap ? 'Kod disalin' : 'Salin Code.gs'}</button><small role="status">{siap ? 'Tampal dalam Apps Script (langkah 2).' : versi && `Versi ${versi}. Tiada kunci atau kata laluan di dalamnya.`}</small>
    <button type="button" className="pautan" aria-expanded={lihat} onClick={() => setLihat(!lihat)}>{lihat ? 'Sembunyi kod' : 'Lihat kod'}</button>
    {lihat && <textarea readOnly rows={8} value={kod} aria-label="Kod Code.gs" spellCheck={false} onFocus={e => e.currentTarget.select()} />}
    <ol className="catatan">
      <li>Buka <a href="https://sheets.new" target="_blank" rel="noreferrer">sheets.new</a> dengan akaun Google anda. Namakan Sheet itu ClaimQuest.</li>
      <li><b>Extensions &gt; Apps Script</b>. Padam kod sedia ada, tampal Code.gs, kemudian simpan.</li>
      <li>Pilih fungsi <b>pasang</b>, tekan <b>Run</b> dan benarkan akses. Jika Google kata app belum disahkan: <b>Advanced &gt; Go to … &gt; Allow</b>. Skrip itu milik anda sendiri.</li>
      <li>Refresh Sheet. Menu <b>ClaimQuest &gt; 1. Tetapkan ID dan kata laluan</b>. Untuk AI, isi juga API key DeepSeek anda (pilihan).</li>
      <li>Di Apps Script: <b>Deploy &gt; New deployment &gt; Web app</b>. Execute as: <b>Me</b>. Who has access: <b>Anyone</b>.</li>
      <li>Salin URL yang berakhir <b>/exec</b>. Tampal di skrin ini, kemudian log masuk dengan ID tadi.</li>
    </ol>
    <p><b>Kemas kini kod lama?</b> Tampal kod baharu dan simpan, kemudian <b>Deploy &gt; Manage deployments &gt; Edit &gt; New version &gt; Deploy</b>. URL, ID dan data kekal.</p>
  </div>
}
