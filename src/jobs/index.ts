export interface BackgroundJob {
  name: string;
  run: () => Promise<void>;
}
