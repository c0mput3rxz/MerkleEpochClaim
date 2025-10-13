import { NextRequest } from 'next/server';
import { prisma } from './prisma';

// Rate limiting storage
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export interface SecurityConfig {
  maxRequestsPerHour: number;
  maxRequestsPerMinute: number;
  requireApiKey: boolean;
  allowedOrigins: string[];
}

const defaultConfig: SecurityConfig = {
  maxRequestsPerHour: 1000,
  maxRequestsPerMinute: 100,
  requireApiKey: false, // Set to true in production
  allowedOrigins: ['http://localhost:3000', 'https://yourdomain.com'],
};

export class ApiSecurity {
  private config: SecurityConfig;

  constructor(config: Partial<SecurityConfig> = {}) {
    this.config = { ...defaultConfig, ...config };
  }

  /**
   * Check if request is within rate limits
   */
  async checkRateLimit(identifier: string): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    const now = Date.now();
    const minuteWindow = 60 * 1000; // 1 minute
    const hourWindow = 60 * 60 * 1000; // 1 hour

    // Get or create rate limit data
    const rateLimitData = rateLimitStore.get(identifier) || { count: 0, resetTime: now + hourWindow };
    
    // Reset if window has passed
    if (now > rateLimitData.resetTime) {
      rateLimitData.count = 0;
      rateLimitData.resetTime = now + hourWindow;
    }

    // Check limits
    const isAllowed = rateLimitData.count < this.config.maxRequestsPerHour;
    
    if (isAllowed) {
      rateLimitData.count++;
      rateLimitStore.set(identifier, rateLimitData);
    }

    return {
      allowed: isAllowed,
      remaining: Math.max(0, this.config.maxRequestsPerHour - rateLimitData.count),
      resetTime: rateLimitData.resetTime,
    };
  }

  /**
   * Validate API key if required
   */
  async validateApiKey(apiKey: string | null): Promise<{ valid: boolean; keyInfo?: any }> {
    if (!this.config.requireApiKey) {
      return { valid: true };
    }

    if (!apiKey) {
      return { valid: false };
    }

    try {
      const keyInfo = await prisma.apiKey.findUnique({
        where: { key: apiKey },
      });

      if (!keyInfo || !keyInfo.isActive) {
        return { valid: false };
      }

      // Update last used timestamp
      await prisma.apiKey.update({
        where: { id: keyInfo.id },
        data: { lastUsed: new Date() },
      });

      return { valid: true, keyInfo };
    } catch (error) {
      console.error('API key validation error:', error);
      return { valid: false };
    }
  }

  /**
   * Check CORS origin
   */
  validateOrigin(origin: string | null): boolean {
    if (!origin) return true; // Allow requests without origin (e.g., Postman)
    
    return this.config.allowedOrigins.includes(origin);
  }

  /**
   * Validate request headers
   */
  validateHeaders(request: NextRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // Check content type for POST requests
    if (request.method === 'POST') {
      const contentType = request.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        errors.push('Content-Type must be application/json');
      }
    }

    // Check user agent (basic bot detection)
    const userAgent = request.headers.get('user-agent');
    if (!userAgent || userAgent.length < 10) {
      errors.push('Invalid user agent');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate Merkle proof integrity
   */
  validateMerkleProof(proof: string[], merkleRoot: string, userAddress: string, amount: string): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check proof is not empty
    if (!proof || proof.length === 0) {
      errors.push('Proof cannot be empty');
    }

    // Check proof elements are valid hex strings
    for (let i = 0; i < proof.length; i++) {
      const proofElement = proof[i];
      if (!proofElement || !/^0x[0-9a-fA-F]{64}$/.test(proofElement)) {
        errors.push(`Invalid proof element at index ${i}`);
      }
    }

    // Check merkle root format
    if (!merkleRoot || !/^0x[0-9a-fA-F]{64}$/.test(merkleRoot)) {
      errors.push('Invalid merkle root format');
    }

    // Check address format
    if (!userAddress || !/^0x[0-9a-fA-F]{40}$/.test(userAddress)) {
      errors.push('Invalid user address format');
    }

    // Check amount is positive
    if (!amount || BigInt(amount) <= 0n) {
      errors.push('Amount must be positive');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Comprehensive security check
   */
  async checkSecurity(request: NextRequest): Promise<{
    allowed: boolean;
    errors: string[];
    rateLimitInfo?: { remaining: number; resetTime: number };
  }> {
    const errors: string[] = [];
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
    const origin = request.headers.get('origin');
    const apiKey = request.headers.get('x-api-key');

    // Check CORS
    if (!this.validateOrigin(origin)) {
      errors.push('Invalid origin');
    }

    // Check headers
    const headerValidation = this.validateHeaders(request);
    if (!headerValidation.valid) {
      errors.push(...headerValidation.errors);
    }

    // Check API key
    const apiKeyValidation = await this.validateApiKey(apiKey);
    if (!apiKeyValidation.valid) {
      errors.push('Invalid or missing API key');
    }

    // Check rate limit
    const rateLimitCheck = await this.checkRateLimit(clientIP);
    if (!rateLimitCheck.allowed) {
      errors.push('Rate limit exceeded');
    }

    return {
      allowed: errors.length === 0,
      errors,
      rateLimitInfo: rateLimitCheck.allowed ? {
        remaining: rateLimitCheck.remaining,
        resetTime: rateLimitCheck.resetTime,
      } : undefined,
    };
  }

  /**
   * Log security events
   */
  async logSecurityEvent(
    type: 'RATE_LIMIT' | 'INVALID_API_KEY' | 'INVALID_ORIGIN' | 'INVALID_PROOF' | 'SUSPICIOUS_ACTIVITY',
    details: any,
    request: NextRequest
  ): Promise<void> {
    const clientIP = request.headers.get('x-forwarded-for') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';
    
    console.warn(`Security Event: ${type}`, {
      timestamp: new Date().toISOString(),
      clientIP,
      userAgent,
      details,
      url: request.url,
      method: request.method,
    });

    // In production, you might want to send this to a logging service
    // or store it in a database for analysis
  }
}

// Export singleton instance
export const apiSecurity = new ApiSecurity();

// Export security middleware for API routes
export function withSecurity(handler: Function) {
  return async (request: NextRequest, ...args: any[]) => {
    const securityCheck = await apiSecurity.checkSecurity(request);
    
    if (!securityCheck.allowed) {
      // Log the security event
      await apiSecurity.logSecurityEvent('SUSPICIOUS_ACTIVITY', {
        errors: securityCheck.errors,
        rateLimitInfo: securityCheck.rateLimitInfo,
      }, request);

      return new Response(JSON.stringify({
        error: 'Security check failed',
        details: securityCheck.errors,
        rateLimitInfo: securityCheck.rateLimitInfo,
      }), {
        status: 403,
        headers: {
          'Content-Type': 'application/json',
          'X-RateLimit-Remaining': securityCheck.rateLimitInfo?.remaining.toString() || '0',
          'X-RateLimit-Reset': securityCheck.rateLimitInfo?.resetTime.toString() || '0',
        },
      });
    }

    // Add rate limit info to response headers
    const response = await handler(request, ...args);
    if (response instanceof Response && securityCheck.rateLimitInfo) {
      response.headers.set('X-RateLimit-Remaining', securityCheck.rateLimitInfo.remaining.toString());
      response.headers.set('X-RateLimit-Reset', securityCheck.rateLimitInfo.resetTime.toString());
    }

    return response;
  };
}

