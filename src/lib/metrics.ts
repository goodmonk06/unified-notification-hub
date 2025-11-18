import { Injectable } from '@nestjs/common';

interface MetricLabels {
  [key: string]: string | number;
}

interface CounterMetric {
  name: string;
  value: number;
  labels: MetricLabels;
  timestamp: Date;
}

interface HistogramMetric {
  name: string;
  value: number;
  labels: MetricLabels;
  timestamp: Date;
}

interface GaugeMetric {
  name: string;
  value: number;
  labels: MetricLabels;
  timestamp: Date;
}

/**
 * Simple in-memory metrics collector
 * In production, this would integrate with Prometheus, StatsD, or CloudWatch
 */
@Injectable()
export class MetricsService {
  private counters: Map<string, CounterMetric> = new Map();
  private histograms: HistogramMetric[] = [];
  private gauges: Map<string, GaugeMetric> = new Map();

  /**
   * Increment a counter metric
   */
  incrementCounter(name: string, labels: MetricLabels = {}, value: number = 1): void {
    const key = this.buildMetricKey(name, labels);
    const existing = this.counters.get(key);

    if (existing) {
      existing.value += value;
      existing.timestamp = new Date();
    } else {
      this.counters.set(key, {
        name,
        value,
        labels,
        timestamp: new Date(),
      });
    }
  }

  /**
   * Record a histogram value (for latency, size, etc.)
   */
  recordHistogram(name: string, value: number, labels: MetricLabels = {}): void {
    this.histograms.push({
      name,
      value,
      labels,
      timestamp: new Date(),
    });

    // Keep only last 10000 histogram values to prevent memory leak
    if (this.histograms.length > 10000) {
      this.histograms = this.histograms.slice(-10000);
    }
  }

  /**
   * Set a gauge value (for current state measurements)
   */
  setGauge(name: string, value: number, labels: MetricLabels = {}): void {
    const key = this.buildMetricKey(name, labels);
    this.gauges.set(key, {
      name,
      value,
      labels,
      timestamp: new Date(),
    });
  }

  /**
   * Measure execution time of a function
   */
  async measureAsync<T>(
    name: string,
    fn: () => Promise<T>,
    labels: MetricLabels = {},
  ): Promise<T> {
    const start = Date.now();
    try {
      const result = await fn();
      const duration = Date.now() - start;
      this.recordHistogram(`${name}_duration_ms`, duration, { ...labels, status: 'success' });
      return result;
    } catch (error) {
      const duration = Date.now() - start;
      this.recordHistogram(`${name}_duration_ms`, duration, { ...labels, status: 'error' });
      throw error;
    }
  }

  /**
   * Measure execution time of a synchronous function
   */
  measure<T>(name: string, fn: () => T, labels: MetricLabels = {}): T {
    const start = Date.now();
    try {
      const result = fn();
      const duration = Date.now() - start;
      this.recordHistogram(`${name}_duration_ms`, duration, { ...labels, status: 'success' });
      return result;
    } catch (error) {
      const duration = Date.now() - start;
      this.recordHistogram(`${name}_duration_ms`, duration, { ...labels, status: 'error' });
      throw error;
    }
  }

  /**
   * Get all metrics as a snapshot
   */
  getMetrics() {
    return {
      counters: Array.from(this.counters.values()),
      gauges: Array.from(this.gauges.values()),
      histograms: this.getHistogramSummaries(),
    };
  }

  /**
   * Get counter value by name
   */
  getCounter(name: string, labels: MetricLabels = {}): number {
    const key = this.buildMetricKey(name, labels);
    return this.counters.get(key)?.value || 0;
  }

  /**
   * Get gauge value by name
   */
  getGauge(name: string, labels: MetricLabels = {}): number {
    const key = this.buildMetricKey(name, labels);
    return this.gauges.get(key)?.value || 0;
  }

  /**
   * Reset all metrics (useful for testing)
   */
  reset(): void {
    this.counters.clear();
    this.gauges.clear();
    this.histograms = [];
  }

  /**
   * Build a unique key for a metric with labels
   */
  private buildMetricKey(name: string, labels: MetricLabels): string {
    const labelStr = Object.entries(labels)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}="${v}"`)
      .join(',');

    return labelStr ? `${name}{${labelStr}}` : name;
  }

  /**
   * Calculate histogram summaries (p50, p95, p99, avg)
   */
  private getHistogramSummaries() {
    const summaries: Record<string, any> = {};

    // Group histograms by name
    const grouped = new Map<string, number[]>();
    for (const hist of this.histograms) {
      const key = this.buildMetricKey(hist.name, hist.labels);
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(hist.value);
    }

    // Calculate percentiles for each group
    for (const [key, values] of grouped.entries()) {
      const sorted = values.sort((a, b) => a - b);
      const len = sorted.length;

      if (len > 0) {
        summaries[key] = {
          count: len,
          min: sorted[0],
          max: sorted[len - 1],
          avg: values.reduce((a, b) => a + b, 0) / len,
          p50: sorted[Math.floor(len * 0.5)],
          p95: sorted[Math.floor(len * 0.95)],
          p99: sorted[Math.floor(len * 0.99)],
        };
      }
    }

    return summaries;
  }
}

// Singleton instance for easy access
export const metrics = new MetricsService();
