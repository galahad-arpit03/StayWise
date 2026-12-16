import { Test, TestingModule } from '@nestjs/testing';
import type { Response } from 'express';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DB } from './db/database.module.js';

async function controllerWith(execute: () => Promise<unknown>): Promise<AppController> {
  const app: TestingModule = await Test.createTestingModule({
    controllers: [AppController],
    providers: [AppService, { provide: DB, useValue: { execute } }],
  }).compile();
  return app.get(AppController);
}

function fakeResponse() {
  const res = { status: vi.fn() };
  return res as unknown as Response & typeof res;
}

describe('GET /health', () => {
  it('reports ok when the database answers', async () => {
    const controller = await controllerWith(async () => [{ '?column?': 1 }]);
    const res = fakeResponse();
    expect(await controller.health(res)).toEqual({ status: 'ok', app: 'StayWise', database: 'up' });
    expect(res.status).not.toHaveBeenCalled();
  });

  it('reports 503 when the database is down', async () => {
    const controller = await controllerWith(async () => {
      throw new Error('connection refused');
    });
    const res = fakeResponse();
    expect(await controller.health(res)).toEqual({ status: 'error', app: 'StayWise', database: 'down' });
    expect(res.status).toHaveBeenCalledWith(503);
  });
});
