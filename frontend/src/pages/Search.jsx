import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Speak from '../components/Speak';

function cleanVoiceQuery(raw) {
  return raw
    .trim()
    .replace(
      /^(tell me about|what is|what are|explain|search for|look up|find)\s+/i,
      ''
    )
    .replace(/[?.!]+$/, '')
    .trim();
}

export default function Search() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  // Voice search state
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef(null);

  // Text-to-Speech state
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stopAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
    setPaused(false);
  };

  const fetchTopic = async (rawTopic) => {
    const cleaned = cleanVoiceQuery(rawTopic);
    if (!cleaned) {
      setStatus('Type or speak a topic first.');
      return;
    }

    stopAudio();
    setLoading(true);
    setStatus(`Searching Wikipedia for "${cleaned}"…`);
    setResult(null);

    try {
      // Step 1: find the best page title. Step 2: fetch its summary.
      const found = await axios.get('https://en.wikipedia.org/w/api.php', {
        params: {
          action: 'query',
          list: 'search',
          srsearch: cleaned,
          format: 'json',
          origin: '*',
        },
      });

      const title = found.data?.query?.search?.[0]?.title;
      if (!title) {
        setStatus(`No article found for "${cleaned}". Try another topic.`);
        return;
      }

      const { data } = await axios.get(
        'https://en.wikipedia.org/api/rest_v1/page/summary/' +
          encodeURIComponent(title)
      );

      setResult(data);
      setStatus(`Result found: ${data.title}`);
    } catch {
      setStatus('Wikipedia could not be reached. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchTopic(query);
  };

  const startListening = () => {
    setVoiceError('');
    if (!SpeechRecognition) {
      setVoiceError(
        'Voice Search is not supported in this browser. Try Chrome or Edge, or type your topic.'
      );
      return;
    }

    try {
      stopAudio();
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setListening(true);
        setStatus('Listening… say something like "Tell me about Robotics".');
      };

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        const cleaned = cleanVoiceQuery(transcript);
        const finalQuery = cleaned || transcript;
        setQuery(finalQuery);
        setListening(false);
        if (finalQuery) {
          fetchTopic(finalQuery);
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError(
            'Microphone permission denied. Please allow microphone access in your browser settings.'
          );
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech detected. Click Start Listening and try again.');
        } else {
          setVoiceError(`Voice recognition error: ${event.error}.`);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setListening(false);
      setVoiceError('Could not start the microphone. Please check your device permissions.');
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
    setStatus('Stopped listening.');
  };

  const readAloud = () => {
    if (!result) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceError('Text-to-Speech is not supported in this browser.');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(`${result.title}. ${result.extract}`);
    utterance.rate = 0.95;
    utterance.onstart = () => {
      setSpeaking(true);
      setPaused(false);
    };
    utterance.onend = () => {
      setSpeaking(false);
      setPaused(false);
    };
    utterance.onerror = () => {
      setSpeaking(false);
      setPaused(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const pauseAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  };

  const resumeAudio = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    }
  };

  return (
    <section aria-labelledby="search-heading">
      <div className="vl-card">
        <h1 id="search-heading">Smart Voice &amp; Topic Search</h1>
        <p style={{ color: 'var(--muted)', marginTop: 0 }}>
          Type a topic or click the microphone and say, for example,{' '}
          <strong>&ldquo;Tell me about Robotics&rdquo;</strong>.
        </p>

        <form
          onSubmit={handleSubmit}
          style={{
            margin: '1rem 0 0',
            padding: 0,
            border: 'none',
            boxShadow: 'none',
            background: 'transparent',
          }}
        >
          <label htmlFor="topic-input">Educational Topic</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <input
              id="topic-input"
              type="text"
              placeholder="e.g., Robotics, Human Anatomy, Computer Networks"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ flex: '1 1 240px', margin: 0 }}
            />
            <button
              type="button"
              className="vl-btn vl-btn--secondary"
              onClick={listening ? stopListening : startListening}
              aria-pressed={listening}
              aria-label={listening ? 'Stop listening' : 'Start voice search'}
            >
              {listening ? '⏹ Stop Listening' : '🎤 Start Listening'}
            </button>
            <button type="submit" disabled={loading}>
              {loading ? 'Searching…' : 'Search'}
            </button>
          </div>
        </form>

        {listening && (
          <p
            role="status"
            aria-live="polite"
            style={{
              display: 'inline-block',
              marginTop: '0.75rem',
              padding: '0.35rem 0.85rem',
              borderRadius: '999px',
              background: 'var(--soft)',
              color: 'var(--act)',
              fontWeight: 700,
              border: '1px solid var(--accent)',
            }}
          >
            ● Listening for your voice…
          </p>
        )}

        {voiceError && (
          <p role="alert" style={{ color: '#9B1C31', fontWeight: 600, marginTop: '0.75rem' }}>
            {voiceError}
          </p>
        )}

        <p role="status" aria-live="polite" style={{ marginTop: '0.75rem', fontWeight: 600 }}>
          {status}
        </p>
      </div>

      {result && (
        <article aria-labelledby="result-title">
          <h2 id="result-title" style={{ marginTop: 0 }}>
            {result.title}
          </h2>
          <p>{result.extract}</p>

          <div
            role="group"
            aria-label="Audio playback controls"
            style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', margin: '1rem 0' }}
          >
            <button type="button" onClick={readAloud}>
              🔊 Read Aloud
            </button>
            <button
              type="button"
              className="vl-btn vl-btn--secondary"
              onClick={pauseAudio}
              disabled={!speaking || paused}
            >
              ⏸ Pause
            </button>
            <button
              type="button"
              className="vl-btn vl-btn--secondary"
              onClick={resumeAudio}
              disabled={!paused}
            >
              ▶ Resume
            </button>
            <button
              type="button"
              className="vl-btn vl-btn--secondary"
              onClick={stopAudio}
              disabled={!speaking && !paused}
            >
              ⏹ Stop Audio
            </button>
          </div>

          <Speak text={`${result.title}. ${result.extract}`} />

          {result.content_urls?.desktop?.page && (
            <p style={{ marginBottom: 0 }}>
              <a
                href={result.content_urls.desktop.page}
                target="_blank"
                rel="noreferrer"
              >
                Source: Wikipedia →
              </a>
            </p>
          )}
        </article>
      )}
    </section>
  );
}