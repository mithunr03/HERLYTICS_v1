import { scrubSentryEvent } from './error-tracking.service';
import { MetricsService } from './metrics.service';

describe('Observability', () => {
  it('scrubs PII, cookies, auth headers, and request bodies from Sentry events', () => {
    const scrubbed = scrubSentryEvent({
      request: {
        url: '/v1/assessment/submit',
        data: { weightKg: 70, bloodGlucoseMetabolic: 'prediabetes' },
        cookies: { herlytics_refresh_token: 'secret-cookie' },
        headers: {
          authorization: 'Bearer secret-jwt',
          cookie: 'herlytics_refresh_token=secret-cookie',
          'user-agent': 'Mozilla',
        },
      },
      user: {
        id: 'user-1',
        email: 'maya@example.com',
        ip_address: '127.0.0.1',
      },
    } as any);

    expect(scrubbed.request?.data).toBeUndefined();
    expect(scrubbed.request?.cookies).toBeUndefined();
    expect(scrubbed.request?.headers?.authorization).toBeUndefined();
    expect(scrubbed.request?.headers?.cookie).toBeUndefined();
    expect(scrubbed.user?.email).toBeUndefined();
    expect(scrubbed.user?.ip_address).toBeUndefined();
    expect(scrubbed.user?.id).toBe('user-1');
  });

  it('formats Prometheus metrics with request counters and uptime', () => {
    const metrics = new MetricsService();
    metrics.recordRequest('GET', '/v1/health', 200, 4.5);
    const text = metrics.toPrometheusText();

    expect(text).toContain('herlytics_process_uptime_seconds');
    expect(text).toContain(
      'herlytics_http_requests_total{method="GET",path="/v1/health",status="200"} 1',
    );
  });
});
