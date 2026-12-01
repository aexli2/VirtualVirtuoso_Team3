import { useState, useEffect, useRef } from 'react';
import './Metronome.css';

const MIN_BPM = 40;
const MAX_BPM = 240;

function Metronome() {
    const [isOn, setIsOn] = useState(false);
    const [bpm, setBpm] = useState(120);
    const [draft, setDraft] = useState('120'); // what's typed in the number box
    const [accent, setAccent] = useState(true);

    // Refs let the running metronome see changes without restarting
    const bpmRef = useRef(bpm);
    const accentRef = useRef(accent);
    bpmRef.current = bpm;
    accentRef.current = accent;

    function changeBpm(value) {
        const number = Math.round(Number(value));
        const next = number ? Math.min(MAX_BPM, Math.max(MIN_BPM, number)) : bpm;
        setBpm(next);
        setDraft(String(next));
    }

    // Shift + 7 starts and stops the metronome
    useEffect(() => {
        function handleKeyDown(event) {
            if (event.code === 'Digit7' && event.shiftKey && !event.repeat) {
                setIsOn((previous) => !previous);
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Schedule clicks slightly ahead of time on the audio clock
    useEffect(() => {
        if (!isOn) return;

        const context = new AudioContext();
        context.resume();

        let nextClickTime = context.currentTime + 0.05;
        let beat = 0;

        function playClick(time, isAccent) {
            const oscillator = context.createOscillator();
            const gain = context.createGain();

            oscillator.frequency.value = isAccent ? 1500 : 1000;
            gain.gain.setValueAtTime(0.4, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

            oscillator.connect(gain).connect(context.destination);
            oscillator.start(time);
            oscillator.stop(time + 0.05);
        }

        const timer = setInterval(() => {
            // Don't play a burst of late clicks after a stall
            if (nextClickTime < context.currentTime) {
                nextClickTime = context.currentTime;
            }

            while (nextClickTime < context.currentTime + 0.1) {
                playClick(nextClickTime, accentRef.current && beat % 4 === 0);
                nextClickTime += 60 / bpmRef.current;
                beat++;
            }
        }, 25);

        return () => {
            clearInterval(timer);
            context.close();
        };
    }, [isOn]);

    return (
        <div className="MetronomePanel">
            <button
                type="button"
                className={isOn ? 'active' : ''}
                aria-pressed={isOn}
                onClick={(event) => {
                    event.currentTarget.blur();
                    setIsOn((previous) => !previous);
                }}
            >
                {isOn ? 'Stop' : 'Start'} Metronome (Shift + 7)
            </button>

            <label>
                BPM
                <input
                    type="number"
                    min={MIN_BPM}
                    max={MAX_BPM}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onBlur={() => changeBpm(draft)}
                    onKeyDown={(event) => {
                        event.stopPropagation(); // typing shouldn't play notes
                        if (event.key === 'Enter') event.currentTarget.blur();
                    }}
                />
            </label>

            <input
                type="range"
                aria-label="Tempo"
                min={MIN_BPM}
                max={MAX_BPM}
                value={bpm}
                onChange={(event) => changeBpm(event.target.value)}
                onPointerUp={(event) => event.currentTarget.blur()}
            />

            <label>
                <input
                    type="checkbox"
                    checked={accent}
                    onChange={(event) => {
                        setAccent(event.target.checked);
                        event.target.blur();
                    }}
                />
                Accent beat 1
            </label>
        </div>
    );
}

export default Metronome;
