export interface PorcelainWare {
  id: string;
  name: string;
  chineseName: string;
  kiln: string; // e.g. "Ru Ware (汝窑)", "Guan Ware (官窑)", etc.
  description: string;
  historicalSignificance: string;
  aiInterpretation: string;
  color: string; // CSS hex or three.js hex
  emissiveColor?: string;
  roughness: number;
  metalness: number;
  crackleIntensity: number;
  modelType: 'pear_vase' | 'censer' | 'lobed_bottle' | 'lotus_bowl' | 'splashed_basin';
  year: string;
  dimensions: string;
}

export interface InteractionMetrics {
  contourActivity: number;     // 0 to 1, amount of motion/contour detected
  handHeight: number;          // 0 to 1, height of hands (higher raise hand -> deeper glaze)
  swipeDirection: 'left' | 'right' | 'none';
  swipeVelocity: number;       // velocity of hand swipe
  bodyPresence: boolean;       // whether human body is detected and steady
  hologramHealth: number;      // 0 to 1, 1 is fully integrated, 0 is fully disintegrated to particles
  glazeDepth: number;          // 0 to 1, glaze thickness/saturation
  particleCohesion: number;    // 0 to 1, 1 is orderly aggregated, 0 is scattered
}

export interface InteractiveMode {
  useWebcam: boolean;
  simulationActive: boolean;
}
