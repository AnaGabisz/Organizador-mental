import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function NovaSenha() {
  const { endRecovery } = useAuth()
  const nav = useNavigate()
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (senha.length < 6) return setMsg('A senha precisa ter pelo menos 6 caracteres.')
    if (senha !== conf) return setMsg('As duas senhas não são iguais.')
    setBusy(true)
    const { error } = await supabase!.auth.updateUser({ password: senha })
    setBusy(false)
    if (error) return setMsg('Não deu certo: ' + error.message + '. Se o link expirou, peça outro em "Esqueci minha senha".')
    window.history.replaceState(null, '', '/')
    endRecovery()
    nav('/')
  }

  return (
    <form className="center-screen" onSubmit={salvar}>
      <div>
        <div className="sub">recuperar conta</div>
        <h1 className="h1">Crie uma senha nova</h1>
      </div>
      <label className="field">Nova senha<input className="input" type="password" autoFocus minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" /></label>
      <label className="field">Repita a senha<input className="input" type="password" minLength={6} value={conf} onChange={(e) => setConf(e.target.value)} autoComplete="new-password" /></label>
      {msg && <div className="card pad" role="status" style={{ fontSize: 13 }}>{msg}</div>}
      <button className="btn" disabled={busy}>Salvar senha nova</button>
    </form>
  )
}
