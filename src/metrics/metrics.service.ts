import { Injectable } from '@nestjs/common';
import * as client from 'prom-client';

@Injectable()
export class MetricsService {
  private readonly registry = new client.Registry();

  constructor() {
    // CPU, memory, uptime, event loop, GC, etc.
    client.collectDefaultMetrics({ register: this.registry });
  }

  getContentType(): string {
    return this.registry.contentType;
  }

  getMetrics(): Promise<string> {
    return this.registry.metrics();
  }
}