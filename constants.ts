import { WaveType, FourierTerm } from './types';

// Returns the series of terms based on the selected wave type and number of terms (N)
export const getFourierData = (type: WaveType, N: number): FourierTerm[] => {
  const terms: FourierTerm[] = [];
  const SCALE = 100; // Visual amplitude scale

  for (let i = 0; i < N; i++) {
    const n = i + 1; // 1-based index

    if (type === WaveType.SQUARE) {
      // Square wave: only odd harmonics (1, 3, 5...), amplitude ~ 4/(pi*n)
      const k = 2 * i + 1; // odd numbers: 1, 3, 5...
      terms.push({
        frequency: k,
        amplitude: (4 / (Math.PI * k)) * SCALE,
        phase: 0
      });
    } else if (type === WaveType.SAWTOOTH) {
      // Sawtooth: all harmonics, amplitude ~ 2/(pi*n)
      // Series for x/pi on [-pi, pi] is 2/pi * sum((-1)^(n+1)/n * sin(nx))
      // This creates a ramp UP from -1 to 1.
      terms.push({
        frequency: n,
        amplitude: (2 / (Math.PI * n)) * SCALE,
        phase: n % 2 === 0 ? Math.PI : 0 // (-1)^(n+1) -> n=1 (+), n=2 (-)
      });
    } else if (type === WaveType.TRIANGLE) {
      // Triangle: odd harmonics, amplitude ~ 8/(pi^2 * n^2), alternating signs
      const k = 2 * i + 1;
      terms.push({
        frequency: k,
        amplitude: (8 / (Math.PI * Math.PI * k * k)) * SCALE,
        phase: i % 2 === 0 ? 0 : Math.PI // Alternate signs every other odd term
      });
    } else if (type === WaveType.SINE) {
      if (i === 0) {
        terms.push({ frequency: 1, amplitude: SCALE, phase: 0 });
      }
    }
  }
  return terms;
};

// Returns the Y value of the "Perfect" target waveform at a given angle
export const getIdealWaveform = (type: WaveType, angle: number): number => {
  const SCALE = 100;
  // Normalize angle to [-PI, PI] for easier math
  // We use a helper to wrap properly
  const twoPi = 2 * Math.PI;
  const wrapped = (angle % twoPi + twoPi) % twoPi; // [0, 2PI]
  const t = wrapped > Math.PI ? wrapped - twoPi : wrapped; // [-PI, PI]

  switch (type) {
    case WaveType.SQUARE:
      // Sign of sin(t) gives +1 or -1
      // We check slightly offset to avoid flickering exactly on the edge if desired,
      // but standard sign works.
      return Math.sign(Math.sin(angle)) * SCALE;
    
    case WaveType.SAWTOOTH:
      // Our Fourier series generates a ramp from -1 to 1 over [-PI, PI]
      // Formula: f(t) = t / PI
      return (t / Math.PI) * SCALE;

    case WaveType.TRIANGLE:
      // Triangle wave varies linearly between peaks
      // It follows arcsin(sin(t)) roughly, normalized
      // 2/PI * arcsin(sin(t)) gives triangle from -1 to 1
      return (2 / Math.PI) * Math.asin(Math.sin(angle)) * SCALE;

    case WaveType.SINE:
      return Math.sin(angle) * SCALE;
      
    default:
      return 0;
  }
};

export const COLORS = {
  primary: '#22d3ee', // Cyan 400
  secondary: '#f472b6', // Pink 400
  accent: '#fbbf24', // Amber 400
  background: '#0f172a', // Slate 900
  grid: '#1e293b', // Slate 800
  ideal: 'rgba(255, 255, 255, 0.3)', // Faint white for ideal wave
  gibbs: '#ef4444', // Red for Gibbs overshoot highlight
};