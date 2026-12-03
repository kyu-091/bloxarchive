function Item({ item, onDelete, deleting }) {
  async function handleDelete() {
    await onDelete(item.id)
  }

  return (
    <article className="game-card">
      <div className="cover">
        <span className="cover-letter">{item.name?.charAt(0)?.toUpperCase() || 'J'}</span>
        <span className="genre-chip">{item.genre}</span>
      </div>
      <div className="card-body">
        <h3 className="game-title">{item.name}</h3>
        <p className="creator">{item.genre}</p>
        <div className="stats">
          <div><span>Visitas</span><strong>{item.visits}</strong></div>
        </div>
        <button
          type="button"
          className="delete-button"
          disabled={deleting}
          onClick={handleDelete}
        >
          {deleting ? 'A apagar...' : 'Apagar'}
        </button>
      </div>
    </article>
  )
}

export default Item
