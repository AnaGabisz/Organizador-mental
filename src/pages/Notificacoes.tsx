import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, MultiChips } from '../components/ui'
import { useAuth } from '../lib/auth'
import { isDemo } from '../lib/supabase'
import { ativarNesteAparelho, desativarNesteAparelho, ehIOS, enviarTeste, inscritoNesteAparelho, instalado, pushSuportado } from '../lib/push'
import { NOTIF_PADRAO, type NotifPrefs } from '../lib/types'

const CATS: [string, string][] = [['trabalho', 'Trabalho'], ['treino', 'Treino'], ['faculdade', 'Faculdade'], ['pessoal', 'Pessoal'], ['refeicoes', 'Refeições']]

export default function Notificacoes() {
  const { profile, updateProfile } = useAuth()
  const n: NotifPrefs = { ...NOTIF_PADRAO, ...(profile?.prefs?.notif ?? {}) }
  const [aqui, setAqui] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const suporta = pushSuportado()
  const precisaInstalar = ehIOS() && !instalado()

  useEffect(() => { inscritoNesteAparelho().then(setAqui).catch(() => setAqui(false)) }, [])

  const salvar = (p: Partial<NotifPrefs>) => updateProfile({ prefs: { ...(profile?.prefs ?? {}), fuso: Intl.DateTimeFormat().resolvedOptions().timeZone, notif: { ...n, ...p } } })

  async function ativar() {
    setBusy(true); setMsg(null)
    try {
      const r = await ativarNesteAparelho()
      if (r === 'ok') { setAqui(true); salvar({ ativo: true }); setMsg('Pronto! Este aparelho vai receber os lembretes.') }
      if (r === 'negado') setMsg('A permissão foi negada. Libere as notificações deste site nas configurações do navegador e tente de novo.')
      if (r === 'sem-suporte') setMsg('Este navegador não aceita notificações.')
      if (r === 'sem-servidor') setMsg('No modo demonstração não dá pra enviar notificações.')
    } catch (e) { setMsg('Não consegui ativar: ' + (e instanceof Error ? e.message : String(e))) }
    setBusy(false)
  }
  async function desativar() {
    setBusy(true); setMsg(null)
    try { await desativarNesteAparelho(); setAqui(false); setMsg('Este aparelho não recebe mais lembretes.') } catch (e) { setMsg(String(e)) }
    setBusy(false)
  }
  async function teste() {
    setBusy(true); setMsg(null)
    try { const r = await enviarTeste(); setMsg(r.enviados ? 'Teste enviado! Deve chegar em alguns segundos.' : 'Nenhum aparelho ativado pra receber.') }
    catch (e) { setMsg('O servidor de lembretes ainda não está configurado (veja o README) ou deu erro: ' + (e instanceof Error ? e.message : String(e))) }
    setBusy(false)
  }

  return (
    <div className="page">
      <Link to="/" className="row muted" style={{ fontSize: 13, fontWeight: 700, gap: 6 }}>{Icon.back()} Início</Link>
      <div>
        <div className="sub">lembretes da agenda</div>
        <h1 className="h1">Notificações</h1>
        <div className="muted" style={{ fontSize: 13, marginTop: 4, lineHeight: 1.45 }}>Avisamos antes dos seus compromissos, treinos e refeições, mesmo com o app fechado.</div>
      </div>

      <div className="split">
        <div>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14, lineHeight: 1.5 }}>
            <b style={{ fontSize: 16 }}>Este aparelho</b>
            {isDemo ? <span className="muted">No modo demonstração as notificações não funcionam.</span>
              : precisaInstalar ? <span>No iPhone, as notificações só funcionam com o app instalado. Abra no <b>Safari</b> › Compartilhar › <b>Adicionar à Tela de Início</b>, abra o app por lá e volte nesta tela.</span>
              : !suporta ? <span className="muted">Este navegador não aceita notificações. Tente pelo Chrome, Edge, Firefox ou pelo app instalado.</span>
              : aqui ? (
                <>
                  <span style={{ color: 'var(--ok)', fontWeight: 700 }}>✓ Recebendo lembretes</span>
                  <div className="cols2">
                    <button className="btn" onClick={teste} disabled={busy}>Enviar teste</button>
                    <button className="btn ghost" onClick={desativar} disabled={busy}>Desativar aqui</button>
                  </div>
                </>
              ) : (
                <>
                  <span className="muted">Toque abaixo e aceite a permissão que o navegador vai pedir.</span>
                  <button className="btn" onClick={ativar} disabled={busy}>Ativar notificações</button>
                </>
              )}
            {msg && <div style={{ background: 'var(--soft)', borderRadius: 12, padding: '10px 12px', fontSize: 13 }} role="status">{msg}</div>}
          </div>
          <div className="muted" style={{ fontSize: 12, lineHeight: 1.45 }}>Ative em cada aparelho onde quiser receber (celular, notebook…).</div>
        </div>

        <div>
          <div className="card pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button type="button" role="switch" aria-checked={n.ativo} className="between" onClick={() => salvar({ ativo: !n.ativo })} style={{ background: 'none', border: 0, padding: 0, textAlign: 'left' }}>
              <b style={{ fontSize: 14 }}>Lembretes ligados</b>
              <span style={{ width: 48, height: 28, borderRadius: 14, position: 'relative', flex: 'none', background: n.ativo ? 'var(--acc)' : 'var(--line)' }}>
                <span style={{ position: 'absolute', top: 3, left: n.ativo ? 23 : 3, width: 22, height: 22, borderRadius: 11, background: '#fff', transition: 'left .15s' }} />
              </span>
            </button>
            <div className="field">Avisar com antecedência de
              <div className="chips">{[5, 10, 15, 30, 60].map((m) => <button key={m} type="button" className="chip" aria-pressed={n.antecedencia === m} onClick={() => salvar({ antecedencia: m })}>{m < 60 ? `${m} min` : '1 hora'}</button>)}</div>
            </div>
            <div className="field">Me avisar de
              <MultiChips options={CATS.map((c) => c[1])} value={CATS.filter(([k]) => n.categorias.includes(k)).map((c) => c[1])} onChange={(v) => salvar({ categorias: CATS.filter(([, l]) => v.includes(l)).map(([k]) => k) })} />
            </div>
            <span className="muted" style={{ fontSize: 12 }}>Os horários das refeições ficam no perfil da Alimentação.</span>
          </div>
        </div>
      </div>
    </div>
  )
}
