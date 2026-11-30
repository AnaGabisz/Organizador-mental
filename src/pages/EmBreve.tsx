export default function EmBreve({ nome }: { nome: string }) {
  return (
    <div className="page">
      <div>
        <div className="sub">em breve</div>
        <h1 className="h1">{nome}</h1>
      </div>
      <div className="card pad" style={{ fontSize: 14, lineHeight: 1.5 }}>
        Esse espaço entra na próxima versão. O desenho dele já está pronto no protótipo.
      </div>
    </div>
  )
}
