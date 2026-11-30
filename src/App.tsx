import { Navigate, Route, Routes } from 'react-router-dom'
import { BottomNav, ErrorBar, SideNav } from './components/ui'
import { useAuth } from './lib/auth'
import Login from './pages/Login'
import Home from './pages/Home'
import Temas from './pages/Temas'
import Agenda from './pages/Agenda'
import Treino from './pages/treino/Treino'
import Atividades from './pages/treino/Atividades'
import Evolucao from './pages/treino/Evolucao'
import Estudos from './pages/Estudos'
import Visao from './pages/financas/Visao'
import Transacoes from './pages/financas/Transacoes'
import Orcamento from './pages/financas/Orcamento'
import Cartoes from './pages/financas/Cartoes'
import Retrospectiva from './pages/Retrospectiva'
import Notificacoes from './pages/Notificacoes'
import NovaSenha from './pages/NovaSenha'
import Cardapio from './pages/comida/Cardapio'
import Receitas from './pages/comida/Receitas'
import ReceitaDetalhe from './pages/comida/ReceitaDetalhe'
import Preparo from './pages/comida/Preparo'
import Mercado from './pages/comida/Mercado'
import PerfilAlimentar from './pages/comida/PerfilAlimentar'

export default function App() {
  const { ready, userId, signOut, recovering } = useAuth()
  if (!ready) return <div className="center-screen"><p className="muted">Carregando…</p></div>
  if (recovering && userId) return <NovaSenha />
  if (!userId) return <Login />
  return (
    <div className="app">
      <ErrorBar />
      <SideNav onSignOut={signOut} />
      <main className="main">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/temas" element={<Temas />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/comida" element={<Cardapio />} />
        <Route path="/comida/receitas" element={<Receitas />} />
        <Route path="/comida/receitas/:id" element={<ReceitaDetalhe />} />
        <Route path="/comida/preparo" element={<Preparo />} />
        <Route path="/comida/mercado" element={<Mercado />} />
        <Route path="/comida/perfil" element={<PerfilAlimentar />} />
        <Route path="/treino" element={<Treino />} />
        <Route path="/treino/atividades" element={<Atividades />} />
        <Route path="/treino/evolucao" element={<Evolucao />} />
        <Route path="/estudos" element={<Estudos />} />
        <Route path="/financas" element={<Visao />} />
        <Route path="/financas/transacoes" element={<Transacoes />} />
        <Route path="/financas/orcamento" element={<Orcamento />} />
        <Route path="/financas/cartoes" element={<Cartoes />} />
        <Route path="/retrospectiva" element={<Retrospectiva />} />
        <Route path="/notificacoes" element={<Notificacoes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </main>
      <BottomNav />
    </div>
  )
}
