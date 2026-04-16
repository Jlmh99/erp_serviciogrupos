import { Controller, Get, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Request, Response } from 'express';
import { SseService } from './sse.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly sseService: SseService,
  ) {}

  @Get('events')
  async events(@Req() req: Request, @Res() res: Response) {
    const token =
      (req as any).query?.token ||
      req.headers.authorization?.replace('Bearer ', '') ||
      '';

    console.log('[SSE-Groups] Events called, token:', token ? 'present' : 'missing');

    if (!token) {
      res.status(401).send('Unauthorized');
      return;
    }

    try {
      const decoded = this.jwtService.verify(token, {
        secret: this.configService.get<string>('JWT_SECRET', 'default-secret'),
      });

      const userId: string = decoded.sub;
      const clientId = `groups-${userId}-${Date.now()}`;

      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('Access-Control-Allow-Origin', '*');

      this.sseService.addClient(clientId, userId, res);
      this.sseService.sendEvent(res, 'connected', {
        service: 'groups',
        userId,
        timestamp: Date.now(),
      });

      const pingInterval = setInterval(() => {
        this.sseService.sendPing(res);
      }, 30000);

      req.on('close', () => {
        clearInterval(pingInterval);
        this.sseService.removeClient(clientId);
        console.log('[SSE-Groups] Client disconnected:', clientId);
      });

    } catch (error) {
      console.log('[SSE-Groups] Token failed:', (error as Error).message);
      res.status(401).send('Invalid token');
    }
  }
}