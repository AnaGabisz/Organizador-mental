import { useState, type FormEvent } from 'react'
import { supabase, isDemo } from '../lib/supabase'
import { useAuth } from '../lib/auth'

export default function Login() {
  const { enterDemo } = useAuth()
  const [modo, setModo] = useState<'entrar' | 'criar'>('entrar')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (isDemo) {
      await enterDemo(nome.trim())
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      if (modo === 'criar') {
        const { data, error } = await supabase!.auth.signUp({ email, password: senha, options: { data: { nome: nome.trim() } } })
        if (error) throw error
        if (!data.session) setMsg('Conta criada! Abra o e-mail de confirmação que enviamos e depois entre aqui.')
      } else {
        const { error } = await supabase!.auth.signInWithPassword({ email, password: senha })
        if (error) throw error
      }
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err)
      setMsg(m.includes('Invalid login') ? 'E-mail ou senha incorretos.' : m)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="center-screen" onSubmit={submit}>
      <div>
        <div className="sub">Solaris · seu organizador</div>
        <h1 className="h1" style={{ fontSize: 36 }}>Tudo num lugar só, do seu jeito.</h1>
      </div>
      {isDemo ? (
        <div className="card pad" style={{ fontSize: 13, lineHeight: 1.5 }}>
          <b>Modo demonstração.</b> Os dados ficam só neste navegador. Pra ter login e sincronizar entre celular e computador, configure o Supabase (veja o README).
        </div>
      ) : (
        <div className="seg" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <button type="button" className={modo === 'entrar' ? 'on' : ''} onClick={() => setModo('entrar')}>Entrar</button>
          <button type="button" className={modo === 'criar' ? 'on' : ''} onClick={() => setModo('criar')}>Criar conta</button>
        </div>
      )}
      {(isDemo || modo === 'criar') && (
        <label className="field">Como quer ser chamada?
          <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Seu nome" autoComplete="given-name" />
        </label>
      )}
      {!isDemo && (
        <>
          <label className="field">E-mail
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="field">Senha
            <input className="input" type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete={modo === 'criar' ? 'new-password' : 'current-password'} />
          </label>
        </>
      )}
      {msg && <div className="card pad" role="status" style={{ fontSize: 13 }}>{msg}</div>}
      <button className="btn" disabled={busy}>{isDemo ? 'Começar' : modo === 'criar' ? 'Criar minha conta' : 'Entrar'}</button>
    </form>
  )
}
