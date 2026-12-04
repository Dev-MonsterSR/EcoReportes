import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: any = 'Error interno del servidor';
    let error = 'Internal Server Error';
    let extraDetails: any = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
        error = exception.name;
      } else if (typeof res === 'object' && res !== null) {
        const obj = res as any;
        message = obj.message || exception.message;
        error = obj.error || exception.name;
        // Keep any custom properties passed (e.g. distance_meters)
        const { message: _, error: __, statusCode: ___, ...rest } = obj;
        if (Object.keys(rest).length > 0) {
          extraDetails = rest;
        }
      }
    } else if (exception instanceof Error) {
      message = exception.message;
      this.logger.error(`Excepción no controlada: ${exception.message}`, exception.stack);
    }

    const errorPayload = {
      success: false,
      statusCode: status,
      error,
      message,
      ...(extraDetails ? { details: extraDetails } : {}),
      path: request.url,
      method: request.method,
      timestamp: new Date().toISOString(),
    };

    response.status(status).json(errorPayload);
  }
}
