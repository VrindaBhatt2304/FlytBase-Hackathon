
import { randomUUID } from 'node:crypto';
import type {
  Annotation,
  CreateAnnotationInput,
} from './types.js';

export class AnnotationStore {
  private annotations = new Map<string, Annotation[]>();

  create(
    incidentId: string,
    input: CreateAnnotationInput
  ): Annotation {
    const annotation: Annotation = {
      id: randomUUID(),
      incidentId,
      ...input,
      createdAt: new Date().toISOString(),
    };

    const existing = this.annotations.get(incidentId) ?? [];
    existing.push(annotation);
    this.annotations.set(incidentId, existing);

    return annotation;
  }

  list(incidentId: string): Annotation[] {
    return [...(this.annotations.get(incidentId) ?? [])];
  }
}
