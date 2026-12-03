import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:3000'

function formatNumber(value) {
  if (!Number.isFinite(value)) return '0'
  return new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}

function App() {
  const [games, setGames] = useState([])
  const [favorites, setFavorites] = useState([])
  const [genres, setGenres] = useState([])
  const [subgenres, setSubgenres] = useState({})
  const [maturityLevels, setMaturityLevels] = useState([])
  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('')
  const [subgenre, setSubgenre] = useState('')
  const [sort, setSort] = useState('name-asc')
  const [selectedGame, setSelectedGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [favoriteBusy, setFavoriteBusy] = useState('')

  useEffect(() => {
    Promise.all([
      fetch(`${API_URL}/api/generos`).then((response) => {
        if (!response.ok) throw new Error('Não foi possível carregar os filtros.')
        return response.json()
      }),
      fetch(`${API_URL}/api/favoritos`).then((response) => {
        if (!response.ok) throw new Error('Não foi possível carregar os favoritos.')
        return response.json()
      }),
    ])
      .then(([metadata, favoriteGames]) => {
        setGenres(metadata.genres || [])
        setSubgenres(metadata.subgenres || {})
        setMaturityLevels(metadata.maturityLevels || [])
        setFavorites(favoriteGames)
      })
      .catch((requestError) => setError(requestError.message))
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')

      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      if (genre) params.set('genre', genre)
      if (subgenre) params.set('subgenre', subgenre)
      params.set('sort', sort === 'favorites-desc' ? 'name-asc' : sort)

      try {
        const response = await fetch(`${API_URL}/api/jogos?${params}`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Não foi possível carregar os jogos.')
        const items = await response.json()

        if (sort === 'favorites-desc') {
          items.sort((a, b) => (Number(b.favorites) || 0) - (Number(a.favorites) || 0))
        }

        setGames(items)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 250)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [search, genre, subgenre, sort])

  const favoriteIds = useMemo(() => new Set(favorites.map((game) => String(game.id))), [favorites])
  const availableSubgenres = genre ? subgenres[genre] || [] : []

  function clearFilters() {
    setSearch('')
    setGenre('')
    setSubgenre('')
    setSort('name-asc')
  }

  async function toggleFavorite(game) {
    const id = String(game.id)
    const isFavorite = favoriteIds.has(id)
    setFavoriteBusy(id)

    try {
      const response = isFavorite
        ? await fetch(`${API_URL}/api/favoritos/${encodeURIComponent(id)}`, { method: 'DELETE' })
        : await fetch(`${API_URL}/api/favoritos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id }),
          })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.error || 'Não foi possível atualizar os favoritos.')
      }

      setFavorites((current) =>
        isFavorite
          ? current.filter((item) => String(item.id) !== id)
          : [...current, game],
      )
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setFavoriteBusy('')
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Bloxarchive início">
          <span className="brand-mark">B</span>
          <span>Bloxarchive</span>
        </a>
        <button className="favorites-button" type="button" onClick={() => document.querySelector('.favorites-section')?.scrollIntoView({ behavior: 'smooth' })}>
          <span aria-hidden="true">♥</span>
          Favoritos <b>{favorites.length}</b>
        </button>
      </header>

      <section className="hero-section" id="top">
        <div className="hero-copy">
          <span className="eyebrow">Arquivo de experiências</span>
          <h1>Descubra seu próximo mundo.</h1>
          <p>Explore, filtre e salve experiências da coleção Bloxarchive.</p>
        </div>

        <div className="search-panel">
          <label className="search-box">
            <span aria-hidden="true">⌕</span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome, criador ou descrição"
              aria-label="Buscar jogos"
            />
          </label>
          <div className="filter-row">
            <label>
              <span>Gênero</span>
              <select value={genre} onChange={(event) => { setGenre(event.target.value); setSubgenre('') }}>
                <option value="">Todos</option>
                {genres.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              <span>Subgênero</span>
              <select value={subgenre} onChange={(event) => setSubgenre(event.target.value)} disabled={!genre}>
                <option value="">Todos</option>
                {availableSubgenres.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label>
              <span>Ordenar por</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="name-asc">Nome A–Z</option>
                <option value="name-desc">Nome Z–A</option>
                <option value="visits-desc">Mais visitas</option>
                <option value="likes-desc">Mais curtidas</option>
                <option value="favorites-desc">Mais favoritos</option>
              </select>
            </label>
            {(search || genre || subgenre || sort !== 'name-asc') && (
              <button className="clear-button" type="button" onClick={clearFilters}>Limpar</button>
            )}
          </div>
        </div>
      </section>

      {error && <div className="error-banner" role="alert"><span>!</span>{error}</div>}

      <section className="catalog-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">Catálogo</span>
            <h2>{loading ? 'Carregando...' : `${games.length} ${games.length === 1 ? 'experiência' : 'experiências'}`}</h2>
          </div>
          <span className="live-indicator"><i /> API conectada</span>
        </div>

        {loading ? (
          <div className="game-grid" aria-label="Carregando jogos">
            {[1, 2, 3].map((item) => <div className="game-card skeleton" key={item} />)}
          </div>
        ) : games.length === 0 ? (
          <div className="empty-state">
            <span>⌕</span>
            <h3>Nenhum resultado encontrado</h3>
            <p>Tente alterar os termos ou limpar os filtros.</p>
            <button type="button" onClick={clearFilters}>Limpar filtros</button>
          </div>
        ) : (
          <div className="game-grid">
            {games.map((game) => {
              const id = String(game.id)
              const isFavorite = favoriteIds.has(id)
              const firstLetter = game.name?.charAt(0)?.toUpperCase() || 'B'

              return (
                <article className="game-card" key={id}>
                  <div className="cover" onClick={() => setSelectedGame(game)} role="button" tabIndex="0" onKeyDown={(event) => event.key === 'Enter' && setSelectedGame(game)}>
                    <span className="cover-letter">{firstLetter}</span>
                    <span className="genre-chip">{game.genre}</span>
                    <button
                      className={`favorite-toggle ${isFavorite ? 'active' : ''}`}
                      type="button"
                      aria-label={isFavorite ? `Remover ${game.name} dos favoritos` : `Adicionar ${game.name} aos favoritos`}
                      disabled={favoriteBusy === id}
                      onClick={(event) => { event.stopPropagation(); toggleFavorite(game) }}
                    >{isFavorite ? '♥' : '♡'}</button>
                  </div>
                  <div className="card-body">
                    <button className="game-title" type="button" onClick={() => setSelectedGame(game)}>{game.name}</button>
                    <p className="creator">por {game.creator}</p>
                    <p className="description">{game.description}</p>
                    <div className="stats">
                      <div><span>Visitas</span><strong>{formatNumber(game.visits)}</strong></div>
                      <div><span>Curtidas</span><strong>{formatNumber(game.likes)}</strong></div>
                      <div><span>Favoritos</span><strong>{formatNumber(game.favorites)}</strong></div>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {favorites.length > 0 && (
        <section className="favorites-section">
          <div className="section-heading">
            <div>
              <span className="section-kicker">Sua coleção</span>
              <h2>Favoritos</h2>
            </div>
          </div>
          <div className="favorite-list">
            {favorites.map((game) => (
              <button type="button" className="favorite-item" key={game.id} onClick={() => setSelectedGame(game)}>
                <span>{game.name.charAt(0).toUpperCase()}</span>
                <div><strong>{game.name}</strong><small>{game.genre}</small></div>
                <b>›</b>
              </button>
            ))}
          </div>
        </section>
      )}

      {selectedGame && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setSelectedGame(null)}>
          <section className="game-modal" role="dialog" aria-modal="true" aria-label={selectedGame.name}>
            <button className="modal-close" type="button" aria-label="Fechar" onClick={() => setSelectedGame(null)}>×</button>
            <div className="modal-hero">
              <span>{selectedGame.name.charAt(0).toUpperCase()}</span>
              <div>
                <div className="modal-tags"><b>{selectedGame.genre}</b><b>{selectedGame.subgenre}</b><b>{selectedGame.maturity}</b></div>
                <h2>{selectedGame.name}</h2>
                <p>por {selectedGame.creator}</p>
              </div>
            </div>
            <div className="modal-content">
              <div className="modal-description">
                <span className="section-kicker">Sobre</span>
                <p>{selectedGame.description}</p>
              </div>
              <aside>
                <div><span>Visitas</span><strong>{formatNumber(selectedGame.visits)}</strong></div>
                <div><span>Curtidas</span><strong>{formatNumber(selectedGame.likes)}</strong></div>
                <div><span>Descurtidas</span><strong>{formatNumber(selectedGame.dislikes)}</strong></div>
                <div><span>Criado em</span><strong>{selectedGame.createdAt}</strong></div>
                {maturityLevels.length > 0 && <div><span>Maturidade</span><strong>{selectedGame.maturity}</strong></div>}
                {selectedGame.discordServer && <a href={selectedGame.discordServer} target="_blank" rel="noreferrer">Entrar no Discord</a>}
                <button type="button" className="modal-favorite" onClick={() => toggleFavorite(selectedGame)}>
                  {favoriteIds.has(String(selectedGame.id)) ? '♥ Remover dos favoritos' : '♡ Adicionar aos favoritos'}
                </button>
              </aside>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default App
