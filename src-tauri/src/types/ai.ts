
export type EquityCurves = {
  t: number[];
  curves: Record<string, number[]>;
  metrics?: Record<string, any> | null;
};
