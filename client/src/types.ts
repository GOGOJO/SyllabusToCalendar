export interface ExtractedEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  datetime?: string;
  description?: string;
  raw?: string;
}

export interface CourseEvents {
  courseName: string;
  events: ExtractedEvent[];
}

export interface SyncResult {
  created: number;
  errors: string[];
}
