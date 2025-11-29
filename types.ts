export enum WaveType {
  SQUARE = 'Square',
  SAWTOOTH = 'Sawtooth',
  TRIANGLE = 'Triangle',
  SINE = 'Sine'
}

export interface FourierTerm {
  frequency: number;
  amplitude: number;
  phase: number; // in radians
}

export interface TeacherState {
  loading: boolean;
  content: string;
}
