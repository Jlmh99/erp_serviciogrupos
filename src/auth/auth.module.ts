import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';
import { SseService } from './sse.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'default-secret',
        signOptions: {
          expiresIn: '24h',
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [JwtStrategy, PermissionsGuard, SseService],
  exports: [JwtStrategy, PermissionsGuard, JwtModule, SseService],
})
export class AuthModule {}
