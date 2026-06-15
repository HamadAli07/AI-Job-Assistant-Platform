import { Response } from 'express';

interface Meta {
  page?: number;
  limit?: number;
  total?: number;
  [key: string]: unknown;
}

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    statusCode = 200,
    meta?: Meta,
  ): Response {
    return res.status(statusCode).json({
      success: true,
      data,
      ...(meta && { meta }),
      timestamp: new Date().toISOString(),
    });
  }

  static created<T>(res: Response, data: T, meta?: Meta): Response {
    return ApiResponse.success(res, data, 201, meta);
  }

  static noContent(res: Response): Response {
    return res.status(204).send();
  }
}
