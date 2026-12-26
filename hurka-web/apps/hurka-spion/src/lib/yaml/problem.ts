export type Path = readonly (string | number)[];

export interface Problem {
  message: string;
  path: Path;
  line: number | null;
}
