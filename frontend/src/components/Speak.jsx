import { useEffect } from 'react';
export default function Speak({ text }) {
  const synth = window.speechSynthesis;
  useEffect(() => () => synth?.cancel(), [text]);
  if (!synth) return <p>Text-to-speech is not supported in this browser.</p>;
  const play = () => { synth.cancel(); synth.speak(new SpeechSynthesisUtterance(text)); };
  return (
    <div role="group" aria-label="Read aloud">
      <button onClick={play}>Play</button>
      <button onClick={() => synth.pause()}>Pause</button>
      <button onClick={() => synth.resume()}>Resume</button>
      <button onClick={() => synth.cancel()}>Stop</button>
    </div>
  );
}
