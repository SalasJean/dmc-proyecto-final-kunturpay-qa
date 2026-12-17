import { useEffect, useRef, useState } from 'react';

function shuffleDigits(prev?: string[]): string[] {
  const digits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  for (let attempt = 0; attempt < 5; attempt++) {
    const arr = [...digits];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    if (!prev || arr.join('') !== prev.join('')) return arr;
  }
  return digits.reverse();
}

interface RandomKeypadProps {
  pin: string;
  onChange: (nextPin: string) => void;
  inactivitySeconds?: number;
}

/**
 * HU-00B / RF-08: Teclado numerico aleatorio en cada ingreso con reorganizacion automatica
 * tras 2 minutos (120s) de inactividad (incluye manejo visibilitychange para Safari iOS).
 */
export function RandomKeypad({ pin, onChange, inactivitySeconds = 120 }: RandomKeypadProps) {
  const [digits, setDigits] = useState<string[]>(() => shuffleDigits());
  const [secondsLeft, setSecondsLeft] = useState<number>(inactivitySeconds);
  const [reshuffleCount, setReshuffleCount] = useState<number>(0);
  const lastActivityRef = useRef<number>(Date.now());

  const triggerReshuffle = () => {
    setDigits((prev) => shuffleDigits(prev));
    setReshuffleCount((c) => c + 1);
    onChange(''); // Limpia digitos parciales tras reorganizar por seguridad (HYP-07)
    lastActivityRef.current = Date.now();
    setSecondsLeft(inactivitySeconds);
  };

  useEffect(() => {
    const checkInactivity = () => {
      const elapsed = Math.floor((Date.now() - lastActivityRef.current) / 1000);
      const remaining = Math.max(0, inactivitySeconds - elapsed);
      setSecondsLeft(remaining);
      if (elapsed >= inactivitySeconds) {
        triggerReshuffle();
      }
    };

    const interval = window.setInterval(checkInactivity, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkInactivity();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [inactivitySeconds]);

  const handleDigit = (d: string) => {
    lastActivityRef.current = Date.now();
    setSecondsLeft(inactivitySeconds);
    if (pin.length < 6) onChange(pin + d);
  };

  const handleBackspace = () => {
    lastActivityRef.current = Date.now();
    setSecondsLeft(inactivitySeconds);
    onChange(pin.slice(0, -1));
  };

  return (
    <div data-testid="random-keypad" data-order={digits.join('')} data-reshuffles={reshuffleCount}>
      <div className="pin-dots" aria-label="Clave de 6 digitos">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <span key={idx} className={`pin-dot ${idx < pin.length ? 'filled' : ''}`} />
        ))}
      </div>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#a5b4fc', marginBottom: 4 }}
      >
        <span>Teclado seguro aleatorio</span>
        <span data-testid="keypad-timer">Reorganiza en {secondsLeft}s</span>
      </div>
      <div className="keypad-grid">
        {digits.slice(0, 9).map((d) => (
          <button
            key={d}
            type="button"
            className="keypad-btn"
            data-testid={`keypad-digit-${d}`}
            onClick={() => handleDigit(d)}
          >
            {d}
          </button>
        ))}
        <button type="button" className="keypad-btn" data-testid="keypad-clear" onClick={() => onChange('')}>
          C
        </button>
        <button
          type="button"
          className="keypad-btn"
          data-testid={`keypad-digit-${digits[9]}`}
          onClick={() => handleDigit(digits[9])}
        >
          {digits[9]}
        </button>
        <button type="button" className="keypad-btn" data-testid="keypad-backspace" onClick={handleBackspace}>
          ⌫
        </button>
      </div>
    </div>
  );
}
