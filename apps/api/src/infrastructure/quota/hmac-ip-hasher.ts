import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import { IpHasher } from '../../domain/quota/ip-hasher';

@Injectable()
export class HmacIpHasher extends IpHasher {
  private readonly secret: string;

  constructor(config: ConfigService) {
    super();
    this.secret = config.getOrThrow<string>('IP_HASH_SECRET');
  }

  hash(ip: string): string {
    return createHmac('sha256', this.secret).update(ip).digest('hex');
  }
}
