
import './HowToPage.css';

function HowToPage({ onBack }) {
  return (
    <div className="howto-page">
      <header className="howto-header"> 
        <button
          className="home-back" /* back button */
          onClick={onBack}
          aria-label="Back to Home"
        >
          
          <span className="back-arrow">⬅</span>
          <span>Home</span>
        </button>

        <h1>VirtualVirtuoso</h1> 
      </header>

      <main className="howto-content">
        <p className="howto-intro">
          VirtualVirtuoso is a web application for musicians and
          gamers alike, where three virtual instruments are
          controlled with the keyboard just to play or to test
          oneself in a fun rhythm game of varying difficulties.
        </p>

        <div className="instrument-grid"> 
          <section className="instrument-section">
            <h2>Drums</h2>
            <p>
              Each drum is mapped approximately to where it would
              be spaced on the keyboard. Press the corresponding
              key to play the drum and produce its sound.
            </p>
          </section>
            
          <section className="instrument-section">
            <h2>Piano</h2>
            <p>
              The piano keys are mapped to different keyboard
              keys. The white keys are on one row and the black
              keys are mapped to the row above.
            </p>
          </section>

          <section className="instrument-section">
            <h2>Bass</h2>
            <p>
              The open strings are on keys 2, W, S, and X.
              The further right and up on the keyboard,
              the higher the pitch.
            </p>
          </section>
        </div>
      <p className="howto-intro">
        Piano samples: <a href="https://github.com/sfzinstruments/SalamanderGrandPiano">Salamander Grand Piano</a> by
        Alexander Holm, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>.
        Samples were pitch-adjusted, trimmed, made louder and converted to MP3.
      </p>
      </main>
    </div>
  );
}

export default HowToPage;
