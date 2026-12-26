import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { BASE, errorText } from '../services/api';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export default function Dashboard({ user }) {
  const isTeacher = user.role === 'teacher';

  const [lessons, setLessons] = useState([]);
  const [history, setHistory] = useState([]);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState('Loading lessons…');
  const [activeCategory, setActiveCategory] = useState('All');

  // Teacher Upload Learning Materials state (no camera scanning)
  const [uploadTab, setUploadTab] = useState('media'); // 'media' | 'image' | 'voice'
  const [imgTitle, setImgTitle] = useState('');
  const [imgSubject, setImgSubject] = useState('General');
  const [imgDesc, setImgDesc] = useState('');
  const [imgFile, setImgFile] = useState(null);
  const [imgPreview, setImgPreview] = useState('');

  // MediaRecorder voice recording state
  const [voiceTitle, setVoiceTitle] = useState('');
  const [voiceSubject, setVoiceSubject] = useState('General');
  const [voiceDesc, setVoiceDesc] = useState('');
  const [recState, setRecState] = useState('idle'); // 'idle' | 'recording' | 'paused' | 'recorded'
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);

  const load = async () => {
    try {
      const lessonRes = await api.get('/lessons');
      setLessons(Array.isArray(lessonRes.data) ? lessonRes.data : []);
      if (!isTeacher) {
        const histRes = await api.get('/students/history');
        setHistory(Array.isArray(histRes.data) ? histRes.data : []);
      }
      setMessage('');
    } catch (e) {
      setMessage(errorText(e));
    }
  };

  useEffect(() => {
    load();
    return () => {
      stopStream();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      if (imgPreview) URL.revokeObjectURL(imgPreview);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const save = async (e) => {
    e.preventDefault();
    const form = e.target;
    const data = new FormData(form);
    setMessage('Saving…');
    try {
      if (editing) {
        await api.put(`/lessons/${editing._id}`, Object.fromEntries(data));
      } else {
        await api.post('/lessons', data);
      }
      form.reset();
      setEditing(null);
      await load();
      setMessage('Lesson saved.');
    } catch (err) {
      setMessage(errorText(err));
    }
  };

  const handleImageFileChange = (e) => {
    const file = e.target.files?.[0];
    if (imgPreview) URL.revokeObjectURL(imgPreview);
    if (!file) {
      setImgFile(null);
      setImgPreview('');
      return;
    }
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setMessage('Please choose a JPG, JPEG, or PNG image.');
      e.target.value = '';
      return;
    }
    setImgFile(file);
    setImgPreview(URL.createObjectURL(file));
  };

  const uploadImageMaterial = async (e) => {
    e.preventDefault();
    if (!imgFile) return setMessage('Select a JPG, JPEG, or PNG image first.');
    setMessage('Uploading image material…');
    try {
      const fd = new FormData();
      fd.append('title', imgTitle.trim());
      fd.append('subject', imgSubject.trim() || 'General');
      fd.append('description', imgDesc.trim());
      fd.append('mediaType', 'image');
      fd.append('media', imgFile);

      // Uses existing /lessons multipart endpoint; adjust if your backend has /materials
      await api.post('/lessons', fd);
      setImgTitle('');
      setImgSubject('General');
      setImgDesc('');
      setImgFile(null);
      if (imgPreview) URL.revokeObjectURL(imgPreview);
      setImgPreview('');
      await load();
      setMessage('Image learning material uploaded.');
    } catch (err) {
      setMessage(errorText(err));
    }
  };

  const startRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        return setMessage('Audio recording is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        setRecState('recorded');
        stopStream();
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecState('recording');
      setMessage('Recording voice lesson…');
    } catch {
      setMessage('Microphone permission denied or unavailable.');
    }
  };

  const pauseRecording = () => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.pause();
      setRecState('paused');
      setMessage('Recording paused.');
    }
  };

  const resumeRecording = () => {
    if (recorderRef.current?.state === 'paused') {
      recorderRef.current.resume();
      setRecState('recording');
      setMessage('Recording resumed.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const discardRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioBlob(null);
    setAudioUrl('');
    setRecState('idle');
    setMessage('Recording discarded. Ready to record again.');
  };

  const uploadVoiceLesson = async (e) => {
    e.preventDefault();
    if (!audioBlob) return setMessage('Record and stop an audio clip before uploading.');
    setMessage('Uploading voice recording…');
    try {
      const ext = audioBlob.type.includes('mp4') ? 'mp4' : 'webm';
      const file = new File([audioBlob], `voice-lesson.${ext}`, { type: audioBlob.type });
      const fd = new FormData();
      fd.append('title', voiceTitle.trim());
      fd.append('subject', voiceSubject.trim() || 'General');
      fd.append('description', voiceDesc.trim() || 'Recorded voice lesson');
      fd.append('mediaType', 'audio');
      fd.append('media', file);

      await api.post('/lessons', fd);
      setVoiceTitle('');
      setVoiceSubject('General');
      setVoiceDesc('');
      discardRecording();
      await load();
      setMessage('Voice recording uploaded.');
    } catch (err) {
      setMessage(errorText(err));
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this lesson?')) return;
    try {
      await api.delete(`/lessons/${id}`);
      await load();
      setMessage('Lesson deleted.');
    } catch (err) {
      setMessage(errorText(err));
    }
  };

  const track = (lessonId) => (e) => {
    if (!isTeacher) {
      api.post('/students/history', { lessonId, progress: e.target.currentTime }).catch(() => {});
    }
  };

  const categories = useMemo(() => {
    const set = new Set(lessons.map((l) => l.subject).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [lessons]);

  const filteredLessons = useMemo(() => {
    if (activeCategory === 'All') return lessons;
    return lessons.filter((l) => l.subject === activeCategory);
  }, [lessons, activeCategory]);

  const continueLearning = useMemo(
    () => history.filter((h) => h.lessonId && (h.listeningProgress || 0) > 0).slice(0, 3),
    [history]
  );

  const completedCount = useMemo(
    () => history.filter((h) => h.completed || (h.listeningProgress || 0) >= 90).length,
    [history]
  );

  const recentLessons = useMemo(() => lessons.slice(0, 4), [lessons]);

  return (
    <section aria-labelledby="dash-heading">
      {/* Header & Role Indicator */}
      <article className="vl-card" style={{ marginTop: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.75rem', alignItems: 'center' }}>
          <div>
            <h1 id="dash-heading" style={{ margin: 0 }}>Welcome, {user.name}</h1>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--muted)' }}>
              {isTeacher
                ? 'Manage your curriculum, upload textbook images, and record voice lessons.'
                : 'Explore audio lessons, search topics by voice, and track your learning journey.'}
            </p>
          </div>
          <span className="vl-role-badge">
            {isTeacher ? 'Teacher Dashboard' : 'Student Dashboard'}
          </span>
        </div>

        {!isTeacher && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
            <Link to="/search" className="vl-btn" style={{ textDecoration: 'none', padding: '0.65rem 1rem', borderRadius: '12px' }}>
              🎤 Voice Search
            </Link>
            <Link to="/vision" className="vl-btn vl-btn--secondary" style={{ textDecoration: 'none', padding: '0.65rem 1rem', borderRadius: '12px' }}>
              📖 AI Reading Assistant
            </Link>
          </div>
        )}

        {message && (
          <p role="status" aria-live="polite" style={{ margin: '0.85rem 0 0', fontWeight: 600 }}>
            {message}
          </p>
        )}
      </article>

      {/* Student Learning Journey & Progress */}
      {!isTeacher && (
        <article aria-labelledby="journey-heading">
          <h2 id="journey-heading" style={{ marginTop: 0 }}>Learning Journey</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
            <div style={{ background: 'var(--bg)', padding: '0.9rem', borderRadius: '14px', border: '1px solid var(--border)' }}>
              <strong>{lessons.length}</strong>
              <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Available Lessons</div>
            </div>
            <div style={{ background: 'var(--bg)', padding: '0.9rem', borderRadius: '14px', border: '1px solid var(--border)' }}>
              <strong>{history.length}</strong>
              <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Learning Progress</div>
            </div>
            <div style={{ background: 'var(--bg)', padding: '0.9rem', borderRadius: '14px', border: '1px solid var(--border)' }}>
              <strong>{completedCount}</strong>
              <div style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Completed Lessons</div>
            </div>
          </div>

          {continueLearning.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h3 style={{ marginBottom: '0.4rem' }}>Continue Learning</h3>
              <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                {continueLearning.map((h) => (
                  <li key={h._id}>
                    <a href={`#l${h.lessonId._id}`}>{h.lessonId.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {recentLessons.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <h3 style={{ marginBottom: '0.4rem' }}>Recently Uploaded Lessons</h3>
              <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
                {recentLessons.map((l) => (
                  <li key={l._id}>
                    <a href={`#l${l._id}`}>{l.title}</a> — <span>{l.subject}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      )}

      {/* Teacher Upload Learning Materials (Camera scan removed) */}
      {isTeacher && (
        <section aria-labelledby="upload-heading">
          <div className="vl-card">
            <h2 id="upload-heading" style={{ marginTop: 0 }}>Upload Learning Materials</h2>
            <div role="tablist" aria-label="Upload type" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
              <button
                type="button"
                role="tab"
                aria-selected={uploadTab === 'media'}
                className={uploadTab === 'media' ? '' : 'vl-btn--secondary'}
                onClick={() => setUploadTab('media')}
              >
                {editing ? 'Edit Lesson' : 'Audio / Video Lesson'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={uploadTab === 'image'}
                className={uploadTab === 'image' ? '' : 'vl-btn--secondary'}
                onClick={() => { setEditing(null); setUploadTab('image'); }}
              >
                Upload Image (JPG/PNG)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={uploadTab === 'voice'}
                className={uploadTab === 'voice' ? '' : 'vl-btn--secondary'}
                onClick={() => { setEditing(null); setUploadTab('voice'); }}
              >
                Record Voice Lesson
              </button>
            </div>

            {uploadTab === 'media' && (
              <form key={editing?._id || 'new'} onSubmit={save} style={{ margin: 0, padding: 0, border: 'none', boxShadow: 'none' }}>
                {['title', 'subject', 'description'].map((f) => (
                  <label key={f}>
                    {f[0].toUpperCase() + f.slice(1)}
                    <input name={f} defaultValue={editing?.[f] || ''} required />
                  </label>
                ))}
                {!editing && (
                  <label>
                    Audio or video file
                    <input type="file" name="media" accept="audio/*,video/*" required />
                  </label>
                )}
                <button type="submit">Save lesson</button>
                {editing && (
                  <button type="button" className="vl-btn--secondary" onClick={() => setEditing(null)}>
                    Cancel
                  </button>
                )}
              </form>
            )}

            {uploadTab === 'image' && (
              <form onSubmit={uploadImageMaterial} style={{ margin: 0, padding: 0, border: 'none', boxShadow: 'none' }}>
                <label>
                  Image Title (textbook page, diagram, chart)
                  <input value={imgTitle} onChange={(e) => setImgTitle(e.target.value)} required />
                </label>
                <label>
                  Subject
                  <input value={imgSubject} onChange={(e) => setImgSubject(e.target.value)} required />
                </label>
                <label>
                  Description
                  <input value={imgDesc} onChange={(e) => setImgDesc(e.target.value)} required />
                </label>
                <label>
                  Image File (JPG, JPEG, PNG)
                  <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={handleImageFileChange} required />
                </label>
                {imgPreview && (
                  <img
                    src={imgPreview}
                    alt={imgTitle || 'Uploaded material preview'}
                    style={{ maxWidth: '320px', borderRadius: '12px', display: 'block', margin: '0.75rem 0' }}
                  />
                )}
                <button type="submit">Upload Image Material</button>
              </form>
            )}

            {uploadTab === 'voice' && (
              <form onSubmit={uploadVoiceLesson} style={{ margin: 0, padding: 0, border: 'none', boxShadow: 'none' }}>
                <label>
                  Lesson Title
                  <input value={voiceTitle} onChange={(e) => setVoiceTitle(e.target.value)} required />
                </label>
                <label>
                  Subject
                  <input value={voiceSubject} onChange={(e) => setVoiceSubject(e.target.value)} required />
                </label>
                <label>
                  Notes / Description
                  <input value={voiceDesc} onChange={(e) => setVoiceDesc(e.target.value)} />
                </label>

                <div role="group" aria-label="Voice recorder controls" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', margin: '0.75rem 0' }}>
                  <button type="button" onClick={startRecording} disabled={recState === 'recording' || recState === 'paused'}>
                    🎙 Start Recording
                  </button>
                  <button type="button" className="vl-btn--secondary" onClick={pauseRecording} disabled={recState !== 'recording'}>
                    ⏸ Pause
                  </button>
                  <button type="button" className="vl-btn--secondary" onClick={resumeRecording} disabled={recState !== 'paused'}>
                    ▶ Resume
                  </button>
                  <button type="button" className="vl-btn--secondary" onClick={stopRecording} disabled={recState !== 'recording' && recState !== 'paused'}>
                    ⏹ Stop
                  </button>
                  {audioBlob && (
                    <button type="button" className="vl-btn--secondary" onClick={discardRecording}>
                      🗑 Delete &amp; Re-record
                    </button>
                  )}
                </div>

                {audioUrl && (
                  <div style={{ margin: '0.75rem 0' }}>
                    <audio controls src={audioUrl} aria-label="Preview recorded voice lesson" />
                  </div>
                )}

                <button type="submit" disabled={!audioBlob}>
                  Upload Voice Recording
                </button>
              </form>
            )}
          </div>
        </section>
      )}

      {/* Listening History */}
      {!isTeacher && history.length > 0 && (
        <article>
          <h2 style={{ marginTop: 0 }}>Listening History</h2>
          <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
            {history.slice(0, 5).map(
              (h) =>
                h.lessonId && (
                  <li key={h._id}>
                    <a href={`#l${h.lessonId._id}`}>{h.lessonId.title}</a>
                  </li>
                )
            )}
          </ul>
        </article>
      )}

      {/* Subject Categories & Lessons List */}
      <section aria-labelledby="lessons-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
          <h2 id="lessons-heading" style={{ margin: 0 }}>
            {filteredLessons.length} {isTeacher ? 'uploaded materials' : 'available lessons'}
          </h2>
          <div role="group" aria-label="Filter by subject category" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className="vl-chip-btn"
                aria-pressed={activeCategory === cat}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredLessons.map((l) => {
          const isImage = l.mediaType === 'image';
          const MediaTag = l.mediaType === 'video' ? 'video' : 'audio';
          const start = history.find((h) => h.lessonId?._id === l._id)?.listeningProgress || 0;

          return (
            <article key={l._id} id={`l${l._id}`}>
              <h3 style={{ marginTop: 0 }}>{l.title}</h3>
              <p>
                <strong>{l.subject}</strong>: {l.description}
              </p>

              {isImage ? (
                <img
                  src={BASE + l.mediaUrl}
                  alt={l.title}
                  style={{ maxWidth: '100%', maxHeight: '360px', borderRadius: '12px', objectFit: 'contain' }}
                />
              ) : (
                <>
                  <MediaTag
                    controls
                    preload="metadata"
                    src={BASE + l.mediaUrl}
                    aria-label={l.title}
                    onLoadedMetadata={(e) => {
                      e.target.currentTime = start;
                    }}
                    onPause={track(l._id)}
                  />
                  <label>
                    Speed
                    <select
                      defaultValue="1"
                      onChange={(e) => {
                        const mediaEl = e.target.closest('article')?.querySelector('audio,video');
                        if (mediaEl) mediaEl.playbackRate = Number(e.target.value);
                      }}
                    >
                      {SPEEDS.map((s) => (
                        <option key={s} value={s}>
                          {s}×
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              {isTeacher && (
                <div style={{ marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(l);
                      setUploadTab('media');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Edit
                  </button>
                  <button type="button" className="vl-btn--secondary" onClick={() => remove(l._id)}>
                    Delete
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </section>
  );
}