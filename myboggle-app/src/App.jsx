import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [gameStarted, setGameStarted] = useState(false)
  const [gameEnded, setGameEnded] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  const [currentWord, setCurrentWord] = useState('')
  const [foundWords, setFoundWords] = useState([])
  const [message, setMessage] = useState('')

  const [challenges, setChallenges] = useState([])
  const [selectedChallenge, setSelectedChallenge] = useState(null)
  const [languageFilter, setLanguageFilter] = useState('All')

  const [timeElapsed, setTimeElapsed] = useState(0)
  const [playerName, setPlayerName] = useState('')
  const [scoreSaved, setScoreSaved] = useState(false)

  const [leaderboardEntries, setLeaderboardEntries] = useState([])
  const [showLeaderboard, setShowLeaderboard] = useState(false)

  const username = isAuthenticated ? 'demo_user' : 'Guest Player'
  const board = selectedChallenge?.grid || []

  const filteredChallenges = challenges.filter((challenge) => {
    if (languageFilter === 'All') return true
    return challenge.dictionary_language === languageFilter
  })

  useEffect(() => {
    let timer

    if (gameStarted) {
      timer = setInterval(() => {
        setTimeElapsed((prevTime) => prevTime + 1)
      }, 1000)
    }

    return () => clearInterval(timer)
  }, [gameStarted])

  async function loadChallenges() {
    try {
      const response = await fetch('/api/games/')
      const data = await response.json()

      setChallenges(data)
      setMessage('Challenges loaded! Select one before starting.')
    } catch (error) {
      setMessage('Could not load challenges. Make sure Django is running.')
    }
  }

  function selectChallenge(challenge) {
    setSelectedChallenge(challenge)
    setFoundWords([])
    setCurrentWord('')
    setGameStarted(false)
    setGameEnded(false)
    setTimeElapsed(0)
    setPlayerName('')
    setScoreSaved(false)
    setLeaderboardEntries([])
    setShowLeaderboard(false)
    setMessage(`Loaded ${challenge.name}`)
  }

  function startGame() {
    if (!selectedChallenge) {
      setMessage('Please select a challenge first.')
      return
    }

    setFoundWords([])
    setCurrentWord('')
    setTimeElapsed(0)
    setGameStarted(true)
    setGameEnded(false)
    setScoreSaved(false)
    setMessage(`${username} started the game!`)
  }

  function stopGame() {
    setGameStarted(false)
    setGameEnded(true)
    setMessage('Game ended! Enter your name to save your score.')
  }

  function submitWord(e) {
    e.preventDefault()

    if (!selectedChallenge) {
      setMessage('Please select a challenge first.')
      return
    }

    const word = currentWord.trim().toLowerCase()
    if (!word) return

    const solutionWords =
      selectedChallenge.solution_words?.map((w) => w.toLowerCase()) || []

    if (solutionWords.length === 0) {
      setMessage('This challenge has no solution words saved yet.')
      setCurrentWord('')
      return
    }

    if (foundWords.includes(word)) {
      setMessage('You already found that word!')
      setCurrentWord('')
      return
    }

    if (!solutionWords.includes(word)) {
      setMessage('That word is not in this puzzle.')
      setCurrentWord('')
      return
    }

    setFoundWords([...foundWords, word])
    setMessage(`Correct word: ${word}`)
    setCurrentWord('')
  }

  async function saveScore(e) {
    e.preventDefault()

    if (!selectedChallenge) {
      setMessage('Please select a challenge first.')
      return
    }

    if (!playerName.trim()) {
      setMessage('Please enter a player name before saving.')
      return
    }

    try {
      const response = await fetch(
        `/api/games/${selectedChallenge.id}/leaderboard/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            player_name: playerName.trim(),
            username: playerName.trim(),
            words_found_count: foundWords.length,
            total_time_seconds: timeElapsed
          })
        }
      )

      if (!response.ok) {
        throw new Error('Could not save score.')
      }

      setScoreSaved(true)
      setMessage('Score saved to leaderboard!')
      viewLeaderboard()
    } catch (error) {
      setMessage('Score could not be saved. Check your leaderboard endpoint.')
    }
  }

  async function viewLeaderboard() {
    if (!selectedChallenge) {
      setMessage('Please select a challenge first.')
      return
    }

    try {
      const response = await fetch(
        `/api/games/${selectedChallenge.id}/leaderboard/`
      )

      if (!response.ok) {
        throw new Error('Could not load leaderboard.')
      }

      const data = await response.json()
      const entries = data.entries || data.leaderboard?.entries || []

      setLeaderboardEntries(entries)
      setShowLeaderboard(true)
      setMessage('Leaderboard loaded!')
    } catch (error) {
      setMessage('Could not load leaderboard for this game.')
    }
  }

  const missedWords =
    selectedChallenge?.solution_words?.filter(
      (word) => !foundWords.includes(word.toLowerCase())
    ) || []

  return (
    <div className="app">
      <h1>Boggle Game</h1>

      <div className="auth-box">
        <p>
          Player: <strong>{username}</strong>
        </p>

        <p>
          Mode:{' '}
          <strong>
            {isAuthenticated ? 'Authenticated User' : 'Non-Authenticated Guest'}
          </strong>
        </p>

        <button onClick={() => setIsAuthenticated(!isAuthenticated)}>
          {isAuthenticated ? 'Switch to Guest Mode' : 'Log In as Demo User'}
        </button>
      </div>

      <button onClick={loadChallenges}>Load Challenge</button>

      {challenges.length > 0 && (
        <div className="challenge-section">
          <h2>Available Challenges</h2>

          <div className="language-filter">
            <label htmlFor="language">Filter by Language: </label>

            <select
              id="language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
            >
              <option value="All">All</option>
              <option value="English">English</option>
              <option value="Spanish">Spanish</option>
            </select>
          </div>

          {filteredChallenges.length === 0 ? (
            <p>No challenges available for this language.</p>
          ) : (
            filteredChallenges.map((challenge) => (
              <button
                key={challenge.id}
                onClick={() => selectChallenge(challenge)}
              >
                {challenge.name} | {challenge.dictionary_language} | High
                Score: {challenge.leaderboard?.high_score || 0}
              </button>
            ))
          )}
        </div>
      )}

      {selectedChallenge && (
        <div className="current-game">
          <p>
            Current Challenge: <strong>{selectedChallenge.name}</strong>
          </p>

          <p>
            Language:{' '}
            <strong>
              {selectedChallenge.dictionary_language || 'Unknown'}
            </strong>
          </p>

          <button onClick={viewLeaderboard}>View Leaderboard</button>
        </div>
      )}

      {showLeaderboard && (
        <div className="leaderboard-box">
          <h2>Leaderboard</h2>

          {leaderboardEntries.length === 0 ? (
            <p>No leaderboard entries yet.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player/User</th>
                  <th>Words Found</th>
                  <th>Time</th>
                </tr>
              </thead>

              <tbody>
                {leaderboardEntries
                  .slice()
                  .sort((a, b) => {
                    if (b.words_found_count !== a.words_found_count) {
                      return b.words_found_count - a.words_found_count
                    }

                    return a.total_time_seconds - b.total_time_seconds
                  })
                  .map((entry, index) => (
                    <tr key={entry.id || index}>
                      <td>{index + 1}</td>
                      <td>
                        {entry.player_name ||
                          entry.username ||
                          entry.user ||
                          'Unknown'}
                      </td>
                      <td>{entry.words_found_count}</td>
                      <td>{entry.total_time_seconds} sec</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <h2>Time: {timeElapsed} sec</h2>

      {!gameStarted ? (
        <button onClick={startGame}>Start</button>
      ) : (
        <button onClick={stopGame}>END GAME</button>
      )}

      {message && <p className="message">{message}</p>}

      {gameStarted && board.length > 0 && (
        <>
          <div
            className="board"
            style={{
              gridTemplateColumns: `repeat(${board[0]?.length || 3}, 85px)`
            }}
          >
            {board.map((row, rowIndex) =>
              row.map((letter, colIndex) => (
                <div className="tile" key={`${rowIndex}-${colIndex}`}>
                  {letter}
                </div>
              ))
            )}
          </div>

          <div className="guess-box">
            <p>Make your first guess!</p>

            <form onSubmit={submitWord}>
              <input
                type="text"
                value={currentWord}
                onChange={(e) => setCurrentWord(e.target.value)}
              />

              <button type="submit">Submit</button>
            </form>
          </div>
        </>
      )}

      <h2>Found Words</h2>

      {foundWords.length === 0 ? (
        <p>No words found yet.</p>
      ) : (
        <ul>
          {foundWords.map((word, index) => (
            <li key={index}>{word}</li>
          ))}
        </ul>
      )}

      {gameEnded && (
        <div className="guess-box">
          <h2>SUMMARY</h2>

          <p>Player: {username}</p>
          <p>Total Words Found: {foundWords.length}</p>
          <p>Total Time: {timeElapsed} seconds</p>

          {!scoreSaved ? (
            <form onSubmit={saveScore}>
              <p>Enter your name to save your score:</p>

              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Player name"
              />

              <button type="submit">Save Score</button>
            </form>
          ) : (
            <p className="saved-score">Score saved!</p>
          )}

          <h3>Missed Words</h3>

          {missedWords.length === 0 ? (
            <p>None</p>
          ) : (
            <ul>
              {missedWords.map((word, index) => (
                <li key={index}>{word}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

export default App