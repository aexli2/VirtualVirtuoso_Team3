
import './Drums.css';

import { useState, useEffect, useRef } from 'react';
//useState: is a hook that allows you to add state to functional components in React. It returns an array with two elements: the current state value and a function to update it.
//useEffect: is a hook that allows you to perform side effects in functional components. It takes a function as an argument and runs it after the component renders. You can also specify dependencies to control when the effect should run.
//useRef: is a hook that allows you to create a mutable reference that persists across renders. It returns an object with a current property that can be used to store a value or reference a DOM element.
//Some may ask if useRef is part of local Storage, the answer is no.


//For FreePlay mode
import crash from './audio/Drum/Drum Crash.mp3';
import snare from './audio/Drum/Drum Snare.mp3';
import ride from './audio/Drum/Drum Ride.mp3';
import hightom from './audio/Drum/Drum High Tom.mp3';
import midtom from './audio/Drum/Drum Mid Tom.mp3';
import floortom from './audio/Drum/Drum Floor Tom.mp3';
import closedhihat from './audio/Drum/Drum Closed Hi-Hat.mp3';
import kick from './audio/Drum/Drum Kick.mp3';




//Metronomes for Freeplay Mode
import multiMetronome from './audio/Metronome/MultiMetronome.mp3';
import secMetronome from './audio/Metronome/OneSecMetronome.mp3';

//For Challenge Mode
import ChallengebackTrack1 from './audio/ChallengeMode/Billie Jean drum backing track.mp3'
import Challengehihat1 from './audio/ChallengeMode/Billie Jean hi-hat.mp3'
import Challengekick1 from './audio/ChallengeMode/Billie Jean kick.mp3'
import Challengesnar1e from './audio/ChallengeMode/Billie Jean snare.mp3'

const soundMappingForDrums={
    crash: new Audio(crash),
    snare: new Audio(snare),
    ride: new Audio(ride),
    hightom: new Audio(hightom),
    midtom: new Audio(midtom),
    floortom: new Audio(floortom),
    closedhihat: new Audio(closedhihat),
    kick: new Audio(kick)
};

const metronomeMapping={
    oneSecMetro: new Audio(secMetronome),
    multiMetro: new Audio(multiMetronome)
}

const SoundMappingForDrumsChallenge={

    backTrack: new Audio(ChallengebackTrack1),
    hihat: new Audio(Challengehihat1),
    kick: new Audio(Challengekick1),
    snare: new Audio(Challengesnar1e)
};





//Stuff for Billie Jean Challenge Mode
// Challenge Mode timing settings
const BPM = 114.64;
const SECONDS_PER_BEAT = 60 / BPM;
const SECONDS_PER_EIGHTH = SECONDS_PER_BEAT / 2;
const FIRST_BEAT_OFFSET = 0.01;

const TRACK_DURATION = 34;
const FALL_DURATION = 2;
const HIT_WINDOW = 0.15;
const HIT_LINE_PERCENT = 90;
const COUNT_IN = 4 * SECONDS_PER_BEAT;
let clickContext = null;

function playClick(accent) {
    clickContext = clickContext || new AudioContext();
    clickContext.resume();

    const oscillator = clickContext.createOscillator();
    const gain = clickContext.createGain();
    const start = clickContext.currentTime;

    oscillator.frequency.value = accent ? 1500 : 1000; // higher pitch on beat 1
    gain.gain.setValueAtTime(0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.05);

    oscillator.connect(gain).connect(clickContext.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.05);
}

// Generate the repeating Billie Jean drum pattern
function createBillieJeanNotes(level) {
    const notes = [];
    let id = 0;

    const addNote = (lane, hitTime) => {
        notes.push({ id: id++, lane, hitTime, status: 'pending' });
    };

    // Count in whole eighth notes, then convert to seconds
    for (let step = 0; ; step++) {
        const hitTime = FIRST_BEAT_OFFSET + step * SECONDS_PER_EIGHTH;
        if (hitTime >= TRACK_DURATION) break;

        const stepInBar = step % 8; // 8 eighth notes per bar

        // Level 1: hi-hat every beat. Level 2: hi-hat every eighth note
        const hatEvery = level === 2 ? 1 : 2;
        if (step % hatEvery === 0) addNote('A', hitTime);
        if (stepInBar === 0 || stepInBar === 4) addNote('Space', hitTime); // kick: beats 1 and 3
        if (stepInBar === 2 || stepInBar === 6) addNote('C', hitTime);     // snare: beats 2 and 4
    }

    return notes;
}


function Drums({
    mode,
    page,
    level,
    selectedInstrument,
    onBack,
    currentScore,
    setCurrentScore,
    multiplier,
    setMultiplier,
    drumHighScore,
    setDrumHighScore,
    challengeReady
}) {



    const levelHighScore = drumHighScore[level] || 0;//Get the current levels high score



    // Challenge Mode falling-note state
    const [notes, setNotes] = useState(() => createBillieJeanNotes(level));
    
    //Tracks multiplier appearance
    const [hitPopup, setHitPopup] = useState(null);



    const [songTime, setSongTime] = useState(-FALL_DURATION);

    const [results, setResults] = useState(null); // null until the song ends

    const [isNewHighScore, setIsNewHighScore] = useState(false);

    const [runId, setRunId] = useState(0);        // changing this restarts the song

    const [isPaused, setIsPaused] = useState(false);

    const [countNumber, setCountNumber] = useState(null);

    const resumeCountRef = useRef(0); // seconds left in the count after unpausing

    const lastBeatRef = useRef(-1);

    function updateCount(elapsed) {
        const beat = Math.min(3, Math.floor(elapsed / SECONDS_PER_BEAT));
        if (beat !== lastBeatRef.current) {
            lastBeatRef.current = beat;
            setCountNumber(beat + 1);
            playClick(beat === 0);
        }
    }

    const pausedRef = useRef(false);

    // Freeplay metronome toggle state
    const [oneSecMetronomeOn, setOneSecMetronomeOn] = useState(false);
    const [multiMetronomeOn, setMultiMetronomeOn] = useState(false);

    // Turn off both metronomes when leaving Freeplay Mode
    useEffect(() => {
        if (mode !== 'freeplay') {
            setOneSecMetronomeOn(false);
            setMultiMetronomeOn(false);
        }}, [mode]);

    // References used to access the latest game state
    const notesRef = useRef(notes);
    const songTimeRef = useRef(-FALL_DURATION);
    const animationRef = useRef(null);

    // Play the correct Challenge Mode drum sound
    function playChallengeSound(lane) {

        let audio;

        switch (lane) {
            case 'A':
                //audio = SoundMappingForDrumsChallenge.hihat;
                audio=soundMappingForDrums.closedhihat;
                break;

            case 'C':
                //audio = SoundMappingForDrumsChallenge.snare;
                audio=soundMappingForDrums.snare;
                break;

            case 'Space':
                //audio = SoundMappingForDrumsChallenge.kick;
                audio=soundMappingForDrums.kick;
                break;

            default:
                return;
        }

        audio.pause();
        audio.currentTime = 0;

        audio.play().catch((error) => {
            console.log("Challenge drum sound blocked:", error);
        });

    }

    function togglePause() {
        const backTrack = SoundMappingForDrumsChallenge.backTrack;

        if (!challengeReady || backTrack.ended || songTimeRef.current >= TRACK_DURATION) return;

        pausedRef.current = !pausedRef.current;
        setIsPaused(pausedRef.current);
        setCountNumber(null);
        lastBeatRef.current = -1;

        if (pausedRef.current) {
            backTrack.pause();
        } else if (songTimeRef.current >= 0) {
            resumeCountRef.current = COUNT_IN;     // mid-song: count, then resume
        } else {
            songTimeRef.current = -COUNT_IN;       // restart the opening count
        }
    }

    // Check whether the player pressed the correct key at the correct time
    function handleChallengeHit(lane) {
        if (pausedRef.current || resumeCountRef.current > 0) return;

        const currentTime = songTimeRef.current;

        const matchingNote = notesRef.current
            .filter((note) =>
                note.lane === lane &&
                note.status === 'pending' &&
                Math.abs(note.hitTime - currentTime) <= HIT_WINDOW
            )
            .sort((a, b) =>
                Math.abs(a.hitTime - currentTime) - Math.abs(b.hitTime - currentTime)
            )[0];

        if (matchingNote) {

            // Mark the note as successfully hit
            matchingNote.status = 'hit';

            notesRef.current = [...notesRef.current];
            setNotes(notesRef.current);

            // Play the corresponding drum sound
            playChallengeSound(lane);
            // Display the multiplier underneath the hit line
            const popupId = Date.now();

            setHitPopup({
                id: popupId,
                lane: lane,
                multiplier: multiplier
            });

            // Remove the popup after 0.2 seconds
            setTimeout(() => {
                setHitPopup((previousPopup) =>
                    previousPopup?.id === popupId ? null : previousPopup
                );
            }, 200);

            // Award points using the current multiplier
            setCurrentScore((previousScore) => {
                return previousScore + (100 * multiplier);
            });
            setMultiplier((previousMultiplier) => {
                return previousMultiplier + .5;
            });
            

            console.log(`Successful ${lane} hit!`);

        } else {
            console.log(`Missed ${lane} note`);
            setMultiplier(1); // Reset multiplier on miss
        }
    }






    // Play or stop the One Second Metronome in Freeplay
    useEffect(() => {
        const audio = metronomeMapping.oneSecMetro;

        if (mode === 'freeplay' && oneSecMetronomeOn) {
            audio.loop = true;
            audio.currentTime = 0;
            console.log("One Second Metronome is playing");

            audio.play().catch((error) => {
                console.log("One Second Metronome playback blocked:", error);
            });
        } else {
            console.log("One Second Metronome is stopped");
            audio.pause();
            audio.currentTime = 0;
        }

        return () => {
            audio.pause();
            audio.currentTime = 0;
        };
    }, [mode, oneSecMetronomeOn]);

    // Play or stop the Multi Metronome in Freeplay
    useEffect(() => {
        const audio = metronomeMapping.multiMetro;

        if (mode === 'freeplay' && multiMetronomeOn) {
            console.log("Multi Metronome is playing");
            audio.loop = true;
            audio.currentTime = 0;

            audio.play().catch((error) => {
                console.log("Multi Metronome playback blocked:", error);
            });
        } else {
            console.log("Multi Metronome is stopped");
            audio.pause();
            audio.currentTime = 0;
        }

        return () => {
            audio.pause();
            audio.currentTime = 0;
        };
    }, [mode, multiMetronomeOn]);

    // Freeplay keyboard functionality
    useEffect(() => {

        // Only activate keyboard sounds in Freeplay mode
      /*  if (mode !== 'freeplay') {
            return;
        }*/

        function handleKeyDown(event) {
            // Helper function to stop active sound, reset, and play instantly on rapid re-press
            const playSound = (audio) => {//audio is the sound clip form the file it is being grabbed from
                audio.pause();//This pauses the audio if it is already playing allowing it so that when the key is pressed again it won't overlap
                audio.currentTime = 0;//This reset the audio for the sound clip of the file

                audio.play().catch((error) => console.log("Audio play blocked:", error));//This catches any errors produced for the sound file
            };

            switch (event.key.toLowerCase()) {//In charge of all the key mapping for the drums, lower so that if caps lock is on it will still work
                case 'e'://Case being the the key that is being pressed
                    if (mode==='freeplay'){
                        playSound(soundMappingForDrums.crash);//This funciton plays the audio, it is also being called in the helper function above to assist in the audio event
                        console.log('User pressed E for Crash');}

                    else if (mode==='challenge' && challengeReady){
                    }
                    break;

                case 'c':
                    if (mode==='freeplay'){
                        playSound(soundMappingForDrums.snare);
                        console.log('User pressed C for Snare');}
                    else if (mode==='challenge' && challengeReady){
                         if (!event.repeat) {
                            handleChallengeHit('C');
                        }
                    }
                    break;

                case 'i':
                    if (mode==='freeplay'){
                        playSound(soundMappingForDrums.ride);
                        console.log('User pressed I for Ride');}
                    else if (mode==='challenge' && challengeReady){
                    }
                    break;

                case 'f':
                    if (mode==='freeplay'){
                        playSound(soundMappingForDrums.hightom);
                        console.log('User pressed F for High Tom');
                    }
                    else if (mode==='challenge' && challengeReady){
                    }
                    break;

                case 'j':
                    if (mode==='freeplay'){
                        playSound(soundMappingForDrums.midtom);
                        console.log('User pressed J for Mid Tom');
                    }
                    else if (mode==='challenge' && challengeReady){
                    }
                    break;

                case 'l':
                    if (mode==='freeplay'){
                        playSound(soundMappingForDrums.floortom);
                        console.log('User pressed L for Floor Tom');
                    }
                    else if (mode==='challenge' && challengeReady){
                    }
                    break;

                case 'a':
                    if (mode==='freeplay'){
                        playSound(soundMappingForDrums.closedhihat);
                        console.log('User pressed A for Closed Hi-Hat');
                    }
                    else if (mode==='challenge' && challengeReady){
                        if (!event.repeat) {
                            handleChallengeHit('A');
                        }
                    }
                    break;

                case ' ':
                    event.preventDefault(); // Prevents page from scrolling down when pressing spacebar
                    if (mode==='freeplay'){
                        playSound(soundMappingForDrums.kick);
                        console.log('User pressed SPACE for Drum Kick');}
                    else if (mode==='challenge' && challengeReady){
                         if (!event.repeat) {
                            handleChallengeHit('Space');
                        }
                    }
                    break;


                case '&': 
                    if (mode === 'freeplay' && event.shiftKey && !event.repeat) {
                        setOneSecMetronomeOn((previousState) => !previousState);
                    }
                    break;

                case '*': 
                    if (mode === 'freeplay' && event.shiftKey && !event.repeat) {
                        setMultiMetronomeOn((previousState) => !previousState);
                    }
                    break;
            
                case 'escape':
                    if (mode === 'challenge' && !event.repeat) {
                        togglePause();
                    }
                    break;

                default:
                    break;
            }
        }

        // Add event listener to the window when component loads
        window.addEventListener('keydown', handleKeyDown);

        // Cleanup function: remove event listener when user leaves the Drums page
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    },[mode, onBack, challengeReady, multiplier]); // Re-run if mode or onBack changes



    //This is the Challenge Mode Game Logic 

   // This is the Challenge Mode Game Logic
    useEffect(() => {

        // Only activate Challenge Mode when the challenge is ready
        if (mode !== 'challenge' || !challengeReady || (level !== 1 && level !== 2)) {
            return;
        }

        const backTrack = SoundMappingForDrumsChallenge.backTrack;

        // Reset all Challenge Mode audio
        backTrack.pause();
        backTrack.currentTime = 0;

        const hihat = SoundMappingForDrumsChallenge.hihat;
        const kick = SoundMappingForDrumsChallenge.kick;
        const snare = SoundMappingForDrumsChallenge.snare;

        hihat.pause();
        hihat.currentTime = 0;

        kick.pause();
        kick.currentTime = 0;

        snare.pause();
        snare.currentTime = 0;

        // Reset the notes before starting
        const startingNotes = createBillieJeanNotes(level);

        notesRef.current = startingNotes;
        setNotes(startingNotes);

        // Start with a two-second visual countdown
                songTimeRef.current = -COUNT_IN;
        setSongTime(-COUNT_IN);

        let lastFrame = performance.now();
        let trackStarted = false;
        pausedRef.current = false;
        resumeCountRef.current = 0;
        lastBeatRef.current = -1;
        setIsPaused(false);
        setCountNumber(null);
        backTrack.volume = 0.1;

        const startTrack = () => backTrack.play().catch((error) => {
            console.log("Challenge music playback blocked:", error);
        });

        function animateNotes() {
            const now = performance.now();
            const delta = (now - lastFrame) / 1000;
            lastFrame = now;

            if (pausedRef.current) {
                animationRef.current = requestAnimationFrame(animateNotes);
                return;
            }

            // Count-off after unpausing: notes stay frozen
            if (resumeCountRef.current > 0) {
                updateCount(COUNT_IN - resumeCountRef.current);
                resumeCountRef.current -= delta;

                if (resumeCountRef.current <= 0) {
                    setCountNumber(null);
                    startTrack();
                }

                animationRef.current = requestAnimationFrame(animateNotes);
                return;
            }

            let currentTime;

            if (!trackStarted) {
                currentTime = Math.min(0, songTimeRef.current + delta);

                if (currentTime < 0) {
                    updateCount(COUNT_IN + currentTime);
                } else {
                    trackStarted = true;
                    setCountNumber(null);
                    startTrack();
                }
            } else {
                currentTime = backTrack.currentTime;
            }

            songTimeRef.current = currentTime;
            setSongTime(currentTime);


            // Check for missed notes
            let notesChanged = false;

            notesRef.current.forEach((note) => {

                if (
                    note.status === 'pending' &&
                    currentTime > note.hitTime + HIT_WINDOW
                ) {

                    note.status = 'missed';
                    notesChanged = true;

        
                }

            });

            if (notesChanged) {
                notesRef.current = [...notesRef.current];
                setNotes(notesRef.current);
                setMultiplier(1); // a note passed without being hit
            }

            // Stop after 34 seconds or when the MP3 ends
            if (currentTime >= TRACK_DURATION || backTrack.ended) {

                backTrack.pause();

                setResults({
                    hits: notesRef.current.filter((note) => note.status === 'hit').length,
                    total: notesRef.current.length
                });

                return;
            }

            animationRef.current = requestAnimationFrame(animateNotes);
        }

        animationRef.current = requestAnimationFrame(animateNotes);

        // Cleanup when leaving Challenge Mode
        return () => {

            cancelAnimationFrame(animationRef.current);

            backTrack.pause();
            backTrack.currentTime = 0;

            hihat.pause();
            hihat.currentTime = 0;

            kick.pause();
            kick.currentTime = 0;

            snare.pause();
            snare.currentTime = 0;
        };

    }, [mode, challengeReady, level, runId]);

    //Save the high score when the song ends
    useEffect(() => {
        if (!results) return;

        if (currentScore > levelHighScore) {
            setIsNewHighScore(true);

            // Create a copy of the existing high-score array
            const updatedHighScores = [...drumHighScore];

            // Update only the selected level's high score
            updatedHighScores[level] = currentScore;

            setDrumHighScore(updatedHighScores);

            // Save the updated array to localStorage
            localStorage.setItem(
                'drumsHighScores',
                JSON.stringify(updatedHighScores)
            );
        }
        }, [results, currentScore, level, levelHighScore, drumHighScore]);

    function playAgain() {
        setResults(null);
        setIsNewHighScore(false);
        setCurrentScore(0);
        setMultiplier(1);
        setRunId((previous) => previous + 1);
    }

    return(

        <>  {mode === 'freeplay' && (
            <div className="PageBackground"></div>
        )}
            
            <header className="drum-header">
                <button
                    className="selection-back" /* back button */
                    type="button"

                    onClick={() => { 
                        setCurrentScore(currentScore); 

                        if (currentScore > levelHighScore) {

                            const updatedHighScores = [...drumHighScore];//Creates a copy of the current high score array

                            updatedHighScores[level] = currentScore;

                            setDrumHighScore(updatedHighScores);//Changes app state of drum high score to reflect upon the new high score

                            localStorage.setItem(
                                'drumsHighScores',
                                JSON.stringify(updatedHighScores)
                            );
                        }

                        onBack();
                     }}
                >
                    <span className="selection-arrow">⬅</span>
                    <div className="vbox">
                        <span>Instrument</span>
                        <span>Selection</span>
                    </div>
                </button>
            </header>

            {mode === 'challenge' && challengeReady && !results && (
                <button
                    type="button"
                    className="PauseButton"
                    onClick={(event) => {
                        event.currentTarget.blur(); // so Space doesn't press it again
                        togglePause();
                    }}
                >
                    {isPaused ? '▶ Resume' : '⏸ Pause'}
                </button>
            )}

            {mode === 'challenge' && countNumber && (
                <div className="CountOff">{countNumber}</div>
            )}

            {/* FREEPLAY MODE */}
            {mode === 'freeplay' && (
            <>
                <div className="DrumsContainer">
                    <div className="DrumsPicture"></div>
                </div>


                    {/* Freeplay Metronome Controls */}
                <div className="metronome-controls">

                    <button
                        type="button"
                        className={`metronome-button ${oneSecMetronomeOn ? 'active' : ''}`}
                        aria-pressed={oneSecMetronomeOn}
                        onClick={() => setOneSecMetronomeOn((previousState) => !previousState)}
                    >
                        One-Second Metronome
                        <span>Shift + 7 (&amp;)</span>
                    </button>

                    <button
                        type="button"
                        className={`metronome-button ${multiMetronomeOn ? 'active' : ''}`}
                        aria-pressed={multiMetronomeOn}
                        onClick={() => setMultiMetronomeOn((previousState) => !previousState)}
                    >
                        Multi Metronome
                        <span>Shift + 8 (*)</span>
                    </button>

                </div>

                    {/* Instructions for how to play to the left of the instrument */}
                    <div className="instructions-box">

                        <p className="instructions-title">How to Play</p>
                        <p>Press the following keys to play the Drums:</p>
                        <p>Space - Plays Kick</p>
                        <p>A - Plays Closed Hi-Hat</p>
                        <p>C - Plays Snare</p>
                        <p>E - Plays Crash</p>
                        <p>F - Plays High Tom</p>
                        <p>J - Plays Mid Tom</p>
                        <p>L - Plays Floor Tom</p>
                        <p>I - Plays Ride</p>

                    </div>
                </>
            )}


            {/* CHALLENGE MODE */}
            {mode === 'challenge' && (
                <div className="DrumsContainer challenge-mode">

                    <div className="DrumsChallengePicture">

                        {/* Falling Notes */}
                        <div className="FallingNotesContainer">

                            {notes.map((note) => {

                                const timeUntilHit = note.hitTime - songTime;

                                // Only display notes that are approaching the hit line
                                if (
                                    note.status !== 'pending' ||
                                    timeUntilHit > FALL_DURATION ||
                                    timeUntilHit < -HIT_WINDOW
                                ) {
                                    return null;
                                }

                                // Calculate the note's vertical position
                                const progress = 1 - (timeUntilHit / FALL_DURATION);

                                const notePosition = progress * HIT_LINE_PERCENT;

                                let noteClass = '';

                                if (note.lane === 'A') {
                                    noteClass = 'hihat';
                                }
                                else if (note.lane === 'C') {
                                    noteClass = 'snare';
                                }
                                else if (note.lane === 'Space') {
                                    noteClass = 'kick';
                                }

                                return (
                                    <div
                                        key={note.id}
                                        className={`FallingNote ${noteClass}`}
                                        style={{
                                            top: `${notePosition}%`
                                        }}
                                    >
                                        {note.lane}
                                    </div>
                                );

                            })}

                        {/*Briefly Shows the Multiplier upon successful hit*/}
                        {hitPopup && (
                            <div className={`HitMultiplierPopup ${hitPopup.lane === 'A'
                                ? 'hihat'
                                : hitPopup.lane === 'C'
                                    ? 'snare'
                                    : 'kick'
                            }`}>
                                x{hitPopup.multiplier}
                            </div>
                        )}

                        </div>

                    </div>

                    {/*Score Tracking Variables implemented here*/}
                    <div className="DrumsScoreboard">

                        <p>Score: {currentScore}</p>

                        <p> HighScore: {levelHighScore}</p>

                        <p>Multiplier: x{multiplier}</p>

                    </div>

                </div>
            )}
            {mode === 'challenge' && results && (
                <div className="ResultsOverlay">
                    <div className="ResultsBox">
                        <h2>Level {level} Complete!</h2>
                        {isNewHighScore && <p><strong>New High Score!</strong></p>}
                        <p>Score: {currentScore}</p>
                        <p>High Score: {levelHighScore}</p>
                        <p>Notes Hit: {results.hits} / {results.total}</p>

                        <button type="button" onClick={playAgain}>Play Again</button>
                        <button type="button" onClick={onBack}>Instrument Selection</button>
                    </div>
                </div>
            )}
        </>

    );

}

export default Drums;