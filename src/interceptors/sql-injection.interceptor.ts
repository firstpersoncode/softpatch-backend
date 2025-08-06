import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class SqlInjectionInterceptor implements NestInterceptor {
  private readonly sqlPatterns = [
    /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute|script|javascript|vbscript|onload|onerror|onclick)\b)/i,
    /(\b(or|and)\s+\d+\s*=\s*\d+)/i,
    /(\b(union|select)\s+.*\bfrom\b)/i,
    /(\b(insert|update|delete)\s+.*\binto\b)/i,
    /(\b(drop|create|alter)\s+.*\btable\b)/i,
    /(\b(exec|execute)\s+.*\bstored\s+procedure\b)/i,
    /(\b(script|javascript|vbscript)\s*:)/i,
    /(\b(onload|onerror|onclick)\s*=)/i,
    /(\b(union|select)\s+.*\bwhere\b)/i,
    /(\b(insert|update|delete)\s+.*\bwhere\b)/i,
    /(\b(drop|create|alter)\s+.*\bdatabase\b)/i,
    /(\b(exec|execute)\s+.*\bfunction\b)/i,
    /(\b(script|javascript|vbscript)\s*<)/i,
    /(\b(onload|onerror|onclick)\s*<)/i,
    /(\b(union|select)\s+.*\border\s+by\b)/i,
    /(\b(insert|update|delete)\s+.*\border\s+by\b)/i,
    /(\b(drop|create|alter)\s+.*\bindex\b)/i,
    /(\b(exec|execute)\s+.*\btrigger\b)/i,
    /(\b(script|javascript|vbscript)\s*>)/i,
    /(\b(onload|onerror|onclick)\s*>)/i,
  ];

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();

    // Check URL parameters
    this.checkForSqlInjection(request.params, 'URL parameters');

    // Check query parameters
    this.checkForSqlInjection(request.query, 'Query parameters');

    // Check request body
    if (request.body) {
      this.checkForSqlInjection(request.body, 'Request body');
    }

    // Check headers (for potential injection in custom headers)
    this.checkForSqlInjection(request.headers, 'Headers');

    return next.handle().pipe(
      tap(() => {
        // Log successful requests (optional)
        if (['prod', 'production'].includes(process.env.BUILD_ENV)) {
          console.log(
            `SQL injection check passed for ${request.method} ${request.url}`,
          );
        }
      }),
    );
  }

  private checkForSqlInjection(data: any, source: string): void {
    if (!data || typeof data !== 'object') {
      return;
    }

    const checkValue = (value: any, path: string = ''): void => {
      if (typeof value === 'string') {
        const lowerValue = value.toLowerCase();

        for (const pattern of this.sqlPatterns) {
          if (pattern.test(lowerValue)) {
            throw new BadRequestException({
              message: 'Potential SQL injection detected',
              source,
              path,
              pattern: pattern.source,
              timestamp: new Date().toISOString(),
            });
          }
        }
      } else if (typeof value === 'object' && value !== null) {
        if (Array.isArray(value)) {
          value.forEach((item, index) => {
            checkValue(item, `${path}[${index}]`);
          });
        } else {
          Object.keys(value).forEach((key) => {
            checkValue(value[key], path ? `${path}.${key}` : key);
          });
        }
      }
    };

    checkValue(data);
  }
}
