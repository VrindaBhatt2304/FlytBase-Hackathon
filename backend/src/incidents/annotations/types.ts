export type AnnotationPriority = 'low' | 'medium' | 'high';

export interface Annotation {
  id: string;
  incidentId: string;
  title: string;
  description: string;
  priority: AnnotationPriority;
  latitude: number;
  longitude: number;
  createdBy: string;
  createdAt: string;
}

export interface CreateAnnotationInput {
  title: string;
  description: string;
  priority: AnnotationPriority;
  latitude: number;
  longitude: number;
  createdBy: string;
}