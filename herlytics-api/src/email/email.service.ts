import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(private readonly configService: ConfigService) {}

  private async sendEmail(params: {
    to: string;
    subject: string;
    html: string;
    templateName: string;
  }): Promise<void> {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    const from = this.configService.get<string>(
      'EMAIL_FROM',
      'HerLytics <no-reply@herlytics.app>',
    );

    if (!apiKey || apiKey.startsWith('re_replace_with')) {
      this.logger.log(
        `Email delivery skipped (RESEND_API_KEY not configured) for template=${params.templateName}`,
      );
      return;
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      this.logger.warn(
        `Resend API returned status ${res.status} for template=${params.templateName}`,
      );
    }
  }

  async sendVerificationEmail(to: string, token: string): Promise<void> {
    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:5173',
    );
    const verifyLink = `${frontendUrl}/verify-email?token=${encodeURIComponent(token)}`;

    await this.sendEmail({
      to,
      subject: 'Verify your HerLytics email address',
      templateName: 'email_verification',
      html: `<p>Welcome to HerLytics.</p><p>Please verify your email address by opening the link below (valid for 24 hours):</p><p><a href="${verifyLink}">Verify Email</a></p>`,
    });
  }

  async sendPasswordResetEmail(to: string, token: string): Promise<void> {
    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:5173',
    );
    const resetLink = `${frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;

    await this.sendEmail({
      to,
      subject: 'Reset your HerLytics password',
      templateName: 'password_reset',
      html: `<p>We received a request to reset your HerLytics password.</p><p>Use the link below within 1 hour to set a new password:</p><p><a href="${resetLink}">Reset Password</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
    });
  }
}
