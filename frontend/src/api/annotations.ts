
import { config } from '../config';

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

export type CreateAnnotationInput = Omit<
  Annotation,
  'id' | 'incidentId' | 'createdAt'
>;

export async function getAnnotations(
  incidentId: string
): Promise<Annotation[]> {
  const response = await fetch(
    `${config.apiUrl}/api/incidents/${encodeURIComponent(incidentId)}/annotations`
  );

  if (!response.ok) {
    throw new Error(`Could not load annotations (${response.status})`);
  }

  const data: { annotations: Annotation[] } = await response.json();
  return data.annotations;
}

export async function createAnnotation(
  incidentId: string,
  input: CreateAnnotationInput
): Promise<Annotation> {
  const response = await fetch(
    `${config.apiUrl}/api/incidents/${encodeURIComponent(incidentId)}/annotations`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    }
  );

  if (!response.ok) {
    throw new Error(`Could not create annotation (${response.status})`);
  }

  const data: { annotation: Annotation } = await response.json();
  return data.annotation;
}
