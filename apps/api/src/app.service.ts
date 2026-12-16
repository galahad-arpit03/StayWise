import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  health(): { status: 'ok'; app: string } {
    return { status: 'ok', app: 'StayWise' };
  }
}
