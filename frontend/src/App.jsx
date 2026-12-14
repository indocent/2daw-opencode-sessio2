import { useEffect, useState } from "react"

const API = "/api/tasques"

export default function App() {
  const [tasques, setTasques] = useState([])
  const [titol, setTitol] = useState("")

  useEffect(() => {
    fetch(API)
      .then((resposta) => resposta.json())
      .then((dades) => setTasques(dades))
  }, [])

  async function afegir(event) {
    const text = titol.trim()
    if (!text) return

    const resposta = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titol: text }),
    })
    const nova = await resposta.json()
    setTasques([...tasques, nova])
    setTitol("")
  }

  async function alternar(tasca) {
    await fetch(`${API}/${tasca.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feta: !tasca.feta }),
    })
  }

  return (
    <main className="app">
      <header className="header">
        <h1>Tasques</h1>
        <p className="subtitle">API Flask + SQLite i frontend React.</p>
      </header>

      <form onSubmit={afegir} className="task-form">
        <input
          value={titol}
          onChange={(event) => setTitol(event.target.value)}
          placeholder="Què vols fer?"
          aria-label="Títol de la tasca"
        />
        <button type="submit" disabled={!titol.trim()}>
          Afegir
        </button>
      </form>

      <section aria-live="polite">
        {tasques.length === 0 ? (
          <p className="empty">Encara no hi ha tasques. Afegeix-ne una!</p>
        ) : (
          <ul className="tasks">
            {tasques.map((tasca) => (
              <li className={tasca.feta ? "task done" : "task"}>
                <input
                  type="checkbox"
                  checked={tasca.feta}
                  onChange={() => alternar(tasca)}
                  aria-label={`Marcar «${tasca.titol}»`}
                />
                <span className="task-title">{tasca.titol}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
