import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AppService, type Health } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  /** 200 when the backend and database are working, 503 when the database cannot be reached. */
  @Get('health')
  async health(@Res({ passthrough: true }) res: Response): Promise<Health> {
    const result = await this.appService.health();
    if (result.status !== 'ok') {
      res.status(503);
    }
    return result;
  }
}
