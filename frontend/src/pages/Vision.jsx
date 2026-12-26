import { useEffect, useRef, useState } from 'react';
import api, { errorText } from '../services/api';
import Speak from '../components/Speak';

export default function Vision() {
  const video = useRef(null);
  const [stream, setStream] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (stream && video.current) {
      video.current.srcObject = stream;
    }
    return () => {
      stream?.getTracks().forEach((t) => t.stop()); // turn camera off
    };
  }, [stream]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [previewUrl]);

  const read = async (image) => {
    if (!image) return;

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(image));

    const form = new FormData();
    form.append('image', image, image.name || 'photo.jpg');

    setText('');
    setLoading(true);
    setStatus('Reading the image. This can take a while.');

    try {
      const { data } = await api.post('/ai/ocr', form);
      const extracted = data?.text || '';
      setText(extracted);
      setStatus(
        extracted
          ? 'Text found. Press Play to hear it.'
          : 'No text found. Try a clearer image.'
      );

      if (extracted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(extracted));
      }
    } catch (e) {
      setStatus(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  const openCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      setStream(mediaStream);
      setStatus('Camera ready. Point at text and capture.');
    } catch {
      setStatus('Camera unavailable. Allow camera access or upload an image.');
    }
  };

  const capture = () => {
    if (!video.current) return;
    const c = document.createElement('canvas');
    c.width = video.current.videoWidth;
    c.height = video.current.videoHeight;
    c.getContext('2d').drawImage(video.current, 0, 0);
    c.toBlob(read, 'image/jpeg');
  };

  return (
    <section aria-labelledby="vision-heading">
      <div className="vl-card" style={{ marginTop: 0 }}>
        <span className="vl-role-badge" style={{ marginBottom: '0.5rem' }}>
          AI Vision Assistant
        </span>
        <h1 id="vision-heading" style={{ margin: '0.25rem 0 0.4rem' }}>
          Read an image aloud
        </h1>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          Upload a textbook photo or use your camera to extract visible text and listen with speech.
        </p>

        <label htmlFor="vision-upload" style={{ marginTop: '1.1rem' }}>
          Upload a JPG or PNG
          <input
            id="vision-upload"
            type="file"
            accept="image/jpeg,image/png"
            disabled={loading}
            onChange={(e) => read(e.target.files?.[0])}
          />
        </label>

        <div style={{ marginTop: '0.75rem' }}>
          {stream ? (
            <>
              <video
                ref={video}
                autoPlay
                playsInline
                muted
                aria-label="Camera preview"
                style={{ maxHeight: '340px', objectFit: 'cover', marginBottom: '0.6rem' }}
              />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                <button type="button" onClick={capture} disabled={loading}>
                  Capture and read
                </button>
                <button
                  type="button"
                  className="vl-btn--secondary"
                  onClick={() => setStream(null)}
                >
                  Close camera
                </button>
              </div>
            </>
          ) : (
            <button type="button" onClick={openCamera} disabled={loading}>
              Open camera
            </button>
          )}
        </div>

        {previewUrl && (
          <div style={{ marginTop: '1rem' }}>
            <img
              src={previewUrl}
              alt="Selected image for OCR"
              style={{
                maxWidth: '100%',
                maxHeight: '280px',
                borderRadius: '12px',
                border: '1px solid var(--border)',
                objectFit: 'contain',
              }}
            />
          </div>
        )}

        <p role="status" aria-live="polite" style={{ marginTop: '0.9rem', fontWeight: 600 }}>
          {status}
        </p>
      </div>

      {text && (
        <article aria-labelledby="extracted-heading">
          <h2 id="extracted-heading" style={{ marginTop: 0 }}>
            Extracted Text
          </h2>
          <p>{text}</p>
          <Speak text={text} />
        </article>
      )}
    </section>
  );
}