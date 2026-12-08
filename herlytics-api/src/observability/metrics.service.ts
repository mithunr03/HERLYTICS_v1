import { Injectable } from '@nestjs/common';

interface RouteMetric {
  count: number;
  durationMsSum: number;
}

@Injectable()
export class MetricsService {
  private readonly routes = new Map<string, RouteMetric>();

  recordRequest(method: string, path: string, status: number, durationMs: number) {
    const cleanPath = path.split('?')[0];
    const key = `${method}|${cleanPath}|${status}`;
    const existing = this.routes.get(key) ?? { count: 0, durationMsSum: 0 };
    existing.count += 1;
    existing.durationMsSum += durationMs;
    this.routes.set(key, existing);
  }

  toPrometheusText(): string {
    const lines: string[] = [
      '# HELP herlytics_process_uptime_seconds Process uptime in seconds',
      '# TYPE herlytics_process_uptime_seconds gauge',
      `herlytics_process_uptime_seconds ${Math.floor(process.uptime())}`,
      '# HELP herlytics_process_resident_memory_bytes Resident set size in bytes',
      '# TYPE herlytics_process_resident_memory_bytes gauge',
      `herlytics_process_resident_memory_bytes ${process.memoryUsage().rss}`,
      '# HELP herlytics_http_requests_total Total HTTP requests handled',
      '# TYPE herlytics_http_requests_total counter',
    ];

    for (const [key, metric] of this.routes.entries()) {
      const [method, path, status] = key.split('|');
      lines.push(
        `herlytics_http_requests_total{method="${method}",path="${path}",status="${status}"} ${metric.count}`,
      );
    }

    lines.push(
      '# HELP herlytics_http_request_duration_ms_sum Total HTTP request duration in ms',
      '# TYPE herlytics_http_request_duration_ms_sum counter',
    );
    for (const [key, metric] of this.routes.entries()) {
      const [method, path, status] = key.split('|');
      lines.push(
        `herlytics_http_request_duration_ms_sum{method="${method}",path="${path}",status="${status}"} ${metric.durationMsSum.toFixed(2)}`,
      );
    }

    return `${lines.join('\n')}\n`;
  }
}
